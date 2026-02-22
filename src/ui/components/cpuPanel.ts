import type { CpuStats } from "../../metrics";

export const renderCpuPanel = (cpu: CpuStats): string => {
  const lines: string[] = [];
  lines.push(`Overall: ${cpu.usagePercent.toFixed(1)}%`);
  lines.push(`Load: ${cpu.loadAverages.map((value) => value.toFixed(2)).join(" ")}`);
  const topCores = cpu.perCore.slice(0, 8);
  for (const core of topCores) {
    lines.push(`${core.core.padEnd(5)} ${core.usagePercent.toFixed(1).padStart(5)}%`);
  }
  return lines.join("\n");
};
