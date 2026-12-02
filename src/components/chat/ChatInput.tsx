"use client";

import { Textarea } from "@/components/ui/textarea";
import { MAX_IMAGES_PER_MESSAGE, prepareImageFile } from "@/lib/imageUtils";
import { cn } from "@/lib/utils";
import { PendingImageAttachment } from "@/types/chat";
import { ArrowUp, ImagePlus, Loader2, Square, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import { ImageLightboxModal, LightboxImageItem } from "./ImageLightboxModal";

interface ChatInputProps {
  onSendMessage: (content: string, images?: PendingImageAttachment[]) => void;
  onStopGenerating?: () => void;
  isTyping: boolean;
}

export function ChatInput({ onSendMessage, onStopGenerating, isTyping }: ChatInputProps) {
  const [message, setMessage] = useState("");
  const [pendingImages, setPendingImages] = useState<PendingImageAttachment[]>([]);
  const [isProcessingImages, setIsProcessingImages] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragCounterRef = useRef(0);
  const pendingImagesRef = useRef<PendingImageAttachment[]>([]);
  pendingImagesRef.current = pendingImages;

  useEffect(() => {
    return () => {
      pendingImagesRef.current.forEach((img) => URL.revokeObjectURL(img.previewUrl));
    };
  }, []);

  const processFiles = async (files: FileList | File[]) => {
    const incoming = Array.from(files);
    if (incoming.length === 0) return;

    const availableSlots = MAX_IMAGES_PER_MESSAGE - pendingImagesRef.current.length;
    if (availableSlots <= 0) {
      toast.error(`You can attach up to ${MAX_IMAGES_PER_MESSAGE} images per message.`);
      return;
    }

    const filesToProcess = incoming.slice(0, availableSlots);
    if (incoming.length > availableSlots) {
      toast.error(`You can attach up to ${MAX_IMAGES_PER_MESSAGE} images per message.`);
    }

    setIsProcessingImages(true);
    try {
      const results = await Promise.allSettled(filesToProcess.map((file) => prepareImageFile(file)));
      const accepted: PendingImageAttachment[] = [];

      for (const result of results) {
        if (result.status === "fulfilled") {
          accepted.push(result.value);
        } else {
          const reason =
            result.reason instanceof Error ? result.reason.message : "Could not process image.";
          toast.error(reason);
        }
      }

      if (accepted.length > 0) {
        setPendingImages((prev) => {
          const remaining = MAX_IMAGES_PER_MESSAGE - prev.length;
          const nextBatch = accepted.slice(0, Math.max(0, remaining));
          const overflow = accepted.slice(nextBatch.length);
          overflow.forEach((img) => URL.revokeObjectURL(img.previewUrl));
          return [...prev, ...nextBatch];
        });
      }
    } finally {
      setIsProcessingImages(false);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      void processFiles(e.target.files);
    }
    e.target.value = "";
  };

  const handleRemoveImage = (id: string) => {
    setPendingImages((prev) => {
      const target = prev.find((img) => img.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((img) => img.id !== id);
    });
    setLightboxIndex(null);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const clipboardData = e.clipboardData;
    if (!clipboardData) return;

    const imageFiles: File[] = [];
    if (clipboardData.items) {
      for (const item of Array.from(clipboardData.items)) {
        if (item.kind === "file" && item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) imageFiles.push(file);
        }
      }
    }

    if (imageFiles.length === 0 && clipboardData.files) {
      for (const file of Array.from(clipboardData.files)) {
        if (file.type.startsWith("image/")) {
          imageFiles.push(file);
        }
      }
    }

    if (imageFiles.length > 0) {
      if (!clipboardData.getData("text/plain")) {
        e.preventDefault();
      }
      void processFiles(imageFiles);
    }
  };

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current += 1;
    if (e.dataTransfer?.types?.includes("Files")) {
      setIsDragging(true);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
    if (dragCounterRef.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current = 0;
    setIsDragging(false);

    if (isTyping) return;

    const files = e.dataTransfer?.files;
    if (files && files.length > 0) {
      void processFiles(files);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if ((!message.trim() && pendingImages.length === 0) || isTyping || isProcessingImages) return;

    const attachmentsToSend = pendingImages;
    onSendMessage(message, attachmentsToSend);
    setMessage("");
    setPendingImages([]);
    setLightboxIndex(null);
    attachmentsToSend.forEach((img) => URL.revokeObjectURL(img.previewUrl));

    setTimeout(() => {
      textareaRef.current?.focus();
    }, 0);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
  }, [message]);

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  const lightboxItems = useMemo<LightboxImageItem[]>(
    () =>
      pendingImages.map((img) => ({
        id: img.id,
        src: img.previewUrl,
        name: img.name,
        size: img.size,
        width: img.width,
        height: img.height,
      })),
    [pendingImages]
  );

  const canSend =
    (message.trim().length > 0 || pendingImages.length > 0) && !isTyping && !isProcessingImages;
  const isAttachDisabled =
    isTyping || isProcessingImages || pendingImages.length >= MAX_IMAGES_PER_MESSAGE;

  return (
    <div className="shrink-0 border-t border-border bg-background/95 px-4 py-3 backdrop-blur-sm sm:px-6">
      <form onSubmit={handleSubmit} className="mx-auto max-w-3xl">
        <div
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            "rounded-xl border bg-card p-2 shadow-xs transition-colors focus-within:ring-2 focus-within:ring-ring/40",
            isDragging
              ? "border-dashed border-accent-brand bg-accent/30 ring-2 ring-accent-brand/30"
              : "border-border"
          )}
        >
          {pendingImages.length > 0 && (
            <div className="mb-2 flex flex-wrap items-center gap-2 px-1.5 pt-1">
              {pendingImages.map((img, index) => (
                <div key={img.id} className="group relative h-16 w-16 shrink-0">
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(index)}
                    aria-label={`Preview ${img.name}`}
                    className="h-full w-full cursor-pointer overflow-hidden rounded-lg border border-border bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img.previewUrl}
                      alt={img.name}
                      className="h-full w-full object-cover"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(img.id)}
                    aria-label={`Remove ${img.name}`}
                    title="Remove image"
                    className="absolute -right-1.5 -top-1.5 inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full border border-border bg-background text-foreground shadow-xs transition-colors hover:bg-destructive hover:text-white"
                  >
                    <X className="h-3 w-3" strokeWidth={2} />
                  </button>
                </div>
              ))}
              <span className="ml-auto self-end font-mono text-[11px] text-muted-foreground">
                {pendingImages.length}/{MAX_IMAGES_PER_MESSAGE}
              </span>
            </div>
          )}

          <div className="flex items-end gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              multiple
              onChange={handleFileInputChange}
              className="hidden"
              tabIndex={-1}
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isAttachDisabled}
              aria-label="Attach images"
              title="Attach images (up to 4)"
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isProcessingImages ? (
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
              ) : (
                <ImagePlus className="h-4 w-4" strokeWidth={1.75} />
              )}
            </button>

            <Textarea
              ref={textareaRef}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              placeholder={
                isDragging ? "Drop images here..." : "Ask a question, paste code, or drop images..."
              }
              aria-label="Message prompt"
              rows={1}
              className="min-h-9 max-h-[200px] flex-1 resize-none border-0 bg-transparent px-2.5 py-2 text-sm shadow-none focus-visible:ring-0 dark:bg-transparent"
              disabled={isTyping}
            />

            {isTyping && onStopGenerating ? (
              <button
                type="button"
                onClick={onStopGenerating}
                aria-label="Stop generating"
                title="Stop generating"
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-destructive text-white transition-transform hover:opacity-90 active:scale-[0.98]"
              >
                <Square className="h-3.5 w-3.5 fill-current" strokeWidth={2} />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!canSend}
                aria-label="Send message"
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-accent-brand text-accent-brand-foreground transition-transform hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ArrowUp className="h-4 w-4" strokeWidth={2} />
              </button>
            )}
          </div>
        </div>
        <p className="mt-1.5 text-center text-[11px] text-muted-foreground">
          {isTyping
            ? "Generating response — click stop to cancel"
            : "Enter to send, Shift+Enter for new line • Paste or drop up to 4 images"}
        </p>
      </form>

      <ImageLightboxModal
        items={lightboxItems}
        activeIndex={lightboxIndex ?? 0}
        isOpen={lightboxIndex !== null}
        onClose={() => setLightboxIndex(null)}
        onIndexChange={setLightboxIndex}
      />
    </div>
  );
}
