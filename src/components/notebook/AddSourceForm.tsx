"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { MAX_SOURCES_PER_NOTEBOOK } from "@/lib/notebookPayload";
import { isPdfFile } from "@/lib/pdfUtils";
import { cn } from "@/lib/utils";
import { getErrorMessage } from "@/redux/errors";
import { useAddNotebookSourceMutation, useUploadNotebookSourceMutation } from "@/redux/features/notebook/notebook.api";
import type { NotebookSource } from "@/types/notebook";
import { AlertCircle, CheckCircle2, FileText, Link2, Loader2, Plus, Upload } from "lucide-react";
import { useId, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";

const MAX_NOTEBOOK_PDF_BYTES = 10 * 1024 * 1024;

type SourceTab = "file" | "youtube";

interface AddSourceFormProps {
  notebookId: string;
  sources: NotebookSource[];
  sourceCount: number;
  isFull: boolean;
}

export function AddSourceForm({ notebookId, sources, sourceCount, isFull }: AddSourceFormProps) {
  const errorId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<SourceTab>("file");
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [addSource, { isLoading: isAddingUrl }] = useAddNotebookSourceMutation();
  const [uploadSource, { isLoading: isUploading }] = useUploadNotebookSourceMutation();
  const isBusy = isAddingUrl || isUploading;
  const capacityPct = Math.min(100, (sourceCount / MAX_SOURCES_PER_NOTEBOOK) * 100);

  const handleOpenChange = (nextOpen: boolean) => {
    if (isBusy && !nextOpen) return;
    setOpen(nextOpen);
    if (!nextOpen) {
      setError(null);
      setIsDragging(false);
    }
  };

  const handleTabChange = (nextTab: SourceTab) => {
    if (isBusy) return;
    setTab(nextTab);
    setError(null);
  };

  const handleYoutubeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedUrl = url.trim();
    if (!trimmedUrl || isBusy || isFull) return;

    setError(null);
    try {
      await addSource({ notebookId, url: trimmedUrl }).unwrap();
      setUrl("");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to add source. Please try again."));
    }
  };

  const uploadFile = async (file: File) => {
    if (isBusy || isFull) return;
    if (!isPdfFile(file)) {
      setError("Unsupported file format. Please select a PDF file.");
      return;
    }
    if (file.size === 0) {
      setError("Selected PDF file is empty.");
      return;
    }
    if (file.size > MAX_NOTEBOOK_PDF_BYTES) {
      setError("PDF must be 10 MB or smaller.");
      return;
    }

    setError(null);
    try {
      await uploadSource({ notebookId, file }).unwrap();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to upload PDF. Please try again."));
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) void uploadFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void uploadFile(file);
  };

  return (
    <div className="space-y-1.5">
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isFull}
            className="w-full cursor-pointer rounded-lg"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
            Add source
          </Button>
        </DialogTrigger>
        <DialogContent className="gap-5 rounded-2xl p-6 sm:max-w-xl">
          <DialogHeader className="text-left">
            <DialogTitle className="text-base font-medium">Add source</DialogTitle>
            <DialogDescription>Upload a PDF or paste a YouTube link.</DialogDescription>
          </DialogHeader>

          <div role="tablist" aria-label="Source type" className="flex flex-wrap gap-2">
            <Button
              type="button"
              role="tab"
              aria-selected={tab === "file"}
              variant={tab === "file" ? "default" : "outline"}
              size="sm"
              disabled={isBusy}
              onClick={() => handleTabChange("file")}
              className="cursor-pointer rounded-full px-4"
            >
              <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
              Upload files
            </Button>
            <Button
              type="button"
              role="tab"
              aria-selected={tab === "youtube"}
              variant={tab === "youtube" ? "default" : "outline"}
              size="sm"
              disabled={isBusy}
              onClick={() => handleTabChange("youtube")}
              className="cursor-pointer rounded-full px-4"
            >
              <Link2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              YouTube
            </Button>
          </div>

          {tab === "file" ? (
            <div
              role="button"
              tabIndex={isBusy || isFull ? -1 : 0}
              aria-disabled={isBusy || isFull}
              aria-describedby={error ? errorId : undefined}
              onClick={() => !isBusy && !isFull && fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (!isBusy && !isFull && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                if (!isBusy && !isFull) setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={cn(
                "flex min-h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border px-4 py-8 text-center transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
                isDragging && "border-foreground bg-muted/60",
                (isBusy || isFull) && "pointer-events-none opacity-60",
                !isDragging && !isBusy && !isFull && "hover:bg-muted/40",
              )}
            >
              {isUploading ? (
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground motion-reduce:animate-none" />
              ) : (
                <Upload className="h-5 w-5 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
              )}
              <p className="text-sm text-foreground">
                {isUploading
                  ? "Uploading PDF..."
                  : isFull
                    ? `Limit of ${MAX_SOURCES_PER_NOTEBOOK} sources reached.`
                    : "Drag and drop a PDF to upload, or click to browse."}
              </p>
              <p className="text-xs text-muted-foreground">Supported file type: PDF (max 10 MB)</p>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                disabled={isFull}
                onChange={handleFileChange}
                className="hidden"
                aria-label="Upload PDF source"
              />
            </div>
          ) : (
            <form onSubmit={handleYoutubeSubmit} className="flex items-center gap-2 py-4">
              <Input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                inputMode="url"
                autoComplete="off"
                autoFocus
                maxLength={500}
                readOnly={isBusy}
                disabled={isFull}
                placeholder={isFull ? `Limit of ${MAX_SOURCES_PER_NOTEBOOK} sources reached` : "Paste a YouTube link"}
                aria-label="YouTube link"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? errorId : undefined}
                className="min-w-0 rounded-lg"
              />
              <Button
                type="submit"
                disabled={isBusy || isFull || !url.trim()}
                className="shrink-0 cursor-pointer rounded-lg bg-accent-brand text-accent-brand-foreground hover:bg-accent-brand hover:opacity-90 active:scale-[0.98]"
              >
                {isAddingUrl && <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" />}
                Add
              </Button>
            </form>
          )}

          {error && (
            <p id={errorId} role="alert" className="-mt-2 text-xs text-destructive">
              {error}
            </p>
          )}

          {sources.length > 0 && (
            <div className="space-y-2 border-t border-border pt-3">
              <p className="text-xs font-medium text-muted-foreground">Resources</p>
              <ul className="max-h-[204px] space-y-1.5 overflow-y-auto pr-1">
                {sources.map((source) => {
                  const isPdf = source.source_type === "pdf";
                  const isReady = source.status === "ready";
                  const isFailed = source.status === "failed";
                  const statusLabel =
                    source.status === "pending"
                      ? "Waiting"
                      : source.status === "processing"
                        ? isPdf
                          ? "Reading PDF"
                          : "Reading"
                        : isFailed
                          ? "Failed"
                          : "Ready";

                  return (
                    <li
                      key={source.id}
                      className="flex h-9 items-center gap-2 rounded-lg border border-border bg-muted/30 px-2.5 text-xs"
                    >
                      {isPdf ? (
                        <FileText
                          className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      ) : (
                        <Link2
                          className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      )}
                      {!isPdf && source.url ? (
                        <a
                          href={source.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={source.title}
                          className="min-w-0 flex-1 truncate text-foreground underline-offset-4 hover:underline"
                        >
                          {source.title}
                        </a>
                      ) : (
                        <span title={source.title} className="min-w-0 flex-1 truncate text-foreground">
                          {source.title}
                        </span>
                      )}
                      <span
                        className={cn(
                          "flex shrink-0 items-center gap-1 font-mono text-[11px]",
                          isFailed ? "text-destructive" : "text-muted-foreground",
                        )}
                      >
                        {isReady ? (
                          <CheckCircle2
                            className="h-3.5 w-3.5 text-muted-foreground"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        ) : isFailed ? (
                          <AlertCircle className="h-3.5 w-3.5 text-destructive" strokeWidth={1.75} aria-hidden="true" />
                        ) : (
                          <Loader2
                            className="h-3.5 w-3.5 animate-spin text-muted-foreground motion-reduce:animate-none"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        )}
                        {statusLabel}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <div className="flex items-center gap-3 pt-1">
            <div
              role="progressbar"
              aria-label="Notebook source capacity"
              aria-valuenow={sourceCount}
              aria-valuemin={0}
              aria-valuemax={MAX_SOURCES_PER_NOTEBOOK}
              className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full rounded-full bg-foreground transition-[width] motion-reduce:transition-none"
                style={{ width: `${capacityPct}%` }}
              />
            </div>
            <span className="shrink-0 font-mono text-xs text-muted-foreground">
              {sourceCount} / {MAX_SOURCES_PER_NOTEBOOK}
            </span>
          </div>
        </DialogContent>
      </Dialog>

      {isFull && (
        <p className="text-xs text-muted-foreground">
          This notebook is full. Delete a source to add another (limit {MAX_SOURCES_PER_NOTEBOOK}).
        </p>
      )}
    </div>
  );
}
