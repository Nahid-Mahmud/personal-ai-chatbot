"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Check, Code2, Copy, Eye, Maximize2 } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useId, useRef, useState } from "react";
import { toast } from "react-toastify";

interface MermaidDiagramProps {
  content: string;
}

const RENDER_DEBOUNCE_MS = 250;

export function MermaidDiagram({ content }: MermaidDiagramProps) {
  const { resolvedTheme } = useTheme();
  const rawId = useId();
  const baseId = rawId.replace(/[^a-zA-Z0-9_-]/g, "") || "diagram";
  const renderCountRef = useRef(0);

  const [svg, setSvg] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"diagram" | "code">("diagram");
  const [copiedCode, setCopiedCode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const timer = window.setTimeout(() => {
      const renderDiagram = async () => {
        renderCountRef.current += 1;
        const renderId = `mermaid-${baseId}-${renderCountRef.current}`;

        try {
          const mermaid = (await import("mermaid")).default;
          mermaid.initialize({
            startOnLoad: false,
            securityLevel: "strict",
            suppressErrorRendering: true,
            theme: resolvedTheme === "dark" ? "dark" : "default",
          });

          const { svg: renderedSvg } = await mermaid.render(renderId, content);
          if (cancelled) return;

          setSvg(renderedSvg);
          setError(null);
        } catch (err) {
          const orphanErrorNode = document.getElementById(`d${renderId}`);
          orphanErrorNode?.remove();

          if (cancelled) return;

          setSvg("");
          setError(
            err instanceof Error ? err.message : "Invalid Mermaid syntax"
          );
        }
      };

      void renderDiagram();
    }, RENDER_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [baseId, content, resolvedTheme]);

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
      console.error("Failed to copy Mermaid code: ", err);
    }
  };

  const showCode = viewMode === "code" || (Boolean(error) && !svg);

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border bg-muted/50 px-3.5 py-2 text-xs text-muted-foreground">
        <span className="font-mono lowercase">mermaid</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsFullscreen(true)}
            disabled={!svg}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="View diagram fullscreen"
          >
            <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Fullscreen</span>
          </button>
          <button
            type="button"
            onClick={() =>
              setViewMode((prev) => (prev === "diagram" ? "code" : "diagram"))
            }
            disabled={Boolean(error) && !svg}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
            aria-label={showCode ? "Show diagram view" : "Show code view"}
          >
            {showCode ? (
              <>
                <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Diagram</span>
              </>
            ) : (
              <>
                <Code2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Code</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-label="Copy mermaid code"
          >
            {copiedCode ? (
              <>
                <Check
                  className="h-3.5 w-3.5 text-emerald-500"
                  strokeWidth={2}
                />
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

      {showCode ? (
        <div>
          {error && (
            <div className="border-b border-border bg-destructive/10 px-3.5 py-2 text-xs text-destructive">
              Unable to render Mermaid diagram — showing source.
            </div>
          )}
          <pre className="overflow-x-auto bg-zinc-950 p-3.5 font-mono text-[13px] leading-relaxed text-zinc-100">
            <code>{content}</code>
          </pre>
        </div>
      ) : svg ? (
        <div
          className="flex justify-center overflow-x-auto p-4 [&_svg]:h-auto [&_svg]:max-w-full"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : (
        <div
          aria-label="Rendering Mermaid diagram"
          className="h-28 animate-pulse bg-muted/40"
        />
      )}

      <Dialog open={isFullscreen} onOpenChange={setIsFullscreen}>
        <DialogContent className="flex h-[90vh] w-[95vw] max-w-[95vw] flex-col rounded-xl border-border bg-card p-4 sm:max-w-[95vw] sm:p-5">
          <DialogHeader className="pr-8">
            <DialogTitle className="font-mono text-sm font-medium lowercase text-foreground">
              mermaid
            </DialogTitle>
            <DialogDescription className="sr-only">
              Fullscreen preview of the rendered Mermaid diagram
            </DialogDescription>
          </DialogHeader>
          <div
            className="flex min-h-0 flex-1 items-center justify-center overflow-auto rounded-lg border border-border bg-background p-6 [&_svg]:h-auto [&_svg]:max-h-full [&_svg]:max-w-full"
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
