/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { CitationList } from "@/components/notebook/CitationList";
import { CitationTooltip } from "@/components/notebook/CitationTooltip";
import { extractClaimContext } from "@/lib/pdfCitationMatch";
import { getCitedSources, remarkCitations } from "@/lib/remarkCitations";
import { cn } from "@/lib/utils";
import type { Citation, NotebookMessage } from "@/types/notebook";
import {
  AlertCircle,
  Brain,
  Check,
  ChevronDown,
  Copy,
  ListChecks,
  Pencil,
  RotateCcw,
  Terminal,
  User,
} from "lucide-react";
import { memo, useEffect, useId, useMemo, useRef, useState } from "react";
import Markdown, { Components, Options } from "react-markdown";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { atomDark } from "react-syntax-highlighter/dist/cjs/styles/prism";
import { toast } from "react-toastify";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { DataCodeBlock } from "./DataCodeBlock";
import { HtmlPreviewBlock } from "./HtmlPreviewBlock";
import { MessageImageGrid } from "./MessageImageGrid";
import { MessagePdfCard } from "./MessagePdfCard";
import { MermaidDiagram } from "./MermaidDiagram";

interface ChatMessageItemProps {
  message: NotebookMessage;
  isTyping?: boolean;
  isLastMessage?: boolean;
  onRegenerate?: (messageId: string) => void;
  onEditAndResend?: (messageId: string, nextContent: string) => void;
  onOpenCitation?: (citation: Citation, claimText?: string) => void;
}

type ReasoningKind = "think" | "plan";

interface ReasoningBlock {
  kind: ReasoningKind;
  content: string;
  isStreaming: boolean;
  durationMs?: number;
}

const FENCE_REASONING_CLOSED_REGEX = /^\s*(?:\.{3}|…)`{2,}([\s\S]*?)⟹/;
const FENCE_REASONING_OPEN_REGEX = /^\s*(?:\.{3}|…)`{2,}([\s\S]*)$/;
const CLOSED_REASONING_TAG_REGEX =
  /<\s*(think|thinking|thought|reasoning|plan|\.{3}|…)\s*>([\s\S]*?)<\s*\/\s*\1\s*>/gi;
const OPEN_REASONING_TAG_REGEX =
  /<\s*(think|thinking|thought|reasoning|plan|\.{3}|…)\s*>([\s\S]*)$/i;

function parseAssistantContent(raw: string): {
  reasoningBlocks: ReasoningBlock[];
  answer: string;
} {
  const reasoningBlocks: ReasoningBlock[] = [];
  let stripped = raw;

  const fenceClosedMatch = stripped.match(FENCE_REASONING_CLOSED_REGEX);
  if (fenceClosedMatch) {
    const trimmed = fenceClosedMatch[1].trim();
    if (trimmed) {
      reasoningBlocks.push({
        kind: "think",
        content: trimmed,
        isStreaming: false,
      });
    }
    stripped = stripped.slice(fenceClosedMatch[0].length);
  } else {
    const fenceOpenMatch = stripped.match(FENCE_REASONING_OPEN_REGEX);
    if (fenceOpenMatch) {
      const trimmed = fenceOpenMatch[1].trim();
      if (trimmed) {
        reasoningBlocks.push({
          kind: "think",
          content: trimmed,
          isStreaming: true,
        });
      }
      stripped = "";
    }
  }

  stripped = stripped.replace(CLOSED_REASONING_TAG_REGEX, (_, tag: string, inner: string) => {
    const trimmed = inner.trim();
    if (trimmed) {
      reasoningBlocks.push({
        kind: tag.toLowerCase() === "plan" ? "plan" : "think",
        content: trimmed,
        isStreaming: false,
      });
    }
    return "";
  });

  const openMatch = stripped.match(OPEN_REASONING_TAG_REGEX);
  if (openMatch) {
    const trimmed = openMatch[2].trim();
    if (trimmed) {
      reasoningBlocks.push({
        kind: openMatch[1].toLowerCase() === "plan" ? "plan" : "think",
        content: trimmed,
        isStreaming: true,
      });
    }
    stripped = stripped.slice(0, openMatch.index ?? 0);
  }

  const answer = stripped.replace(/<\s*\/?\s*answer\s*>/gi, "").trim();
  return { reasoningBlocks, answer };
}

