"use client";

import { Button } from "@/components/ui/button";
import type { useNotebookSources } from "@/hooks/useNotebookSources";
import { MAX_SOURCES_PER_NOTEBOOK, MAX_SOURCES_PER_QUESTION } from "@/lib/notebookPayload";
import { getErrorMessage } from "@/redux/errors";
import type { NotebookSource } from "@/types/notebook";
import { RefreshCw } from "lucide-react";
import { AddSourceForm } from "./AddSourceForm";
import { SourceItem } from "./SourceItem";

interface SourcesPanelProps {
  notebookId: string;
  sources: ReturnType<typeof useNotebookSources>;
  selectedIds: string[];
  onToggle: (id: string) => void;
  onOpenSource?: (source: NotebookSource) => void;
}

export function SourcesPanel({ notebookId, sources, selectedIds, onToggle, onOpenSource }: SourcesPanelProps) {
  const { data: videos, isError, error, refetch } = sources;
  const isLimitReached = selectedIds.length >= MAX_SOURCES_PER_QUESTION;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 space-y-3 border-b border-border p-4">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-medium text-foreground">Sources</h2>
          {videos && (
            <span className="font-mono text-xs text-muted-foreground">
              {videos.length}/{MAX_SOURCES_PER_NOTEBOOK}
            </span>
          )}
        </div>
        <AddSourceForm
          notebookId={notebookId}
          sources={videos ?? []}
          sourceCount={videos?.length ?? 0}
          isFull={(videos?.length ?? 0) >= MAX_SOURCES_PER_NOTEBOOK}
        />
        {isLimitReached && (
          <p className="text-xs text-muted-foreground">
            Up to {MAX_SOURCES_PER_QUESTION} sources per question
          </p>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4">
        {!videos && !isError && (
          <div className="space-y-3 py-4" aria-busy="true">
            {[0, 1, 2].map((item) => (
              <div key={item} className="h-10 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
            ))}
          </div>
        )}

        {!videos && isError && (
          <div className="flex flex-col items-start gap-3 py-4">
            <p className="text-sm text-destructive">{getErrorMessage(error, "Failed to load sources.")}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              className="cursor-pointer rounded-lg"
            >
              <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
              Retry
            </Button>
          </div>
        )}

        {videos?.length === 0 && (
          <p className="py-4 text-sm text-muted-foreground">
            No sources yet. Upload a PDF or paste a YouTube link.
          </p>
        )}

        {videos && videos.length > 0 && (
          <ul className="divide-y divide-border">
            {videos.map((source) => (
              <SourceItem
                key={source.id}
                source={source}
                isSelected={selectedIds.includes(source.id)}
                isLimitReached={isLimitReached}
                onToggle={onToggle}
                onOpenSource={onOpenSource}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
