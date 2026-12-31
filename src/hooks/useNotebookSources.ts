import { notebookApi } from "@/redux/features/notebook/notebook.api";
import { useAppDispatch } from "@/redux/hooks";
import type { NotebookSource } from "@/types/notebook";
import { getEndpointUrl } from "@/utils/callOpenRouter";
import { useEffect } from "react";

const RECONNECT_DELAY_MS = 5000;
/** Matches backend `STALE_INGESTION_MINUTES` (`app/core/ai_models.py`). */
const STALE_INGESTION_MS = 15 * 60 * 1000;

const { useQueryState, useQuerySubscription } = notebookApi.endpoints.getNotebookSources;

const isIngesting = (source: NotebookSource) =>
  source.status === "pending" || source.status === "processing";

const isStuck = (source: NotebookSource) =>
  isIngesting(source) && Date.now() - Date.parse(source.updated_at) > STALE_INGESTION_MS;

/** The backend accepts a retry only for failed sources and for ones stuck mid-ingestion. */
export const canRetrySource = (source: NotebookSource) => source.status === "failed" || isStuck(source);

/** A notebook's sources, kept live by server events while any of them is still being ingested. */
export function useNotebookSources(notebookId: string) {
  const dispatch = useAppDispatch();
  const query = useQueryState(notebookId);
  const shouldListen = query.currentData?.some((source) => isIngesting(source) && !isStuck(source)) ?? false;
  const { refetch } = useQuerySubscription(notebookId);

  useEffect(() => {
    if (!shouldListen) return;

    let events: EventSource | undefined;
    let reconnectTimer: number | undefined;
    let isStopped = false;
    let isSyncing = false;
    let hasChanged = false;

    const sync = async () => {
      hasChanged = true;
      if (isSyncing) return; // the loop below picks the change up
      isSyncing = true;
      while (hasChanged && !isStopped) {
        hasChanged = false;
        // RTK Query ignores a refetch while a request is running, so wait for that one first.
        await dispatch(notebookApi.util.getRunningQueryThunk("getNotebookSources", notebookId));
        await refetch();
      }
      isSyncing = false;
    };

    const connect = () => {
      const source = new EventSource(getEndpointUrl(`/notebooks/${notebookId}/sources/events`), {
        withCredentials: true,
      });
      events = source;
      source.addEventListener("sources_changed", () => void sync());
      source.onerror = () => {
        // The browser reconnects by itself unless the server answered with an error, such as 401.
        if (source.readyState !== EventSource.CLOSED) return;
        reconnectTimer = window.setTimeout(async () => {
          await sync(); // axios refreshes an expired login here
          if (!isStopped) connect();
        }, RECONNECT_DELAY_MS);
      };
    };

    connect();
    return () => {
      isStopped = true;
      window.clearTimeout(reconnectTimer);
      events?.close();
    };
  }, [dispatch, notebookId, refetch, shouldListen]);

  return { ...query, refetch };
}