function ReasoningAccordion({ block }: { block: ReasoningBlock }) {
  const contentId = useId();
  const bodyRef = useRef<HTMLDivElement>(null);
  const isPinnedToBottomRef = useRef(true);
  const hasUserToggledRef = useRef(false);
  const prevStreamingRef = useRef(block.isStreaming);
  const streamStartRef = useRef<number | null>(block.isStreaming ? Date.now() : null);

  const [isOpen, setIsOpen] = useState(block.isStreaming);
  const [elapsedSeconds, setElapsedSeconds] = useState(1);

  useEffect(() => {
    if (prevStreamingRef.current !== block.isStreaming) {
      prevStreamingRef.current = block.isStreaming;
      if (!hasUserToggledRef.current) {
        setIsOpen(block.isStreaming);
      }
    }
  }, [block.isStreaming]);

  useEffect(() => {
    if (!block.isStreaming) {
      streamStartRef.current = null;
      return;
    }

    streamStartRef.current ??= Date.now();
    const updateElapsed = () => {
      if (streamStartRef.current === null) return;
      setElapsedSeconds(Math.max(1, Math.floor((Date.now() - streamStartRef.current) / 1000)));
    };

    updateElapsed();
    const intervalId = window.setInterval(updateElapsed, 1000);
    return () => window.clearInterval(intervalId);
  }, [block.isStreaming]);

  useEffect(() => {
    if (!block.isStreaming || !isOpen || !isPinnedToBottomRef.current) return;
    const el = bodyRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [block.content, block.isStreaming, isOpen]);

  const handleBodyScroll = () => {
    const el = bodyRef.current;
    if (!el) return;
    isPinnedToBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight <= 24;
  };

  const handleToggle = () => {
    hasUserToggledRef.current = true;
    setIsOpen((prev) => {
      const next = !prev;
      if (next && block.isStreaming) {
        isPinnedToBottomRef.current = true;
      }
      return next;
    });
  };

  const Icon = block.kind === "plan" ? ListChecks : Brain;
  const completedThinkLabel =
    block.durationMs !== undefined
      ? `Thought for ${Math.max(1, Math.round(block.durationMs / 1000))}s`
      : "Thought process";
  const label = block.isStreaming
    ? block.kind === "plan"
      ? `Planning... ${elapsedSeconds}s`
      : `Thinking... ${elapsedSeconds}s`
    : block.kind === "plan"
      ? "Plan"
      : completedThinkLabel;

  return (
    <div className="py-0.5">
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={isOpen}
        aria-controls={contentId}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-md py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <Icon
          className={cn(
            "h-3.5 w-3.5 text-accent-brand",
            block.isStreaming && "animate-pulse motion-reduce:animate-none"
          )}
          strokeWidth={1.75}
        />
        <span className={cn(block.isStreaming && "animate-pulse motion-reduce:animate-none")}>
          {label}
        </span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 transition-transform duration-200",
            isOpen && "rotate-180"
          )}
          strokeWidth={1.75}
        />
      </button>
      {isOpen && (
        <div
          id={contentId}
          ref={bodyRef}
          onScroll={handleBodyScroll}
          className={cn(
            "mt-1.5 ml-1.5 border-l-2 border-border pl-3 text-xs leading-relaxed text-muted-foreground",
            block.isStreaming && "max-h-48 overflow-y-auto pr-2"
          )}
        >
          <div className="prose prose-neutral dark:prose-invert max-w-none text-xs leading-relaxed text-muted-foreground [&_ol]:my-1.5 [&_p]:my-1.5 [&_pre]:my-2 [&_ul]:my-1.5">
            <Markdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
              {block.content}
            </Markdown>
          </div>
        </div>
      )}
    </div>
  );
}

