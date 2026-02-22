export type LogLevel = "info" | "debug" | "warn" | "error";

let debugEnabled = false;
const onceKeys = new Set<string>();

const write = (level: LogLevel, message: string): void => {
  if (level === "debug" && !debugEnabled) {
    return;
  }
  const line = `[topussy:${level}] ${message}\n`;
  process.stderr.write(line);
};

export const setDebugLogging = (enabled: boolean): void => {
  debugEnabled = enabled;
};

export const logInfo = (message: string): void => write("info", message);
export const logDebug = (message: string): void => write("debug", message);
export const logWarn = (message: string): void => write("warn", message);
export const logError = (message: string): void => write("error", message);

export const logWarnOnce = (key: string, message: string): void => {
  if (onceKeys.has(key)) {
    return;
  }
  onceKeys.add(key);
  logWarn(message);
};
