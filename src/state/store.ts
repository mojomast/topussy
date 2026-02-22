import type { AppConfig } from "../config";
import { emptyCpuStats, emptyMemStats } from "../metrics";
import type { AppState } from "./types";

type Listener = (state: AppState) => void;
type Updater = AppState | Partial<AppState> | ((state: AppState) => AppState);

export interface AppStore {
  getState(): AppState;
  setState(next: Updater): AppState;
  subscribe(listener: Listener): () => void;
}

export const createInitialState = (config: AppConfig): AppState => ({
  config,
  view: {
    providerKind: config.remoteModeEnabled ? "remote" : "local",
    currentHostLabel: config.remoteModeEnabled
      ? config.remoteHosts.find((host) => host.id === config.activeRemoteHostId)?.name ?? "remote"
      : "local",
    remoteStatus: null,
    hostSelectorOpen: false,
    hostSelectorSelectedIndex: 0,
    focusedPanel: "cpu",
    sortColumn: "cpu",
    sortDirection: "desc",
    processFilter: "",
    isFilterInputActive: false,
    filterInputBuffer: "",
    selectedProcessIndex: 0,
    processScrollOffset: 0,
    processPageSize: 1,
    processTreeMode: config.defaultProcessTreeMode ?? false,
    isOptionsOpen: false,
    optionsSelectedIndex: 0,
    isHelpOpen: false,
    helpScrollOffset: 0,
    helpPageSize: 1,
    isProcessDetailsOpen: false,
    processDetailsScrollOffset: 0,
    processDetailsPageSize: 1,
    signalModalOpen: false,
    signalModalSelectedIndex: 0,
    debugEnabled: config.debug,
    paused: false,
    activePreset: config.defaultPreset,
    updateIntervalMs: config.updateIntervalMs,
  },
  metrics: {
    latest: {
      cpu: emptyCpuStats,
      mem: emptyMemStats,
      disks: [],
      net: [],
      processes: [],
      temps: null,
      batteries: null,
      gpus: null,
    },
    history: {
      cpu: [],
      mem: [],
      net: [],
    },
    runtime: {
      sampleAvgMs: 0,
    },
  },
});

export const createStore = (initialState: AppState): AppStore => {
  let state = initialState;
  const listeners = new Set<Listener>();

  return {
    getState: () => state,
    setState: (next) => {
      if (typeof next === "function") {
        state = next(state);
      } else {
        state = {
          ...state,
          ...next,
        };
      }
      for (const listener of listeners) {
        listener(state);
      }
      return state;
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
};
