import { getOptionLabel, optionItems } from "../../state";
import type { AppState } from "../../state/types";

export const renderOptionsModal = (state: AppState): string => {
  const lines: string[] = ["topussy options", ""]; 
  optionItems.forEach((item, index) => {
    const marker = index === state.view.optionsSelectedIndex ? ">" : " ";
    lines.push(`${marker} ${getOptionLabel(item, state.config)}`);
  });
  lines.push("");
  lines.push("up/down or j/k move | Enter toggle/cycle | Esc close");
  return lines.join("\n");
};
