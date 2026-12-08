import { DEFAULT_MODEL_ID } from "@/data/models";
import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface ChatModelState {
  model: string | null;
  reasoningEnabled: boolean;
}

const initialState: ChatModelState = {
  model: DEFAULT_MODEL_ID,
  reasoningEnabled: false,
};

const chatModelSlice = createSlice({
  name: "chatModel",
  initialState,
  reducers: {
    setModel: (state, action: PayloadAction<{ model: string }>) => {
      state.model = action.payload.model;
    },
    setReasoningEnabled: (state, action: PayloadAction<boolean>) => {
      state.reasoningEnabled = action.payload;
    },
    toggleReasoning: (state) => {
      state.reasoningEnabled = !(state.reasoningEnabled ?? false);
    },
    resetModel: (state) => {
      state.model = DEFAULT_MODEL_ID;
      state.reasoningEnabled = false;
    },
  },
});

export const { setModel, setReasoningEnabled, toggleReasoning, resetModel } = chatModelSlice.actions;

export default chatModelSlice.reducer;
