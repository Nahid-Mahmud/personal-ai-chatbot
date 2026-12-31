"use client";

import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/redux/errors";
import { useGetNotebookSourceUrlQuery } from "@/redux/features/notebook/notebook.api";
import type { HighlightRect } from "@/types/notebook";
import { Loader2, RefreshCw, X, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";

pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

const MIN_ZOOM = 0.75;
const MAX_ZOOM = 1.75;
const ZOOM_STEP = 0.25;

export interface ActivePdfCitation {
  sourceId: string;
  title: string;
  pageNumber?: number;
  highlights?: HighlightRect[];
}

interface PdfViewerPanelProps {
  notebookId: string;
  activeCitation: ActivePdfCitation;
  onClose: () => void;
}

export function PdfViewerPanel({ notebookId, activeCitation, onClose }: PdfViewerPanelProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const [containerWidth, setContainerWidth] = useState(520);
  const [zoom, setZoom] = useState(1);
  const [docState, setDocState] = useState<{ url: string; numPages: number; error: boolean } | null>(null);

  const { data, isFetching, isError, error, refetch } = useGetNotebookSourceUrlQuery({
    notebookId,
    sourceId: activeCitation.sourceId,
  });

  const isCurrentUrl = Boolean(data?.url && docState?.url === data.url);
  const numPages = isCurrentUrl ? (docState?.numPages ?? 0) : 0;
  const docError = isCurrentUrl ? (docState?.error ?? false) : false;

  const highlightsByPage = useMemo(() => {
    const grouped = new Map<number, HighlightRect[]>();
    for (const rect of activeCitation.highlights ?? []) {
      const list = grouped.get(rect.page);
      if (list) {
        list.push(rect);
      } else {
        grouped.set(rect.page, [rect]);
      }
    }
    return grouped;
  }, [activeCitation.highlights]);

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

  const targetPage = activeCitation.pageNumber ?? activeCitation.highlights?.[0]?.page ?? 1;

  useEffect(() => {
    if (!numPages) return;
    const clampedPage = Math.max(1, Math.min(numPages, targetPage));
    const pageEl = pageRefs.current[clampedPage];
    if (!pageEl) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    pageEl.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
  }, [numPages, targetPage, activeCitation.highlights]);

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
            onLoadSuccess={({ numPages: count }) =>
              setDocState({ url: data.url, numPages: count, error: false })
            }
            onLoadError={() => setDocState({ url: data.url, numPages: 0, error: true })}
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
                      key={`${pageNumber}-${rectIndex}`}
                      aria-hidden="true"
                      className="pointer-events-none absolute rounded-[2px] bg-amber-300/35 dark:bg-amber-400/25"
                      style={{
                        left: `${rect.x * 100}%`,
                        top: `${rect.y * 100}%`,
                        width: `${rect.w * 100}%`,
                        height: `${rect.h * 100}%`,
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
