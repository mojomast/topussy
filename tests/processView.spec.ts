import { expect, test } from "bun:test";
import type { ProcessInfo } from "../src/metrics";
import { clampProcessWindow, getFilteredAndSortedProcesses, getProcessRows, getProcessWindow } from "../src/state";
import { createInitialState } from "../src/state/store";
import { defaultConfig } from "../src/config";

const processes: ProcessInfo[] = [
  { pid: 10, ppid: 1, user: "root", cpuPercent: 6, memPercent: 2, threads: 2, command: "top", state: "R" },
  { pid: 20, ppid: 1, user: "alice", cpuPercent: 3, memPercent: 8, threads: 1, command: "ssh", state: "S" },
  { pid: 30, ppid: 1, user: "bob", cpuPercent: 9, memPercent: 1, threads: 4, command: "python", state: "S" },
];

test("sorting and filtering work as expected", () => {
  const state = createInitialState(defaultConfig);
  const view = { ...state.view, processFilter: "sh", sortColumn: "pid" as const, sortDirection: "desc" as const };
  const result = getFilteredAndSortedProcesses(processes, view);
  expect(result.length).toBe(1);
  expect(result[0]?.pid).toBe(20);
});

test("clamp and process window honor dynamic page size", () => {
  const clamped = clampProcessWindow(20, 19, 0, 5);
  expect(clamped.selectedProcessIndex).toBe(19);
  expect(clamped.scrollOffset).toBe(15);

  const state = createInitialState(defaultConfig);
  const view = { ...state.view, processPageSize: 2, selectedProcessIndex: 2, processScrollOffset: 0 };
  const window = getProcessWindow(processes, view);
  expect(window.rows.length).toBe(2);
  expect(window.scrollOffset).toBe(1);
});

test("tree mode keeps parent before children with depth", () => {
  const state = createInitialState(defaultConfig);
  const treeProcesses: ProcessInfo[] = [
    { pid: 1, ppid: 0, user: "root", cpuPercent: 1, memPercent: 1, threads: 1, command: "root", state: "S" },
    { pid: 2, ppid: 1, user: "root", cpuPercent: 2, memPercent: 1, threads: 1, command: "child-a", state: "S" },
    { pid: 3, ppid: 1, user: "root", cpuPercent: 3, memPercent: 1, threads: 1, command: "child-b", state: "S" },
    { pid: 4, ppid: 2, user: "root", cpuPercent: 4, memPercent: 1, threads: 1, command: "grandchild", state: "S" },
  ];

  const view = {
    ...state.view,
    processTreeMode: true,
    sortColumn: "pid" as const,
    sortDirection: "asc" as const,
  };
  const rows = getProcessRows(treeProcesses, view);

  expect(rows.map((row) => row.proc.pid)).toEqual([1, 2, 4, 3]);
  expect(rows.map((row) => row.depth)).toEqual([0, 1, 2, 1]);
});

test("tree mode sorts siblings by chosen column", () => {
  const state = createInitialState(defaultConfig);
  const treeProcesses: ProcessInfo[] = [
    { pid: 1, ppid: 0, user: "root", cpuPercent: 1, memPercent: 1, threads: 1, command: "root", state: "S" },
    { pid: 2, ppid: 1, user: "root", cpuPercent: 8, memPercent: 1, threads: 1, command: "high", state: "S" },
    { pid: 3, ppid: 1, user: "root", cpuPercent: 3, memPercent: 1, threads: 1, command: "mid", state: "S" },
    { pid: 4, ppid: 1, user: "root", cpuPercent: 1, memPercent: 1, threads: 1, command: "low", state: "S" },
  ];

  const view = {
    ...state.view,
    processTreeMode: true,
    sortColumn: "cpu" as const,
    sortDirection: "desc" as const,
  };
  const rows = getProcessRows(treeProcesses, view);

  expect(rows.map((row) => row.proc.pid)).toEqual([1, 2, 3, 4]);
});
