import { expect, test } from "bun:test";
import { createLinuxMetricsProvider } from "../src/metrics";

test("GPU sampling uses cache window", async () => {
  let calls = 0;
  const provider = createLinuxMetricsProvider({
    enableGpuStats: true,
    gpuCacheMs: 200,
    gpuFetcher: async () => {
      calls += 1;
      return [
        {
          id: "GPU0",
          name: "Test GPU",
          utilization: 42,
          memoryUsedMiB: 1024,
          memoryTotalMiB: 4096,
          temperatureC: 65,
        },
      ];
    },
  });

  const first = await provider.sampleGpus();
  const second = await provider.sampleGpus();

  expect(first).not.toBeNull();
  expect(second).toEqual(first);
  expect(calls).toBe(1);
});

test("GPU sampling refreshes after cache expires", async () => {
  let calls = 0;
  const provider = createLinuxMetricsProvider({
    enableGpuStats: true,
    gpuCacheMs: 5,
    gpuFetcher: async () => {
      calls += 1;
      return [
        {
          id: "GPU0",
          name: "Test GPU",
          utilization: 10 * calls,
          memoryUsedMiB: 100,
          memoryTotalMiB: 1000,
        },
      ];
    },
  });

  const first = await provider.sampleGpus();
  await Bun.sleep(10);
  const second = await provider.sampleGpus();

  expect(calls).toBe(2);
  expect(first?.[0]?.utilization).toBe(10);
  expect(second?.[0]?.utilization).toBe(20);
});
