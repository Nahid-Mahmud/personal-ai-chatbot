import { getImageRecords } from "@/lib/imageStorage";
import type { Message, PendingImageAttachment, PendingPdfAttachment } from "@/types/chat";

export async function hydrateMessageMedia(message: Message): Promise<{
  images: PendingImageAttachment[];
  pdfs: PendingPdfAttachment[];
}> {
  const mediaIds = [
    ...(message.images?.map((img) => img.id) ?? []),
    ...(message.pdfs?.map((pdf) => pdf.id) ?? []),
  ];
  if (mediaIds.length === 0) {
    return { images: [], pdfs: [] };
  }

  const records = await getImageRecords(mediaIds);
  const images: PendingImageAttachment[] = [];
  for (const img of message.images ?? []) {
    const rec = records[img.id];
    if (rec?.blob) {
      images.push({ ...img, blob: rec.blob, previewUrl: "" });
    }
  }
  const pdfs: PendingPdfAttachment[] = [];
  for (const pdf of message.pdfs ?? []) {
    const rec = records[pdf.id];
    if (rec?.blob) {
      pdfs.push({ ...pdf, blob: rec.blob });
    }
  }
  return { images, pdfs };
}
