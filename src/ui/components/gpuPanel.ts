import type { GpuStats } from "../../metrics";

export const renderGpuPanel = (gpus: GpuStats[] | null): string => {
  if (!gpus || gpus.length === 0) {
    return "GPU stats unavailable";
  }

  return gpus
    .slice(0, 4)
    .map((gpu) => {
      const temp = gpu.temperatureC !== undefined ? ` ${gpu.temperatureC.toFixed(0)}C` : "";
      return `${gpu.id}: ${gpu.utilization.toFixed(0)}% ${gpu.memoryUsedMiB.toFixed(0)}/${gpu.memoryTotalMiB.toFixed(0)} MiB${temp}`;
    })
    .join("\n");
};
