import { blobToBase64, blobToDataUrl, getImageRecords } from "@/lib/imageStorage";
import {
  ChatApiContentPart,
  ChatApiMessage,
  ImageAttachment,
  Message,
  PdfAttachment,
  PendingImageAttachment,
  PendingPdfAttachment,
} from "@/types/chat";

export const MAX_REQUEST_IMAGES = 8;
export const MAX_REQUEST_PDFS = 1;
export const MAX_REQUEST_IMAGE_DATA_CHARS = 3_800_000;

interface TurnDraft {
  text: string;
  images: Array<{ meta: ImageAttachment; blob?: Blob }>;
  pdfs: Array<{ meta: PdfAttachment; blob?: Blob }>;
}

interface ResolvedTurn {
  text: string;
  encodedImages: string[];
  encodedPdfs: Array<{ filename: string; fileData: string }>;
  notes: string[];
}

/**
 * Builds multimodal API messages from conversation history and the current prompt,
 * hydrating historical blobs from IndexedDB within request size and count limits.
 */
export async function buildApiMessages(params: {
  historyMessages: Message[];
  newContent: string;
  newImages: PendingImageAttachment[];
  newPdfs?: PendingPdfAttachment[];
  systemContext?: string;
  useLocalAi: boolean;
}): Promise<ChatApiMessage[]> {
  const { historyMessages, newContent, newImages, newPdfs = [], systemContext, useLocalAi } = params;

  const userHistory = historyMessages.filter((message) => message.role === "user");
  const historicalMediaIds = userHistory.flatMap((message) => [
    ...(message.images?.map((img) => img.id) ?? []),
    ...(message.pdfs?.map((pdf) => pdf.id) ?? []),
  ]);
  const storedRecords = await getImageRecords(historicalMediaIds);

  const turns: TurnDraft[] = [
    ...userHistory.map((message) => ({
      text: message.content,
      images: (message.images ?? []).map((meta) => ({
        meta,
        blob: storedRecords[meta.id]?.blob,
      })),
      pdfs: (message.pdfs ?? []).map((meta) => ({
        meta,
        blob: storedRecords[meta.id]?.blob,
      })),
    })),
    {
      text: newContent,
      images: newImages.map((img) => ({
        meta: {
          id: img.id,
          name: img.name,
          mimeType: img.mimeType,
          size: img.size,
          width: img.width,
          height: img.height,
        },
        blob: img.blob,
      })),
      pdfs: newPdfs.map((pdf) => ({
        meta: {
          id: pdf.id,
          name: pdf.name,
          mimeType: pdf.mimeType,
          size: pdf.size,
        },
        blob: pdf.blob,
      })),
    },
  ];

  const resolvedTurns: ResolvedTurn[] = new Array(turns.length);
  let remainingImages = MAX_REQUEST_IMAGES;
  let remainingPdfs = MAX_REQUEST_PDFS;
  let remainingChars = MAX_REQUEST_IMAGE_DATA_CHARS;

  // Walk newest-to-oldest so the current prompt's attachments always get budget priority
  for (let i = turns.length - 1; i >= 0; i -= 1) {
    const turn = turns[i];
    const encodedImages: string[] = [];
    const encodedPdfs: Array<{ filename: string; fileData: string }> = [];
    const notes: string[] = [];

    for (const item of turn.images) {
      if (!item.blob) {
        notes.push(`[Image unavailable: ${item.meta.name}]`);
        continue;
      }

      if (remainingImages <= 0) {
        notes.push(`[Earlier image omitted due to limit: ${item.meta.name}]`);
        continue;
      }

      const encoded = useLocalAi ? await blobToBase64(item.blob) : await blobToDataUrl(item.blob);
      if (encoded.length > remainingChars) {
        notes.push(`[Earlier image omitted due to size limit: ${item.meta.name}]`);
        continue;
      }

      encodedImages.push(encoded);
      remainingImages -= 1;
      remainingChars -= encoded.length;
    }

    for (const item of turn.pdfs) {
      if (useLocalAi) {
        notes.push(`[PDF omitted in Local AI mode: ${item.meta.name}]`);
        continue;
      }

      if (!item.blob) {
        notes.push(`[PDF unavailable: ${item.meta.name}]`);
        continue;
      }

      if (remainingPdfs <= 0) {
        notes.push(`[Earlier PDF omitted due to limit: ${item.meta.name}]`);
        continue;
      }

      const encoded = await blobToDataUrl(item.blob);
      if (encoded.length > remainingChars) {
        notes.push(`[Earlier PDF omitted due to size limit: ${item.meta.name}]`);
        continue;
      }

      encodedPdfs.push({ filename: item.meta.name, fileData: encoded });
      remainingPdfs -= 1;
      remainingChars -= encoded.length;
    }

    resolvedTurns[i] = {
      text: turn.text,
      encodedImages,
      encodedPdfs,
      notes,
    };
  }

  const apiMessages: ChatApiMessage[] = [];

  if (systemContext) {
    apiMessages.push({
      role: "system",
      content: `Context information: ${systemContext}`,
    });
  }

  for (const turn of resolvedTurns) {
    const trimmedText = turn.text.trim();
    const noteText = turn.notes.join("\n");
    const combinedText = [trimmedText, noteText].filter(Boolean).join("\n\n");

    if (useLocalAi) {
      apiMessages.push({
        role: "user",
        content: combinedText || (turn.encodedImages.length > 0 ? "[Attached image]" : ""),
        ...(turn.encodedImages.length > 0 ? { images: turn.encodedImages } : {}),
      });
      continue;
    }

    if (turn.encodedImages.length > 0 || turn.encodedPdfs.length > 0) {
      const parts: ChatApiContentPart[] = [];
      if (combinedText.length > 0) {
        parts.push({ type: "text", text: combinedText });
      }
      for (const url of turn.encodedImages) {
        parts.push({ type: "image_url", image_url: { url } });
      }
      for (const pdf of turn.encodedPdfs) {
        parts.push({
          type: "file",
          file: { filename: pdf.filename, file_data: pdf.fileData },
        });
      }
      apiMessages.push({
        role: "user",
        content: parts,
      });
    } else {
      apiMessages.push({
        role: "user",
        content: combinedText || turn.text,
      });
    }
  }

  return apiMessages;
}
