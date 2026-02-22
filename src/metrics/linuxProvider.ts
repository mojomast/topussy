import {
  emptyMemStats,
  type BatteryStats,
  type CpuCoreStats,
  type CpuStats,
  type GpuStats,
  type MemStats,
  type MetricsProvider,
  type TempStats,
} from "./types";
import { logDebug, logWarnOnce } from "../log";
import { readdirSync } from "node:fs";

interface CpuTimes {
  total: number;
  idle: number;
}

interface NetSnapshot {
  rxBytes: bigint;
  txBytes: bigint;
  tsMs: number;
}

interface ProcessSnapshot {
  totalTicks: bigint;
  tsMs: number;
}

interface DiskSnapshot {
  readSectors: bigint;
  writeSectors: bigint;
  tsMs: number;
}

const KB = 1024;

const readText = async (path: string): Promise<string> => {
  try {
    return await Bun.file(path).text();
  } catch (error) {
    if (path.startsWith("/proc/") || path.startsWith("/sys/")) {
      logWarnOnce(`read:${path}`, `failed to read ${path}: ${error instanceof Error ? error.message : String(error)}`);
    }
    throw error;
  }
};

const readDirNames = (path: string): string[] => {
  try {
    return readdirSync(path, { encoding: "utf8" });
  } catch (error) {
    if (path.startsWith("/proc/") || path.startsWith("/sys/")) {
      logWarnOnce(`readdir:${path}`, `failed to list ${path}: ${error instanceof Error ? error.message : String(error)}`);
    }
    return [];
  }
};

const parseCpuTimes = (line: string): CpuTimes => {
  const parts = line.trim().split(/\s+/);
  const values = parts.slice(1).map((raw) => Number.parseInt(raw, 10) || 0);
  const user = values[0] ?? 0;
  const nice = values[1] ?? 0;
  const system = values[2] ?? 0;
  const idle = values[3] ?? 0;
  const iowait = values[4] ?? 0;
  const irq = values[5] ?? 0;
  const softirq = values[6] ?? 0;
  const steal = values[7] ?? 0;
  const total = user + nice + system + idle + iowait + irq + softirq + steal;
  return { total, idle: idle + iowait };
};

const usageFromDelta = (previous: CpuTimes | undefined, current: CpuTimes): number => {
  if (!previous) {
    return 0;
  }
  const totalDelta = current.total - previous.total;
  const idleDelta = current.idle - previous.idle;
  if (totalDelta <= 0) {
    return 0;
  }
  return Math.max(0, Math.min(100, ((totalDelta - idleDelta) / totalDelta) * 100));
};

const parseMemInfo = (raw: string): MemStats => {
  const map = new Map<string, number>();
  for (const line of raw.split("\n")) {
    const [keyPart, valuePart] = line.split(":");
    if (!keyPart || !valuePart) {
      continue;
    }
    const numeric = Number.parseInt(valuePart.trim().split(/\s+/)[0] ?? "0", 10);
    map.set(keyPart, numeric * KB);
  }

  const totalBytes = map.get("MemTotal") ?? 0;
  const freeBytes = map.get("MemFree") ?? 0;
  const availableBytes = map.get("MemAvailable") ?? 0;
  const buffersBytes = map.get("Buffers") ?? 0;
  const cachedBytes = map.get("Cached") ?? 0;
  const swapTotalBytes = map.get("SwapTotal") ?? 0;
  const swapFreeBytes = map.get("SwapFree") ?? 0;
  const usedBytes = Math.max(0, totalBytes - freeBytes - buffersBytes - cachedBytes);

  return {
    totalBytes,
    usedBytes,
    freeBytes,
    availableBytes,
    cachedBytes,
    buffersBytes,
    swapTotalBytes,
    swapUsedBytes: Math.max(0, swapTotalBytes - swapFreeBytes),
    swapFreeBytes,
  };
};

const parseLoadAverages = (raw: string): [number, number, number] => {
  const [one = "0", five = "0", fifteen = "0"] = raw.trim().split(/\s+/);
  return [Number.parseFloat(one) || 0, Number.parseFloat(five) || 0, Number.parseFloat(fifteen) || 0];
};

const safeParseBigInt = (value: string): bigint => {
  try {
    return BigInt(value);
  } catch {
    return 0n;
  }
};

