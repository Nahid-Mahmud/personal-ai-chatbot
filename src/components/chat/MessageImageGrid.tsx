"use client";

import { getImageRecords } from "@/lib/imageStorage";
import { cn } from "@/lib/utils";
import { ImageAttachment } from "@/types/chat";
import { ImageOff } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ImageLightboxModal, LightboxImageItem } from "./ImageLightboxModal";

interface MessageImageGridProps {
  images: ImageAttachment[];
}

export function MessageImageGrid({ images }: MessageImageGridProps) {
  const [objectUrls, setObjectUrls] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const imageKey = useMemo(() => images.map((img) => img.id).join(","), [images]);

  useEffect(() => {
    let cancelled = false;
    const createdUrls: string[] = [];

    const loadImages = async () => {
      setIsLoading(true);
      const records = await getImageRecords(images.map((img) => img.id));

      const urls: Record<string, string> = {};
      for (const img of images) {
        const record = records[img.id];
        if (record) {
          const url = URL.createObjectURL(record.blob);
          createdUrls.push(url);
          urls[img.id] = url;
        }
      }

      if (cancelled) {
        createdUrls.forEach((url) => URL.revokeObjectURL(url));
        return;
      }

      setObjectUrls(urls);
      setIsLoading(false);
    };

    void loadImages();

    return () => {
      cancelled = true;
      createdUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [imageKey, images]);

  const lightboxItems = useMemo<LightboxImageItem[]>(() => {
    const loaded: LightboxImageItem[] = [];
    for (const img of images) {
      const src = objectUrls[img.id];
      if (src) {
        loaded.push({
          id: img.id,
          src,
          name: img.name,
          size: img.size,
          width: img.width,
          height: img.height,
        });
      }
    }
    return loaded;
  }, [images, objectUrls]);

  return (
    <>
      <div
        className={cn(
          "grid gap-2",
          images.length === 1 ? "grid-cols-1" : "grid-cols-2"
        )}
      >
        {images.map((img) => {
          const src = objectUrls[img.id];

          if (isLoading) {
            return (
              <div
                key={img.id}
                className={cn(
                  "animate-pulse rounded-lg border border-border bg-background/60 motion-reduce:animate-none",
                  images.length === 1 ? "h-44 w-56 max-w-full" : "aspect-square w-full min-w-[110px]"
                )}
              />
            );
          }

          if (!src) {
            return (
              <div
                key={img.id}
                className="flex items-center gap-2 rounded-lg border border-dashed border-border bg-background/60 px-3 py-2.5 text-xs text-muted-foreground"
              >
                <ImageOff className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{img.name}</p>
                  <p>Image unavailable</p>
                </div>
              </div>
            );
          }

          const itemIndex = lightboxItems.findIndex((item) => item.id === img.id);

          return (
            <button
              key={img.id}
              type="button"
              onClick={() => setLightboxIndex(itemIndex >= 0 ? itemIndex : 0)}
              aria-label={`Preview ${img.name}`}
              className="group relative cursor-pointer overflow-hidden rounded-lg border border-border bg-background/60 text-left transition-opacity hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={img.name}
                className={cn(
                  "block object-cover",
                  images.length === 1
                    ? "max-h-72 w-auto max-w-full"
                    : "aspect-square h-36 w-full sm:h-40"
                )}
              />
            </button>
          );
        })}
      </div>

      <ImageLightboxModal
        items={lightboxItems}
        activeIndex={lightboxIndex ?? 0}
        isOpen={lightboxIndex !== null}
        onClose={() => setLightboxIndex(null)}
        onIndexChange={setLightboxIndex}
      />
    </>
  );
}
