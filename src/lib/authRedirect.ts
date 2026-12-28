export function getSafeNextPath(raw: string | null | undefined, fallback = "/chat"): string {
  if (typeof raw !== "string") return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//")) return fallback;
  return raw;
}
