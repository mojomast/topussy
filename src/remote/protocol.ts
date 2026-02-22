import type { BatteryStats, CpuStats, DiskStats, GpuStats, MemStats, NetStats, ProcessInfo, TempStats } from "../metrics";

export interface RemoteMetricsPayload {
  cpu: CpuStats;
  mem: MemStats;
  disks: DiskStats[];
  net: NetStats[];
  processes: ProcessInfo[];
  temps: TempStats | null;
  batteries: BatteryStats[] | null;
  gpus: GpuStats[] | null;
  timestampMs: number;
}

export interface RemoteMetricsSlice {
  cpu: CpuStats;
  mem: MemStats;
  disks: DiskStats[];
  net: NetStats[];
  processes: ProcessInfo[];
  temps: TempStats | null;
  batteries: BatteryStats[] | null;
  gpus: GpuStats[] | null;
}

export const fromRemotePayloadToMetricsSlice = (payload: RemoteMetricsPayload): RemoteMetricsSlice => ({
  cpu: payload.cpu,
  mem: payload.mem,
  disks: payload.disks,
  net: payload.net,
  processes: payload.processes,
  temps: payload.temps,
  batteries: payload.batteries,
  gpus: payload.gpus,
});
