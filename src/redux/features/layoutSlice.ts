import { createSlice } from "@reduxjs/toolkit";

interface LayoutState {
  isSidebarCollapsed: boolean;
  isVideosPanelCollapsed: boolean;
}

const initialState: LayoutState = {
  isSidebarCollapsed: false,
  isVideosPanelCollapsed: false,
};

/** Desktop panel visibility. Small screens open the same panels as sheets instead. */
const layoutSlice = createSlice({
  name: "layout",
  initialState,
  reducers: {
    toggleSidebar: (state) => {
      state.isSidebarCollapsed = !state.isSidebarCollapsed;
    },
    toggleVideosPanel: (state) => {
      state.isVideosPanelCollapsed = !state.isVideosPanelCollapsed;
    },
  },
});

export const { toggleSidebar, toggleVideosPanel } = layoutSlice.actions;

export default layoutSlice.reducer;
