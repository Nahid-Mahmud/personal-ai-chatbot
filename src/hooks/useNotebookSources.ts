import { notebookApi } from "@/redux/features/notebook/notebook.api";
import type { NotebookSource } from "@/types/notebook";

const POLL_INTERVAL_MS = 2500;
/** Matches backend `STALE_INGESTION_MINUTES` (`app/core/ai_models.py`). */
const STALE_INGESTION_MS = 15 * 60 * 1000;

const { useQueryState, useQuerySubscription } = notebookApi.endpoints.getNotebookSources;

const isIngesting = (source: NotebookSource) =>
  source.status === "pending" || source.status === "processing";

const isStuck = (source: NotebookSource) =>
  isIngesting(source) && Date.now() - Date.parse(source.updated_at) > STALE_INGESTION_MS;

/** The backend accepts a retry only for failed sources and for ones stuck mid-ingestion. */
export const canRetrySource = (source: NotebookSource) => source.status === "failed" || isStuck(source);

/** A notebook's sources, polled while any of them is still being ingested. */
export function useNotebookSources(notebookId: string) {
  const query = useQueryState(notebookId);
  const shouldPoll = query.currentData?.some((source) => isIngesting(source) && !isStuck(source)) ?? false;

  const { refetch } = useQuerySubscription(notebookId, {
    pollingInterval: shouldPoll ? POLL_INTERVAL_MS : 0,
    skipPollingIfUnfocused: true,
  });  

  return { ...query, refetch };
}
