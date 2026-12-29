import { createAssistantStream } from "@/lib/createAssistantStream";
import { baseApi } from "@/redux/baseApi";
import type { AppDispatch } from "@/redux/store";
import type { ChatApiMessage } from "@/types/chat";
import { callOpenRouter, OpenRouterError, type StreamResult } from "@/utils/callOpenRouter";
import { getFriendlyErrorMessage } from "@/utils/getFriendlyErrorMessage";

/** Matches backend `ChatCompletionRequest` schema (`app/schemas/chat.py`). */
export type SendChatPayload = {
  model: string;
  messages: Array<Pick<ChatApiMessage, "role" | "content">>;
  reasoning?: { enabled: boolean };
  context_id?: string;
};

export type ChatApiError = {
  status?: number;
  message: string;
  aborted?: boolean;
};

/** Matches backend `ChatTitleRequest` schema (`app/schemas/chat.py`). */
export type GenerateTitlePayload = {
  model: string;
  user_message: string;
  assistant_message?: string;
  attachment_names?: string[];
};

/** Matches backend `ChatTitleResponse` schema (`app/schemas/chat.py`). */
export type GenerateTitleResponse = {
  title: string;
};

function payloadHasAttachments(messages: SendChatPayload["messages"]): boolean {
  return messages.some((msg) => Array.isArray(msg.content) && msg.content.some((part) => part.type !== "text"));
}

/**
 * Streaming chat endpoint backed by `POST /api/v1/chat` (`app/api/routes/chat.py`).
 * Uses `queryFn` with native `fetch` because `axiosBaseQuery` buffers responses
 * instead of exposing a browser `ReadableStream`.
 */
export const chatApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    sendChatMessage: builder.mutation<StreamResult, SendChatPayload>({
      queryFn: async (arg, api) => {
        const dispatch = api.dispatch as AppDispatch;
        const stream = createAssistantStream(dispatch);

        try {
          const result = await callOpenRouter(arg.messages, arg.model, stream.push, api.signal, {
            reasoning: arg.reasoning,
            contextId: arg.context_id,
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

          const hasAttachments = payloadHasAttachments(arg.messages);
          const errorText = getFriendlyErrorMessage(error, hasAttachments);
          stream.fail(errorText);
          console.warn("Chat request failed:", error);

          const status = error instanceof OpenRouterError ? error.status : undefined;
          return {
            error: {
              status,
              message: errorText,
            } satisfies ChatApiError,
          };
        } finally {
          stream.finish();
        }
      },
    }),

    generateChatTitle: builder.mutation<GenerateTitleResponse, GenerateTitlePayload>({
      query: (data) => ({
        url: "/chat/title",
        method: "POST",
        data,
      }),
    }),
  }),
  overrideExisting: false,
});

export const { useSendChatMessageMutation, useGenerateChatTitleMutation } = chatApi;
