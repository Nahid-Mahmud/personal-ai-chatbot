import type { HighlightRect } from "@/types/notebook";

export interface PdfTextLine {
  text: string;
  rect: HighlightRect;
}

const STOP_WORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "been", "being", "but", "by",
  "can", "could", "did", "do", "does", "for", "from", "had", "has", "have",
  "he", "her", "here", "his", "how", "if", "in", "into", "is", "it", "its",
  "may", "might", "more", "most", "no", "not", "of", "on", "or", "other",
  "our", "out", "she", "should", "so", "some", "such", "than", "that", "the",
  "their", "them", "then", "there", "these", "they", "this", "those", "to",
  "too", "up", "very", "was", "we", "were", "what", "when", "where", "which",
  "who", "will", "with", "would", "you", "your",
]);

const SENTENCE_BREAK_REGEX = /[.!?]\s+/;
const TRAILING_CITATIONS_REGEX = /(?:\s*\[\d+\])+\s*[,;:—–-]*\s*$/;
const BLOCK_SELECTOR = "p, li, blockquote, td, h1, h2, h3, h4, h5, h6";
const Y_MATCH_TOLERANCE = 0.008;

/**
 * Extracts the clause/sentence immediately supporting a clicked `[n]` citation
 * button inside a rendered markdown message block.
 */
export function extractClaimContext(button: HTMLElement): string | undefined {
  const block = button.closest(BLOCK_SELECTOR);
  if (!block || typeof document === "undefined") return undefined;

  const beforeRange = document.createRange();
  beforeRange.setStart(block, 0);
  beforeRange.setEndBefore(button);
  const rawBefore = beforeRange.toString().replace(/\s+/g, " ").replace(TRAILING_CITATIONS_REGEX, "").trim();

  const beforeClaim = sliceLastSentence(rawBefore);
  if (beforeClaim.length >= 10) return beforeClaim;

  const afterRange = document.createRange();
  afterRange.setStartAfter(button);
  afterRange.setEnd(block, block.childNodes.length);
  const rawAfter = afterRange
    .toString()
    .replace(/\s+/g, " ")
    .replace(/^(?:\[\d+\]\s*)+/, "")
    .replace(/^[,;:—–.\s]+/, "")
    .trim();

  const afterClaim = rawAfter.split(SENTENCE_BREAK_REGEX)[0]?.trim() ?? "";
  return afterClaim || beforeClaim || undefined;
}

function sliceLastSentence(text: string): string {
  // Split on sentence boundaries and also separate from earlier unrelated citations
  // (adjacent citations like `[2][3]` were already stripped from the tail).
  const parts = text.split(/(?:[.!?]\s+|\[\d+\]\s*)/);
  const last = parts[parts.length - 1]?.trim() ?? "";
  return last || text;
}

export function tokenizeForMatch(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9+]+/g, " ")
    .split(" ")
    .filter((token) => token.length >= 2 && !STOP_WORDS.has(token));
}

function tokensMatch(claimToken: string, lineToken: string): boolean {
  if (claimToken === lineToken) return true;
  if (claimToken.length >= 4 && lineToken.length >= 4) {
    const shorter = claimToken.length <= lineToken.length ? claimToken : lineToken;
    const longer = claimToken.length <= lineToken.length ? lineToken : claimToken;
    // Allow simple English inflections/plurals (e.g. "languages" <-> "language").
    if (longer.startsWith(shorter) && longer.length - shorter.length <= 3) {
      return true;
    }
  }
  return false;
}

function rectOverlapsChunk(lineRect: HighlightRect, chunkRects: HighlightRect[]): boolean {
  const lineTop = lineRect.y;
  const lineBottom = lineRect.y + lineRect.h;
  const lineCenterY = (lineTop + lineBottom) / 2;
  const lineLeft = lineRect.x;
  const lineRight = lineRect.x + lineRect.w;

  return chunkRects.some((chunk) => {
    if (chunk.page !== lineRect.page) return false;
    const chunkTop = chunk.y - Y_MATCH_TOLERANCE;
    const chunkBottom = chunk.y + chunk.h + Y_MATCH_TOLERANCE;
    const yMatch =
      (lineCenterY >= chunkTop && lineCenterY <= chunkBottom) ||
      Math.min(lineBottom, chunkBottom) - Math.max(lineTop, chunkTop) > lineRect.h * 0.25;
    if (!yMatch) return false;

    const xOverlap = Math.min(lineRight, chunk.x + chunk.w + 0.02) - Math.max(lineLeft, chunk.x - 0.02);
    return xOverlap > 0;
  });
}

function buildBigrams(tokens: string[]): Set<string> {
  const bigrams = new Set<string>();
  for (let i = 0; i < tokens.length - 1; i++) {
    bigrams.add(`${tokens[i]} ${tokens[i + 1]}`);
  }
  return bigrams;
}

/**
 * Narrows chunk-level PDF highlight rects down to the specific line(s) that best
 * match the clicked citation's claim text. Falls back to `chunkRects` if no line
 * has a meaningful match.
 */
