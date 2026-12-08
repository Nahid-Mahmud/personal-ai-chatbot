"use client";

import { Message } from "@/types/chat";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useRef } from "react";
import { ChatMessageItem } from "./ChatMessageItem";

interface ChatMessagesProps {
  messages: Message[];
  isTyping: boolean;
  onSelectPrompt?: (prompt: string) => void;
  onRegenerate?: (messageId: string) => void;
  onEditAndResend?: (messageId: string, nextContent: string) => void;
}

const STARTER_PROMPTS = [
  "Review this React hook for stale closures and unnecessary re-renders.",
  "Draft a concise JSON error contract for a REST API endpoint.",
  "Compare tradeoffs between local Ollama weights and hosted OpenRouter models.",
];

const BOTTOM_PIN_THRESHOLD_PX = 80;

export function ChatMessages({
  messages,
  isTyping,
  onSelectPrompt,
  onRegenerate,
  onEditAndResend,
}: ChatMessagesProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isPinnedToBottomRef = useRef(true);
  const prevMessageCountRef = useRef(messages.length);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    isPinnedToBottomRef.current =
      el.scrollHeight - el.scrollTop - el.clientHeight <= BOTTOM_PIN_THRESHOLD_PX;
  };

  useEffect(() => {
    const prevCount = prevMessageCountRef.current;
    prevMessageCountRef.current = messages.length;

    const lastMessage = messages[messages.length - 1];
    const isNewUserMessage = messages.length > prevCount && lastMessage?.role === "user";
    if (isNewUserMessage) {
      isPinnedToBottomRef.current = true;
    }

    if (!isPinnedToBottomRef.current) return;

    const el = scrollContainerRef.current;
    if (!el) return;

    const rafId = window.requestAnimationFrame(() => {
      el.scrollTop = el.scrollHeight;
    });

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [messages, isTyping]);

  return (
    <div
      ref={scrollContainerRef}
      onScroll={handleScroll}
      className="min-h-0 flex-1 overflow-y-auto px-4 py-6 md:px-6"
    >
      <div className="mx-auto max-w-3xl space-y-6">
        {messages.map((message, index) => (
          <ChatMessageItem
            key={message.id}
            message={message}
            isTyping={isTyping}
            isLastMessage={index === messages.length - 1}
            onRegenerate={onRegenerate}
            onEditAndResend={onEditAndResend}
          />
        ))}

        {messages.length <= 1 && !isTyping && onSelectPrompt && (
          <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <p className="text-xs font-medium text-muted-foreground">Starter prompts</p>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onSelectPrompt(prompt)}
                  className="group flex cursor-pointer flex-col justify-between gap-2 rounded-lg border border-border bg-background p-3 text-left text-xs leading-relaxed text-foreground transition-colors hover:border-accent-brand/60 hover:bg-accent/50 active:scale-[0.99]"
                >
                  <span>{prompt}</span>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground group-hover:text-accent-brand">
                    Send
                    <ArrowUpRight className="h-3 w-3" strokeWidth={1.75} />
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {isTyping && messages[messages.length - 1]?.role === "user" && (
          <div
            aria-live="polite"
            className="flex items-start gap-3.5 rounded-xl border border-border bg-card p-4"
          >
            <div className="h-7 w-7 shrink-0 animate-pulse rounded-lg bg-muted" />
            <div className="flex-1 space-y-2.5 pt-0.5">
              <div className="h-3 w-24 animate-pulse rounded bg-muted" />
              <div className="h-3 w-full animate-pulse rounded bg-muted" />
              <div className="h-3 w-4/5 animate-pulse rounded bg-muted" />
              <span className="sr-only">Generating response</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
