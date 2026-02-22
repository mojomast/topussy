import { expect, test } from "bun:test";
import { defaultConfig } from "../src/config";
import type { ProcessInfo } from "../src/metrics";
import { createInitialState } from "../src/state/store";
import { getTheme } from "../src/theme";
import { renderProcessTable } from "../src/ui/components/processTable";

const processes: ProcessInfo[] = [
  { pid: 101, ppid: 1, user: "alice", cpuPercent: 25.1, memPercent: 10.2, threads: 4, command: "alpha", state: "R" },
  { pid: 202, ppid: 1, user: "bob", cpuPercent: 4.1, memPercent: 2.2, threads: 1, command: "beta", state: "S" },
];

test("selected process row has distinct style colors", () => {
  const state = createInitialState(defaultConfig);
  const view = {
    ...state.view,
    focusedPanel: "process" as const,
    processPageSize: 10,
    selectedProcessIndex: 0,
  };
  const table = renderProcessTable(processes, view, getTheme("ussy-dark"));
  const rowChunks = (table.chunks as Array<any>).filter((chunk) => chunk && typeof chunk !== "string" && chunk.text);

  const selected = rowChunks.find((chunk) => chunk.text.includes("alpha"));
  const unselected = rowChunks.find((chunk) => chunk.text.includes("beta"));

  expect(selected).toBeDefined();
  expect(unselected).toBeDefined();
  expect(selected.bg).toBeDefined();
  expect(unselected.bg).toBeDefined();
  expect(selected.fg.equals(unselected.fg)).toBe(false);
  expect(selected.bg.equals(unselected.bg)).toBe(false);
});
