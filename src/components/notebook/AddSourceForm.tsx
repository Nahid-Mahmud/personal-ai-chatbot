"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MAX_SOURCES_PER_NOTEBOOK } from "@/lib/notebookPayload";
import { isPdfFile } from "@/lib/pdfUtils";
import { getErrorMessage } from "@/redux/errors";
import {
  useAddNotebookSourceMutation,
  useUploadNotebookSourceMutation,
} from "@/redux/features/notebook/notebook.api";
import { Loader2, Plus, Upload } from "lucide-react";
import { useId, useRef, useState, type ChangeEvent, type FormEvent } from "react";

const MAX_NOTEBOOK_PDF_BYTES = 10 * 1024 * 1024;

interface AddSourceFormProps {
  notebookId: string;
  isFull: boolean;
}

export function AddSourceForm({ notebookId, isFull }: AddSourceFormProps) {
  const messageId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [addSource, { isLoading: isAddingUrl }] = useAddNotebookSourceMutation();
  const [uploadSource, { isLoading: isUploading }] = useUploadNotebookSourceMutation();
  const isBusy = isAddingUrl || isUploading;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedUrl = url.trim();
    if (!trimmedUrl || isBusy) return;

    setError(null);
    try {
      await addSource({ notebookId, url: trimmedUrl }).unwrap();
      setUrl("");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to add source. Please try again."));
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || isBusy) return;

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

  return (
    <form onSubmit={handleSubmit} className="space-y-1.5">
      <div className="flex items-center gap-2">
        <Input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          inputMode="url"
          autoComplete="off"
          maxLength={500}
          readOnly={isBusy}
          disabled={isFull}
          placeholder="Paste a YouTube link"
          aria-label="YouTube link"
          aria-invalid={Boolean(error)}
          aria-describedby={error || isFull ? messageId : undefined}
          className="min-w-0 rounded-lg"
        />
        <Button
          type="submit"
          size="icon"
          disabled={isFull || isBusy || !url.trim()}
          aria-label="Add YouTube source"
          title="Add YouTube source"
          className="cursor-pointer rounded-lg bg-accent-brand text-accent-brand-foreground hover:bg-accent-brand hover:opacity-90 active:scale-[0.98]"
        >
          {isAddingUrl ? <Loader2 className="animate-spin motion-reduce:animate-none" /> : <Plus />}
        </Button>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        onChange={handleFileChange}
        className="hidden"
        aria-label="Upload PDF source"
      />
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={isFull || isBusy}
        onClick={() => fileInputRef.current?.click()}
        className="w-full cursor-pointer rounded-lg"
      >
        {isUploading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" />
        ) : (
          <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
        )}
        Upload PDF
      </Button>
      {error ? (
        <p id={messageId} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : (
        isFull && (
          <p id={messageId} className="text-xs text-muted-foreground">
            This notebook is full. Delete a source to add another (limit {MAX_SOURCES_PER_NOTEBOOK}).
          </p>
        )
      )}
    </form>
  );
}
