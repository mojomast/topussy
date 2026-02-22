import type {
  BatteryStats,
  CpuStats,
  DiskStats,
  GpuStats,
  MemStats,
  MetricsProvider,
  NetStats,
  ProcessInfo,
  TempStats,
} from "./types";
import { logDebug, logWarn } from "../log";
import { fromRemotePayloadToMetricsSlice, type RemoteMetricsPayload } from "../remote/protocol";

interface RemoteProviderOptions {
  baseUrl: string;
  authToken?: string;
  headers?: Record<string, string>;
  timeoutMs?: number;
}

export const createRemoteMetricsProvider = ({
  baseUrl,
  authToken,
  headers = {},
  timeoutMs = 3500,
}: RemoteProviderOptions): MetricsProvider => {
  let inflight: Promise<RemoteMetricsPayload> | null = null;
  let cachedPayload: RemoteMetricsPayload | null = null;
  let cacheTs = 0;

  const fetchPayload = async (): Promise<RemoteMetricsPayload> => {
    const now = Date.now();
    if (cachedPayload && now - cacheTs < 200) {
      return cachedPayload;
    }
    if (inflight) {
      return inflight;
    }

    inflight = (async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const response = await fetch(`${baseUrl.replace(/\/+$/, "")}/api/topussy/v1/metrics`, {
          method: "GET",
          headers: {
            "content-type": "application/json",
            ...(authToken ? { authorization: `Bearer ${authToken}` } : {}),
            ...headers,
          },
          signal: controller.signal,
        });
        if (!response.ok) {
          logWarn(`remote fetch failed host=${baseUrl} status=${response.status}`);
          throw new Error(`Remote metrics HTTP ${response.status}`);
        }
        const json = (await response.json()) as RemoteMetricsPayload;
        logDebug(`remote fetch ok host=${baseUrl}`);
        cachedPayload = json;
        cacheTs = Date.now();
        return json;
      } catch (error) {
        logWarn(`remote fetch error host=${baseUrl} err=${error instanceof Error ? error.message : String(error)}`);
        throw error;
      } finally {
        clearTimeout(timer);
        inflight = null;
      }
    })();

    return inflight;
  };

  const slice = async () => fromRemotePayloadToMetricsSlice(await fetchPayload());

  return {
    kind: "remote",
    sampleCpu: async (): Promise<CpuStats> => (await slice()).cpu,
    sampleMem: async (): Promise<MemStats> => (await slice()).mem,
    sampleDisks: async (): Promise<DiskStats[]> => (await slice()).disks,
    sampleNet: async (): Promise<NetStats[]> => (await slice()).net,
    sampleProcesses: async (): Promise<ProcessInfo[]> => (await slice()).processes,
    sampleTemps: async (): Promise<TempStats | null> => (await slice()).temps,
    sampleBattery: async (): Promise<BatteryStats[] | null> => (await slice()).batteries,
    sampleGpus: async (): Promise<GpuStats[] | null> => (await slice()).gpus,
  };
};
