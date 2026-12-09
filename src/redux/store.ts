/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
import { configureStore, ThunkDispatch, UnknownAction } from "@reduxjs/toolkit";
import {
  createMigrate,
  FLUSH,
  MigrationManifest,
  PAUSE,
  PERSIST,
  PersistedState,
  persistStore,
  PURGE,
  REGISTER,
  REHYDRATE,
} from "redux-persist";
import { baseApi } from "./api/baseApi";
import rootReducer from "./features/rootReducer";
import { deriveTitleFromMessage } from "./features/chatSlice";
import { Conversation, Message } from "@/types/chat";
import persistReducer from "redux-persist/es/persistReducer";
import storage from "redux-persist/lib/storage";

const noopStorage = {
  getItem: (_key: string) => Promise.resolve(null),
  setItem: (_key: string, _value: string) => Promise.resolve(),
  removeItem: (_key: string) => Promise.resolve(),
};

export default noopStorage;

const migrations: MigrationManifest = {
  1: (state: PersistedState): PersistedState => {
    if (!state) return state;
    const legacyState = state as PersistedState & {
      chat?: {
        messages?: Message[];
        conversations?: Conversation[];
        activeConversationId?: string;
      };
    };
    const chat = legacyState.chat;
    if (chat && Array.isArray(chat.messages) && !Array.isArray(chat.conversations)) {
      const firstUserMsg = chat.messages.find((m) => m.role === "user");
      const title = firstUserMsg ? deriveTitleFromMessage(firstUserMsg.content) : "New Chat";
      const now = Date.now();
      const messages = chat.messages;
      return {
        ...legacyState,
        chat: {
          conversations: [
            {
              id: "migrated-chat",
              title,
              messages,
              createdAt: now,
              updatedAt: now,
            },
          ],
          activeConversationId: "migrated-chat",
        },
      } as PersistedState;
    }
    return state;
  },
  2: (state: PersistedState): PersistedState => {
    if (!state) return state;
    const legacyState = state as PersistedState & {
      model?: { reasoningEnabled?: boolean };
    };
    return {
      ...legacyState,
      model: {
        ...legacyState.model,
        reasoningEnabled: false,
      },
    } as PersistedState;
  },
  3: (state: PersistedState): PersistedState => {
    if (!state) return state;
    const legacyState = state as PersistedState & {
      chat?: {
        conversations?: Array<
          Omit<Conversation, "messages"> & {
            messages?: Array<Omit<Message, "role"> & { role: string }>;
          }
        >;
      };
    };
    const conversations = legacyState.chat?.conversations;
    if (!Array.isArray(conversations)) return state;

    return {
      ...legacyState,
      chat: {
        ...legacyState.chat,
        conversations: conversations.map((conv) => ({
          ...conv,
          messages: Array.isArray(conv.messages)
            ? conv.messages.map((msg) => ({
                ...msg,
                role: msg.role === "system" ? "assistant" : msg.role,
              }))
            : [],
        })),
      },
    } as PersistedState;
  },
  4: (state: PersistedState): PersistedState => {
    if (!state) return state;
    const legacyState = state as PersistedState & {
      chat?: {
        conversations?: Conversation[];
      };
    };
    const conversations = legacyState.chat?.conversations;
    if (!Array.isArray(conversations)) return state;

    return {
      ...legacyState,
      chat: {
        ...legacyState.chat,
        conversations: conversations.map((conv) => {
          if (
            Array.isArray(conv.messages) &&
            conv.messages.length === 1 &&
            conv.messages[0]?.id === "1" &&
            conv.messages[0]?.role === "assistant" &&
            conv.messages[0]?.content === "Hello! How can I assist you today?"
          ) {
            return { ...conv, messages: [] };
          }
          return conv;
        }),
      },
    } as PersistedState;
  },
};

const persistConfig = {
  key: "root",
  version: 4,
  storage: typeof window !== "undefined" && window.localStorage ? storage : noopStorage,
  whitelist: ["model", "context", "chat", "localAi"],
  migrate: createMigrate(migrations, { debug: false }),
};

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store: any = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddlewares: any) =>
    getDefaultMiddlewares({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }).concat(baseApi.middleware),
});

export type RootState = ReturnType<typeof rootReducer>;
export type AppDispatch = ThunkDispatch<RootState, unknown, UnknownAction>;

export const persistor = persistStore(store);
