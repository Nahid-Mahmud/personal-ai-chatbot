const FLOWCHART_HEADER_RE = /^(?:flowchart|graph)\b/i;
const SKIP_LINE_RE = /^(?:%%|style\b|classDef\b|class\b|linkStyle\b|click\b|subgraph\b|end\b|direction\b)/i;
const RISKY_EDGE_LABEL_RE = /["()[\]{}:;<>=]/;
const RISKY_NODE_LABEL_RE = /["()[\]{}:;<>=/]/;

const EDGE_LABEL_RE = /((?:<)?[-=.]+(?:>|x|o)?\s*)\|([^|\n]+)\|/g;

const NODE_DELIMITERS: ReadonlyArray<readonly [open: string, close: string]> = [
  ["(((", ")))"],
  ["((", "))"],
  ["([", "])"],
  ["[[", "]]"],
  ["[(", ")]"],
  ["{{", "}}"],
  ["[", "]"],
  ["(", ")"],
  ["{", "}"],
];

function isAlreadyQuoted(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 2 || !trimmed.startsWith('"') || !trimmed.endsWith('"')) {
    return false;
  }
  const inner = trimmed.slice(1, -1);
  return !inner.includes('"');
}

function escapeAndQuote(text: string): string {
  const escaped = text.trim().replace(/"/g, "#quot;");
  return `"${escaped}"`;
}

function sanitizeEdgeLabels(line: string): string {
  return line.replace(EDGE_LABEL_RE, (full, prefix: string, label: string) => {
    if (isAlreadyQuoted(label) || !RISKY_EDGE_LABEL_RE.test(label)) {
      return full;
    }
    return `${prefix}|${escapeAndQuote(label)}|`;
  });
}

function findMatchingClose(line: string, startIdx: number, open: string, close: string): number {
  if (open.length > 1) {
    return line.indexOf(close, startIdx);
  }

  let depth = 1;
  let inQuotes = false;
  for (let i = startIdx; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
      continue;
    }
    if (inQuotes) continue;
    if (ch === open) {
      depth += 1;
    } else if (ch === close) {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function sanitizeNodeLabels(line: string): string {
  let result = "";
  let i = 0;

  while (i < line.length) {
    // Skip quoted strings and edge labels |...|
    if (line[i] === '"') {
      const endQuote = line.indexOf('"', i + 1);
      if (endQuote === -1) {
        result += line.slice(i);
        break;
      }
      result += line.slice(i, endQuote + 1);
      i = endQuote + 1;
      continue;
    }

    if (line[i] === "|") {
      const endPipe = line.indexOf("|", i + 1);
      if (endPipe === -1) {
        result += line.slice(i);
        break;
      }
      result += line.slice(i, endPipe + 1);
      i = endPipe + 1;
      continue;
    }

    // Match node identifier followed by an opening shape delimiter
    const idMatch = /^[A-Za-z_][A-Za-z0-9_-]*/.exec(line.slice(i));
    if (idMatch) {
      const prevChar = i > 0 ? line[i - 1] : " ";
      const isBoundary = /[\s>|&;]/.test(prevChar);
      if (isBoundary) {
        const afterId = i + idMatch[0].length;
        const delim = NODE_DELIMITERS.find(([open]) => line.startsWith(open, afterId));
        if (delim) {
          const [open, close] = delim;
          const contentStart = afterId + open.length;
          const closeIdx = findMatchingClose(line, contentStart, open, close);
          if (closeIdx !== -1) {
            const inner = line.slice(contentStart, closeIdx);
            const sanitizedInner =
              !isAlreadyQuoted(inner) && RISKY_NODE_LABEL_RE.test(inner)
                ? escapeAndQuote(inner)
                : inner;
            result += `${idMatch[0]}${open}${sanitizedInner}${close}`;
            i = closeIdx + close.length;
            continue;
          }
        }
      }
    }

    result += line[i];
    i += 1;
  }

  return result;
}

function isFlowchartDiagram(lines: string[]): boolean {
  let inFrontmatter = false;
  for (let idx = 0; idx < lines.length; idx += 1) {
    const trimmed = lines[idx].trim();
    if (!trimmed || trimmed.startsWith("%%")) continue;
    if (idx === 0 && trimmed === "---") {
      inFrontmatter = true;
      continue;
    }
    if (inFrontmatter) {
      if (trimmed === "---") inFrontmatter = false;
      continue;
    }
    return FLOWCHART_HEADER_RE.test(trimmed);
  }
  return false;
}

/**
 * Sanitizes common LLM-generated Mermaid flowchart syntax issues (such as unescaped
 * quotes inside edge labels or unquoted special characters in node labels) so
 * Mermaid can render diagrams that would otherwise fail to parse.
 */
export function sanitizeMermaidContent(raw: string): string {
  const lines = raw.split(/\r?\n/);
  if (!isFlowchartDiagram(lines)) {
    return raw;
  }

  let changed = false;
  const sanitizedLines = lines.map((line) => {
    const trimmed = line.trim();
    if (!trimmed || SKIP_LINE_RE.test(trimmed) || FLOWCHART_HEADER_RE.test(trimmed)) {
      return line;
    }
    const next = sanitizeNodeLabels(sanitizeEdgeLabels(line));
    if (next !== line) changed = true;
    return next;
  });

  return changed ? sanitizedLines.join("\n") : raw;
}
