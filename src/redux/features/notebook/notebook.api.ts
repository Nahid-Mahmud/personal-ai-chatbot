import { createAssistantStream } from "@/lib/createAssistantStream";
import type { NotebookChatTurn } from "@/lib/notebookPayload";
import { baseApi } from "@/redux/baseApi";
import type { ChatApiError } from "@/redux/features/chat/chat.api";
import {
  addNotebookMessage,
  appendNotebookMessageContent,
  appendNotebookMessageReasoning,
  clearNotebookChat,
  finalizeNotebookMessageReasoning,
} from "@/redux/features/notebookChatSlice";
import type { AppDispatch } from "@/redux/store";
import type { Citation, Notebook, NotebookSource, NotebookSourceUrl } from "@/types/notebook";
import { OpenRouterError, streamChatEndpoint, type StreamResult } from "@/utils/callOpenRouter";
import { getFriendlyErrorMessage } from "@/utils/getFriendlyErrorMessage";

/** Matches backend `NotebookCreate` schema (`app/schemas/notebook.py`). */
export type CreateNotebookPayload = {
  title: string;
};

/** Matches backend `NotebookUpdate` schema (`app/schemas/notebook.py`). */
export type UpdateNotebookPayload = {
  id: string;
  title: string;
};

/** Matches backend `SourceCreate` schema (`app/schemas/notebook.py`). */
export type AddNotebookSourcePayload = {
  notebookId: string;
  url: string;
};

export type UploadNotebookSourcePayload = {
  notebookId: string;
  file: File;
};

export type NotebookSourceArg = {
  notebookId: string;
  sourceId: string;
};

/** Matches backend `SourceUpdate` schema (`app/schemas/notebook.py`). */
export type UpdateNotebookSourcePayload = NotebookSourceArg & {
  is_selected: boolean;
};

/** Matches backend `NotebookChatRequest` schema (`app/schemas/notebook.py`). */
export type AskNotebookPayload = {
  notebookId: string;
  model: string;
  source_ids: string[];
  messages: NotebookChatTurn[];
  reasoning?: { enabled: boolean };
};

const sourceListTag = (notebookId: string) => ({
  type: "NotebookSource" as const,
  id: `LIST-${notebookId}`,
});

/** 404 and 409 details name the exact problem, e.g. a selected source that is not ready. */
function getAskErrorMessage(error: unknown): string {
  if (error instanceof OpenRouterError && error.detail && (error.status === 404 || error.status === 409)) {
    return error.detail;
  }
  return getFriendlyErrorMessage(error);
}

/**
 * Notebook endpoints backed by `/api/v1/notebooks` (`app/api/routes/notebooks.py`).
 * Responses are returned directly without an `ApiResponse` wrapper.
 */
