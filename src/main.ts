import { defaultConfig, loadConfig, saveConfig, type AppConfig } from "./config";
import { handleCommand, mapSequenceToCommand, type Command } from "./input";
import { logDebug, logInfo, setDebugLogging } from "./log";
import { createLinuxMetricsProvider, createRemoteMetricsProvider, type MetricsProvider } from "./metrics";
import { createInitialState, createSampler, createStore } from "./state";
import { applyTheme } from "./theme";
import { createAppRenderer } from "./ui";
import { APP_VERSION } from "./version";

const isLinux = process.platform === "linux";

interface CliOptions {
  help: boolean;
  version: boolean;
  debug: boolean;
  configPath?: string;
  intervalMs?: number;
  preset?: string;
  remoteHost?: string;
  remoteUrl?: string;
}

const printHelp = (): void => {
  console.log(`topussy - btop-style system monitor for your terminal

Usage:
  topussy [options]
  bun run src/main.ts [options]

Options:
  -h, --help           Show help and exit
  -V, --version        Print version and exit
  --config <path>      Override config file path
  --interval <ms>      Override update interval in milliseconds
  --preset <name>      Select initial preset name
  --debug              Enable debug logging/profiling
  --remote <id>        Alias for --remote-host
  --remote-host <id>   Enable remote mode and select host id/name
  --remote-url <url>   Ad-hoc remote URL (in-memory)
`);
};

const parseCli = (argv: string[]): CliOptions => {
  const options: CliOptions = { help: false, version: false, debug: false };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "-h" || token === "--help") {
      options.help = true;
      continue;
    }
    if (token === "-V" || token === "--version") {
      options.version = true;
      continue;
    }
    if (token === "--debug") {
      options.debug = true;
      continue;
    }
    if (token === "--config") {
      options.configPath = argv[index + 1];
      index += 1;
      continue;
    }
    if (token === "--interval") {
      const raw = argv[index + 1];
      const parsed = Number.parseInt(raw ?? "", 10);
      if (Number.isFinite(parsed) && parsed >= 100) {
        options.intervalMs = parsed;
      }
      index += 1;
      continue;
    }
    if (token === "--preset") {
      options.preset = argv[index + 1];
      index += 1;
      continue;
    }
    if (token === "--remote" || token === "--remote-host") {
      options.remoteHost = argv[index + 1];
      index += 1;
      continue;
    }
    if (token === "--remote-url") {
      options.remoteUrl = argv[index + 1];
      index += 1;
      continue;
    }
  }

  return options;
};

const applyOverrides = (base: AppConfig, options: CliOptions): AppConfig => ({
  ...base,
  debug: options.debug || base.debug,
  updateIntervalMs: options.intervalMs ?? base.updateIntervalMs,
  defaultPreset: options.preset ?? base.defaultPreset,
  remoteModeEnabled: options.remoteHost ? true : options.remoteUrl ? true : base.remoteModeEnabled,
  activeRemoteHostId: options.remoteHost ?? base.activeRemoteHostId,
});

const makeProvider = (config: AppConfig, adHocRemoteUrl?: string): { provider: MetricsProvider; hostLabel: string } => {
  if (adHocRemoteUrl) {
    return {
      provider: createRemoteMetricsProvider({ baseUrl: adHocRemoteUrl }),
      hostLabel: adHocRemoteUrl,
    };
  }

  if (config.remoteModeEnabled && config.activeRemoteHostId) {
    const remote =
      config.remoteHosts.find((host) => host.id === config.activeRemoteHostId) ??
      config.remoteHosts.find((host) => host.name === config.activeRemoteHostId);
    if (remote) {
      return {
        provider: createRemoteMetricsProvider({
          baseUrl: remote.baseUrl,
          authToken: remote.authToken,
        }),
        hostLabel: remote.name,
      };
    }
  }

  return {
    provider: createLinuxMetricsProvider({
      enableGpuStats: config.linux.enableGpuStats,
    }),
    hostLabel: "local",
  };
};

