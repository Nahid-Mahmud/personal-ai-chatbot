import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import {
  Conversation,
  ConversationTitleSource,
  ImageAttachment,
  Message,
  PdfAttachment,
} from "@/types/chat";
import type { RootState } from "@/redux/store";

export interface ChatState {
  conversations: Conversation[];
  activeConversationId: string;
}

const DEFAULT_CONVERSATION_TITLE = "New Chat";
const EMPTY_CONVERSATIONS: Conversation[] = [];

export function deriveTitleFromMessage(
  content: string,
  images?: ImageAttachment[],
  pdfs?: PdfAttachment[]
): string {
  const normalized = content.trim().replace(/\s+/g, " ");
  if (normalized) {
    return normalized.length > 42 ? `${normalized.slice(0, 42)}...` : normalized;
  }
  if (images && images.length > 0) {
    const label = images.length === 1 ? `Image: ${images[0].name}` : `${images.length} images`;
    return label.length > 42 ? `${label.slice(0, 42)}...` : label;
  }
  if (pdfs && pdfs.length > 0) {
    const label = `PDF: ${pdfs[0].name}`;
    return label.length > 42 ? `${label.slice(0, 42)}...` : label;
  }
  return DEFAULT_CONVERSATION_TITLE;
}

export function createEmptyConversation(id?: string, timestamp?: number): Conversation {
  const now = timestamp ?? Date.now();
  return {
    id: id ?? now.toString(),
    title: DEFAULT_CONVERSATION_TITLE,
    titleSource: "default",
    messages: [],
    createdAt: now,
    updatedAt: now,
  };
}

const defaultConversation = createEmptyConversation("default-chat", 0);

const initialState: ChatState = {
  conversations: [defaultConversation],
  activeConversationId: defaultConversation.id,
};

const chatSlice = createSlice({
  name: "chat",
  initialState,
  reducers: {
    createConversation: (state) => {
      const active = state.conversations.find((c) => c.id === state.activeConversationId);
      if (active && !active.messages.some((m) => m.role === "user")) {
        return;
      }
      const next = createEmptyConversation();
      state.conversations.unshift(next);
      state.activeConversationId = next.id;
    },
    selectConversation: (state, action: PayloadAction<{ id: string }>) => {
      const target = state.conversations.find((c) => c.id === action.payload.id);
      if (target) {
        state.activeConversationId = target.id;
      }
    },
    deleteConversation: (state, action: PayloadAction<{ id: string }>) => {
      state.conversations = state.conversations.filter((c) => c.id !== action.payload.id);
      if (state.conversations.length === 0) {
        const fresh = createEmptyConversation();
        state.conversations.push(fresh);
        state.activeConversationId = fresh.id;
        return;
      }
      if (state.activeConversationId === action.payload.id) {
        state.activeConversationId = state.conversations[0].id;
      }
    },
    addMessage: (state, action: PayloadAction<Message>) => {
      let conversation =
        state.conversations.find((c) => c.id === state.activeConversationId) ?? state.conversations[0];
      if (!conversation) {
        conversation = createEmptyConversation();
        state.conversations.unshift(conversation);
        state.activeConversationId = conversation.id;
      }
      conversation.messages.push(action.payload);
      conversation.updatedAt = Date.now();
      if (action.payload.role === "user" && conversation.title === DEFAULT_CONVERSATION_TITLE) {
        conversation.title = deriveTitleFromMessage(
          action.payload.content,
          action.payload.images,
          action.payload.pdfs
        );
        conversation.titleSource = "fallback";
      }
    },
    renameConversation: (
      state,
      action: PayloadAction<{
        id: string;
        title: string;
        source: ConversationTitleSource;
        onlyIfAutoEligible?: boolean;
      }>
    ) => {
      const conversation = state.conversations.find((c) => c.id === action.payload.id);
      if (!conversation) return;
      if (
        action.payload.onlyIfAutoEligible &&
        (conversation.titleSource === "auto" || conversation.titleSource === "manual")
      ) {
        return;
      }
      const nextTitle = action.payload.title.trim();
      if (!nextTitle) return;
      conversation.title = nextTitle;
      conversation.titleSource = action.payload.source;
      if (action.payload.source === "manual") {
        conversation.updatedAt = Date.now();
      }
    },
    appendMessageContent: (state, action: PayloadAction<{ id: string; chunk: string }>) => {
      const active = state.conversations.find((c) => c.id === state.activeConversationId);
      const ordered = active
        ? [active, ...state.conversations.filter((c) => c.id !== active.id)]
        : state.conversations;

      for (const conversation of ordered) {
        const message = conversation.messages.find((m) => m.id === action.payload.id);
        if (message) {
          message.content += action.payload.chunk;
          conversation.updatedAt = Date.now();
          return;
        }
      }
    },
    appendMessageReasoning: (state, action: PayloadAction<{ id: string; chunk: string }>) => {
      const active = state.conversations.find((c) => c.id === state.activeConversationId);
      const ordered = active
        ? [active, ...state.conversations.filter((c) => c.id !== active.id)]
        : state.conversations;

      for (const conversation of ordered) {
        const message = conversation.messages.find((m) => m.id === action.payload.id);
        if (message) {
          message.reasoning = (message.reasoning ?? "") + action.payload.chunk;
          message.isReasoningStreaming = true;
          conversation.updatedAt = Date.now();
          return;
        }
      }
    },
    finalizeMessageReasoning: (
      state,
      action: PayloadAction<{ id: string; durationMs?: number }>
    ) => {
      const active = state.conversations.find((c) => c.id === state.activeConversationId);
      const ordered = active
        ? [active, ...state.conversations.filter((c) => c.id !== active.id)]
        : state.conversations;

      for (const conversation of ordered) {
        const message = conversation.messages.find((m) => m.id === action.payload.id);
        if (message) {
          message.isReasoningStreaming = false;
          if (action.payload.durationMs !== undefined) {
            message.reasoningDurationMs = action.payload.durationMs;
          }
          conversation.updatedAt = Date.now();
          return;
        }
      }
    },
    truncateMessagesFrom: (
      state,
      action: PayloadAction<{ conversationId: string; messageId: string; inclusive?: boolean }>
    ) => {
      const conversation = state.conversations.find((c) => c.id === action.payload.conversationId);
      if (!conversation) return;
      const index = conversation.messages.findIndex((m) => m.id === action.payload.messageId);
      if (index === -1) return;
      const cutIndex = action.payload.inclusive === false ? index + 1 : index;
      conversation.messages = conversation.messages.slice(0, cutIndex);
      conversation.updatedAt = Date.now();
    },
  },
});

export const {
  createConversation,
  selectConversation,
  deleteConversation,
  renameConversation,
  addMessage,
  appendMessageContent,
  appendMessageReasoning,
  finalizeMessageReasoning,
  truncateMessagesFrom,
} = chatSlice.actions;

export const selectConversations = (state: RootState): Conversation[] =>
  state.chat?.conversations ?? EMPTY_CONVERSATIONS;

export const selectActiveConversationId = (state: RootState): string | undefined =>
  state.chat?.activeConversationId;

export const selectActiveConversation =
  (conversationId?: string) =>
  (state: RootState): Conversation | undefined => {
    const list = state.chat?.conversations;
    if (!list || list.length === 0) return undefined;
    const targetId = conversationId ?? state.chat?.activeConversationId;
    return list.find((c) => c.id === targetId) ?? list[0];
  };

export default chatSlice.reducer;
