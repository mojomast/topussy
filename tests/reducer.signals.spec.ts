import { afterEach, expect, test } from "bun:test";
import { defaultConfig } from "../src/config";
import { resetSignalSenderForTests, setSignalSenderForTests } from "../src/platform/signals";
import type { ProcessInfo } from "../src/metrics";
import { reduceAppState } from "../src/state";
import { createInitialState } from "../src/state/store";

afterEach(() => {
  resetSignalSenderForTests();
});

const processes: ProcessInfo[] = [
  { pid: 1234, ppid: 1, user: "alice", cpuPercent: 3, memPercent: 2, threads: 1, command: "proc-a", state: "S" },
];

test("open close signal modal and navigate", () => {
  let state = createInitialState(defaultConfig);
  state = {
    ...state,
    view: { ...state.view, focusedPanel: "process" },
    metrics: { ...state.metrics, latest: { ...state.metrics.latest, processes } },
  };

  state = reduceAppState(state, { type: "OPEN_SIGNAL_MODAL" });
  expect(state.view.signalModalOpen).toBe(true);

  state = reduceAppState(state, { type: "SIGNAL_MODAL_DOWN" });
  expect(state.view.signalModalSelectedIndex).toBe(1);

  state = reduceAppState(state, { type: "CLOSE_SIGNAL_MODAL" });
  expect(state.view.signalModalOpen).toBe(false);
});

test("send selected signal closes modal and targets selected pid", async () => {
  const sent: Array<{ pid: number; signal: string | number }> = [];
  setSignalSenderForTests(async (pid, signal) => {
    sent.push({ pid, signal });
  });

  let state = createInitialState(defaultConfig);
  state = {
    ...state,
    view: { ...state.view, focusedPanel: "process" },
    metrics: { ...state.metrics, latest: { ...state.metrics.latest, processes } },
  };

  state = reduceAppState(state, { type: "OPEN_SIGNAL_MODAL" });
  state = reduceAppState(state, { type: "SIGNAL_MODAL_DOWN" });
  state = reduceAppState(state, { type: "SEND_SELECTED_SIGNAL" });

  await Bun.sleep(0);
  expect(state.view.signalModalOpen).toBe(false);
  expect(sent.length).toBe(1);
  expect(sent[0]).toEqual({ pid: 1234, signal: "KILL" });
});
