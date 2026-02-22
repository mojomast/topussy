import type { RemoteMetricsPayload } from "./protocol";
import { startRemoteStubServer } from "./stubServer";

const payload: RemoteMetricsPayload = {
  cpu: { usagePercent: 27, perCore: [{ core: "cpu0", usagePercent: 27 }], loadAverages: [0.8, 0.9, 1.1] },
  mem: {
    totalBytes: 16 * 1024 * 1024 * 1024,
    usedBytes: 7 * 1024 * 1024 * 1024,
    freeBytes: 9 * 1024 * 1024 * 1024,
    availableBytes: 10 * 1024 * 1024 * 1024,
    cachedBytes: 512 * 1024 * 1024,
    buffersBytes: 128 * 1024 * 1024,
    swapTotalBytes: 2 * 1024 * 1024 * 1024,
    swapUsedBytes: 256 * 1024 * 1024,
    swapFreeBytes: 1792 * 1024 * 1024,
  },
  disks: [
    {
      device: "nvme0n1p2",
      mountpoint: "/",
      totalBytes: 500 * 1024 * 1024 * 1024,
      usedBytes: 220 * 1024 * 1024 * 1024,
      readBytesPerSec: 2_000_000,
      writeBytesPerSec: 1_200_000,
    },
  ],
  net: [
    {
      iface: "eth0",
      upBytesPerSec: 130_000,
      downBytesPerSec: 880_000,
      totalUpBytes: 4_000_000_000,
      totalDownBytes: 12_000_000_000,
    },
  ],
  processes: [
    { pid: 1, ppid: 0, user: "root", cpuPercent: 0.2, memPercent: 0.1, threads: 1, command: "systemd", state: "S" },
    { pid: 2222, ppid: 1, user: "mojo", cpuPercent: 7.4, memPercent: 1.8, threads: 8, command: "bun run dev", state: "R" },
  ],
  temps: { sensors: [{ id: "cpu", label: "CPU", currentCelsius: 58 }] },
  batteries: [{ id: "BAT0", percentage: 76, status: "Discharging" }],
  gpus: [{ id: "GPU0", name: "Remote GPU", utilization: 34, memoryUsedMiB: 2048, memoryTotalMiB: 8192, temperatureC: 63 }],
  timestampMs: Date.now(),
};

const server = startRemoteStubServer({ payload });

console.log(`topussy remote stub online at ${server.baseUrl}`);
console.log("Use: bun run src/main.ts --remote-url <baseUrl>");
console.log("Stop this process for OFFLINE state, then restart for ONLINE.");

process.on("SIGINT", async () => {
  await server.stop();
  process.exit(0);
});
