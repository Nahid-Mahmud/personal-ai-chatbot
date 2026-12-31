"use client";

import { AddContextModal } from "@/components/context/AddContextModal";
import ContextCard from "@/components/context/ContextCard";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/redux/errors";
import { useGetContextsQuery } from "@/redux/features/context/context.api";
import { Plus, RefreshCw } from "lucide-react";
import { useState } from "react";

function Contexts() {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const { data: contexts = [], isLoading, isError, error, refetch } = useGetContextsQuery();

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 md:py-8">
        <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">Contexts</h1>
              {!isLoading && !isError && (
                <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
                  {contexts.length}
                </span>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              System instructions prepended when chatting with any model.
            </p>
          </div>

          <Button
            type="button"
            onClick={() => setIsAddOpen(true)}
            className="h-9 shrink-0 cursor-pointer rounded-lg bg-accent-brand px-4 text-sm font-medium text-accent-brand-foreground hover:opacity-90 active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" strokeWidth={2} />
            New Context
          </Button>
        </div>

        {isLoading && (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="h-48 animate-pulse rounded-xl border border-border bg-card/60 p-5 motion-reduce:animate-none"
              />
            ))}
          </div>
        )}

        {isError && (
          <div className="mt-6 flex flex-col items-center justify-center gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center">
            <p className="text-sm font-medium text-destructive">
              {getErrorMessage(error, "Failed to load contexts.")}
            </p>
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

        {!isLoading && !isError && contexts.length > 0 && (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {contexts.map((context) => (
              <ContextCard
                key={context.id}
                id={context.id}
                title={context.title}
                content={context.content}
              />
            ))}
          </div>
        )}

        {!isLoading && !isError && contexts.length === 0 && (
          <div className="mt-6 rounded-xl border border-dashed border-border bg-card/50 p-6 text-center">
            <p className="text-sm font-medium text-foreground">No contexts yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Create a custom system prompt to tailor responses for your stack or writing style.
            </p>
          </div>
        )}
      </div>

      <AddContextModal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} />
    </div>
  );
}

export default Contexts;
