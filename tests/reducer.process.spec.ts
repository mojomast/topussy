import { expect, test } from "bun:test";
import type { ProcessInfo } from "../src/metrics";
import { mapMouseEventToCommand } from "../src/input/keys";
import { reduceAppState } from "../src/state";
import { createInitialState } from "../src/state/store";
import { defaultConfig } from "../src/config";

const makeProcesses = (count: number): ProcessInfo[] =>
  Array.from({ length: count }, (_, index) => ({
    pid: index + 1,
    ppid: 1,
    user: "user",
    cpuPercent: count - index,
    memPercent: index,
    threads: 1,
    command: `proc-${index}`,
    state: "S",
  }));

test("process navigation honors page size and clamps", () => {
  let state = createInitialState(defaultConfig);
  state = {
    ...state,
    view: { ...state.view, focusedPanel: "process" },
    metrics: { ...state.metrics, latest: { ...state.metrics.latest, processes: makeProcesses(30) } },
  };

  state = reduceAppState(state, { type: "SET_PROCESS_PAGE_SIZE", value: 5 });
  state = reduceAppState(state, { type: "PROCESS_PAGE_DOWN" });
  expect(state.view.selectedProcessIndex).toBe(5);
  expect(state.view.processScrollOffset).toBe(1);

  state = reduceAppState(state, { type: "PROCESS_END" });
  expect(state.view.selectedProcessIndex).toBe(29);
  expect(state.view.processScrollOffset).toBe(25);

  state = reduceAppState(state, { type: "PROCESS_HOME" });
  expect(state.view.selectedProcessIndex).toBe(0);
  expect(state.view.processScrollOffset).toBe(0);
});

test("mouse mapping drives select and sort commands", () => {
  const regions = {
    process: {
      headerY: 10,
      rowsStartY: 11,
      rowsEndY: 20,
      tableX: 2,
      tableWidth: 70,
      scrollOffset: 4,
    },
    footerY: 22,
    footerX: 2,
    footerWidth: 70,
  };

  const rowCommand = mapMouseEventToCommand(
    { type: "down", button: 0, x: 8, y: 13, modifiers: { shift: false, alt: false, ctrl: false } } as any,
    regions,
  );
  expect(rowCommand.type).toBe("PROCESS_SELECT_INDEX");
  if (rowCommand.type === "PROCESS_SELECT_INDEX") {
    expect(rowCommand.index).toBe(6);
  }

  const headerCommand = mapMouseEventToCommand(
    { type: "down", button: 0, x: 28, y: 10, modifiers: { shift: false, alt: false, ctrl: false } } as any,
    regions,
  );
  expect(headerCommand.type).toBe("PROCESS_HEADER_SORT");
});
