import { combineReducers } from "@reduxjs/toolkit";
import { baseApi } from "../baseApi";
import modelReducer from "@/redux/features/chatModelSlice";
import chatContextReducer from "@/redux/features/chatContextSlice";
import chatReducer from "@/redux/features/chatSlice";

const rootReducer = combineReducers({
  [baseApi.reducerPath]: baseApi.reducer,
  model: modelReducer,
  context: chatContextReducer,
  chat: chatReducer,
});

export default rootReducer;
