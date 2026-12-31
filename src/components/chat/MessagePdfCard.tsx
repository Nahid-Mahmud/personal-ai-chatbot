"use client";

import { getImageRecords } from "@/lib/imageStorage";
import { formatImageBytes } from "@/lib/imageUtils";
import { PdfAttachment } from "@/types/chat";
import { ExternalLink, FileText, FileWarning } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

interface MessagePdfCardProps {
  pdfs: PdfAttachment[];
}

export function MessagePdfCard({ pdfs }: MessagePdfCardProps) {
  const [objectUrls, setObjectUrls] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);

  const pdfKey = useMemo(() => pdfs.map((pdf) => pdf.id).join(","), [pdfs]);

  useEffect(() => {
    let cancelled = false;
    const createdUrls: string[] = [];

    const loadPdfs = async () => {
      setIsLoading(true);
      const records = await getImageRecords(pdfs.map((pdf) => pdf.id));

      const urls: Record<string, string> = {};
      for (const pdf of pdfs) {
        const record = records[pdf.id];
        if (record) {
          const url = URL.createObjectURL(record.blob);
          createdUrls.push(url);
          urls[pdf.id] = url;
        }
      }

      if (cancelled) {
        createdUrls.forEach((url) => URL.revokeObjectURL(url));
        return;
      }

      setObjectUrls(urls);
      setIsLoading(false);
    };

    void loadPdfs();

    return () => {
      cancelled = true;
      createdUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [pdfKey, pdfs]);

  const handleOpenPdf = (url: string, filename: string) => {
    const opened = window.open(url, "_blank", "noopener,noreferrer");
    if (!opened) {
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
    }
  };

  return (
    <div className="space-y-2">
      {pdfs.map((pdf) => {
        const url = objectUrls[pdf.id];

        if (isLoading) {
          return (
            <div
              key={pdf.id}
              className="h-12 w-60 max-w-full animate-pulse rounded-lg border border-border bg-background/60 motion-reduce:animate-none"
            />
          );
        }

        if (!url) {
          return (
            <div
              key={pdf.id}
              className="flex items-center gap-2.5 rounded-lg border border-dashed border-border bg-background/60 px-3 py-2 text-xs text-muted-foreground"
            >
              <FileWarning className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <div className="min-w-0">
                <p className="truncate font-medium text-foreground">{pdf.name}</p>
                <p>PDF unavailable</p>
              </div>
            </div>
          );
        }

        return (
          <button
            key={pdf.id}
            type="button"
            onClick={() => handleOpenPdf(url, pdf.name)}
            aria-label={`Open ${pdf.name}`}
            className="flex w-full max-w-xs cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-background/80 px-3 py-2 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-destructive/10 text-destructive">
              <FileText className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-foreground">{pdf.name}</p>
              <p className="text-[11px] text-muted-foreground">PDF • {formatImageBytes(pdf.size)}</p>
            </div>
            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted-foreground" strokeWidth={1.75} />
          </button>
        );
      })}
    </div>
  );
}