function formatMessageTime(timestamp?: number | string): string {
  if (timestamp === undefined || timestamp === null || timestamp === "") return "";
  const parsed = new Date(timestamp);
  if (Number.isNaN(parsed.getTime())) return String(timestamp);
  return parsed.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function MarkdownCodeBlock({
  language,
  content,
  rest,
}: {
  language: string;
  content: string;
  rest: Record<string, any>;
}) {
  const [copiedCode, setCopiedCode] = useState(false);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedCode(true);
      toast.success("Code copied to clipboard!", {
        position: "top-right",
        autoClose: 2000,
        hideProgressBar: true,
        closeOnClick: true,
        pauseOnHover: false,
      });
      setTimeout(() => setCopiedCode(false), 2000);
    } catch (err) {
      console.error("Failed to copy code: ", err);
    }
  };

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-border bg-zinc-950">
      <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs text-zinc-300">
        <span className="font-mono lowercase">{language}</span>
        <button
          type="button"
          onClick={handleCopyCode}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-0.5 text-xs text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white"
          aria-label={`Copy ${language} code`}
        >
          {copiedCode ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" strokeWidth={2} />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <SyntaxHighlighter
        {...rest}
        style={atomDark}
        language={language}
        PreTag="div"
        customStyle={{
          margin: 0,
          borderRadius: 0,
          background: "transparent",
          maxWidth: "100%",
          overflowX: "auto",
          fontSize: "0.8125rem",
        }}
      >
        {content}
      </SyntaxHighlighter>
    </div>
  );
}

const REMARK_PLUGINS: Options["remarkPlugins"] = [remarkGfm, remarkMath];

const MARKDOWN_COMPONENTS: Components = {
  code(props) {
    const { children, className, ...rest } = props;
    const match = /language-(\w+)/.exec(className || "");
    const content = String(children).replace(/\n$/, "");

    if (match) {
      const lang = match[1].toLowerCase();
      if (lang === "mermaid") {
        return <MermaidDiagram content={content} />;
      }
      if (lang === "html" || lang === "svg") {
        return <HtmlPreviewBlock language={lang} content={content} />;
      }
      if (lang === "csv" || lang === "json" || lang === "diff") {
        return <DataCodeBlock language={lang} content={content} />;
      }
      return <MarkdownCodeBlock language={match[1]} content={content} rest={rest} />;
    }

    return (
      <code
        {...rest}
        className={cn(
          className,
          "rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-foreground break-words"
        )}
      >
        {content}
      </code>
    );
  },
  p: ({ children, ...props }) => (
    <p {...props} className="my-2 break-words whitespace-pre-wrap leading-relaxed" style={{ overflowWrap: "anywhere" }}>
      {children}
    </p>
  ),
  pre: ({ children, ...props }) => (
    <pre {...props} className="overflow-x-auto max-w-full">
      {children}
    </pre>
  ),
  hr: ({ ...props }) => <hr {...props} className="my-5 border-t border-border" />,
  ul: ({ children, ...props }) => (
    <ul {...props} className="my-3 list-disc space-y-1 pl-5">
      {children}
    </ul>
  ),
  ol: ({ children, ...props }) => (
    <ol {...props} className="my-3 list-decimal space-y-1 pl-5">
      {children}
    </ol>
  ),
  li: ({ children, ...props }) => (
    <li {...props} className="pl-1">
      {children}
    </li>
  ),
  strong: ({ children, ...props }) => (
    <strong {...props} className="font-semibold text-foreground">
      {children}
    </strong>
  ),
  em: ({ children, ...props }) => (
    <em {...props} className="italic">
      {children}
    </em>
  ),
  blockquote: ({ children, ...props }) => (
    <blockquote
      {...props}
      className="my-3 border-l-2 border-accent-brand pl-4 italic text-muted-foreground"
    >
      {children}
    </blockquote>
  ),
  h1: ({ children, ...props }) => (
    <h1 {...props} className="my-3 text-xl font-semibold">
      {children}
    </h1>
  ),
  h2: ({ children, ...props }) => (
    <h2 {...props} className="my-3 text-lg font-semibold">
      {children}
    </h2>
  ),
  h3: ({ children, ...props }) => (
    <h3 {...props} className="my-2.5 text-base font-semibold">
      {children}
    </h3>
  ),
  h4: ({ children, ...props }) => (
    <h4 {...props} className="my-2 text-sm font-semibold">
      {children}
    </h4>
  ),
  table: ({ children, ...props }) => (
    <div className="my-4 overflow-x-auto rounded-lg border border-border">
      <table {...props} className="min-w-full divide-y divide-border text-sm">
        {children}
      </table>
    </div>
  ),
  thead: ({ children, ...props }) => (
    <thead {...props} className="bg-muted/70">
      {children}
    </thead>
  ),
  tbody: ({ children, ...props }) => (
    <tbody {...props} className="divide-y divide-border">
      {children}
    </tbody>
  ),
  tr: ({ children, ...props }) => (
    <tr {...props} className="hover:bg-muted/40">
      {children}
    </tr>
  ),
  th: ({ children, ...props }) => (
    <th {...props} className="px-3 py-2 text-left text-xs font-medium text-muted-foreground">
      {children}
    </th>
  ),
  td: ({ children, ...props }) => (
    <td {...props} className="px-3 py-2 text-sm">
      {children}
    </td>
  ),
};