export const notebookApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getNotebooks: builder.query<Notebook[], void>({
      query: () => ({
        url: "/notebooks",
        method: "GET",
      }),
      providesTags: (result = []) => [
        ...result.map(({ id }) => ({ type: "Notebook" as const, id })),
        { type: "Notebook" as const, id: "LIST" },
      ],
    }),

    getNotebook: builder.query<Notebook, string>({
      query: (id) => ({
        url: `/notebooks/${id}`,
        method: "GET",
      }),
      providesTags: (_result, _error, id) => [{ type: "Notebook", id }],
    }),

    createNotebook: builder.mutation<Notebook, CreateNotebookPayload>({
      query: (data) => ({
        url: "/notebooks",
        method: "POST",
        data,
      }),
      invalidatesTags: [{ type: "Notebook", id: "LIST" }],
    }),

    updateNotebook: builder.mutation<Notebook, UpdateNotebookPayload>({
      query: ({ id, ...data }) => ({
        url: `/notebooks/${id}`,
        method: "PATCH",
        data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Notebook", id },
        { type: "Notebook", id: "LIST" },
      ],
    }),

    deleteNotebook: builder.mutation<void, string>({
      query: (id) => ({
        url: `/notebooks/${id}`,
        method: "DELETE",
      }),
      // Only the list: refetching the deleted notebook itself would return a 404.
      invalidatesTags: [{ type: "Notebook", id: "LIST" }],
      async onQueryStarted(notebookId, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(clearNotebookChat({ notebookId }));
        } catch {
          // Keep the chat history if the notebook was not deleted.
        }
      },
    }),

    getNotebookSources: builder.query<NotebookSource[], string>({
      query: (notebookId) => ({
        url: `/notebooks/${notebookId}/sources`,
        method: "GET",
      }),
      providesTags: (result = [], _error, notebookId) => [
        ...result.map(({ id }) => ({ type: "NotebookSource" as const, id })),
        sourceListTag(notebookId),
      ],
    }),

    getNotebookSource: builder.query<NotebookSource, NotebookSourceArg>({
      query: ({ notebookId, sourceId }) => ({
        url: `/notebooks/${notebookId}/sources/${sourceId}`,
        method: "GET",
      }),
      providesTags: (_result, _error, { sourceId }) => [{ type: "NotebookSource", id: sourceId }],
    }),

    addNotebookSource: builder.mutation<NotebookSource, AddNotebookSourcePayload>({
      query: ({ notebookId, ...data }) => ({
        url: `/notebooks/${notebookId}/sources`,
        method: "POST",
        data,
      }),
      invalidatesTags: (_result, _error, { notebookId }) => [sourceListTag(notebookId)],
    }),

    uploadNotebookSource: builder.mutation<NotebookSource, UploadNotebookSourcePayload>({
      query: ({ notebookId, file }) => {
        const formData = new FormData();
        formData.append("file", file);
        return {
          url: `/notebooks/${notebookId}/sources/upload`,
          method: "POST",
          data: formData,
        };
      },
      invalidatesTags: (_result, _error, { notebookId }) => [sourceListTag(notebookId)],
    }),

    getNotebookSourceUrl: builder.query<NotebookSourceUrl, NotebookSourceArg>({
      query: ({ notebookId, sourceId }) => ({
        url: `/notebooks/${notebookId}/sources/${sourceId}/url`,
        method: "GET",
      }),
      keepUnusedDataFor: 600,
    }),

    updateNotebookSource: builder.mutation<NotebookSource, UpdateNotebookSourcePayload>({
      query: ({ notebookId, sourceId, ...data }) => ({
        url: `/notebooks/${notebookId}/sources/${sourceId}`,
        method: "PATCH",
        data,
      }),
      invalidatesTags: (_result, _error, { notebookId }) => [sourceListTag(notebookId)],
      // Shows the tick at once instead of after the request.
      async onQueryStarted({ notebookId, sourceId, is_selected }, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          notebookApi.util.updateQueryData("getNotebookSources", notebookId, (sources) => {
            const source = sources.find(({ id }) => id === sourceId);
            if (source) source.is_selected = is_selected;
          })
        );
        try {
          await queryFulfilled;
        } catch {
          patch.undo();
        }
      },
    }),

    retryNotebookSource: builder.mutation<NotebookSource, NotebookSourceArg>({
      query: ({ notebookId, sourceId }) => ({
        url: `/notebooks/${notebookId}/sources/${sourceId}/retry`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, { notebookId, sourceId }) => [
        { type: "NotebookSource", id: sourceId },
        sourceListTag(notebookId),
      ],
    }),

    deleteNotebookSource: builder.mutation<void, NotebookSourceArg>({
      query: ({ notebookId, sourceId }) => ({
        url: `/notebooks/${notebookId}/sources/${sourceId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, { notebookId }) => [sourceListTag(notebookId)],
    }),

    /**
     * Streams the answer into `notebookChatSlice`. The caller adds the user's question first.
     * Uses `queryFn` for the same reason as `sendChatMessage` in `chat.api.ts`.
     */
    askNotebook: builder.mutation<StreamResult, AskNotebookPayload>({
      queryFn: async ({ notebookId, ...body }, api) => {
        let citations: Citation[] = [];
        const stream = createAssistantStream(api.dispatch as AppDispatch, {
          // Citations arrive before any text, so they are set by the time a message is added.
          addMessage: (message) =>
            addNotebookMessage({
              notebookId,
              message: message.isError ? message : { ...message, citations },
            }),
          appendMessageContent: (payload) => appendNotebookMessageContent({ notebookId, ...payload }),
          appendMessageReasoning: (payload) => appendNotebookMessageReasoning({ notebookId, ...payload }),
          finalizeMessageReasoning: (payload) =>
            finalizeNotebookMessageReasoning({ notebookId, ...payload }),
        });

        try {
          const result = await streamChatEndpoint({
            path: `/notebooks/${notebookId}/chat`,
            body,
            onChunk: stream.push,
            onSources: (sources) => {
              citations = sources;
            },
            signal: api.signal,
          });
          stream.finish(result);
          return { data: result };
        } catch (error) {
          if (error instanceof Error && error.name === "AbortError") {
            stream.finish();
            return {
              error: {
                message: "Request aborted.",
                aborted: true,
              } satisfies ChatApiError,
            };
          }

          const message = getAskErrorMessage(error);
          stream.fail(message);
          return {
            error: {
              status: error instanceof OpenRouterError ? error.status : undefined,
              message,
            } satisfies ChatApiError,
          };
        }
      },
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetNotebooksQuery,
  useGetNotebookQuery,
  useCreateNotebookMutation,
  useUpdateNotebookMutation,
  useDeleteNotebookMutation,
  useGetNotebookSourcesQuery,
  useGetNotebookSourceQuery,
  useAddNotebookSourceMutation,
  useUploadNotebookSourceMutation,
  useGetNotebookSourceUrlQuery,
  useUpdateNotebookSourceMutation,
  useRetryNotebookSourceMutation,
  useDeleteNotebookSourceMutation,
  useAskNotebookMutation,
} = notebookApi;
