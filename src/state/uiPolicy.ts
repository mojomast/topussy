import type { AppState } from "./types";

export type ActiveModal = "help" | "signal" | "hostSelector" | "options" | "processDetails" | "filterInput" | null;

export const getActiveModal = (state: AppState): ActiveModal => {
  if (state.view.isHelpOpen) {
    return "help";
  }
  if (state.view.signalModalOpen) {
    return "signal";
  }
  if (state.view.hostSelectorOpen) {
    return "hostSelector";
  }
  if (state.view.isOptionsOpen) {
    return "options";
  }
  if (state.view.isProcessDetailsOpen) {
    return "processDetails";
  }
  if (state.view.isFilterInputActive) {
    return "filterInput";
  }
  return null;
};
