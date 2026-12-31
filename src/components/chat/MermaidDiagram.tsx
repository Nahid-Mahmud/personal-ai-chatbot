"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { sanitizeMermaidContent } from "@/lib/sanitizeMermaid";
import { Check, Code2, Copy, Download, Eye, Maximize2, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { useTheme } from "next-themes";
import { type PointerEvent, useEffect, useId, useRef, useState } from "react";
import { toast } from "react-toastify";

interface MermaidDiagramProps {
  content: string;
}

const RENDER_DEBOUNCE_MS = 250;
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.25;

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function getSvgExportDetails(svgString: string): {
  serialized: string;
  width: number;
  height: number;
} {
  const doc = new DOMParser().parseFromString(svgString, "image/svg+xml");
  const svgEl = doc.querySelector("svg");
  if (!svgEl) {
    return { serialized: svgString, width: 800, height: 600 };
  }

  let width = Number.parseFloat(svgEl.getAttribute("width") ?? "");
  let height = Number.parseFloat(svgEl.getAttribute("height") ?? "");

  const viewBox = svgEl.getAttribute("viewBox");
  if ((!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) && viewBox) {
    const parts = viewBox.trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && Number.isFinite(parts[2]) && Number.isFinite(parts[3])) {
      width = parts[2];
      height = parts[3];
    }
  }

  if (!Number.isFinite(width) || width <= 0) width = 800;
  if (!Number.isFinite(height) || height <= 0) height = 600;

  svgEl.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  svgEl.setAttribute("width", String(width));
  svgEl.setAttribute("height", String(height));

  return {
    serialized: new XMLSerializer().serializeToString(svgEl),
    width,
    height,
  };
}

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
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({ active: false, startX: 0, startY: 0, originX: 0, originY: 0 });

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

          let renderedSvg = "";
          try {
            const result = await mermaid.render(renderId, content);
            renderedSvg = result.svg;
          } catch (primaryErr) {
            document.getElementById(`d${renderId}`)?.remove();

            const sanitized = sanitizeMermaidContent(content);
            if (sanitized === content) {
              throw primaryErr;
            }

            const retryId = `${renderId}-sanitized`;
            try {
              const retryResult = await mermaid.render(retryId, sanitized);
              renderedSvg = retryResult.svg;
            } catch (retryErr) {
              document.getElementById(`d${retryId}`)?.remove();
              throw retryErr;
            }
          }

          if (cancelled) return;

          setSvg(renderedSvg);
          setError(null);
        } catch (err) {
          document.getElementById(`d${renderId}`)?.remove();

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

  const handleDownloadSvg = () => {
    if (!svg) return;
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    triggerBlobDownload(blob, "diagram.svg");
  };

  const handleDownloadPng = async () => {
    if (!svg) return;
    try {
      const { serialized, width, height } = getSvgExportDetails(svg);
      const scale = 2;
      const img = new Image();
      const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(serialized)}`;

      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Failed to load SVG into image"));
        img.src = dataUrl;
      });

      const canvas = document.createElement("canvas");
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas context unavailable");

      ctx.fillStyle = resolvedTheme === "dark" ? "#09090b" : "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const pngBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/png")
      );
      if (pngBlob) {
        triggerBlobDownload(pngBlob, "diagram.png");
      } else {
        const link = document.createElement("a");
        link.href = canvas.toDataURL("image/png");
        link.download = "diagram.png";
        document.body.appendChild(link);
        link.click();
        link.remove();
      }
    } catch (err) {
      console.error("Failed to export Mermaid PNG:", err);
      toast.error("Failed to export PNG diagram");
    }
  };

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleZoomOut = () => {
    setZoom((prev) => Math.max(MIN_ZOOM, Number((prev - ZOOM_STEP).toFixed(2))));
  };

  const handleZoomIn = () => {
    setZoom((prev) => Math.min(MAX_ZOOM, Number((prev + ZOOM_STEP).toFixed(2))));
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    setPan({
      x: dragStateRef.current.originX + (e.clientX - dragStateRef.current.startX),
      y: dragStateRef.current.originY + (e.clientY - dragStateRef.current.startY),
    });
  };

  const handlePointerEnd = () => {
    dragStateRef.current.active = false;
  };

  const showCode = viewMode === "code" || (Boolean(error) && !svg);

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border bg-muted/50 px-3.5 py-2 text-xs text-muted-foreground">
        <span className="font-mono lowercase">mermaid</span>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleDownloadSvg}
            disabled={!svg}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="Download diagram as SVG"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>SVG</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={!svg}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="Download diagram as PNG"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>PNG</span>
          </button>
          <button
            type="button"
            onClick={() => {
              handleResetView();
              setIsFullscreen(true);
            }}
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
            <div
              title={error}
              className="truncate border-b border-border bg-destructive/10 px-3.5 py-2 text-xs text-destructive"
            >
              Unable to render Mermaid diagram: {error.split("\n")[0]}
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
          className="h-28 animate-pulse bg-muted/40 motion-reduce:animate-none"
        />
      )}

      <Dialog
        open={isFullscreen}
        onOpenChange={(open) => {
          setIsFullscreen(open);
          if (!open) handleResetView();
        }}
      >
        <DialogContent className="flex h-[90vh] w-[95vw] max-w-[95vw] flex-col rounded-xl border-border bg-card p-4 sm:max-w-[95vw] sm:p-5">
          <DialogHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pr-8">
            <DialogTitle className="font-mono text-sm font-medium lowercase text-foreground">
              mermaid
            </DialogTitle>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleZoomOut}
                disabled={zoom <= MIN_ZOOM}
                aria-label="Zoom out diagram"
                className="inline-flex cursor-pointer items-center justify-center rounded-md border border-border bg-background p-1.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ZoomOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
              <span className="min-w-12 text-center font-mono text-xs text-muted-foreground">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={handleZoomIn}
                disabled={zoom >= MAX_ZOOM}
                aria-label="Zoom in diagram"
                className="inline-flex cursor-pointer items-center justify-center rounded-md border border-border bg-background p-1.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ZoomIn className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={handleResetView}
                aria-label="Reset diagram zoom and pan"
                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Reset</span>
              </button>
            </div>
            <DialogDescription className="sr-only">
              Fullscreen preview of the rendered Mermaid diagram
            </DialogDescription>
          </DialogHeader>
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            className="flex min-h-0 flex-1 cursor-grab items-center justify-center overflow-hidden rounded-lg border border-border bg-background p-6 select-none touch-none active:cursor-grabbing"
          >
            <div
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: "center center",
              }}
              className="transition-transform duration-75 [&_svg]:h-auto [&_svg]:max-h-full [&_svg]:max-w-full"
              dangerouslySetInnerHTML={{ __html: svg }}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
