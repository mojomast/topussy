import { expect, test } from "bun:test";
import { reduceAppState, getActiveModal } from "../src/state";
import { createInitialState } from "../src/state/store";
import { defaultConfig } from "../src/config";

test("filter lifecycle commit and cancel", () => {
  let state = createInitialState(defaultConfig);
  state = reduceAppState(state, { type: "START_PROCESS_FILTER_INPUT" });
  state = reduceAppState(state, { type: "FILTER_INPUT_CHAR", value: "t" });
  state = reduceAppState(state, { type: "FILTER_INPUT_CHAR", value: "o" });
  expect(state.view.filterInputBuffer).toBe("to");

  state = reduceAppState(state, { type: "FILTER_INPUT_COMMIT" });
  expect(state.view.processFilter).toBe("to");
  expect(state.view.isFilterInputActive).toBe(false);

  state = reduceAppState(state, { type: "START_PROCESS_FILTER_INPUT" });
  state = reduceAppState(state, { type: "FILTER_INPUT_CHAR", value: "x" });
  state = reduceAppState(state, { type: "FILTER_INPUT_CANCEL" });
  expect(state.view.processFilter).toBe("to");
  expect(state.view.isFilterInputActive).toBe(false);
});

test("modal priority keeps top modal active", () => {
  let state = createInitialState(defaultConfig);
  state = reduceAppState(state, { type: "OPEN_OPTIONS" });
  expect(getActiveModal(state)).toBe("options");

  state = reduceAppState(state, { type: "OPEN_HELP" });
  expect(getActiveModal(state)).toBe("help");

  const frozen = reduceAppState(state, { type: "PROCESS_DOWN" });
  expect(frozen).toEqual(state);

  state = reduceAppState(state, { type: "CLOSE_HELP" });
  expect(getActiveModal(state)).toBe("options");

  state = reduceAppState(state, { type: "CLOSE_OPTIONS" });
  expect(getActiveModal(state)).toBe(null);
});

test("process details open and close", () => {
  let state = createInitialState(defaultConfig);
  state = { ...state, view: { ...state.view, focusedPanel: "process" } };
  state = reduceAppState(state, { type: "OPEN_PROCESS_DETAILS" });
  expect(state.view.isProcessDetailsOpen).toBe(true);
  state = reduceAppState(state, { type: "CLOSE_PROCESS_DETAILS" });
  expect(state.view.isProcessDetailsOpen).toBe(false);
});

test("options can toggle GPU sampling", () => {
  let state = createInitialState(defaultConfig);
  state = reduceAppState(state, { type: "OPEN_OPTIONS" });

  while (state.view.optionsSelectedIndex < 9) {
    state = reduceAppState(state, { type: "OPTIONS_DOWN" });
  }

  expect(state.config.linux.enableGpuStats).toBe(false);
  state = reduceAppState(state, { type: "OPTIONS_ACTIVATE" });
  expect(state.config.linux.enableGpuStats).toBe(true);
});
