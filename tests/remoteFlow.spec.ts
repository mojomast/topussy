import { afterAll, expect, test } from "bun:test";
import { defaultConfig } from "../src/config";
import { createRemoteMetricsProvider } from "../src/metrics";
import type { RemoteMetricsPayload } from "../src/remote/protocol";
import { startRemoteStubServer, type RemoteStubServer } from "../src/remote/stubServer";
import { reduceAppState } from "../src/state";
import { createInitialState } from "../src/state/store";

const payload: RemoteMetricsPayload = {
  cpu: { usagePercent: 33, perCore: [{ core: "cpu0", usagePercent: 33 }], loadAverages: [1, 2, 3] },
  mem: {
    totalBytes: 1000,
    usedBytes: 400,
    freeBytes: 600,
    availableBytes: 700,
    cachedBytes: 50,
    buffersBytes: 20,
    swapTotalBytes: 500,
    swapUsedBytes: 100,
    swapFreeBytes: 400,
  },
  disks: [{ device: "sda", mountpoint: "/", totalBytes: 100, usedBytes: 50, readBytesPerSec: 10, writeBytesPerSec: 11 }],
  net: [{ iface: "eth0", upBytesPerSec: 12, downBytesPerSec: 13, totalUpBytes: 14, totalDownBytes: 15 }],
  processes: [
    { pid: 10, ppid: 1, user: "root", cpuPercent: 5, memPercent: 1, threads: 2, command: "init", state: "S" },
    { pid: 20, ppid: 10, user: "root", cpuPercent: 2, memPercent: 1, threads: 1, command: "child", state: "R" },
  ],
  temps: { sensors: [{ id: "t0", label: "CPU", currentCelsius: 55 }] },
  batteries: [{ id: "BAT0", percentage: 80, status: "Discharging" }],
  gpus: [{ id: "GPU0", name: "NVIDIA", utilization: 40, memoryUsedMiB: 1024, memoryTotalMiB: 4096, temperatureC: 60 }],
  timestampMs: Date.now(),
};

const servers: RemoteStubServer[] = [];
afterAll(async () => {
  for (const server of servers) {
    await server.stop();
  }
});

test("remote provider samples payload slices", async () => {
  const server = startRemoteStubServer({ payload });
  servers.push(server);
  const provider = createRemoteMetricsProvider({ baseUrl: server.baseUrl });

  expect((await provider.sampleCpu()).usagePercent).toBe(33);
  expect((await provider.sampleMem()).usedBytes).toBe(400);
  expect((await provider.sampleDisks())[0]?.mountpoint).toBe("/");
  expect((await provider.sampleNet())[0]?.iface).toBe("eth0");
  expect((await provider.sampleProcesses())[1]?.command).toBe("child");
  expect((await provider.sampleTemps())?.sensors[0]?.label).toBe("CPU");
  expect((await provider.sampleBattery())?.[0]?.percentage).toBe(80);
  expect((await provider.sampleGpus())?.[0]?.name).toBe("NVIDIA");
});

test("remote provider throws when stub offline", async () => {
  const server = startRemoteStubServer({ payload });
  servers.push(server);
  const provider = createRemoteMetricsProvider({ baseUrl: server.baseUrl });

  server.setMode("offline");
  await expect(provider.sampleCpu()).rejects.toThrow("Remote metrics HTTP 503");
});

test("host selector state switches local and remote", () => {
  const config = {
    ...defaultConfig,
    remoteHosts: [{ id: "r1", name: "remote-one", baseUrl: "https://remote.local" }],
  };
  let state = createInitialState(config);

  state = reduceAppState(state, { type: "OPEN_HOST_SELECTOR" });
  state = reduceAppState(state, { type: "HOST_SELECTOR_DOWN" });
  state = reduceAppState(state, { type: "HOST_SELECTOR_SELECT" });

  expect(state.config.remoteModeEnabled).toBe(true);
  expect(state.config.activeRemoteHostId).toBe("r1");
  expect(state.view.providerKind).toBe("remote");

  state = reduceAppState(state, { type: "OPEN_HOST_SELECTOR" });
  state = reduceAppState(state, { type: "HOST_SELECTOR_UP" });
  state = reduceAppState(state, { type: "HOST_SELECTOR_SELECT" });

  expect(state.config.remoteModeEnabled).toBe(false);
  expect(state.view.providerKind).toBe("local");
});
