import type { MemStats } from "../../metrics";

const toGiB = (bytes: number): number => bytes / 1024 / 1024 / 1024;

export const renderMemPanel = (mem: MemStats): string => {
  const ramPercent = mem.totalBytes > 0 ? (mem.usedBytes / mem.totalBytes) * 100 : 0;
  const swapPercent = mem.swapTotalBytes > 0 ? (mem.swapUsedBytes / mem.swapTotalBytes) * 100 : 0;

  return [
    `RAM : ${toGiB(mem.usedBytes).toFixed(2)} / ${toGiB(mem.totalBytes).toFixed(2)} GiB (${ramPercent.toFixed(1)}%)`,
    `SWAP: ${toGiB(mem.swapUsedBytes).toFixed(2)} / ${toGiB(mem.swapTotalBytes).toFixed(2)} GiB (${swapPercent.toFixed(1)}%)`,
    `Avail: ${toGiB(mem.availableBytes).toFixed(2)} GiB`,
  ].join("\n");
};
