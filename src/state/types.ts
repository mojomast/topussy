import type { AppConfig } from "../config";
import type { BatteryStats, CpuStats, DiskStats, GpuStats, MemStats, NetStats, ProcessInfo, TempStats } from "../metrics";

export type FocusedPanel = "cpu" | "mem" | "disk" | "net" | "process";
export type SortDirection = "asc" | "desc";
export type ProcessSortColumn = "cpu" | "mem" | "pid" | "command" | "threads";

export interface AppViewState {
  providerKind: "local" | "remote";
  currentHostLabel: string;
  remoteStatus: "ONLINE" | "OFFLINE" | "DEGRADED" | null;
  hostSelectorOpen: boolean;
  hostSelectorSelectedIndex: number;
  focusedPanel: FocusedPanel;
  sortColumn: ProcessSortColumn;
  sortDirection: SortDirection;
  processFilter: string;
  isFilterInputActive: boolean;
  filterInputBuffer: string;
  selectedProcessIndex: number;
  processScrollOffset: number;
  processPageSize: number;
  processTreeMode: boolean;
  isOptionsOpen: boolean;
  optionsSelectedIndex: number;
  isHelpOpen: boolean;
  helpScrollOffset: number;
  helpPageSize: number;
  isProcessDetailsOpen: boolean;
  processDetailsScrollOffset: number;
  processDetailsPageSize: number;
  signalModalOpen: boolean;
  signalModalSelectedIndex: number;
  debugEnabled: boolean;
  paused: boolean;
  activePreset: string;
  updateIntervalMs: number;
}

export interface AppMetricsState {
  latest: {
    cpu: CpuStats;
    mem: MemStats;
    disks: DiskStats[];
    net: NetStats[];
    processes: ProcessInfo[];
    temps: TempStats | null;
    batteries: BatteryStats[] | null;
    gpus: GpuStats[] | null;
  };
  history: {
    cpu: CpuStats[];
    mem: MemStats[];
    net: NetStats[][];
  };
  runtime: {
    sampleAvgMs: number;
  };
}

export interface AppState {
  view: AppViewState;
  metrics: AppMetricsState;
  config: AppConfig;
}
