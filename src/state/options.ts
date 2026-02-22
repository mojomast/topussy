import type { AppConfig } from "../config";

export type OptionItemId =
  | "updateIntervalMs"
  | "themeName"
  | "showCpu"
  | "showMem"
  | "showDisk"
  | "showNet"
  | "showProc"
  | "showTemp"
  | "showGpu"
  | "enableGpuStats"
  | "debugMode";

const intervalPresets = [100, 200, 333, 500, 1000] as const;
const themePresets = ["ussy-dark", "ussy-light"] as const;

export const optionItems: OptionItemId[] = [
  "updateIntervalMs",
  "themeName",
  "showCpu",
  "showMem",
  "showDisk",
  "showNet",
  "showProc",
  "showTemp",
  "showGpu",
  "enableGpuStats",
  "debugMode",
];

export const getOptionLabel = (id: OptionItemId, config: AppConfig): string => {
  if (id === "updateIntervalMs") {
    return `Update interval: ${config.updateIntervalMs}ms`;
  }
  if (id === "themeName") {
    return `Theme: ${config.themeName}`;
  }
  if (id === "showCpu") {
    return `[${config.panels.showCpu ? "x" : " "}] CPU panel`;
  }
  if (id === "showMem") {
    return `[${config.panels.showMem ? "x" : " "}] Memory panel`;
  }
  if (id === "showDisk") {
    return `[${config.panels.showDisk ? "x" : " "}] Disk panel`;
  }
  if (id === "showNet") {
    return `[${config.panels.showNet ? "x" : " "}] Network panel`;
  }
  if (id === "showProc") {
    return `[${config.panels.showProc ? "x" : " "}] Process panel`;
  }
  if (id === "showTemp") {
    return `[${config.panels.showTemp ? "x" : " "}] Temperature panel`;
  }
  if (id === "showGpu") {
    return `[${config.panels.showGpu ? "x" : " "}] GPU panel`;
  }
  if (id === "enableGpuStats") {
    return `[${config.linux.enableGpuStats ? "x" : " "}] GPU sampling`;
  }
  if (id === "debugMode") {
    return `[${config.debug ? "x" : " "}] Debug logging`;
  }
  return `[${config.panels.showProc ? "x" : " "}] Process panel`;
};

export const applyOptionAtIndex = (config: AppConfig, index: number): AppConfig => {
  const id = optionItems[Math.max(0, Math.min(optionItems.length - 1, index))];
  if (!id) {
    return config;
  }

  if (id === "updateIntervalMs") {
    const currentIndex = intervalPresets.findIndex((value) => value === config.updateIntervalMs);
    const next = intervalPresets[(currentIndex + 1) % intervalPresets.length] ?? intervalPresets[0];
    return {
      ...config,
      updateIntervalMs: next,
    };
  }

  if (id === "themeName") {
    const currentIndex = themePresets.findIndex((value) => value === config.themeName);
    const next = themePresets[(currentIndex + 1) % themePresets.length] ?? themePresets[0];
    return {
      ...config,
      themeName: next,
    };
  }

  return {
    ...config,
    linux: {
      ...config.linux,
      enableGpuStats: id === "enableGpuStats" ? !config.linux.enableGpuStats : config.linux.enableGpuStats,
    },
    debug: id === "debugMode" ? !config.debug : config.debug,
    panels: {
      ...config.panels,
      showCpu: id === "showCpu" ? !config.panels.showCpu : config.panels.showCpu,
      showMem: id === "showMem" ? !config.panels.showMem : config.panels.showMem,
      showDisk: id === "showDisk" ? !config.panels.showDisk : config.panels.showDisk,
      showNet: id === "showNet" ? !config.panels.showNet : config.panels.showNet,
      showProc: id === "showProc" ? !config.panels.showProc : config.panels.showProc,
      showTemp: id === "showTemp" ? !config.panels.showTemp : config.panels.showTemp,
      showGpu: id === "showGpu" ? !config.panels.showGpu : config.panels.showGpu,
    },
  };
};

export const clampOptionIndex = (index: number): number => Math.max(0, Math.min(optionItems.length - 1, index));
