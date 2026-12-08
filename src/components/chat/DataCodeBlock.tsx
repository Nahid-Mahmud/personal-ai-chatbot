"use client";

import {
  ArrowUpDown,
  Check,
  ChevronDown,
  ChevronRight,
  Code2,
  Copy,
  Download,
  Eye,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { atomDark } from "react-syntax-highlighter/dist/cjs/styles/prism";
import { toast } from "react-toastify";

interface DataCodeBlockProps {
  language: "csv" | "json" | "diff";
  content: string;
}

function parseCsvRows(input: string): string[][] {
  const trimmed = input.trim();
  if (!trimmed) return [];

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i];
    const next = trimmed[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && next === "\n") i += 1;
      row.push(cell.trim());
      if (row.some((v) => v.length > 0)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  row.push(cell.trim());
  if (row.some((v) => v.length > 0)) rows.push(row);

  if (inQuotes || rows.length === 0) return [];
  return rows;
}

function parseJsonSafe(input: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(input) };
  } catch {
    return { ok: false };
  }
}

function JsonTreeNode({
  name,
  value,
  depth = 0,
}: {
  name?: string;
  value: unknown;
  depth?: number;
}) {
  const isArray = Array.isArray(value);
  const isObject = value !== null && typeof value === "object" && !isArray;
  const isExpandable = isArray || isObject;
  const [expanded, setExpanded] = useState(depth < 2);

  if (!isExpandable) {
    let rendered: string;
    let valueClass = "text-zinc-300";

    if (typeof value === "string") {
      rendered = JSON.stringify(value);
      valueClass = "text-emerald-400";
    } else if (typeof value === "number") {
      rendered = String(value);
      valueClass = "text-sky-400";
    } else if (typeof value === "boolean") {
      rendered = String(value);
      valueClass = "text-amber-400";
    } else {
      rendered = "null";
      valueClass = "text-zinc-500";
    }

    return (
      <div className="flex items-baseline gap-1.5 py-0.5 font-mono text-xs leading-relaxed">
        {name !== undefined && (
          <span className="text-purple-300">{name}:</span>
        )}
        <span className={`break-all ${valueClass}`}>{rendered}</span>
      </div>
    );
  }

  const entries: Array<[string, unknown]> = isArray
    ? value.map((item, idx) => [String(idx), item])
    : Object.entries(value as Record<string, unknown>);
  const openBracket = isArray ? "[" : "{";
  const closeBracket = isArray ? "]" : "}";

  return (
    <div className="font-mono text-xs leading-relaxed">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="inline-flex cursor-pointer items-center gap-1 rounded px-1 py-0.5 text-left hover:bg-zinc-800/80"
      >
        {expanded ? (
          <ChevronDown className="h-3 w-3 text-zinc-400" strokeWidth={2} />
        ) : (
          <ChevronRight className="h-3 w-3 text-zinc-400" strokeWidth={2} />
        )}
        {name !== undefined && (
          <span className="text-purple-300">{name}:</span>
        )}
        <span className="text-zinc-400">
          {openBracket}
          {!expanded && (
            <span className="text-zinc-500">
              {" "}
              {entries.length} {entries.length === 1 ? "item" : "items"}{" "}
            </span>
          )}
          {!expanded && closeBracket}
        </span>
      </button>

      {expanded && (
        <div className="ml-3 border-l border-zinc-800 pl-3">
          {entries.length === 0 ? (
            <div className="py-0.5 text-zinc-500">empty</div>
          ) : (
            entries.map(([key, child]) => (
              <JsonTreeNode
                key={key}
                name={isArray ? undefined : key}
                value={child}
                depth={depth + 1}
              />
            ))
          )}
          <div className="text-zinc-400">{closeBracket}</div>
        </div>
      )}
    </div>
  );
}

const VIEW_LABELS: Record<DataCodeBlockProps["language"], string> = {
  csv: "Table",
  json: "Tree",
  diff: "Diff",
};

