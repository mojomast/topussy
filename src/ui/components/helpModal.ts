import { helpContent } from "../helpContent";
import type { AppState } from "../../state/types";

export const renderHelpModal = (state: AppState): string => {
  const page = Math.max(1, state.view.helpPageSize);
  const offset = Math.max(0, state.view.helpScrollOffset);
  const bodyLines = helpContent.slice(offset, offset + page);
  return [...bodyLines, "", "Esc/h/? close help | q quit"].join("\n");
};