export function refineHighlightsForClaim(
  lines: PdfTextLine[],
  chunkRects: HighlightRect[],
  claimText: string | undefined,
): HighlightRect[] {
  if (!claimText || chunkRects.length === 0 || lines.length === 0) {
    return chunkRects;
  }

  const claimTokens = tokenizeForMatch(claimText);
  if (claimTokens.length === 0) return chunkRects;

  const uniqueClaimTokens = Array.from(new Set(claimTokens));
  const claimBigrams = buildBigrams(claimTokens);

  const candidates = lines.filter((line) => rectOverlapsChunk(line.rect, chunkRects));
  if (candidates.length <= 1) return chunkRects;

  const tokenizedCandidates = candidates.map((line) => {
    const tokens = tokenizeForMatch(line.text);
    return { line, tokens, bigrams: buildBigrams(tokens) };
  });

  // Document frequency across candidate lines so distinctive words outweigh common ones.
  const docFreq = new Map<string, number>();
  for (const claimToken of uniqueClaimTokens) {
    let count = 0;
    for (const candidate of tokenizedCandidates) {
      if (candidate.tokens.some((t) => tokensMatch(claimToken, t))) {
        count++;
      }
    }
    docFreq.set(claimToken, count);
  }

  const scored = tokenizedCandidates.map(({ line, tokens, bigrams }) => {
    let score = 0;
    let matchedTerms = 0;

    for (const claimToken of uniqueClaimTokens) {
      const hasExact = tokens.includes(claimToken);
      const hasMatch = hasExact || tokens.some((t) => tokensMatch(claimToken, t));
      if (!hasMatch) continue;

      matchedTerms++;
      const freq = docFreq.get(claimToken) ?? 1;
      const idf = Math.log((candidates.length + 1) / (freq + 0.5)) + 1;
      const specificity = /\d/.test(claimToken) ? 1.4 : 1;
      const exactBonus = hasExact ? 1.15 : 0.9;
      score += idf * specificity * exactBonus;
    }

    for (const bigram of claimBigrams) {
      if (bigrams.has(bigram)) {
        score += 1.5;
      }
    }

    return { rect: line.rect, score, matchedTerms };
  });

  const maxScore = Math.max(...scored.map((s) => s.score));
  const bestMatches = scored.filter((s) => s.matchedTerms > 0);
  if (bestMatches.length === 0 || maxScore < 1.2) {
    return chunkRects;
  }

  const keepThreshold = maxScore >= 2.5 ? maxScore * 0.6 : maxScore * 0.9;
  const selected = bestMatches
    .filter((s) => s.score >= keepThreshold)
    .map((s) => s.rect);

  return selected.length > 0 ? selected : chunkRects;
}

export interface PdfTextItemLike {
  str: string;
  transform: number[];
  width: number;
  height?: number;
}

/**
 * Groups pdf.js text items on a page into normalized visual lines (`[0..1]` coords).
 */
export function groupPdfTextItemsIntoLines(
  items: PdfTextItemLike[],
  pageNumber: number,
  viewportWidth: number,
  viewportHeight: number,
  transformPoint: (itemTransform: number[]) => number[],
): PdfTextLine[] {
  if (viewportWidth <= 0 || viewportHeight <= 0) return [];

  const positioned: Array<{ text: string; rect: HighlightRect }> = [];
  for (const item of items) {
    const text = item.str;
    if (!text || !text.trim()) continue;
    const t = transformPoint(item.transform);
    const heightPx = Math.hypot(t[2], t[3]) || item.height || 10;
    const xPx = t[4];
    const yPx = t[5] - heightPx;
    const wPx = item.width || 0;

    positioned.push({
      text,
      rect: {
        page: pageNumber,
        x: Math.max(0, Math.min(1, xPx / viewportWidth)),
        y: Math.max(0, Math.min(1, yPx / viewportHeight)),
        w: Math.max(0, Math.min(1, wPx / viewportWidth)),
        h: Math.max(0, Math.min(1, heightPx / viewportHeight)),
      },
    });
  }

  positioned.sort((a, b) => a.rect.y - b.rect.y || a.rect.x - b.rect.x);

  const lines: PdfTextLine[] = [];
  for (const item of positioned) {
    const prev = lines[lines.length - 1];
    const sameLine =
      prev !== undefined &&
      Math.abs(item.rect.y - prev.rect.y) < Math.max(prev.rect.h, item.rect.h) * 0.55;

    if (sameLine) {
      const left = Math.min(prev.rect.x, item.rect.x);
      const top = Math.min(prev.rect.y, item.rect.y);
      const right = Math.max(prev.rect.x + prev.rect.w, item.rect.x + item.rect.w);
      const bottom = Math.max(prev.rect.y + prev.rect.h, item.rect.y + item.rect.h);
      const needsSpace = item.rect.x - (prev.rect.x + prev.rect.w) > 0.002 && !prev.text.endsWith(" ");
      lines[lines.length - 1] = {
        text: `${prev.text}${needsSpace ? " " : ""}${item.text}`,
        rect: {
          page: pageNumber,
          x: left,
          y: top,
          w: right - left,
          h: bottom - top,
        },
      };
    } else {
      lines.push({ text: item.text, rect: item.rect });
    }
  }

  return lines;
}
