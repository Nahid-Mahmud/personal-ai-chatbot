"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MAX_SOURCES_PER_NOTEBOOK } from "@/lib/notebookPayload";
import { getErrorMessage } from "@/redux/errors";
import { useAddNotebookSourceMutation } from "@/redux/features/notebook/notebook.api";
import { Loader2, Plus } from "lucide-react";
import { useId, useState, type FormEvent } from "react";

interface AddSourceFormProps {
  notebookId: string;
  isFull: boolean;
}

export function AddSourceForm({ notebookId, isFull }: AddSourceFormProps) {
  const messageId = useId();
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [addSource, { isLoading }] = useAddNotebookSourceMutation();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedUrl = url.trim();
    if (!trimmedUrl || isLoading) return;

    setError(null);
    try {
      await addSource({ notebookId, url: trimmedUrl }).unwrap();
      setUrl("");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to add video. Please try again."));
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
          readOnly={isLoading}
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
          disabled={isFull || isLoading || !url.trim()}
          aria-label="Add video"
          title="Add video"
          className="cursor-pointer rounded-lg bg-accent-brand text-accent-brand-foreground hover:bg-accent-brand hover:opacity-90 active:scale-[0.98]"
        >
          {isLoading ? <Loader2 className="animate-spin motion-reduce:animate-none" /> : <Plus />}
        </Button>
      </div>
      {error ? (
        <p id={messageId} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : (
        isFull && (
          <p id={messageId} className="text-xs text-muted-foreground">
            This notebook is full. Delete a video to add another (limit {MAX_SOURCES_PER_NOTEBOOK}).
          </p>
        )
      )}
    </form>
  );
}
