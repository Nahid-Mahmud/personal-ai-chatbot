import { formatTimestamp } from "@/lib/remarkCitations";
import type { Citation } from "@/types/notebook";
import { ChevronDown } from "lucide-react";

export function CitationList({ citations }: { citations: Citation[] }) {
  return (
    <details className="group w-fit rounded-xl border border-border bg-card open:w-full">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
        {citations.length} {citations.length === 1 ? "source" : "sources"}
        <ChevronDown
          className="h-3.5 w-3.5 transition-transform group-open:rotate-180 motion-reduce:transition-none"
          strokeWidth={1.75}
          aria-hidden="true"
        />
      </summary>
      <ol aria-label="Sources" className="divide-y divide-border border-t border-border">
        {citations.map((citation) => (
          <li key={citation.number} className="flex gap-2.5 px-3.5 py-2.5">
            <span className="shrink-0 font-mono text-xs leading-5 text-muted-foreground">[{citation.number}]</span>
            <div className="min-w-0 flex-1 space-y-0.5">
              <a
                href={citation.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-baseline gap-2 rounded-sm text-xs leading-5 font-medium text-foreground underline-offset-4 hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <span className="truncate">{citation.title}</span>
                <span className="shrink-0 font-mono font-normal text-accent-brand">
                  {formatTimestamp(citation.start_seconds)}
                </span>
              </a>
              <p className="line-clamp-2 text-xs leading-relaxed break-words text-muted-foreground">
                {citation.text}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </details>
  );
}
