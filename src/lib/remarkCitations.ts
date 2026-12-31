import type { Citation } from "@/types/notebook";

interface MarkdownNode {
  type: string;
  value?: string;
  url?: string;
  children?: MarkdownNode[];
  data?: object;
}

const CITATION_REGEX = /\[(\d+)\]/g;
const CODE_REGEX = /(```|~~~)[\s\S]*?(?:\1|$)|(`+)[^`][\s\S]*?\2/g;
const LINK_CLASS_NAME =
  "rounded-sm px-0.5 font-mono text-[0.85em] text-accent-brand no-underline underline-offset-4 hover:underline";

/** `2:14`, or `1:02:14` from one hour. */
export function formatTimestamp(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = String(Math.floor(totalSeconds % 60)).padStart(2, "0");
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}`
    : `${minutes}:${seconds}`;
}

function createCitationLink(citation: Citation): MarkdownNode {
  if (citation.source_type === "pdf") {
    const location = citation.page_number !== null ? `, page ${citation.page_number}` : "";
    return {
      type: "link",
      url: `#pdf-citation-${citation.number}`,
      children: [{ type: "text", value: `[${citation.number}]` }],
      data: {
        hProperties: {
          ariaLabel: `Source ${citation.number}: ${citation.title}${location}`,
          className: LINK_CLASS_NAME,
        },
      },
    };
  }

  if (citation.url) {
    return {
      type: "link",
      url: citation.url,
      children: [{ type: "text", value: `[${citation.number}]` }],
      data: {
        hProperties: {
          target: "_blank",
          rel: "noopener noreferrer",
          ariaLabel: `Source ${citation.number}: ${citation.title} at ${formatTimestamp(citation.start_seconds ?? 0)}`,
          className: LINK_CLASS_NAME,
        },
      },
    };
  }

  return {
    type: "text",
    value: `[${citation.number}]`,
  };
}

function splitText(text: string, citations: Citation[]): MarkdownNode[] {
  const nodes: MarkdownNode[] = [];
  let end = 0;
  for (const match of text.matchAll(CITATION_REGEX)) {
    const citation = citations.find(({ number }) => number === Number(match[1]));
    if (!citation) continue;
    if (match.index > end) nodes.push({ type: "text", value: text.slice(end, match.index) });
    nodes.push(createCitationLink(citation));
    end = match.index + match[0].length;
  }
  if (end < text.length) nodes.push({ type: "text", value: text.slice(end) });
  return nodes;
}

/** Remark plugin that turns each known `[n]` in the text into a link to that moment in the video. */
export function remarkCitations(citations: Citation[]) {
  const visit = (node: MarkdownNode) => {
    if (!node.children || node.type === "link" || node.type === "linkReference") return;
    node.children = node.children.flatMap((child) => {
      if (child.type === "text") return splitText(child.value ?? "", citations);
      visit(child);
      return [child];
    });
  };
  return visit;
}

/** The citations an answer uses, without repeats and in number order. */
export function getCitedSources(content: string, citations: Citation[]) {
  const text = content.replace(CODE_REGEX, "");
  const citedNumbers = new Set(Array.from(text.matchAll(CITATION_REGEX), (match) => Number(match[1])));
  return citations
    .filter(({ number }) => citedNumbers.has(number))
    .sort((a, b) => a.number - b.number);
}
