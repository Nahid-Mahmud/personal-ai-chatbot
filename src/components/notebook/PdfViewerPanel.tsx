"use client";

import { Button } from "@/components/ui/button";
import {
  groupPdfTextItemsIntoLines,
  refineHighlightsForClaim,
  type PdfTextItemLike,
  type PdfTextLine,
} from "@/lib/pdfCitationMatch";
import { getErrorMessage } from "@/redux/errors";
import { useGetNotebookSourceUrlQuery } from "@/redux/features/notebook/notebook.api";
import type { HighlightRect } from "@/types/notebook";
import { Loader2, RefreshCw, X, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ComponentProps } from "react";
import { Document, Page, pdfjs } from "react-pdf";

pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

type PdfDocumentProxy = Parameters<NonNullable<ComponentProps<typeof Document>["onLoadSuccess"]>>[0];

const MIN_ZOOM = 0.75;
const MAX_ZOOM = 1.75;
const ZOOM_STEP = 0.25;

export interface ActivePdfCitation {
  sourceId: string;
  title: string;
  pageNumber?: number;
  highlights?: HighlightRect[];
  claimText?: string;
}

interface PdfViewerPanelProps {
  notebookId: string;
  activeCitation: ActivePdfCitation;
  onClose: () => void;
}

export function PdfViewerPanel({ notebookId, activeCitation, onClose }: PdfViewerPanelProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const firstHighlightRef = useRef<HTMLDivElement | null>(null);
  const pdfDocRef = useRef<PdfDocumentProxy | null>(null);
  const pageLinesCacheRef = useRef<Map<string, PdfTextLine[]>>(new Map());
  const [containerWidth, setContainerWidth] = useState(520);
  const [zoom, setZoom] = useState(1);
  const [docState, setDocState] = useState<{ url: string; numPages: number; error: boolean } | null>(null);
  const [refinedHighlights, setRefinedHighlights] = useState<{
    citation: ActivePdfCitation;
    rects: HighlightRect[];
  } | null>(null);
  const [revealedKey, setRevealedKey] = useState<string | null>(null);

  const { data, isFetching, isError, error, refetch } = useGetNotebookSourceUrlQuery({
    notebookId,
    sourceId: activeCitation.sourceId,
  });

  const isCurrentUrl = Boolean(data?.url && docState?.url === data.url);
  const numPages = isCurrentUrl ? (docState?.numPages ?? 0) : 0;
  const docError = isCurrentUrl ? (docState?.error ?? false) : false;

  useEffect(() => {
    const chunkRects = activeCitation.highlights;
    const claimText = activeCitation.claimText;
    const url = data?.url;
    const pdf = pdfDocRef.current;

    if (!isCurrentUrl || !url || !pdf || !chunkRects?.length || !claimText) {
      setRefinedHighlights(null);
      return;
    }

    let cancelled = false;
    const pages = Array.from(new Set(chunkRects.map((rect) => rect.page)));

    (async () => {
      try {
        const allLines: PdfTextLine[] = [];
        for (const pageNumber of pages) {
          const cacheKey = `${url}::${pageNumber}`;
          let lines = pageLinesCacheRef.current.get(cacheKey);
          if (!lines) {
            const page = await pdf.getPage(pageNumber);
            const viewport = page.getViewport({ scale: 1 });
            const content = await page.getTextContent();
            const textItems: PdfTextItemLike[] = [];
            for (const item of content.items) {
              if ("str" in item && "transform" in item) {
                textItems.push(item);
              }
            }
            lines = groupPdfTextItemsIntoLines(
              textItems,
              pageNumber,
              viewport.width,
              viewport.height,
              (itemTransform) => pdfjs.Util.transform(viewport.transform, itemTransform),
            );
            pageLinesCacheRef.current.set(cacheKey, lines);
          }
          allLines.push(...lines);
        }

        if (cancelled) return;
        const rects = refineHighlightsForClaim(allLines, chunkRects, claimText);
        setRefinedHighlights({ citation: activeCitation, rects });
      } catch {
        if (!cancelled) {
          setRefinedHighlights(null);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isCurrentUrl, data?.url, activeCitation]);

  const effectiveHighlights =
    refinedHighlights?.citation === activeCitation ? refinedHighlights.rects : (activeCitation.highlights ?? []);

  const highlightsByPage = useMemo(() => {
    const grouped = new Map<number, HighlightRect[]>();
    for (const rect of effectiveHighlights) {
      const list = grouped.get(rect.page);
      if (list) {
        list.push(rect);
      } else {
        grouped.set(rect.page, [rect]);
      }
    }
    return grouped;
  }, [effectiveHighlights]);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const updateWidth = () => {
      const next = Math.max(240, Math.floor(container.clientWidth - 32));
      setContainerWidth(next);
    };

    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  const targetPage = activeCitation.pageNumber ?? effectiveHighlights[0]?.page ?? 1;
  const highlightBatchKey = useMemo(
    () =>
      `${activeCitation.sourceId}:${targetPage}:${effectiveHighlights
        .map((r) => `${r.page},${r.x},${r.y},${r.w}`)
        .join("|")}`,
    [activeCitation.sourceId, targetPage, effectiveHighlights],
  );
  const shouldAnimate = revealedKey === highlightBatchKey;

  useEffect(() => {
    if (!numPages) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behavior = reduceMotion ? "auto" : "smooth";

    const firstEl = firstHighlightRef.current;
    if (firstEl) {
      firstEl.scrollIntoView({ behavior, block: "center" });

      if (reduceMotion) {
        setRevealedKey(highlightBatchKey);
        return;
      }

      let revealTimer: number | undefined;
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            observer.disconnect();
            revealTimer = window.setTimeout(() => {
              setRevealedKey(highlightBatchKey);
            }, 300);
          }
        },
        {
          root: scrollContainerRef.current,
          threshold: 0.25,
        },
      );
      observer.observe(firstEl);
      return () => {
        observer.disconnect();
        if (revealTimer !== undefined) {
          window.clearTimeout(revealTimer);
        }
      };
    }

    const clampedPage = Math.max(1, Math.min(numPages, targetPage));
    const pageEl = pageRefs.current[clampedPage];
    if (!pageEl) return;
    pageEl.scrollIntoView({ behavior, block: "start" });
  }, [numPages, targetPage, effectiveHighlights, highlightBatchKey]);

  const renderedWidth = Math.round(containerWidth * zoom);

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-card">
      <div className="flex shrink-0 items-center gap-2 border-b border-border px-3 py-2">
        <p title={activeCitation.title} className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
          {activeCitation.title}
        </p>
        {numPages > 0 && (
          <span className="shrink-0 font-mono text-xs text-muted-foreground">
            {Math.min(numPages, targetPage)} / {numPages}
          </span>
        )}
        <div className="flex shrink-0 items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setZoom((prev) => Math.max(MIN_ZOOM, Number((prev - ZOOM_STEP).toFixed(2))))}
            disabled={zoom <= MIN_ZOOM}
            aria-label="Zoom out"
            title="Zoom out"
            className="h-7 w-7 cursor-pointer rounded-lg focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <ZoomOut className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setZoom((prev) => Math.min(MAX_ZOOM, Number((prev + ZOOM_STEP).toFixed(2))))}
            disabled={zoom >= MAX_ZOOM}
            aria-label="Zoom in"
            title="Zoom in"
            className="h-7 w-7 cursor-pointer rounded-lg focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <ZoomIn className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close PDF viewer"
            title="Close PDF viewer"
            className="h-7 w-7 cursor-pointer rounded-lg focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </Button>
        </div>
      </div>

      <div ref={scrollContainerRef} className="min-h-0 flex-1 overflow-y-auto bg-muted/30 p-4">
        {isFetching && !data && (
          <div className="flex h-40 items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" />
            Loading PDF...
          </div>
        )}

        {(isError || docError) && (
          <div className="flex flex-col items-start gap-3 py-6">
            <p className="text-sm text-destructive">
              {docError
                ? "Could not load this PDF. The link may have expired."
                : getErrorMessage(error, "Failed to load PDF URL.")}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                pdfDocRef.current = null;
                setDocState(null);
                void refetch();
              }}
              className="cursor-pointer rounded-lg"
            >
              <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
              Retry
            </Button>
          </div>
        )}

        {data?.url && !docError && (
          <Document
            key={data.url}
            file={data.url}
            onLoadSuccess={(pdf) => {
              pdfDocRef.current = pdf;
              setDocState({ url: data.url, numPages: pdf.numPages, error: false });
            }}
            onLoadError={() => {
              pdfDocRef.current = null;
              setDocState({ url: data.url, numPages: 0, error: true });
            }}
            loading={
              <div className="flex h-40 items-center justify-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" />
                Rendering PDF...
              </div>
            }
            className="flex flex-col items-center gap-4"
          >
            {Array.from({ length: numPages }, (_, index) => {
              const pageNumber = index + 1;
              const pageHighlights = highlightsByPage.get(pageNumber) ?? [];
              const isTargetPage = pageNumber === Math.min(numPages, targetPage);
              return (
                <div
                  key={pageNumber}
                  ref={(el) => {
                    pageRefs.current[pageNumber] = el;
                  }}
                  className="relative overflow-hidden rounded-sm border border-border bg-white"
                >
                  <Page
                    pageNumber={pageNumber}
                    width={renderedWidth}
                    renderTextLayer={false}
                    renderAnnotationLayer={false}
                  />
                  {pageHighlights.map((rect, rectIndex) => (
                    <div
                      key={`${highlightBatchKey}-${pageNumber}-${rectIndex}`}
                      ref={isTargetPage && rectIndex === 0 ? firstHighlightRef : undefined}
                      aria-hidden="true"
                      className={`pointer-events-none absolute rounded-[2px] bg-green-300/35 dark:bg-green-400/25 ${
                        shouldAnimate ? "pdf-highlight-sweep" : "pdf-highlight-pending"
                      }`}
                      style={{
                        left: `${rect.x * 100}%`,
                        top: `${rect.y * 100}%`,
                        width: `${rect.w * 100}%`,
                        height: `${rect.h * 100}%`,
                        animationDelay: shouldAnimate ? `${Math.min(rectIndex * 70, 350)}ms` : undefined,
                      }}
                    />
                  ))}
                </div>
              );
            })}
          </Document>
        )}
      </div>
    </div>
  );
}
