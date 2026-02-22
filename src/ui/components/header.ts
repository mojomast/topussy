import type { AppState } from "../../state/types";

const toPercent = (value: number): string => `${value.toFixed(1)}%`;

export const renderHeader = (state: AppState): string => {
  const host = Bun.env.HOSTNAME ?? "localhost";
  const paused = state.view.paused ? "PAUSED" : "LIVE";
  const batteryDisplay = (() => {
    const batteries = state.metrics.latest.batteries;
    if (!batteries || batteries.length === 0) {
      return null;
    }
    const selected = [...batteries].sort((a, b) => a.percentage - b.percentage)[0];
    if (!selected) {
      return null;
    }
    return `bat:${selected.percentage}%(${selected.status})`;
  })();

  return [
    "topussy",
    `host:${host}`,
    `target:${state.view.currentHostLabel}`,
    state.view.providerKind === "remote" ? `remote:${state.view.remoteStatus ?? "DEGRADED"}` : null,
    `cpu:${toPercent(state.metrics.latest.cpu.usagePercent)}`,
    `ram:${toPercent((state.metrics.latest.mem.usedBytes / Math.max(1, state.metrics.latest.mem.totalBytes)) * 100)}`,
    `preset:${state.view.activePreset}`,
    `tick:${state.view.updateIntervalMs}ms`,
    batteryDisplay,
    "opts:o/F2",
    "help:h/?",
    paused,
  ]
    .filter(Boolean)
    .join(" | ");
};
