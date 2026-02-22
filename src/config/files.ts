import { appConfigSchema, defaultConfig, type AppConfig } from "./types";

const DEFAULT_CONFIG_PATH = ".config/topussy/config.json";

const expandHome = (value: string): string => {
  if (!value.startsWith("~")) {
    return value;
  }
  const home = Bun.env.HOME ?? process.env.HOME;
  if (!home) {
    return value;
  }
  if (value === "~") {
    return home;
  }
  if (value.startsWith("~/")) {
    return `${home}/${value.slice(2)}`;
  }
  return value;
};

export const resolveConfigPath = (overridePath?: string): string => {
  if (overridePath && overridePath.trim().length > 0) {
    return expandHome(overridePath.trim());
  }

  const home = Bun.env.HOME ?? process.env.HOME;
  if (!home) {
    return DEFAULT_CONFIG_PATH;
  }
  return `${home}/${DEFAULT_CONFIG_PATH}`;
};

const mergeConfig = (raw: unknown): AppConfig => {
  const parsed = appConfigSchema.partial().safeParse(raw);
  if (!parsed.success) {
    return defaultConfig;
  }

  return {
    ...defaultConfig,
    ...parsed.data,
    panels: {
      ...defaultConfig.panels,
      ...(parsed.data.panels ?? {}),
    },
    linux: {
      ...defaultConfig.linux,
      ...(parsed.data.linux ?? {}),
    },
  };
};

const ensureParentDirectory = (path: string): void => {
  const separator = path.lastIndexOf("/");
  if (separator <= 0) {
    return;
  }
  const dir = path.slice(0, separator);
  const command = Bun.spawnSync(["mkdir", "-p", dir], { stdout: "ignore", stderr: "ignore" });
  if (command.exitCode !== 0) {
    throw new Error(`Failed to create config directory: ${dir}`);
  }
};

export const loadConfig = async (overridePath?: string): Promise<{ config: AppConfig; path: string }> => {
  const path = resolveConfigPath(overridePath);
  const file = Bun.file(path);
  const exists = await file.exists();
  if (!exists) {
    return { config: defaultConfig, path };
  }

  try {
    const text = await file.text();
    const raw = JSON.parse(text) as unknown;
    return {
      config: mergeConfig(raw),
      path,
    };
  } catch {
    return {
      config: defaultConfig,
      path,
    };
  }
};

export const saveConfig = async (config: AppConfig, overridePath?: string): Promise<string> => {
  const path = resolveConfigPath(overridePath);
  const normalized = appConfigSchema.parse(config);
  ensureParentDirectory(path);
  const data = `${JSON.stringify(normalized, null, 2)}\n`;
  await Bun.write(path, data);
  return path;
};
