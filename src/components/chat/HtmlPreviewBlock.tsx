"use client";

import { Check, Code2, Copy, Eye } from "lucide-react";
import { useState } from "react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { atomDark } from "react-syntax-highlighter/dist/cjs/styles/prism";
import { toast } from "react-toastify";

interface HtmlPreviewBlockProps {
  language: "html" | "svg";
  content: string;
}

function buildPreviewDoc(language: "html" | "svg", content: string): string {
  if (language === "svg") {
    return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>html,body{margin:0;height:100%;display:flex;align-items:center;justify-content:center;background:#fff;overflow:auto;}svg{max-width:100%;max-height:100%;height:auto;}</style></head><body>${content}</body></html>`;
  }
  return content;
}

export function HtmlPreviewBlock({ language, content }: HtmlPreviewBlockProps) {
  const [viewMode, setViewMode] = useState<"preview" | "code">("preview");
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

  const doc = buildPreviewDoc(language, content);

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border bg-muted/50 px-3.5 py-2 text-xs text-muted-foreground">
        <span className="font-mono lowercase">{language}</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              setViewMode((prev) => (prev === "preview" ? "code" : "preview"))
            }
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-label={viewMode === "preview" ? "Show code view" : "Show preview"}
          >
            {viewMode === "preview" ? (
              <>
                <Code2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Code</span>
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Preview</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-label={`Copy ${language} code`}
          >
            {copiedCode ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-500" strokeWidth={2} />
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
      </div>

      {viewMode === "preview" ? (
        <iframe
          title="Live preview"
          sandbox="allow-scripts"
          srcDoc={doc}
          className="h-80 w-full border-0 bg-white"
        />
      ) : (
        <div className="bg-zinc-950">
          <SyntaxHighlighter
            style={atomDark}
            language={language === "svg" ? "markup" : "html"}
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
      )}
    </div>
  );
}
