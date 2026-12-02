import { PendingPdfAttachment } from "@/types/chat";

export const ALLOWED_PDF_MIME_TYPE = "application/pdf";
export const MAX_PDFS_PER_MESSAGE = 1;
export const MAX_PDF_BYTES = 2 * 1024 * 1024;

function generatePdfId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Checks whether a File is a PDF based on its MIME type or `.pdf` extension when MIME is empty.
 */
export function isPdfFile(file: File): boolean {
  return (
    file.type === ALLOWED_PDF_MIME_TYPE ||
    (file.type === "" && file.name.toLowerCase().endsWith(".pdf"))
  );
}

/**
 * Validates a PDF File (type, non-empty, <= 2 MB, `%PDF-` signature) into a PendingPdfAttachment.
 */
export async function preparePdfFile(file: File): Promise<PendingPdfAttachment> {
  if (!isPdfFile(file)) {
    throw new Error("Unsupported file format. Please select a PDF file.");
  }

  if (file.size === 0) {
    throw new Error("Selected PDF file is empty.");
  }

  if (file.size > MAX_PDF_BYTES) {
    throw new Error("PDF must be 2 MB or smaller.");
  }

  const header = await file.slice(0, 5).text();
  if (!header.startsWith("%PDF-")) {
    throw new Error("The selected file is not a valid PDF document.");
  }

  return {
    id: generatePdfId(),
    blob: file,
    name: file.name || "document.pdf",
    mimeType: ALLOWED_PDF_MIME_TYPE,
    size: file.size,
  };
}