const getClockTicks = (): number => {
  const command = Bun.spawnSync(["getconf", "CLK_TCK"], { stdout: "pipe", stderr: "ignore" });
  if (command.exitCode !== 0) {
    return 100;
  }
  const parsed = Number.parseInt(Buffer.from(command.stdout).toString("utf8").trim(), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 100;
};

const parsePasswd = async (): Promise<Map<number, string>> => {
  const map = new Map<number, string>();
  try {
    const raw = await readText("/etc/passwd");
    for (const line of raw.split("\n")) {
      const parts = line.split(":");
      if (parts.length < 3) {
        continue;
      }
      const uid = Number.parseInt(parts[2] ?? "", 10);
      const user = parts[0];
      if (Number.isFinite(uid) && user) {
        map.set(uid, user);
      }
    }
  } catch {
    return map;
  }
  return map;
};

const getMemTotalBytes = async (): Promise<number> => {
  try {
    const raw = await readText("/proc/meminfo");
    const line = raw
      .split("\n")
      .find((entry) => entry.startsWith("MemTotal:"))
      ?.trim();
    if (!line) {
      return 0;
    }
    const value = Number.parseInt(line.split(/\s+/)[1] ?? "0", 10);
    return Math.max(0, value) * KB;
  } catch {
    return 0;
  }
};

interface LinuxProviderOptions {
  enableGpuStats?: boolean;
  gpuCacheMs?: number;
  gpuFetcher?: () => Promise<GpuStats[] | null>;
}

export const GPU_SAMPLE_CACHE_MS = 1500;

const parseStatus = (value: string): BatteryStats["status"] => {
  if (value === "Charging") {
    return "Charging";
  }
  if (value === "Discharging") {
    return "Discharging";
  }
  if (value === "Full") {
    return "Full";
  }
  return "Unknown";
};

export const createLinuxMetricsProvider = (options: LinuxProviderOptions = {}): MetricsProvider => {
  const cpuSnapshots = new Map<string, CpuTimes>();
  const netSnapshots = new Map<string, NetSnapshot>();
  const processSnapshots = new Map<string, ProcessSnapshot>();
  const diskSnapshots = new Map<string, DiskSnapshot>();
  const clockTicks = getClockTicks();
  const pageSize = 4096;
  let usersByUid = new Map<number, string>();
  let lastGpuSampleTs = 0;
  let lastGpuSample: GpuStats[] | null = null;

  void parsePasswd().then((map) => {
    usersByUid = map;
  });

  const sampleCpu = async (): Promise<CpuStats> => {
    const [statRaw, loadAvgRaw] = await Promise.all([readText("/proc/stat"), readText("/proc/loadavg")]);
    const cpuLines = statRaw
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.startsWith("cpu"));

    const overallLine = cpuLines.find((line) => line.startsWith("cpu "));
    if (!overallLine) {
      return {
        usagePercent: 0,
        perCore: [],
        loadAverages: parseLoadAverages(loadAvgRaw),
      };
    }

    const currentOverall = parseCpuTimes(overallLine);
    const previousOverall = cpuSnapshots.get("cpu");
    cpuSnapshots.set("cpu", currentOverall);

    const perCore: CpuCoreStats[] = [];
    for (const line of cpuLines) {
      if (!line.startsWith("cpu") || line.startsWith("cpu ")) {
        continue;
      }
      const label = line.split(/\s+/)[0] ?? "cpu?";
      const current = parseCpuTimes(line);
      const previous = cpuSnapshots.get(label);
      cpuSnapshots.set(label, current);
      perCore.push({
        core: label,
        usagePercent: usageFromDelta(previous, current),
      });
    }

    return {
      usagePercent: usageFromDelta(previousOverall, currentOverall),
      perCore,
      loadAverages: parseLoadAverages(loadAvgRaw),
    };
  };

  const sampleMem = async (): Promise<MemStats> => {
    try {
      const raw = await readText("/proc/meminfo");
      return parseMemInfo(raw);
    } catch {
      return emptyMemStats;
    }
  };

  const sampleTemps = async (): Promise<TempStats | null> => {
    const zones = readDirNames("/sys/class/thermal").filter((entry) => entry.startsWith("thermal_zone"));
    if (zones.length === 0) {
      return null;
    }

    const sensors: TempStats["sensors"] = [];
    for (const zone of zones) {
      try {
        const rawTemp = await readText(`/sys/class/thermal/${zone}/temp`);
        const rawType = await readText(`/sys/class/thermal/${zone}/type`).catch(() => zone);
        const milli = Number.parseInt(rawTemp.trim(), 10);
        if (!Number.isFinite(milli)) {
          continue;
        }
        sensors.push({
          id: zone,
          label: rawType.trim() || zone,
          currentCelsius: milli / 1000,
        });
      } catch {
        continue;
      }
    }

    if (sensors.length === 0) {
      return null;
    }

    const preferred = sensors
      .filter((sensor) => /cpu|package|soc|gpu/i.test(sensor.label))
      .concat(sensors.filter((sensor) => !/cpu|package|soc|gpu/i.test(sensor.label)));

    return {
      sensors: preferred.slice(0, 8),
    };
  };

  const sampleBattery = async (): Promise<BatteryStats[] | null> => {
    const batteries = readDirNames("/sys/class/power_supply").filter((entry) => entry.startsWith("BAT"));
    if (batteries.length === 0) {
      return null;
    }

    const output: BatteryStats[] = [];
    for (const id of batteries) {
      try {
        const [capacityRaw, statusRaw] = await Promise.all([
          readText(`/sys/class/power_supply/${id}/capacity`),
          readText(`/sys/class/power_supply/${id}/status`).catch(() => "Unknown"),
        ]);
        const percentage = Number.parseInt(capacityRaw.trim(), 10);
        if (!Number.isFinite(percentage)) {
          continue;
        }
        output.push({
          id,
          percentage: Math.max(0, Math.min(100, percentage)),
          status: parseStatus(statusRaw.trim()),
        });
      } catch {
        continue;
      }
    }

    if (output.length === 0) {
      return null;
    }
    return output;
  };

  const defaultGpuFetcher = async (): Promise<GpuStats[] | null> => {
    let cmd: ReturnType<typeof Bun.spawnSync>;
    try {
      cmd = Bun.spawnSync(
        [
          "nvidia-smi",
          "--query-gpu=name,utilization.gpu,memory.used,memory.total,temperature.gpu",
          "--format=csv,noheader,nounits",
        ],
        { stdout: "pipe", stderr: "pipe" },
      );
    } catch {
      return null;
    }

    if (cmd.exitCode !== 0) {
      return null;
    }

    const lines = Buffer.from(cmd.stdout ?? new Uint8Array())
      .toString("utf8")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    if (lines.length === 0) {
      return null;
    }

    const output: GpuStats[] = [];
    lines.forEach((line, index) => {
      const [nameRaw, utilRaw, usedRaw, totalRaw, tempRaw] = line.split(",").map((part) => part.trim());
      const utilization = Number.parseFloat(utilRaw ?? "0");
      const memoryUsedMiB = Number.parseFloat(usedRaw ?? "0");
      const memoryTotalMiB = Number.parseFloat(totalRaw ?? "0");
      const temp = Number.parseFloat(tempRaw ?? "NaN");
      if (!nameRaw || !Number.isFinite(utilization) || !Number.isFinite(memoryUsedMiB) || !Number.isFinite(memoryTotalMiB)) {
        return;
      }
      output.push({
        id: `GPU${index}`,
        name: nameRaw,
        utilization: Math.max(0, Math.min(100, utilization)),
        memoryUsedMiB: Math.max(0, memoryUsedMiB),
        memoryTotalMiB: Math.max(0, memoryTotalMiB),
        temperatureC: Number.isFinite(temp) ? temp : undefined,
      });
    });

    return output.length > 0 ? output : null;
  };

  const sampleGpus = async (): Promise<GpuStats[] | null> => {
    if (!options.enableGpuStats) {
      return null;
    }

    const now = Date.now();
    const cacheMs = options.gpuCacheMs ?? GPU_SAMPLE_CACHE_MS;
    if (now - lastGpuSampleTs < cacheMs) {
      logDebug("gpu sample: cache hit");
      return lastGpuSample;
    }

    const fetcher = options.gpuFetcher ?? defaultGpuFetcher;
    logDebug("gpu sample: cache miss, fetching");
    lastGpuSample = await fetcher();
    lastGpuSampleTs = now;
    return lastGpuSample;
  };

  return {
    kind: "local",
    sampleCpu,
    sampleMem,
    sampleDisks: async () => {
      const now = Date.now();
      const mountByDevice = new Map<string, string>();
      const usageByMount = new Map<string, { totalBytes: number; usedBytes: number }>();

      try {
        const mountsRaw = await readText("/proc/mounts");
        for (const line of mountsRaw.split("\n")) {
          const parts = line.trim().split(/\s+/);
          const source = parts[0];
          const mountpoint = parts[1];
          if (!source || !mountpoint || !source.startsWith("/dev/")) {
            continue;
          }
          mountByDevice.set(source.replace("/dev/", ""), mountpoint);
        }
      } catch {
        return [];
      }

      const df = Bun.spawnSync(["df", "-B1", "--output=source,target,size,used"], { stdout: "pipe", stderr: "ignore" });
      if (df.exitCode === 0) {
        const lines = Buffer.from(df.stdout)
          .toString("utf8")
          .split("\n")
          .slice(1);
        for (const line of lines) {
          const parts = line.trim().split(/\s+/);
          if (parts.length < 4) {
            continue;
          }
          const source = parts[0];
          const mountpoint = parts[1];
          if (!source || !mountpoint || !source.startsWith("/dev/")) {
            continue;
          }
          const totalBytes = Number.parseInt(parts[2] ?? "0", 10);
          const usedBytes = Number.parseInt(parts[3] ?? "0", 10);
          usageByMount.set(mountpoint, {
            totalBytes: Math.max(0, totalBytes),
            usedBytes: Math.max(0, usedBytes),
          });
        }
      }

      const output: Array<{
        device: string;
        mountpoint: string;
        totalBytes: number;
        usedBytes: number;
        readBytesPerSec: number;
        writeBytesPerSec: number;
      }> = [];

      try {
        const diskstatsRaw = await readText("/proc/diskstats");
        for (const line of diskstatsRaw.split("\n")) {
          const parts = line.trim().split(/\s+/);
          if (parts.length < 10) {
            continue;
          }
          const name = parts[2];
          if (!name) {
            continue;
          }
          const mountpoint = mountByDevice.get(name);
          if (!mountpoint) {
            continue;
          }

          const readSectors = safeParseBigInt(parts[5] ?? "0");
          const writeSectors = safeParseBigInt(parts[9] ?? "0");
          const previous = diskSnapshots.get(name);

          let readBytesPerSec = 0;
          let writeBytesPerSec = 0;
          if (previous) {
            const dtSec = Math.max(0.001, (now - previous.tsMs) / 1000);
            const readDelta = readSectors >= previous.readSectors ? readSectors - previous.readSectors : 0n;
            const writeDelta = writeSectors >= previous.writeSectors ? writeSectors - previous.writeSectors : 0n;
            readBytesPerSec = (Number(readDelta) * 512) / dtSec;
            writeBytesPerSec = (Number(writeDelta) * 512) / dtSec;
          }

          diskSnapshots.set(name, { readSectors, writeSectors, tsMs: now });
          const usage = usageByMount.get(mountpoint);

          output.push({
            device: name,
            mountpoint,
            totalBytes: usage?.totalBytes ?? 0,
            usedBytes: usage?.usedBytes ?? 0,
            readBytesPerSec,
            writeBytesPerSec,
          });
        }
      } catch {
        return [];
      }

      return output;
    },
    sampleNet: async () => {
      const output: Array<{
        iface: string;
        upBytesPerSec: number;
        downBytesPerSec: number;
        totalUpBytes: number;
        totalDownBytes: number;
      }> = [];

      try {
        const raw = await readText("/proc/net/dev");
        const lines = raw.split("\n").slice(2);
        const now = Date.now();

        for (const line of lines) {
          if (!line.includes(":")) {
            continue;
          }
          const [ifaceRaw, valuesRaw] = line.split(":");
          const iface = ifaceRaw?.trim();
          const values = valuesRaw?.trim().split(/\s+/) ?? [];
          if (!iface || values.length < 16) {
            continue;
          }

          const rxBytes = safeParseBigInt(values[0] ?? "0");
          const txBytes = safeParseBigInt(values[8] ?? "0");
          const previous = netSnapshots.get(iface);

          let downBytesPerSec = 0;
          let upBytesPerSec = 0;
          if (previous) {
            const dtSec = Math.max(0.001, (now - previous.tsMs) / 1000);
            const rxDelta = rxBytes >= previous.rxBytes ? rxBytes - previous.rxBytes : 0n;
            const txDelta = txBytes >= previous.txBytes ? txBytes - previous.txBytes : 0n;
            downBytesPerSec = Number(rxDelta) / dtSec;
            upBytesPerSec = Number(txDelta) / dtSec;
          }

          netSnapshots.set(iface, { rxBytes, txBytes, tsMs: now });
          output.push({
            iface,
            upBytesPerSec,
            downBytesPerSec,
            totalUpBytes: Number(txBytes),
            totalDownBytes: Number(rxBytes),
          });
        }
      } catch {
        return [];
      }

      return output;
    },
    sampleProcesses: async () => {
      const entries = readDirNames("/proc")
        .map((entry) => entry.trim())
        .filter((entry) => /^\d+$/.test(entry));

      const memTotalBytes = await getMemTotalBytes();
      const now = Date.now();
      const output: Array<{
        pid: number;
        ppid: number;
        user: string;
        cpuPercent: number;
        memPercent: number;
        threads: number;
        command: string;
        state: string;
      }> = [];

      for (const pidText of entries.slice(0, 500)) {
        const base = `/proc/${pidText}`;
        let statRaw = "";
        let statusRaw = "";

        try {
          [statRaw, statusRaw] = await Promise.all([readText(`${base}/stat`), readText(`${base}/status`)]);
        } catch {
          continue;
        }

        const match = statRaw.trim().match(/^(\d+) \(([^)]*)\) ([A-Z]) (.+)$/);
        if (!match) {
          continue;
        }

        const pid = Number.parseInt(match[1] ?? "0", 10);
        const comm = match[2] ?? "?";
        const state = match[3] ?? "?";
        const rest = (match[4] ?? "").split(/\s+/);
        const ppid = Number.parseInt(rest[0] ?? "0", 10);
        const utime = safeParseBigInt(rest[10] ?? "0");
        const stime = safeParseBigInt(rest[11] ?? "0");
        const starttime = safeParseBigInt(rest[18] ?? "0");
        const rssPages = Number.parseInt(rest[20] ?? "0", 10);
        const totalTicks = utime + stime;
        const key = `${pid}:${starttime.toString()}`;
        const previous = processSnapshots.get(key);
        processSnapshots.set(key, { totalTicks, tsMs: now });

        let cpuPercent = 0;
        if (previous) {
          const dtSec = Math.max(0.001, (now - previous.tsMs) / 1000);
          const elapsedTicks = dtSec * clockTicks;
          const tickDelta = totalTicks >= previous.totalTicks ? totalTicks - previous.totalTicks : 0n;
          cpuPercent = Math.max(0, (Number(tickDelta) / elapsedTicks) * 100);
        }

        let uid = 0;
        let threads = 0;
        let cmdline = "";
        for (const line of statusRaw.split("\n")) {
          if (line.startsWith("Uid:")) {
            uid = Number.parseInt(line.split(/\s+/)[1] ?? "0", 10);
          }
          if (line.startsWith("Threads:")) {
            threads = Number.parseInt(line.split(/\s+/)[1] ?? "0", 10);
          }
        }

        try {
          cmdline = (await readText(`${base}/cmdline`)).split("\u0000").filter(Boolean).join(" ");
        } catch {
          cmdline = "";
        }

        const rssBytes = Math.max(0, rssPages) * pageSize;
        const memPercent = memTotalBytes > 0 ? (rssBytes / memTotalBytes) * 100 : 0;

        output.push({
          pid,
          ppid,
          user: usersByUid.get(uid) ?? String(uid),
          cpuPercent,
          memPercent,
          threads,
          command: cmdline || comm,
          state,
        });
      }

      return output;
    },
    sampleTemps,
    sampleBattery,
    sampleGpus,
  };
};
