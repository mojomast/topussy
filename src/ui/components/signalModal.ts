import { SIGNAL_OPTIONS } from "../../state/signals";
import type { AppState } from "../../state/types";

export const renderSignalModal = (state: AppState): string => {
  const lines = ["send signal", ""];
  SIGNAL_OPTIONS.forEach((signal, index) => {
    const marker = index === state.view.signalModalSelectedIndex ? ">" : " ";
    lines.push(`${marker} ${signal.name.padEnd(5)} - ${signal.description}`);
  });
  lines.push("");
  lines.push("Enter send | Esc cancel | up/down or j/k move");
  return lines.join("\n");
};