export const ChatMessageItem = memo(function ChatMessageItem({
  message,
  isTyping = false,
  isLastMessage = false,
  onRegenerate,
  onEditAndResend,
  onOpenCitation,
}: ChatMessageItemProps) {
  const isUser = message.role === "user";
  const isStreamingMessage = !isUser && isTyping && isLastMessage;
  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editDraft, setEditDraft] = useState(message.content);
  const { citations } = message;
  const remarkPlugins = useMemo<Options["remarkPlugins"]>(
    () =>
      citations?.length
        ? [remarkGfm, remarkMath, [remarkCitations, citations]]
        : REMARK_PLUGINS,
    [citations]
  );
  const parsedContent = isUser
    ? { reasoningBlocks: [], answer: message.content }
    : parseAssistantContent(message.content);

  const reasoningBlocks: ReasoningBlock[] = [];
  if (!isUser && message.reasoning?.trim()) {
    reasoningBlocks.push({
      kind: "think",
      content: message.reasoning.trim(),
      isStreaming: Boolean(message.isReasoningStreaming && isStreamingMessage),
      durationMs: message.reasoningDurationMs,
    });
  }
  for (const block of parsedContent.reasoningBlocks) {
    reasoningBlocks.push({
      ...block,
      isStreaming: block.isStreaming && isStreamingMessage,
    });
  }

  const answer = parsedContent.answer;
  const hasAnswer = answer.length > 0;
  const citedSources = citations && !isStreamingMessage ? getCitedSources(answer, citations) : [];
  const hasStreamingReasoning = reasoningBlocks.some((block) => block.isStreaming);
  const markdownComponents = useMemo<Components>(() => {
    if (!citations?.length) return MARKDOWN_COMPONENTS;
    return {
      ...MARKDOWN_COMPONENTS,
      a({ href, children, className, ...props }) {
        const pdfMatch = href?.match(/^#pdf-citation-(\d+)$/);
        if (pdfMatch && onOpenCitation) {
          const citation = citations.find(({ number }) => number === Number(pdfMatch[1]));
          if (citation) {
            return (
              <CitationTooltip citation={citation}>
                <button
                  type="button"
                  onClick={(event) => onOpenCitation(citation, extractClaimContext(event.currentTarget))}
                  aria-label={props["aria-label"]}
                  className={cn("cursor-pointer", className)}
                >
                  {children}
                </button>
              </CitationTooltip>
            );
          }
        }
        const sourceMatch = props["aria-label"]?.match(/^Source (\d+):/);
        if (sourceMatch) {
          const citation = citations.find(({ number }) => number === Number(sourceMatch[1]));
          if (citation) {
            return (
              <CitationTooltip citation={citation}>
                <a href={href} className={className} {...props}>
                  {children}
                </a>
              </CitationTooltip>
            );
          }
        }
        return (
          <a href={href} className={className} {...props}>
            {children}
          </a>
        );
      },
    };
  }, [citations, onOpenCitation]);

  useEffect(() => {
    if (!isEditing) {
      setEditDraft(message.content);
    }
  }, [isEditing, message.content]);

  const handleCopy = async () => {
    if (isUser) return;
    try {
      await navigator.clipboard.writeText(answer);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy message: ", err);
    }
  };

  const formattedTime = formatMessageTime(message.timestamp);

  const handleSaveEdit = () => {
    const trimmed = editDraft.trim();
    if (!trimmed || !onEditAndResend) return;
    setIsEditing(false);
    onEditAndResend(message.id, trimmed);
  };

  if (isUser) {
    return (
      <div className="group flex items-start justify-end gap-3">
        <div className={cn("max-w-[85%] space-y-1.5 sm:max-w-[75%]", isEditing && "w-full sm:w-[75%]")}>
          <div className="flex items-center justify-end gap-2 text-xs text-muted-foreground">
            {onEditAndResend && !isTyping && !isEditing && (
              <button
                type="button"
                onClick={() => {
                  setEditDraft(message.content);
                  setIsEditing(true);
                }}
                aria-label="Edit message"
                title="Edit message"
                className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
              >
                <Pencil className="h-3 w-3" strokeWidth={1.75} />
                <span>Edit</span>
              </button>
            )}
            {formattedTime && <span>{formattedTime}</span>}
            <span className="font-medium text-foreground">You</span>
          </div>
          <div className="space-y-2.5 rounded-xl border border-border bg-muted px-4 py-3 text-sm leading-relaxed text-foreground">
            {message.pdfs && message.pdfs.length > 0 && (
              <MessagePdfCard pdfs={message.pdfs} />
            )}
            {message.images && message.images.length > 0 && (
              <MessageImageGrid images={message.images} />
            )}
            {isEditing ? (
              <div className="space-y-2">
                <textarea
                  value={editDraft}
                  onChange={(e) => setEditDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                      e.preventDefault();
                      handleSaveEdit();
                    } else if (e.key === "Escape") {
                      e.preventDefault();
                      setIsEditing(false);
                      setEditDraft(message.content);
                    }
                  }}
                  rows={3}
                  aria-label="Edit message content"
                  className="w-full resize-y rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditing(false);
                      setEditDraft(message.content);
                    }}
                    className="cursor-pointer rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveEdit}
                    disabled={!editDraft.trim()}
                    className="cursor-pointer rounded-lg bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Save & Resend
                  </button>
                </div>
              </div>
            ) : (
              message.content.trim().length > 0 && (
                <div className="break-words whitespace-pre-wrap">{message.content}</div>
              )
            )}
          </div>
        </div>
        <div className="mt-6 flex h-8 w-8 shrink-0 select-none items-center justify-center rounded-lg border border-border bg-card text-foreground">
          <User className="h-4 w-4" strokeWidth={1.75} />
        </div>
      </div>
    );
  }

  return (
    <div className="group flex items-start gap-3.5">
      <div
        className={cn(
          "mt-0.5 flex h-8 w-8 shrink-0 select-none items-center justify-center rounded-lg border bg-card",
          message.isError
            ? "border-destructive/30 text-destructive"
            : "border-border text-accent-brand"
        )}
      >
        {message.isError ? (
          <AlertCircle className="h-4 w-4" strokeWidth={1.75} />
        ) : (
          <Terminal className="h-4 w-4" strokeWidth={1.75} />
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-medium text-foreground">Assistant</span>
          {formattedTime && <span className="text-muted-foreground">{formattedTime}</span>}
        </div>

        {message.isError ? (
          <div
            role="alert"
            className="rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm leading-relaxed text-foreground"
          >
            {message.content}
          </div>
        ) : (
          <>
            {reasoningBlocks.map((block, index) => (
              <ReasoningAccordion key={`${block.kind}-${index}`} block={block} />
            ))}

            {isStreamingMessage && !hasAnswer && !hasStreamingReasoning && (
              <div aria-live="polite" className="space-y-2.5 py-1">
                <div className="h-3 w-3/4 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                <span className="sr-only">Generating response</span>
              </div>
            )}

            {hasAnswer && (
              <div className="prose prose-neutral dark:prose-invert max-w-none text-sm leading-relaxed text-foreground">
                <Markdown
                  remarkPlugins={remarkPlugins}
                  rehypePlugins={[rehypeKatex]}
                  components={markdownComponents}
                >
                  {answer}
                </Markdown>
              </div>
            )}

            {citedSources.length > 0 && (
              <CitationList citations={citedSources} onOpenCitation={onOpenCitation} />
            )}

            {!isStreamingMessage && (hasAnswer || (onRegenerate && !isTyping)) && (
              <div className="flex items-center gap-2 pt-1">
                {hasAnswer && (
                  <button
                    type="button"
                    onClick={handleCopy}
                    title="Copy message"
                    aria-label="Copy message"
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-accent-brand" strokeWidth={2} />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                )}
                {onRegenerate && !isTyping && (
                  <button
                    type="button"
                    onClick={() => onRegenerate(message.id)}
                    title="Regenerate response"
                    aria-label="Regenerate response"
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Regenerate</span>
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
});
