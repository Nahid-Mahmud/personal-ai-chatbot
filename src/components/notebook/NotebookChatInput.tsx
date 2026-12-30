"use client";

import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { toggleReasoning } from "@/redux/features/chatModelSlice";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import type { NotebookSource } from "@/types/notebook";
import { ArrowUp, Brain, Square, TriangleAlert } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";

const MAX_INPUT_HEIGHT_PX = 144;

interface NotebookChatInputProps {
  sources?: NotebookSource[];
  selectedCount: number;
  isTyping: boolean;
  onAsk: (question: string) => void;
  onStop: () => void;
}

function getPlaceholder(sources: NotebookSource[] | undefined, selectedCount: number) {
  if (selectedCount > 0) return `Ask about ${selectedCount} ${selectedCount === 1 ? "video" : "videos"}…`;
  if (!sources) return "Loading videos…";
  if (sources.length === 0) return "Add a video to start asking";
  if (sources.some((source) => source.status === "ready")) return "Select at least one video to ask";
  if (sources.every((source) => source.status === "failed")) return "No video could be read. Retry or add another";
  return "You can ask once a video is ready";
}

export function NotebookChatInput({
  sources,
  selectedCount,
  isTyping,
  onAsk,
  onStop,
}: NotebookChatInputProps) {
  const dispatch = useAppDispatch();
  const reasoningEnabled = useAppSelector((state) => state.model?.reasoningEnabled ?? false);
  const [question, setQuestion] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const canAsk = selectedCount > 0;
  const canSend = canAsk && !isTyping && question.trim().length > 0;
  const placeholder = getPlaceholder(sources, selectedCount);
  const showWarning = Boolean(sources) && !canAsk && !isTyping && question.trim().length > 0;

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, MAX_INPUT_HEIGHT_PX)}px`;
  }, [question]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!canSend) return;
    onAsk(question);
    setQuestion("");
    textareaRef.current?.focus({ preventScroll: true });
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== "Enter" || e.shiftKey) return;
    // Enter also confirms text from an input method editor. Safari reports that only as keyCode 229.
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    handleSubmit(e);
  };

  return (
    <div className="shrink-0 border-t border-border bg-background px-4 py-3 sm:px-6">
      <form onSubmit={handleSubmit} className="mx-auto max-w-3xl">
        <div className="rounded-2xl border border-border bg-card px-3.5 pt-3 pb-2.5 shadow-xs transition-colors focus-within:ring-2 focus-within:ring-ring/40">
          <Textarea
            ref={textareaRef}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            aria-label="Question"
            rows={1}
            className="max-h-36 min-h-10 resize-none border-0 bg-transparent px-1 py-1 text-sm shadow-none focus-visible:ring-0 dark:bg-transparent"
          />
          <div className="mt-2 flex items-center justify-end gap-2">
            <p
              role="status"
              className="mr-auto flex min-w-0 items-center gap-1.5 px-1 text-xs font-medium text-amber-700 dark:text-amber-400"
            >
              {showWarning && (
                <>
                  <TriangleAlert className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  {placeholder}
                </>
              )}
            </p>
            <button
              type="button"
              onClick={() => dispatch(toggleReasoning())}
              disabled={isTyping}
              aria-pressed={reasoningEnabled}
              aria-label="Reasoning"
              title={reasoningEnabled ? "Turn reasoning off" : "Turn reasoning on"}
              className={cn(
                "inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40",
                reasoningEnabled
                  ? "border-accent-brand/40 bg-accent-brand/10 text-accent-brand hover:bg-accent-brand/15"
                  : "border-transparent text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              <Brain className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span className="hidden sm:inline">Reasoning</span>
            </button>
            {isTyping ? (
              <button
                type="button"
                onClick={onStop}
                aria-label="Stop answering"
                title="Stop answering"
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-destructive text-white transition-transform hover:opacity-90 active:scale-[0.98]"
              >
                <Square className="h-3.5 w-3.5 fill-current" strokeWidth={2} />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!canSend}
                aria-label="Send question"
                title="Send question"
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-accent-brand text-accent-brand-foreground transition-transform hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ArrowUp className="h-4 w-4" strokeWidth={2} />
              </button>
            )}
          </div>
        </div>
        <p className="mt-1.5 text-center text-[11px] text-muted-foreground">
          Enter to send, Shift+Enter for new line
        </p>
      </form>
    </div>
  );
}
