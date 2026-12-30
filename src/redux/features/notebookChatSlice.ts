import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "@/redux/store";
import type { NotebookMessage } from "@/types/notebook";

interface NotebookChatState {
  byNotebook: Record<string, NotebookMessage[]>;
}

type MessageChunk = { notebookId: string; id: string; chunk: string };

const EMPTY_MESSAGES: NotebookMessage[] = [];

const initialState: NotebookChatState = {
  byNotebook: {},
};

const findMessage = (state: NotebookChatState, notebookId: string, id: string) =>
  state.byNotebook[notebookId]?.find((message) => message.id === id);

const notebookChatSlice = createSlice({
  name: "notebookChat",
  initialState,
  reducers: {
    addNotebookMessage: (
      state,
      action: PayloadAction<{ notebookId: string; message: NotebookMessage }>
    ) => {
      const { notebookId, message } = action.payload;
      const thread = state.byNotebook[notebookId];
      if (thread) {
        thread.push(message);
      } else if (message.role === "user") {
        // Only a question starts a thread, so a late answer cannot recreate a deleted one.
        state.byNotebook[notebookId] = [message];
      }
    },
    appendNotebookMessageContent: (state, action: PayloadAction<MessageChunk>) => {
      const { notebookId, id, chunk } = action.payload;
      const message = findMessage(state, notebookId, id);
      if (message) message.content += chunk;
    },
    appendNotebookMessageReasoning: (state, action: PayloadAction<MessageChunk>) => {
      const { notebookId, id, chunk } = action.payload;
      const message = findMessage(state, notebookId, id);
      if (!message) return;
      message.reasoning = (message.reasoning ?? "") + chunk;
      message.isReasoningStreaming = true;
    },
    finalizeNotebookMessageReasoning: (
      state,
      action: PayloadAction<{ notebookId: string; id: string; durationMs?: number }>
    ) => {
      const { notebookId, id, durationMs } = action.payload;
      const message = findMessage(state, notebookId, id);
      if (!message) return;
      message.isReasoningStreaming = false;
      if (durationMs !== undefined) message.reasoningDurationMs = durationMs;
    },
    clearNotebookChat: (state, action: PayloadAction<{ notebookId: string }>) => {
      delete state.byNotebook[action.payload.notebookId];
    },
  },
});

export const {
  addNotebookMessage,
  appendNotebookMessageContent,
  appendNotebookMessageReasoning,
  finalizeNotebookMessageReasoning,
  clearNotebookChat,
} = notebookChatSlice.actions;

export const selectNotebookMessages =
  (notebookId: string) =>
  (state: RootState): NotebookMessage[] =>
    state.notebookChat?.byNotebook[notebookId] ?? EMPTY_MESSAGES;

export default notebookChatSlice.reducer;
