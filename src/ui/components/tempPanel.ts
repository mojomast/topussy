import type { TempStats } from "../../metrics";

export const renderTempPanel = (temps: TempStats | null): string => {
  if (!temps || temps.sensors.length === 0) {
    return "Temperature sensors unavailable";
  }

  return temps.sensors
    .slice(0, 6)
    .map((sensor) => `${sensor.label}: ${sensor.currentCelsius.toFixed(1)}C`)
    .join("\n");
};
