"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatImageBytes } from "@/lib/imageUtils";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect } from "react";

export interface LightboxImageItem {
  id: string;
  src: string;
  name: string;
  size?: number;
  width?: number;
  height?: number;
}

interface ImageLightboxModalProps {
  items: LightboxImageItem[];
  activeIndex: number;
  isOpen: boolean;
  onClose: () => void;
  onIndexChange: (index: number) => void;
}

export function ImageLightboxModal({
  items,
  activeIndex,
  isOpen,
  onClose,
  onIndexChange,
}: ImageLightboxModalProps) {
  const safeIndex = items.length > 0 ? Math.max(0, Math.min(activeIndex, items.length - 1)) : 0;
  const activeItem = items[safeIndex];
  const hasMultiple = items.length > 1;

  useEffect(() => {
    if (!isOpen || !hasMultiple) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        onIndexChange((safeIndex - 1 + items.length) % items.length);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        onIndexChange((safeIndex + 1) % items.length);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, hasMultiple, safeIndex, items.length, onIndexChange]);

  if (!activeItem) {
    return null;
  }

  const metadataParts: string[] = [];
  if (activeItem.width && activeItem.height) {
    metadataParts.push(`${activeItem.width} × ${activeItem.height}`);
  }
  if (typeof activeItem.size === "number") {
    metadataParts.push(formatImageBytes(activeItem.size));
  }
  if (hasMultiple) {
    metadataParts.push(`${safeIndex + 1} of ${items.length}`);
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[calc(100%-2rem)] rounded-xl border-border bg-card p-4 sm:max-w-3xl sm:p-5">
        <DialogHeader className="pr-8">
          <DialogTitle className="truncate text-sm font-medium text-foreground">
            {activeItem.name}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {metadataParts.length > 0 ? metadataParts.join(" • ") : "Image preview"}
          </DialogDescription>
        </DialogHeader>

        <div className="relative flex min-h-[240px] items-center justify-center overflow-hidden rounded-lg border border-border bg-background p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={activeItem.src}
            alt={activeItem.name}
            className="max-h-[75vh] w-auto max-w-full rounded-md object-contain"
          />

          {hasMultiple && (
            <>
              <Button
                type="button"
                variant="secondary"
                size="icon"
                onClick={() => onIndexChange((safeIndex - 1 + items.length) % items.length)}
                aria-label="Previous image"
                className="absolute left-3 top-1/2 h-9 w-9 -translate-y-1/2 cursor-pointer rounded-full border border-border bg-card/90 shadow-sm hover:bg-accent"
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={2} />
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="icon"
                onClick={() => onIndexChange((safeIndex + 1) % items.length)}
                aria-label="Next image"
                className="absolute right-3 top-1/2 h-9 w-9 -translate-y-1/2 cursor-pointer rounded-full border border-border bg-card/90 shadow-sm hover:bg-accent"
              >
                <ChevronRight className="h-4 w-4" strokeWidth={2} />
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
