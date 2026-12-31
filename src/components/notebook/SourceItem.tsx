"use client";

import { DeleteConfirmationModal } from "@/components/context/DeleteConfirmationModal";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { canRetrySource } from "@/hooks/useNotebookSources";
import { cn } from "@/lib/utils";
import { getErrorMessage } from "@/redux/errors";
import {
  useDeleteNotebookSourceMutation,
  useRetryNotebookSourceMutation,
} from "@/redux/features/notebook/notebook.api";
import type { NotebookSource } from "@/types/notebook";
import { AlertCircle, FileText, Loader2, RefreshCw, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "react-toastify";

interface SourceItemProps {
  source: NotebookSource;
  isSelected: boolean;
  isLimitReached: boolean;
  onToggle: (id: string) => void;
  onOpenSource?: (source: NotebookSource) => void;
}

function getStatusText(source: NotebookSource) {
  switch (source.status) {
    case "pending":
      return "Waiting";
    case "processing":
      return source.source_type === "pdf" ? "Reading PDF" : "Reading transcript";
    case "failed":
      return source.error_message ?? "This source could not be read.";
    case "ready":
      return "Ready";
  }
}

export function SourceItem({ source, isSelected, isLimitReached, onToggle, onOpenSource }: SourceItemProps) {
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteSource, { isLoading: isDeleting }] = useDeleteNotebookSourceMutation();
  const [retrySource, { isLoading: isRetrying }] = useRetryNotebookSourceMutation();

  const sourceArg = { notebookId: source.notebook_id, sourceId: source.id };
  const isReady = source.status === "ready";
  const isFailed = source.status === "failed";

  const handleRetry = async () => {
    try {
      await retrySource(sourceArg).unwrap();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to retry source. Please try again."));
    }
  };

  const handleDeleteClose = () => {
    setDeleteError(null);
    setIsDeleteOpen(false);
  };

  const handleDeleteConfirm = async () => {
    setDeleteError(null);
    try {
      await deleteSource(sourceArg).unwrap();
      setIsDeleteOpen(false);
    } catch (err) {
      setDeleteError(getErrorMessage(err, "Failed to delete source. Please try again."));
    }
  };

  return (
    <li className="flex items-start gap-2.5 py-3">
      <span className="flex h-5 w-4 shrink-0 items-center justify-center">
        {isReady && (
          <Checkbox
            checked={isSelected}
            onCheckedChange={() => onToggle(source.id)}
            disabled={!isSelected && isLimitReached}
            aria-label={`Use ${source.title}`}
            className="cursor-pointer data-[state=checked]:border-accent-brand data-[state=checked]:bg-accent-brand data-[state=checked]:text-accent-brand-foreground dark:data-[state=checked]:bg-accent-brand"
          />
        )}
        {isFailed && <AlertCircle className="h-4 w-4 text-destructive" strokeWidth={1.75} aria-hidden="true" />}
        {!isReady && !isFailed && (
          <Loader2
            className="h-4 w-4 animate-spin text-muted-foreground motion-reduce:animate-none"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        )}
      </span>

      <div className="min-w-0 flex-1 space-y-1">
        {source.source_type === "youtube" && source.url ? (
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            title={source.title}
            className="block truncate rounded-sm text-sm leading-5 text-foreground underline-offset-4 hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            {source.title}
          </a>
        ) : (
          <button
            type="button"
            title={source.title}
            onClick={() => onOpenSource?.(source)}
            className="flex w-full min-w-0 cursor-pointer items-center gap-1.5 rounded-sm text-left text-sm leading-5 text-foreground underline-offset-4 hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
            <span className="min-w-0 truncate">{source.title}</span>
          </button>
        )}
        <p
          aria-live="polite"
          aria-atomic="true"
          className={cn(
            "font-mono text-[11px] leading-4 break-words",
            isFailed ? "text-destructive" : "text-muted-foreground"
          )}
        >
          <span className="sr-only">{source.title}: </span>
          {getStatusText(source)}
        </p>
        {canRetrySource(source) && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRetry}
            disabled={isRetrying}
            aria-label={`Retry ${source.title}`}
            className="mt-1 h-7 cursor-pointer rounded-lg text-xs"
          >
            <RefreshCw
              className={cn("size-3", isRetrying && "animate-spin motion-reduce:animate-none")}
              strokeWidth={1.75}
            />
            Retry
          </Button>
        )}
      </div>

      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => setIsDeleteOpen(true)}
        aria-label={`Delete ${source.title}`}
        title="Delete source"
        className="-mt-1 h-7 w-7 shrink-0 cursor-pointer rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
      >
        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
      </Button>

      <DeleteConfirmationModal
        isOpen={isDeleteOpen}
        onClose={handleDeleteClose}
        onConfirm={handleDeleteConfirm}
        heading="Delete Source"
        title={source.title}
        isLoading={isDeleting}
        error={deleteError}
      />
    </li>
  );
}
