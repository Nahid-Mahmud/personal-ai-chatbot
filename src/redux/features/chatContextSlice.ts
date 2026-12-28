import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "@/redux/store";

interface ChatContextSelectionState {
  selectedContext: string | null;
}

const initialState: ChatContextSelectionState = {
  selectedContext: null,
};

const chatContextSlice = createSlice({
  name: "chatContext",
  initialState,
  reducers: {
    selectContext: (state, action: PayloadAction<{ id: string | null }>) => {
      state.selectedContext = action.payload.id;
    },
    clearSelectedContext: (state) => {
      state.selectedContext = null;
    },
  },
});

export const { selectContext, clearSelectedContext } = chatContextSlice.actions;

export const selectSelectedContext = (state: RootState): string | null =>
  state.context?.selectedContext ?? null;

export default chatContextSlice.reducer;
