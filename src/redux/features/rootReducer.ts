import { combineReducers } from "@reduxjs/toolkit";
import { baseApi } from "../baseApi";
import modelReducer from "@/redux/features/chatModelSlice";
import chatContextReducer from "@/redux/features/chatContextSlice";
import chatReducer from "@/redux/features/chatSlice";
import notebookChatReducer from "@/redux/features/notebookChatSlice";

const rootReducer = combineReducers({
  [baseApi.reducerPath]: baseApi.reducer,
  model: modelReducer,
  context: chatContextReducer,
  chat: chatReducer,
  notebookChat: notebookChatReducer,
});

export default rootReducer;
