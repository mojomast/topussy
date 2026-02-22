export interface CpuCoreStats {
  core: string;
  usagePercent: number;
  frequencyMhz?: number;
  temperatureC?: number;
}

export interface CpuStats {
  usagePercent: number;
  perCore: CpuCoreStats[];
  loadAverages: [number, number, number];
}

export interface MemStats {
  totalBytes: number;
  usedBytes: number;
  freeBytes: number;
  availableBytes: number;
  cachedBytes: number;
  buffersBytes: number;
  swapTotalBytes: number;
  swapUsedBytes: number;
  swapFreeBytes: number;
}

export interface DiskStats {
  device: string;
  mountpoint: string;
  totalBytes: number;
  usedBytes: number;
  readBytesPerSec: number;
  writeBytesPerSec: number;
}

export interface NetStats {
  iface: string;
  upBytesPerSec: number;
  downBytesPerSec: number;
  totalUpBytes: number;
  totalDownBytes: number;
}

export interface ProcessInfo {
  pid: number;
  ppid: number;
  user: string;
  cpuPercent: number;
  memPercent: number;
  threads: number;
  command: string;
  state: string;
}

export interface TempSensor {
  id: string;
  label: string;
  currentCelsius: number;
}

export interface TempStats {
  sensors: TempSensor[];
}

export interface BatteryStats {
  id: string;
  percentage: number;
  status: "Charging" | "Discharging" | "Full" | "Unknown";
}

export interface GpuStats {
  id: string;
  name: string;
  utilization: number;
  memoryUsedMiB: number;
  memoryTotalMiB: number;
  temperatureC?: number;
}

export interface MetricsProvider {
  kind: "local" | "remote";
  sampleCpu(): Promise<CpuStats>;
  sampleMem(): Promise<MemStats>;
  sampleDisks(): Promise<DiskStats[]>;
  sampleNet(): Promise<NetStats[]>;
  sampleProcesses(): Promise<ProcessInfo[]>;
  sampleTemps(): Promise<TempStats | null>;
  sampleBattery(): Promise<BatteryStats[] | null>;
  sampleGpus(): Promise<GpuStats[] | null>;
}

export const emptyCpuStats: CpuStats = {
  usagePercent: 0,
  perCore: [],
  loadAverages: [0, 0, 0],
};

export const emptyMemStats: MemStats = {
  totalBytes: 0,
  usedBytes: 0,
  freeBytes: 0,
  availableBytes: 0,
  cachedBytes: 0,
  buffersBytes: 0,
  swapTotalBytes: 0,
  swapUsedBytes: 0,
  swapFreeBytes: 0,
};
