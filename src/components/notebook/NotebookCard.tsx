import { Card } from "@/components/ui/card";
import type { Notebook } from "@/types/notebook";
import Link from "next/link";
import { NotebookActions } from "./NotebookActions";

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" });

export function NotebookCard({ notebook }: { notebook: Notebook }) {
  return (
    <Card className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card px-6 py-5 shadow-none transition-colors hover:border-foreground/20">
      <h2 className="text-base leading-snug font-medium">
        <Link
          href={`/notebooks/${notebook.id}`}
          className="line-clamp-2 rounded-sm break-words text-foreground underline-offset-4 hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {notebook.title}
        </Link>
      </h2>
      <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
        <time dateTime={notebook.created_at} className="font-mono text-xs text-muted-foreground">
          {formatDate(notebook.created_at)}
        </time>
        <NotebookActions notebook={notebook} />
      </div>
    </Card>
  );
}
