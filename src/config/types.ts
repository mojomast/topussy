import { z } from "zod";

export const appConfigSchema = z.object({
  debug: z.boolean(),
  updateIntervalMs: z.number().int().min(100).max(5000),
  defaultPreset: z.string().min(1),
  defaultProcessTreeMode: z.boolean().optional(),
  themeName: z.string().min(1),
  panels: z.object({
    showCpu: z.boolean(),
    showMem: z.boolean(),
    showDisk: z.boolean(),
    showNet: z.boolean(),
    showProc: z.boolean(),
    showTemp: z.boolean(),
    showGpu: z.boolean(),
  }),
  linux: z.object({
    includeLoopDevices: z.boolean(),
    interfaceAllowlist: z.array(z.string()),
    enableGpuStats: z.boolean(),
  }),
  remoteModeEnabled: z.boolean(),
  activeRemoteHostId: z.string().nullable(),
  remoteHosts: z.array(
    z.object({
      id: z.string().min(1),
      name: z.string().min(1),
      baseUrl: z.string().url(),
      authToken: z.string().optional(),
    }),
  ),
});

export type AppConfig = z.infer<typeof appConfigSchema>;

export const defaultConfig: AppConfig = {
  debug: false,
  updateIntervalMs: 500,
  defaultPreset: "default",
  defaultProcessTreeMode: false,
  themeName: "ussy-dark",
  panels: {
    showCpu: true,
    showMem: true,
    showDisk: true,
    showNet: true,
    showProc: true,
    showTemp: true,
    showGpu: false,
  },
  linux: {
    includeLoopDevices: false,
    interfaceAllowlist: [],
    enableGpuStats: false,
  },
  remoteModeEnabled: false,
  activeRemoteHostId: null,
  remoteHosts: [],
};
