import type { CpuStats, MemStats, NetStats } from "../metrics";

export const pushToRing = <T>(buffer: T[], value: T, limit: number): T[] => {
  if (limit <= 0) {
    return [];
  }
  if (buffer.length >= limit) {
    buffer.shift();
  }
  buffer.push(value);
  return buffer;
};

export const pushCpuSample = (cpuHistory: CpuStats[], sample: CpuStats, limit: number): CpuStats[] =>
  pushToRing(cpuHistory, sample, limit);

export const pushMemSample = (memHistory: MemStats[], sample: MemStats, limit: number): MemStats[] =>
  pushToRing(memHistory, sample, limit);

export const pushNetSample = (netHistory: NetStats[][], sample: NetStats[], limit: number): NetStats[][] =>
  pushToRing(netHistory, sample, limit);