const boot = async (): Promise<void> => {
  const options = parseCli(process.argv.slice(2));
  if (options.help) {
    printHelp();
    process.exit(0);
  }
  if (options.version) {
    console.log(`topussy ${APP_VERSION}`);
    process.exit(0);
  }
  if (!isLinux) {
    console.error("topussy MVP currently supports Linux only.");
    process.exit(1);
  }

  const loaded = await loadConfig(options.configPath);
  const effectiveConfig = applyOverrides(loaded.config ?? defaultConfig, options);
  setDebugLogging(effectiveConfig.debug);
  logInfo(`booting topussy ${APP_VERSION}`);
  await saveConfig(effectiveConfig, loaded.path);

  const store = createStore(createInitialState(effectiveConfig));
  const initialProvider = makeProvider(effectiveConfig, options.remoteUrl);
  logInfo(`provider selected: ${initialProvider.provider.kind.toUpperCase()} host=${initialProvider.hostLabel}`);
  const provider = initialProvider.provider;
  const sampler = createSampler({ provider, store });
  sampler.setUpdateInterval(effectiveConfig.updateIntervalMs);
  const app = await createAppRenderer(store);

  store.setState((prev) => ({
    ...prev,
    view: {
      ...prev.view,
      providerKind: provider.kind,
      currentHostLabel: initialProvider.hostLabel,
      remoteStatus: provider.kind === "remote" ? "DEGRADED" : null,
    },
  }));

  applyTheme(store.getState().config.themeName, app.renderer);

  let lastConfigRef = store.getState().config;
  let lastTheme = store.getState().config.themeName;
  let lastInterval = store.getState().view.updateIntervalMs;
  let lastProviderKey = `${store.getState().config.remoteModeEnabled}:${store.getState().config.activeRemoteHostId}:${options.remoteUrl ?? ""}:${store.getState().config.linux.enableGpuStats}`;
  let lastDebugMode = store.getState().config.debug;
  const unsubscribeConfig = store.subscribe((state) => {
    if (state.config.themeName !== lastTheme) {
      lastTheme = state.config.themeName;
      applyTheme(state.config.themeName, app.renderer);
    }

    if (state.view.updateIntervalMs !== lastInterval) {
      lastInterval = state.view.updateIntervalMs;
      sampler.setUpdateInterval(state.view.updateIntervalMs);
    }

    const providerKey = `${state.config.remoteModeEnabled}:${state.config.activeRemoteHostId}:${options.remoteUrl ?? ""}:${state.config.linux.enableGpuStats}`;
    if (providerKey !== lastProviderKey) {
      lastProviderKey = providerKey;
      const nextProvider = makeProvider(state.config, options.remoteUrl);
      logInfo(`provider switched: ${nextProvider.provider.kind.toUpperCase()} host=${nextProvider.hostLabel}`);
      sampler.setProvider(nextProvider.provider);
      store.setState((prev) => ({
        ...prev,
        metrics: {
          ...prev.metrics,
          history: {
            cpu: [],
            mem: [],
            net: [],
          },
        },
        view: {
          ...prev.view,
          providerKind: nextProvider.provider.kind,
          currentHostLabel: nextProvider.hostLabel,
          remoteStatus: nextProvider.provider.kind === "remote" ? "DEGRADED" : null,
        },
      }));
      return;
    }

    if (state.config.debug !== lastDebugMode) {
      lastDebugMode = state.config.debug;
      setDebugLogging(state.config.debug);
      logDebug(`debug logging ${state.config.debug ? "enabled" : "disabled"}`);
    }

    if (state.config === lastConfigRef) {
      return;
    }
    lastConfigRef = state.config;
    void saveConfig(state.config, loaded.path);
  });

  let cleanedUp = false;
  const cleanup = (): void => {
    if (cleanedUp) {
      return;
    }
    cleanedUp = true;
    sampler.stopSampling();
    unsubscribeConfig();
    app.dispose();
  };

  const dispatch = (command: Command): boolean => {
    if (command.type === "QUIT") {
      cleanup();
      process.exit(0);
    }

    return handleCommand(command, store);
  };

  app.renderer.prependInputHandler((sequence) => {
    const command = mapSequenceToCommand(sequence, store.getState());
    return dispatch(command);
  });

  process.on("SIGINT", () => {
    cleanup();
    process.exit(0);
  });
  process.on("SIGTERM", () => {
    cleanup();
    process.exit(0);
  });

  sampler.startSampling();
};

void boot();
