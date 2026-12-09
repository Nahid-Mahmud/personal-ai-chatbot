import { saveImageRecord } from "@/lib/imageStorage";
import type { PendingImageAttachment, PendingPdfAttachment } from "@/types/chat";

export async function persistAttachments(
  images: PendingImageAttachment[],
  pdfs: PendingPdfAttachment[]
): Promise<boolean> {
  if (images.length === 0 && pdfs.length === 0) {
    return true;
  }

  const createdAt = Date.now();
  const saveResults = await Promise.all([
    ...images.map((img) =>
      saveImageRecord({
        id: img.id,
        blob: img.blob,
        mimeType: img.mimeType,
        name: img.name,
        size: img.size,
        width: img.width,
        height: img.height,
        createdAt,
      })
    ),
    ...pdfs.map((pdf) =>
      saveImageRecord({
        id: pdf.id,
        blob: pdf.blob,
        mimeType: pdf.mimeType,
        name: pdf.name,
        size: pdf.size,
        createdAt,
      })
    ),
  ]);

  return saveResults.every((result) => result.persisted);
}
