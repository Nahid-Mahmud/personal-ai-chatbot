/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
import { configureStore } from "@reduxjs/toolkit";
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
import { createEmptyConversation, deriveTitleFromMessage } from "./features/chatSlice";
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
      const messages =
        chat.messages.length > 0 ? chat.messages : createEmptyConversation("migrated-chat", now).messages;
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
};

const persistConfig = {
  key: "root",
  version: 2,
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

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const persistor = persistStore(store);
