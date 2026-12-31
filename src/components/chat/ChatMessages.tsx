"use client";

import type { Citation, NotebookMessage } from "@/types/notebook";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChatMessageItem } from "./ChatMessageItem";

interface ChatMessagesProps {
  messages: NotebookMessage[];
  isTyping: boolean;
  onRegenerate?: (messageId: string) => void;
  onEditAndResend?: (messageId: string, nextContent: string) => void;
  onOpenCitation?: (citation: Citation, claimText?: string) => void;
  /** Shown instead of the greeting when there are no messages. */
  emptyState?: ReactNode;
}

const GREETING_MESSAGES = [
  "What’s on the agenda today?",
  "What are we working on today?",
  "How can I help you today?",
  "Ready when you are. What’s next?",
  "What would you like to explore today?",
];

const BOTTOM_PIN_THRESHOLD_PX = 80;

export function ChatMessages({
  messages,
  isTyping,
  onRegenerate,
  onEditAndResend,
  onOpenCitation,
  emptyState,
}: ChatMessagesProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isPinnedToBottomRef = useRef(true);
  const prevMessageCountRef = useRef(messages.length);
  const [greeting, setGreeting] = useState<string | null>(null);

  useEffect(() => {
    if (messages.length === 0) {
      setGreeting(GREETING_MESSAGES[Math.floor(Math.random() * GREETING_MESSAGES.length)]);
    }
  }, [messages.length]);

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
      <div
        className={
          messages.length === 0
            ? "mx-auto flex min-h-full max-w-3xl items-center justify-center"
            : "mx-auto max-w-3xl space-y-6"
        }
      >
        {messages.map((message, index) => (
          <ChatMessageItem
            key={message.id}
            message={message}
            isTyping={isTyping}
            isLastMessage={index === messages.length - 1}
            onRegenerate={onRegenerate}
            onEditAndResend={onEditAndResend}
            onOpenCitation={onOpenCitation}
          />
        ))}

        {messages.length === 0 && !isTyping && emptyState}

        {messages.length === 0 && !isTyping && !emptyState && greeting && (
          <p className="text-center text-2xl font-normal tracking-tight text-foreground">
            {greeting}
          </p>
        )}

        {isTyping && messages[messages.length - 1]?.role === "user" && (
          <div
            aria-live="polite"
            className="flex items-start gap-3.5 rounded-xl border border-border bg-card p-4"
          >
            <div className="h-7 w-7 shrink-0 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
            <div className="flex-1 space-y-2.5 pt-0.5">
              <div className="h-3 w-24 animate-pulse rounded bg-muted motion-reduce:animate-none" />
              <div className="h-3 w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
              <div className="h-3 w-4/5 animate-pulse rounded bg-muted motion-reduce:animate-none" />
              <span className="sr-only">Generating response</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
