# topussy config reference

Default path: `~/.config/topussy/config.json`

## Fields

- `debug` (boolean, default `false`): enables debug logs + profiling footer line.
- `updateIntervalMs` (number, default `500`): sampling interval.
- `defaultPreset` (string, default `"default"`).
- `defaultProcessTreeMode` (boolean, default `false`): start process panel in tree mode.
- `themeName` (string, default `"ussy-dark"`).
- `panels.showCpu|showMem|showDisk|showNet|showProc|showTemp|showGpu` (booleans): panel visibility toggles.
- `linux.includeLoopDevices` (boolean): reserved for disk filtering behavior.
- `linux.interfaceAllowlist` (string[]): optional interface filter list.
- `linux.enableGpuStats` (boolean): enables GPU sampling calls.
- `remoteModeEnabled` (boolean): start in remote provider mode.
- `activeRemoteHostId` (string or null): selected remote host identifier.
- `remoteHosts` (array): saved host entries:
  - `id` string
  - `name` string
  - `baseUrl` URL string
  - `authToken` optional string

## Notes

- Options modal writes this file on change.
- CLI flags override config at startup.
- Keep remote protocol payloads backward compatible when extending.
