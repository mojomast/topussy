import type { AppState } from "../../state/types";

export const renderFooter = (state: AppState, renderAvgMs = 0): string => {
  const filterDisplay = state.view.isFilterInputActive
    ? `Filter: /${state.view.filterInputBuffer}_`
    : `Filter: ${state.view.processFilter || "(none)"}`;
  const base = `q quit | p pause | Tab focus | / filter | Enter details | t tree | k TERM | K signals | F2/o options | H/F6 hosts | h/? help | j/arrows + PgUp/PgDn/Home/End | s/S sort | c/m/i/n columns | ${filterDisplay}`;
  if (!state.view.debugEnabled) {
    return base;
  }
  return `${base}\ndbg: sample ${state.metrics.runtime.sampleAvgMs.toFixed(1)}ms · render ${renderAvgMs.toFixed(1)}ms · int ${state.view.updateIntervalMs}ms`;
};
