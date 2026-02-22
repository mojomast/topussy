import { StyledText, bg, fg } from "@opentui/core";
import type { ProcessInfo } from "../../metrics";
import type { AppViewState } from "../../state/types";
import { getProcessWindow } from "../../state";
import type { AppTheme } from "../../theme";
import { renderProcessHeader, renderProcessRow } from "../processColumns";

export const renderProcessTable = (processes: ProcessInfo[], view: AppViewState, theme: AppTheme): StyledText => {
  const window = getProcessWindow(processes, view);
  const header = `${renderProcessHeader(view)} [filter:${view.processFilter || "none"}] [tree:${view.processTreeMode ? "on" : "off"}]`;
  const rows = window.rows.map((row, index) => {
    const absoluteIndex = window.scrollOffset + index;
    return {
      text: renderProcessRow(row.proc, absoluteIndex === window.selectedProcessIndex, row.depth, view.processTreeMode),
      selected: absoluteIndex === window.selectedProcessIndex,
    };
  });

  const summary = `Rows ${window.totalRows} | selected ${Math.min(window.selectedProcessIndex + 1, window.totalRows)} | offset ${
    window.scrollOffset
  }`;

  const chunks = [fg(theme.textHighlight)(header), fg(theme.textNormal)("\n")];
  for (const row of rows) {
    const rowChunk = row.selected
      ? fg(theme.processRowSelectedFg)(bg(theme.processRowSelectedBg)(row.text))
      : fg(theme.processRowFg)(bg(theme.processRowBg)(row.text));
    chunks.push(rowChunk, fg(theme.textNormal)("\n"));
  }
  chunks.push(fg(theme.textMuted)(summary));
  return new StyledText(chunks);
};