export function DataCodeBlock({ language, content }: DataCodeBlockProps) {
  const [viewMode, setViewMode] = useState<"interactive" | "code">("interactive");
  const [copiedCode, setCopiedCode] = useState(false);
  const [sortState, setSortState] = useState<{
    colIndex: number;
    direction: "asc" | "desc";
  } | null>(null);

  const parsedCsv = useMemo(() => {
    if (language !== "csv") return null;
    const rows = parseCsvRows(content);
    if (rows.length === 0) return null;
    return {
      headers: rows[0],
      body: rows.slice(1),
    };
  }, [language, content]);

  const sortedCsvBody = useMemo(() => {
    if (!parsedCsv) return [];
    if (!sortState) return parsedCsv.body;

    const { colIndex, direction } = sortState;
    const factor = direction === "asc" ? 1 : -1;
    return [...parsedCsv.body].sort((a, b) => {
      const av = a[colIndex] ?? "";
      const bv = b[colIndex] ?? "";
      const an = Number(av);
      const bn = Number(bv);
      if (av !== "" && bv !== "" && Number.isFinite(an) && Number.isFinite(bn)) {
        return (an - bn) * factor;
      }
      return av.localeCompare(bv) * factor;
    });
  }, [parsedCsv, sortState]);

  const parsedJson = useMemo(() => {
    if (language !== "json") return null;
    return parseJsonSafe(content);
  }, [language, content]);

  const canShowInteractive =
    (language === "csv" && parsedCsv !== null) ||
    (language === "json" && parsedJson?.ok === true) ||
    (language === "diff" && content.trim().length > 0);

  const showCode = viewMode === "code" || !canShowInteractive;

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

  const handleDownloadCsv = () => {
    const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "data.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleToggleSort = (colIndex: number) => {
    setSortState((prev) => {
      if (!prev || prev.colIndex !== colIndex) {
        return { colIndex, direction: "asc" };
      }
      if (prev.direction === "asc") {
        return { colIndex, direction: "desc" };
      }
      return null;
    });
  };

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/50 px-3.5 py-2 text-xs text-muted-foreground">
        <span className="font-mono lowercase">{language}</span>
        <div className="flex items-center gap-1.5">
          {language === "csv" && parsedCsv && (
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              aria-label="Download CSV file"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Download CSV</span>
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              setViewMode((prev) =>
                prev === "interactive" ? "code" : "interactive"
              )
            }
            disabled={!canShowInteractive}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
            aria-label={
              showCode
                ? `Show ${VIEW_LABELS[language]} view`
                : "Show raw code view"
            }
          >
            {showCode ? (
              <>
                <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>{VIEW_LABELS[language]}</span>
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

      {showCode ? (
        <div className="bg-zinc-950">
          <SyntaxHighlighter
            style={atomDark}
            language={language}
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
      ) : language === "csv" && parsedCsv ? (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-border text-sm">
            <thead className="bg-muted/70">
              <tr>
                {parsedCsv.headers.map((header, idx) => (
                  <th
                    key={`${header}-${idx}`}
                    className="px-3 py-2 text-left text-xs font-medium text-muted-foreground"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleSort(idx)}
                      className="inline-flex cursor-pointer items-center gap-1 hover:text-foreground"
                    >
                      <span>{header}</span>
                      <ArrowUpDown className="h-3 w-3 opacity-60" strokeWidth={1.75} />
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sortedCsvBody.map((row, rowIdx) => (
                <tr key={rowIdx} className="hover:bg-muted/40">
                  {parsedCsv.headers.map((_, colIdx) => (
                    <td key={colIdx} className="px-3 py-2 text-sm">
                      {row[colIdx] ?? ""}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : language === "json" && parsedJson?.ok ? (
        <div className="max-h-96 overflow-auto bg-zinc-950 p-3.5">
          <JsonTreeNode value={parsedJson.value} />
        </div>
      ) : (
        <div className="overflow-x-auto bg-zinc-950 py-2 font-mono text-xs leading-relaxed text-zinc-200">
          {content.split("\n").map((line, idx) => {
            let lineClass = "px-3.5 py-0.5 whitespace-pre";
            if (line.startsWith("+") && !line.startsWith("+++")) {
              lineClass += " bg-emerald-500/10 text-emerald-400";
            } else if (line.startsWith("-") && !line.startsWith("---")) {
              lineClass += " bg-rose-500/10 text-rose-400";
            } else if (line.startsWith("@@")) {
              lineClass += " text-sky-400";
            }
            return (
              <div key={idx} className={lineClass}>
                {line || " "}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
