import { MAX_SOURCES_PER_QUESTION } from "@/lib/notebookPayload";
import { getErrorMessage } from "@/redux/errors";
import { useUpdateNotebookSourceMutation } from "@/redux/features/notebook/notebook.api";
import type { NotebookSource } from "@/types/notebook";
import { toast } from "react-toastify";

const EMPTY_SOURCES: NotebookSource[] = [];

/** Which videos a question uses. The choice is saved with each video in the database. */
export function useSourceSelection(sources: NotebookSource[] = EMPTY_SOURCES) {
  const [updateSource] = useUpdateNotebookSourceMutation();

  const selectedIds = sources
    .filter((source) => source.status === "ready" && source.is_selected)
    .map((source) => source.id)
    .slice(0, MAX_SOURCES_PER_QUESTION);

  const toggle = async (id: string) => {
    const source = sources.find((item) => item.id === id);
    const isSelected = selectedIds.includes(id);
    if (!source || (!isSelected && selectedIds.length >= MAX_SOURCES_PER_QUESTION)) return;

    try {
      await updateSource({
        notebookId: source.notebook_id,
        sourceId: id,
        is_selected: !isSelected,
      }).unwrap();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to save your selection. Please try again."));
    }
  };

  return { selectedIds, toggle };
}
