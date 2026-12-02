import { PendingImageAttachment } from "@/types/chat";

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
] as const;

export const MAX_IMAGES_PER_MESSAGE = 4;
export const MAX_RAW_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_PROCESSED_IMAGE_BYTES = 750 * 1024;
export const MAX_IMAGE_DIMENSION = 1600;

const JPEG_QUALITIES = [0.85, 0.72, 0.55] as const;

/**
 * Formats byte counts into compact human-readable strings (e.g., "245 KB", "1.2 MB").
 */
export function formatImageBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

function generateImageId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

async function decodeImageSource(file: File): Promise<{
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, targetWidth: number, targetHeight: number) => void;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === "function") {
    const bitmap = await createImageBitmap(file);
    return {
      width: bitmap.width,
      height: bitmap.height,
      draw: (ctx, targetWidth, targetHeight) => {
        ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
      },
      cleanup: () => bitmap.close(),
    };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("Could not decode the selected image."));
      element.src = objectUrl;
    });

    return {
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      draw: (ctx, targetWidth, targetHeight) => {
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
      },
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (error) {
    URL.revokeObjectURL(objectUrl);
    throw error;
  }
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality?: number): Promise<Blob | null> {
  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

/**
 * Validates, resizes, and normalizes an uploaded image File into a PendingImageAttachment.
 */
export async function prepareImageFile(file: File): Promise<PendingImageAttachment> {
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
    throw new Error("Unsupported image format. Please use PNG, JPEG, WebP, or GIF.");
  }

  if (file.size > MAX_RAW_IMAGE_BYTES) {
    throw new Error("Image must be 10 MB or smaller.");
  }

  const decoded = await decodeImageSource(file);

  try {
    const { width, height } = decoded;

    if (file.type === "image/gif") {
      if (file.size > MAX_PROCESSED_IMAGE_BYTES) {
        throw new Error("GIF images must be 750 KB or smaller.");
      }

      return {
        id: generateImageId(),
        blob: file,
        previewUrl: URL.createObjectURL(file),
        name: file.name || "image.gif",
        mimeType: file.type,
        size: file.size,
        width,
        height,
      };
    }

    const maxEdge = Math.max(width, height);
    if (
      file.type !== "image/webp" &&
      maxEdge <= MAX_IMAGE_DIMENSION &&
      file.size <= MAX_PROCESSED_IMAGE_BYTES
    ) {
      return {
        id: generateImageId(),
        blob: file,
        previewUrl: URL.createObjectURL(file),
        name: file.name || "image",
        mimeType: file.type,
        size: file.size,
        width,
        height,
      };
    }

    const scale = maxEdge > 0 ? Math.min(1, MAX_IMAGE_DIMENSION / maxEdge) : 1;
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Could not initialize image processing context.");
    }

    let processedBlob: Blob | null = null;

    if (file.type === "image/png") {
      decoded.draw(ctx, targetWidth, targetHeight);
      const pngBlob = await canvasToBlob(canvas, "image/png");
      if (pngBlob && pngBlob.size <= MAX_PROCESSED_IMAGE_BYTES) {
        processedBlob = pngBlob;
      }
    }

    if (!processedBlob) {
      ctx.clearRect(0, 0, targetWidth, targetHeight);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, targetWidth, targetHeight);
      decoded.draw(ctx, targetWidth, targetHeight);

      for (const quality of JPEG_QUALITIES) {
        const jpegBlob = await canvasToBlob(canvas, "image/jpeg", quality);
        if (jpegBlob && jpegBlob.size <= MAX_PROCESSED_IMAGE_BYTES) {
          processedBlob = jpegBlob;
          break;
        }
      }
    }

    if (!processedBlob) {
      throw new Error("Could not compress image under 750 KB. Please choose a smaller image.");
    }

    return {
      id: generateImageId(),
      blob: processedBlob,
      previewUrl: URL.createObjectURL(processedBlob),
      name: file.name || "image",
      mimeType: processedBlob.type,
      size: processedBlob.size,
      width: targetWidth,
      height: targetHeight,
    };
  } finally {
    decoded.cleanup();
  }
}
