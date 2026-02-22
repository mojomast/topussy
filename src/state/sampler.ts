import type { MetricsProvider } from "../metrics";
import { logDebug, logWarn } from "../log";
import { pushCpuSample, pushMemSample, pushNetSample } from "./history";
import type { AppStore } from "./store";

interface SamplerOptions {
  provider: MetricsProvider;
  store: AppStore;
  historyLimit?: number;
}

export interface SamplerController {
  startSampling(): void;
  stopSampling(): void;
  pauseSampling(): void;
  resumeSampling(): void;
  setUpdateInterval(ms: number): void;
  setProvider(provider: MetricsProvider): void;
}

export const createSampler = ({ provider, store, historyLimit = 120 }: SamplerOptions): SamplerController => {
  let activeProvider = provider;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let running = false;
  let sampleAvgMs = 0;
  let sampleCount = 0;

  const scheduleNext = (startedAt: number): void => {
    if (!running) {
      return;
    }
    const { updateIntervalMs } = store.getState().view;
    const elapsed = Date.now() - startedAt;
    const delay = Math.max(0, updateIntervalMs - elapsed);
    timer = setTimeout(() => {
      void tick();
    }, delay);
  };

  const tick = async (): Promise<void> => {
    const startedAt = Date.now();
    const state = store.getState();

    if (state.view.paused) {
      scheduleNext(startedAt);
      return;
    }

    let cpu;
    let mem;
    let disks;
    let net;
    let processes;
    let temps;
    let batteries;
    let gpus;

    try {
      [cpu, mem, disks, net, processes, temps, batteries, gpus] = await Promise.all([
        activeProvider.sampleCpu(),
        activeProvider.sampleMem(),
        activeProvider.sampleDisks(),
        activeProvider.sampleNet(),
        activeProvider.sampleProcesses(),
        activeProvider.sampleTemps(),
        activeProvider.sampleBattery(),
        state.config.linux.enableGpuStats ? activeProvider.sampleGpus() : Promise.resolve(null),
      ]);
    } catch (error) {
      if (activeProvider.kind === "remote") {
        logWarn(`remote sampling tick failed: ${error instanceof Error ? error.message : String(error)}`);
        store.setState((prev) => ({
          ...prev,
          view: {
            ...prev.view,
            remoteStatus: "OFFLINE",
          },
        }));
      }
      scheduleNext(startedAt);
      return;
    }

    const sampleMs = Date.now() - startedAt;
    sampleCount += 1;
    sampleAvgMs = sampleAvgMs + (sampleMs - sampleAvgMs) / sampleCount;
    logDebug(`sample tick ${sampleMs}ms avg=${sampleAvgMs.toFixed(2)}ms`);

    store.setState((prev) => {
      const cpuHistory = pushCpuSample([...prev.metrics.history.cpu], cpu, historyLimit);
      const memHistory = pushMemSample([...prev.metrics.history.mem], mem, historyLimit);
      const netHistory = pushNetSample([...prev.metrics.history.net], net, historyLimit);

      return {
        ...prev,
        metrics: {
          latest: {
            cpu,
            mem,
            disks,
            net,
            processes,
            temps,
            batteries,
            gpus,
          },
          history: {
            cpu: cpuHistory,
            mem: memHistory,
            net: netHistory,
          },
          runtime: {
            sampleAvgMs,
          },
        },
        view: {
          ...prev.view,
          remoteStatus: activeProvider.kind === "remote" ? "ONLINE" : null,
        },
      };
    });

    scheduleNext(startedAt);
  };

  return {
    startSampling: () => {
      if (running) {
        return;
      }
      running = true;
      void tick();
    },
    stopSampling: () => {
      running = false;
      if (timer) {
        clearTimeout(timer);
      }
      timer = null;
    },
    pauseSampling: () => {
      store.setState((prev) => ({
        ...prev,
        view: {
          ...prev.view,
          paused: true,
        },
      }));
    },
    resumeSampling: () => {
      store.setState((prev) => ({
        ...prev,
        view: {
          ...prev.view,
          paused: false,
        },
      }));
    },
    setUpdateInterval: (ms: number) => {
      const safeMs = Math.max(100, ms);
      store.setState((prev) => ({
        ...prev,
        view: {
          ...prev.view,
          updateIntervalMs: safeMs,
        },
        config: {
          ...prev.config,
          updateIntervalMs: safeMs,
        },
      }));
    },
    setProvider: (provider) => {
      activeProvider = provider;
    },
  };
};
