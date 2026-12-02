/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { cn } from "@/lib/utils";
import { Message } from "@/types/chat";
import { AlertCircle, Check, Copy, Terminal, User } from "lucide-react";
import { useState } from "react";
import Markdown from "react-markdown";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { atomDark } from "react-syntax-highlighter/dist/cjs/styles/prism";
import { toast } from "react-toastify";
import remarkGfm from "remark-gfm";
import { MessageImageGrid } from "./MessageImageGrid";
import { MessagePdfCard } from "./MessagePdfCard";

interface ChatMessageItemProps {
  message: Message;
}

function formatMessageTime(timestamp?: string): string {
  if (!timestamp) return "";
  const parsed = new Date(timestamp);
  if (Number.isNaN(parsed.getTime())) return timestamp;
  return parsed.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ChatMessageItem({ message }: ChatMessageItemProps) {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleCopy = async () => {
    if (isUser) return;
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy message: ", err);
    }
  };

  const handleCopyCode = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedCode(content);
      toast.success("Code copied to clipboard!", {
        position: "top-right",
        autoClose: 2000,
        hideProgressBar: true,
        closeOnClick: true,
        pauseOnHover: false,
      });
      setTimeout(() => setCopiedCode(null), 2000);
    } catch (err) {
      console.error("Failed to copy code: ", err);
    }
  };

  const formattedTime = formatMessageTime(message.timestamp);

  if (isUser) {
    return (
      <div className="flex items-start justify-end gap-3">
        <div className="max-w-[85%] space-y-1.5 sm:max-w-[75%]">
          <div className="flex items-center justify-end gap-2 text-xs text-muted-foreground">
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
            {message.content.trim().length > 0 && (
              <div className="break-words whitespace-pre-wrap">{message.content}</div>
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
            <div className="prose prose-neutral dark:prose-invert max-w-none text-sm leading-relaxed text-foreground">
          <Markdown
            remarkPlugins={[remarkGfm]}
            components={{
              code(props) {
                const { children, className, ...rest } = props;
                const match = /language-(\w+)/.exec(className || "");
                const content = String(children).replace(/\n$/, "");

                return match ? (
                  <div className="my-3 overflow-hidden rounded-xl border border-border bg-zinc-950">
                    <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs text-zinc-300">
                      <span className="font-mono lowercase">{match[1]}</span>
                      <button
                        type="button"
                        onClick={() => handleCopyCode(content)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-0.5 text-xs text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white"
                        aria-label={`Copy ${match[1]} code`}
                      >
                        {copiedCode === content ? (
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
                      {...(rest as any)}
                      style={atomDark}
                      language={match[1]}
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
                ) : (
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
            }}
          >
            {message.content}
          </Markdown>
        </div>

        <div className="flex items-center pt-1">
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
        </div>
          </>
        )}
      </div>
    </div>
  );
}
