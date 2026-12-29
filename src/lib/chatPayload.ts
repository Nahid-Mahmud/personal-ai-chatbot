import { blobToDataUrl, getImageRecords } from "@/lib/imageStorage";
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
  role: "user" | "assistant";
  text: string;
  images: Array<{ meta: ImageAttachment; blob?: Blob }>;
  pdfs: Array<{ meta: PdfAttachment; blob?: Blob }>;
}

interface ResolvedTurn {
  role: "user" | "assistant";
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
}): Promise<ChatApiMessage[]> {
  const { historyMessages, newContent, newImages, newPdfs = [] } = params;

  const includedHistory = historyMessages.filter((message) => {
    if (message.role === "assistant") {
      return !message.isError && message.content.trim().length > 0;
    }
    return true;
  });

  const historicalMediaIds = includedHistory
    .filter((message) => message.role === "user")
    .flatMap((message) => [
      ...(message.images?.map((img) => img.id) ?? []),
      ...(message.pdfs?.map((pdf) => pdf.id) ?? []),
    ]);
  const storedRecords = await getImageRecords(historicalMediaIds);

  const turns: TurnDraft[] = [
    ...includedHistory.map((message) => ({
      role: message.role,
      text: message.content,
      images:
        message.role === "user"
          ? (message.images ?? []).map((meta) => ({
              meta,
              blob: storedRecords[meta.id]?.blob,
            }))
          : [],
      pdfs:
        message.role === "user"
          ? (message.pdfs ?? []).map((meta) => ({
              meta,
              blob: storedRecords[meta.id]?.blob,
            }))
          : [],
    })),
    {
      role: "user",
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

      const encoded = await blobToDataUrl(item.blob);
      if (encoded.length > remainingChars) {
        notes.push(`[Earlier image omitted due to size limit: ${item.meta.name}]`);
        continue;
      }

      encodedImages.push(encoded);
      remainingImages -= 1;
      remainingChars -= encoded.length;
    }

    for (const item of turn.pdfs) {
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
      role: turn.role,
      text: turn.text,
      encodedImages,
      encodedPdfs,
      notes,
    };
  }

  const apiMessages: ChatApiMessage[] = [];

  for (const turn of resolvedTurns) {
    if (turn.role === "assistant") {
      apiMessages.push({
        role: "assistant",
        content: turn.text,
      });
      continue;
    }

    const trimmedText = turn.text.trim();
    const noteText = turn.notes.join("\n");
    const combinedText = [trimmedText, noteText].filter(Boolean).join("\n\n");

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
