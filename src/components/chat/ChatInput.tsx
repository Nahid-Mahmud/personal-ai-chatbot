"use client";

import { Textarea } from "@/components/ui/textarea";
import { formatImageBytes, MAX_IMAGES_PER_MESSAGE, prepareImageFile } from "@/lib/imageUtils";
import { isPdfFile, MAX_PDFS_PER_MESSAGE, preparePdfFile } from "@/lib/pdfUtils";
import { cn } from "@/lib/utils";
import { toggleReasoning } from "@/redux/features/chatModelSlice";
import { RootState } from "@/redux/store";
import { PendingImageAttachment, PendingPdfAttachment } from "@/types/chat";
import { ArrowUp, Brain, FileText, Loader2, Maximize2, Minimize2, Plus, Square, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { ImageLightboxModal, LightboxImageItem } from "./ImageLightboxModal";

interface ChatInputProps {
  onSendMessage: (content: string, images?: PendingImageAttachment[], pdfs?: PendingPdfAttachment[]) => void;
  onStopGenerating?: () => void;
  isTyping: boolean;
}

export function ChatInput({ onSendMessage, onStopGenerating, isTyping }: ChatInputProps) {
  const [message, setMessage] = useState("");
  const [pendingImages, setPendingImages] = useState<PendingImageAttachment[]>([]);
  const [pendingPdfs, setPendingPdfs] = useState<PendingPdfAttachment[]>([]);
  const [isProcessingAttachments, setIsProcessingAttachments] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [mounted, setMounted] = useState(false);
  const dispatch = useDispatch();
  const reasoningEnabled = useSelector((state: RootState) => state.model?.reasoningEnabled ?? false);
  const isReasoningEnabled = mounted ? reasoningEnabled : false;

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragCounterRef = useRef(0);
  const pendingImagesRef = useRef<PendingImageAttachment[]>([]);
  pendingImagesRef.current = pendingImages;
  const pendingPdfsRef = useRef<PendingPdfAttachment[]>([]);
  pendingPdfsRef.current = pendingPdfs;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    return () => {
      pendingImagesRef.current.forEach((img) => URL.revokeObjectURL(img.previewUrl));
    };
  }, []);

  const processFiles = async (files: FileList | File[]) => {
    const incoming = Array.from(files);
    if (incoming.length === 0) return;

    const incomingPdfs = incoming.filter((file) => isPdfFile(file));
    const incomingImages = incoming.filter((file) => !isPdfFile(file));

    const availableImageSlots = MAX_IMAGES_PER_MESSAGE - pendingImagesRef.current.length;
    const availablePdfSlots = MAX_PDFS_PER_MESSAGE - pendingPdfsRef.current.length;

    if (incomingImages.length > 0 && availableImageSlots <= 0) {
      toast.error(`You can attach up to ${MAX_IMAGES_PER_MESSAGE} images per message.`);
    } else if (incomingImages.length > availableImageSlots && availableImageSlots > 0) {
      toast.error(`You can attach up to ${MAX_IMAGES_PER_MESSAGE} images per message.`);
    }

    if (incomingPdfs.length > 0 && availablePdfSlots <= 0) {
      toast.error(`You can attach at most ${MAX_PDFS_PER_MESSAGE} PDF per message.`);
    } else if (incomingPdfs.length > availablePdfSlots && availablePdfSlots > 0) {
      toast.error(`You can attach at most ${MAX_PDFS_PER_MESSAGE} PDF per message.`);
    }

    const imagesToProcess = availableImageSlots > 0 ? incomingImages.slice(0, availableImageSlots) : [];
    const pdfsToProcess = availablePdfSlots > 0 ? incomingPdfs.slice(0, availablePdfSlots) : [];

    if (imagesToProcess.length === 0 && pdfsToProcess.length === 0) return;

    setIsProcessingAttachments(true);
    try {
      const [imageResults, pdfResults] = await Promise.all([
        Promise.allSettled(imagesToProcess.map((file) => prepareImageFile(file))),
        Promise.allSettled(pdfsToProcess.map((file) => preparePdfFile(file))),
      ]);

      const acceptedImages: PendingImageAttachment[] = [];
      for (const result of imageResults) {
        if (result.status === "fulfilled") {
          acceptedImages.push(result.value);
        } else {
          const reason = result.reason instanceof Error ? result.reason.message : "Could not process image.";
          toast.error(reason);
        }
      }

      const acceptedPdfs: PendingPdfAttachment[] = [];
      for (const result of pdfResults) {
        if (result.status === "fulfilled") {
          acceptedPdfs.push(result.value);
        } else {
          const reason = result.reason instanceof Error ? result.reason.message : "Could not process PDF.";
          toast.error(reason);
        }
      }

      if (acceptedImages.length > 0) {
        setPendingImages((prev) => {
          const remaining = MAX_IMAGES_PER_MESSAGE - prev.length;
          const nextBatch = acceptedImages.slice(0, Math.max(0, remaining));
          const overflow = acceptedImages.slice(nextBatch.length);
          overflow.forEach((img) => URL.revokeObjectURL(img.previewUrl));
          return [...prev, ...nextBatch];
        });
      }

      if (acceptedPdfs.length > 0) {
        setPendingPdfs((prev) => {
          const remaining = MAX_PDFS_PER_MESSAGE - prev.length;
          const nextBatch = acceptedPdfs.slice(0, Math.max(0, remaining));
          return [...prev, ...nextBatch];
        });
      }
    } finally {
      setIsProcessingAttachments(false);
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

  const handleRemovePdf = (id: string) => {
    setPendingPdfs((prev) => prev.filter((pdf) => pdf.id !== id));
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
    if (
      (!message.trim() && pendingImages.length === 0 && pendingPdfs.length === 0) ||
      isTyping ||
      isProcessingAttachments
    ) {
      return;
    }

    const imagesToSend = pendingImages;
    const pdfsToSend = pendingPdfs;
    onSendMessage(message, imagesToSend, pdfsToSend);
    setMessage("");
    setPendingImages([]);
    setPendingPdfs([]);
    setLightboxIndex(null);
    imagesToSend.forEach((img) => URL.revokeObjectURL(img.previewUrl));

    setTimeout(() => {
      textareaRef.current?.focus({ preventScroll: true });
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
    const maxHeight = isExpanded ? 200 : 144;
    textarea.style.height = `${Math.min(textarea.scrollHeight, maxHeight)}px`;
  }, [message, isExpanded]);

  useEffect(() => {
    textareaRef.current?.focus({ preventScroll: true });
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
    [pendingImages],
  );

  const canSend =
    (message.trim().length > 0 || pendingImages.length > 0 || pendingPdfs.length > 0) &&
    !isTyping &&
    !isProcessingAttachments;
  const isAttachDisabled =
    isTyping ||
    isProcessingAttachments ||
    (pendingImages.length >= MAX_IMAGES_PER_MESSAGE && pendingPdfs.length >= MAX_PDFS_PER_MESSAGE);

  return (
    <div className="shrink-0 border-t border-border bg-background/95 px-4 py-3 backdrop-blur-sm sm:px-6">
      <form onSubmit={handleSubmit} className="mx-auto max-w-3xl">
        <div
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            "rounded-2xl border bg-card px-3.5 pt-3 pb-2.5 shadow-xs transition-colors focus-within:ring-2 focus-within:ring-ring/40",
            isDragging ? "border-dashed border-accent-brand bg-accent/30 ring-2 ring-accent-brand/30" : "border-border",
          )}
        >
          {(pendingImages.length > 0 || pendingPdfs.length > 0) && (
            <div className="mb-2 flex flex-wrap items-center gap-2 px-1.5 pt-1">
              {pendingPdfs.map((pdf) => (
                <div
                  key={pdf.id}
                  className="relative flex max-w-[240px] items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-1.5 pr-7 text-xs"
                >
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-destructive/10 text-destructive">
                    <FileText className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{pdf.name}</p>
                    <p className="text-[11px] text-muted-foreground">PDF • {formatImageBytes(pdf.size)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemovePdf(pdf.id)}
                    aria-label={`Remove ${pdf.name}`}
                    title="Remove PDF"
                    className="absolute right-1.5 top-1.5 inline-flex h-4 w-4 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-destructive hover:text-white"
                  >
                    <X className="h-3 w-3" strokeWidth={2} />
                  </button>
                </div>
              ))}
              {pendingImages.map((img, index) => (
                <div key={img.id} className="group relative h-16 w-16 shrink-0">
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(index)}
                    aria-label={`Preview ${img.name}`}
                    className="h-full w-full cursor-pointer overflow-hidden rounded-lg border border-border bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.previewUrl} alt={img.name} className="h-full w-full object-cover" />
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
              {pendingImages.length > 0 && (
                <span className="ml-auto self-end font-mono text-[11px] text-muted-foreground">
                  {pendingImages.length}/{MAX_IMAGES_PER_MESSAGE}
                </span>
              )}
            </div>
          )}

          <div className="relative">
            <Textarea
              ref={textareaRef}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              placeholder={
                isDragging ? "Drop images or PDF here..." : "Ask a question, paste code, or drop images/PDF..."
              }
              aria-label="Message prompt"
              rows={1}
              className={cn(
                "min-h-10 w-full resize-none border-0 bg-transparent px-1 py-1 text-sm shadow-none focus-visible:ring-0 dark:bg-transparent",
                isExpanded ? "max-h-[200px]" : "max-h-[144px]",
                (isExpanded || message.trim().length > 0) && "pr-12",
              )}
              disabled={isTyping}
            />
            {(isExpanded || message.trim().length > 0) && (
              <button
                type="button"
                onClick={() => setIsExpanded((prev) => !prev)}
                aria-label={isExpanded ? "Collapse input" : "Expand input"}
                title={isExpanded ? "Collapse input" : "Expand input"}
                className="absolute right-5 top-0.5 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-muted-foreground/70 transition-colors hover:bg-accent hover:text-foreground"
              >
                {isExpanded ? (
                  <Minimize2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                )}
              </button>
            )}
          </div>

          <div className="mt-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,application/pdf,.pdf"
                multiple
                onChange={handleFileInputChange}
                className="hidden"
                tabIndex={-1}
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isAttachDisabled}
                aria-label="Attach images or PDF"
                title="Attach images (up to 4) or PDF (max 1, 2 MB)"
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isProcessingAttachments ? (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                ) : (
                  <Plus className="h-5 w-5" strokeWidth={1.75} />
                )}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => dispatch(toggleReasoning())}
                disabled={!mounted || isTyping}
                aria-pressed={isReasoningEnabled}
                aria-label={isReasoningEnabled ? "Disable reasoning" : "Enable reasoning"}
                title={
                  isReasoningEnabled ? "Reasoning enabled — click to disable" : "Reasoning disabled — click to enable"
                }
                className={cn(
                  "inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40",
                  isReasoningEnabled
                    ? "border-accent-brand/40 bg-accent-brand/10 text-accent-brand hover:bg-accent-brand/15 dark:bg-accent-brand/15 dark:hover:bg-accent-brand/20"
                    : "border-transparent bg-transparent text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                <Brain className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span className="hidden sm:inline">Reasoning</span>
              </button>

              {isTyping && onStopGenerating ? (
                <button
                  type="button"
                  onClick={onStopGenerating}
                  aria-label="Stop generating"
                  title="Stop generating"
                  className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-destructive text-white transition-transform hover:opacity-90 active:scale-[0.98]"
                >
                  <Square className="h-3.5 w-3.5 fill-current" strokeWidth={2} />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!canSend}
                  aria-label="Send message"
                  className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-accent-brand text-accent-brand-foreground transition-transform hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowUp className="h-4 w-4" strokeWidth={2} />
                </button>
              )}
            </div>
          </div>
        </div>
        <p className="mt-1.5 text-center text-[11px] text-muted-foreground">
          {isTyping
            ? "Generating response — click stop to cancel"
            : "Enter to send, Shift+Enter for new line • Paste images or drop up to 4 images & 1 PDF (2 MB)"}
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
