"use client";

import { formatTimestamp } from "@/lib/remarkCitations";
import type { Citation } from "@/types/notebook";
import { FileText, Link2 } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

interface CitationTooltipProps {
  citation: Citation;
  children: ReactNode;
}

interface Position {
  top: number;
  left: number;
  placement: "top" | "bottom";
}

const TOOLTIP_WIDTH = 288;
const VIEWPORT_PADDING = 12;
const GAP = 8;
const OPEN_DELAY_MS = 180;
const CLOSE_DELAY_MS = 120;

export function CitationTooltip({ citation, children }: CitationTooltipProps) {
  const tooltipId = useId();
  const triggerRef = useRef<HTMLSpanElement>(null);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<Position | null>(null);

  const clearTimers = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const halfWidth = TOOLTIP_WIDTH / 2;
    const rawCenter = rect.left + rect.width / 2;
    const left = Math.max(
      VIEWPORT_PADDING,
      Math.min(rawCenter - halfWidth, window.innerWidth - TOOLTIP_WIDTH - VIEWPORT_PADDING)
    );
    const placeAbove = rect.top > 180;
    setPosition({
      top: placeAbove ? rect.top - GAP : rect.bottom + GAP,
      left,
      placement: placeAbove ? "top" : "bottom",
    });
  }, []);

  const scheduleOpen = useCallback(() => {
    clearTimers();
    openTimerRef.current = window.setTimeout(() => {
      updatePosition();
      setOpen(true);
    }, OPEN_DELAY_MS);
  }, [clearTimers, updatePosition]);

  const scheduleClose = useCallback(() => {
    clearTimers();
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false);
    }, CLOSE_DELAY_MS);
  }, [clearTimers]);

  useEffect(() => {
    if (!open) return;
    const handleDismiss = () => setOpen(false);
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("scroll", handleDismiss, true);
    window.addEventListener("resize", handleDismiss);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("scroll", handleDismiss, true);
      window.removeEventListener("resize", handleDismiss);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  useEffect(() => clearTimers, [clearTimers]);

  const isPdf = citation.source_type === "pdf";
  const locationLabel = isPdf
    ? citation.page_number !== null
      ? `p. ${citation.page_number}`
      : null
    : formatTimestamp(citation.start_seconds ?? 0);

  return (
    <span
      ref={triggerRef}
      className="inline"
      aria-describedby={open ? tooltipId : undefined}
      onMouseEnter={scheduleOpen}
      onMouseLeave={scheduleClose}
      onFocus={scheduleOpen}
      onBlur={scheduleClose}
    >
      {children}
      {open &&
        position &&
        typeof document !== "undefined" &&
        createPortal(
          <span
            id={tooltipId}
            role="tooltip"
            onMouseEnter={clearTimers}
            onMouseLeave={scheduleClose}
            style={{
              top: position.top,
              left: position.left,
              width: TOOLTIP_WIDTH,
            }}
            className={`fixed z-50 block rounded-xl border border-border bg-card p-3 text-left shadow-lg ring-1 ring-black/5 ${
              position.placement === "top" ? "-translate-y-full" : ""
            }`}
          >
            <span className="flex items-center gap-1.5 text-xs font-medium text-foreground">
              {isPdf ? (
                <FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Link2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
              )}
              <span className="min-w-0 flex-1 truncate">{citation.title}</span>
              {locationLabel && (
                <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-normal text-accent-brand">
                  {locationLabel}
                </span>
              )}
            </span>
            {citation.text && (
              <span className="mt-1.5 line-clamp-4 text-xs leading-relaxed break-words text-muted-foreground">
                {citation.text}
              </span>
            )}
          </span>,
          document.body
        )}
    </span>
  );
}
