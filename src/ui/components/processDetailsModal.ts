import { getSelectedProcess } from "../../state";
import type { AppState } from "../../state/types";

export const renderProcessDetailsModal = (state: AppState): string => {
  const selected = getSelectedProcess(state.metrics.latest.processes, state.view);
  if (!selected) {
    return "No selected process.\n\nEsc closes this window.";
  }

  const lines: string[] = [
    "process details",
    "",
    `PID: ${selected.pid}`,
    `PPID: ${selected.ppid}`,
    `User: ${selected.user}`,
    `State: ${selected.state}`,
    `Threads: ${selected.threads}`,
    `CPU: ${selected.cpuPercent.toFixed(2)}%`,
    `MEM: ${selected.memPercent.toFixed(2)}%`,
    "",
    "Command:",
    selected.command,
  ];

  const offset = Math.max(0, state.view.processDetailsScrollOffset);
  const page = Math.max(1, state.view.processDetailsPageSize);
  const visible = lines.slice(offset, offset + page);
  return [...visible, "", "Esc closes | Up/Down or PgUp/PgDn scroll"].join("\n");
};
