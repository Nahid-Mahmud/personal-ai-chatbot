import { MAX_SOURCES_PER_QUESTION } from "@/lib/notebookPayload";
import type { NotebookSource } from "@/types/notebook";
import { useEffect, useRef, useState } from "react";

const EMPTY_SOURCES: NotebookSource[] = [];

/** Which videos a question uses. Each video is ticked once, when it first becomes ready. */
export function useSourceSelection(sources: NotebookSource[] = EMPTY_SOURCES) {
  const [tickedIds, setTickedIds] = useState<string[]>([]);
  const seenIdsRef = useRef(new Set<string>());

  useEffect(() => {
    const readyIds = sources.filter((source) => source.status === "ready").map((source) => source.id);
    const newIds = readyIds.filter((id) => !seenIdsRef.current.has(id));
    if (newIds.length === 0) return;

    newIds.forEach((id) => seenIdsRef.current.add(id));
    setTickedIds((prev) =>
      [...prev.filter((id) => readyIds.includes(id)), ...newIds].slice(0, MAX_SOURCES_PER_QUESTION)
    );
  }, [sources]);

  const selectedIds = sources
    .filter((source) => source.status === "ready" && tickedIds.includes(source.id))
    .map((source) => source.id);

  const toggle = (id: string) => {
    if (selectedIds.includes(id)) {
      setTickedIds(selectedIds.filter((selectedId) => selectedId !== id));
    } else if (selectedIds.length < MAX_SOURCES_PER_QUESTION) {
      setTickedIds([...selectedIds, id]);
    }
  };

  return { selectedIds, toggle };
}
