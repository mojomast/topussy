# topussy devplan

Goal: Implement **topussy**, a btop-style terminal system monitor (CPU, memory, disk, network, processes) using **OpenTUI** in TypeScript, with strong ussyverse branding and smooth, low-overhead updates.[web:23][web:24][web:34]

> Agent: Read this plan fully before coding. Keep it updated as you go.
> Use the checkboxes to mark tasks done or adjust as needed.

---

## 0. Constraints & Decisions (Agent: do not skip)

[x] Runtime: use **Bun** + TypeScript (preferred for OpenTUI); if Bun is not available, fall back to Node 20+ but keep code Bun-compatible.[web:24][web:33]  
[x] Platform (MVP): **Linux only** using `/proc` and standard tools; leave hooks for future macOS support.  
[x] UI library: **@opentui/core** with Yoga/flexbox layout for the entire TUI.[web:24][web:26][web:36]  
[x] Name all user-facing branding as **topussy** (header, config path, README, help text).  
[x] Adopt a clean, layered architecture: metrics → state → UI → input → config.

Agent Notes / Progress:
- 2026-02-22: Bootstrapped Bun + TypeScript project, installed `@opentui/core` and `zod`, and created layered modules under `src/{metrics,state,ui,input,config,theme}`.

---

## 1. Repo bootstrap & environment

[x] Create a new repo structure:

- `src/main.ts`
- `src/config/*`
- `src/metrics/*`
- `src/state/*`
- `src/ui/*`
- `src/input/*`
- `src/theme/*`
- `scripts/*` (optional helpers)
- `devplan.md` (this file)

[x] Initialize package:

- `bun init` (or `npm init -y` if Node)  
- Add scripts:
  - `"dev": "bun run src/main.ts"` (or ts-node equivalent)
  - `"build": "tsc"`
  - `"start": "node dist/main.js"` (if using Node)

[x] Add dependencies:

- `@opentui/core` for TUI rendering and layout.[web:24][web:33]  
- `zod` or similar for config validation (optional but recommended).  
- `typescript`, `ts-node` / Bun’s TS support as needed.  

[x] Set up TypeScript config:

- `tsconfig.json` with `strict: true`, `moduleResolution: node`, `target: ES2020`.

Agent Notes / Progress:
- Added Bun scripts (`dev`, `build`, `start`) in `package.json`.
- Updated `tsconfig.json` to strict mode with `target: ES2020` and `moduleResolution: node`.

---

## 2. Domain model & metrics abstraction

Define core types for system metrics and processes based on what btop shows: CPU, RAM, swap, disk, network, processes.[web:23][web:28][web:34]

[x] Create `src/metrics/types.ts`:

- `CpuCoreStats` (usage percent, frequency, temp optional).  
- `CpuStats` (per-core array, overall load, load averages).  
- `MemStats` (total, used, free, swap, cached).  
- `DiskStats` (per mount: name, total, used, read/write rates).  
- `NetStats` (per interface: up/down rates, total bytes).  
- `ProcessInfo` (pid, ppid, user, cpuPercent, memPercent, threads, command, state).  

[x] Define generic provider interface:

```ts
export interface MetricsProvider {
  sampleCpu(): Promise<CpuStats>;
  sampleMem(): Promise<MemStats>;
  sampleDisks(): Promise<DiskStats[]>;
  sampleNet(): Promise<NetStats[]>;
  sampleProcesses(): Promise<ProcessInfo[]>;
}
[x] Create src/metrics/index.ts to export types and provider interface.

Agent Notes / Progress:

- Added metric domain types, empty defaults, provider interface, and exports.

3. Linux metrics provider (MVP target)
Implement Linux-specific provider using /proc and standard OS files.

[x] Create src/metrics/linuxProvider.ts implementing MetricsProvider.
[x] CPU:

Read /proc/stat and compute deltas between samples for per-core and total usage.

Optionally read temps from /sys/class/thermal/ when present.

[x] Memory:

Parse /proc/meminfo for total, free, buffers, cached, swap.

[x] Disks:

Use /proc/diskstats and mount info to compute per-device read/write per interval.

Map devices to mountpoints for user-friendly names.

[x] Network:

Parse /proc/net/dev for per-interface bytes; compute bandwidth per interval.

[x] Processes:

Use /proc/[pid] entries to gather pid, ppid, command, user, CPU and memory usage, state.

Provide enough info for btop-like process list (CPU%, MEM%, threads).[web:23][web:34]

[x] Export a createLinuxMetricsProvider() factory that returns a MetricsProvider.

Agent Notes / Progress:

- Implemented `/proc/stat` CPU delta sampling (overall + per-core + load average).
- Implemented `/proc/meminfo` parsing for RAM/swap fields.
- Implemented `/proc/net/dev` parsing with per-interface bandwidth deltas (up/down bytes per second).
- Implemented lightweight `/proc/[pid]` process sampling with PID/PPID, state, user, CPU%, MEM%, thread count, and command.
- Implemented `/proc/diskstats` delta sampling, mountpoint mapping from `/proc/mounts`, and filesystem usage from `df -B1`.

4. Global state & history ring buffers
State should be a single source of truth that UI reads from and input mutates.

[x] Create src/state/types.ts:

AppViewState:

focusedPanel (cpu/mem/disk/net/process)

sortColumn & direction for processes

processFilter string

paused boolean

activePreset (string)

updateIntervalMs (number)

AppMetricsState:

latest CpuStats, MemStats, DiskStats[], NetStats[], ProcessInfo[]

history ring buffers per metric (e.g., cpuHistory: CpuStats[] limited to N samples)

AppState:

view: AppViewState

metrics: AppMetricsState

config: AppConfig (defined later)

[x] Create simple store in src/state/store.ts:

In-memory AppState instance.

getState(), setState(partial), subscribe(listener) functions.

[x] Implement ring buffer utilities in src/state/history.ts:

Fixed-size append; drop oldest when full.

Typed helpers (e.g., pushCpuSample, pushNetSample, etc.).

Agent Notes / Progress:

- Added `AppState` model, in-memory store API (`getState`, `setState`, `subscribe`), and typed ring-buffer helpers.

5. Sampling loop & lifecycle
[x] Create src/state/sampler.ts:

Accept MetricsProvider, AppState, updateIntervalMs.

Start a loop that:

Skips updates when state.view.paused is true.

Samples CPU, mem, disk, net, processes in one tick.

Updates state.metrics.latest fields and history buffers.

Ensure overruns are handled: if a tick takes longer than interval, schedule next tick without piling up.

[x] Add controls:

Functions: pauseSampling(), resumeSampling(), setUpdateInterval(ms).

Agent Notes / Progress:

- Added sampler loop with pause support, overrun-safe scheduling, metric fan-out via `Promise.all`, and interval controls.

6. OpenTUI renderer & static layout skeleton
Build a static layout that resembles btop’s grid (CPU + mem top, processes bottom, disk/net side).[web:23][web:34]

[x] Create src/ui/renderer.ts:

Use createCliRenderer() from @opentui/core to create the root renderer.[web:24][web:33]

Set root Box:

width/height "100%"

flexDirection: "column"

gap between panels.

[x] Define layout structure:

Header bar (top).

Main grid area (middle) with flex row:

Left column: CPU + memory stacked.

Right column: disk + network stacked.

Process table panel (bottom).

Footer/status bar.

[x] For now, render placeholder content (e.g., “CPU PANEL”, “MEM PANEL”) using Text in Box components.

[x] Wire a basic render loop:

On each metrics sample or state change, re-render by updating the OpenTUI tree.[web:24]

Agent Notes / Progress:

- Built initial OpenTUI flex layout: header, split CPU/Mem + Disk/Net middle grid, process panel, footer.
- Renderer now subscribes to store and updates header + CPU/Mem dynamic text on state changes.

7. Visual components (panels)
Implement each panel as a pure function from state slice → OpenTUI components.

[x] Create src/ui/components/header.ts:

Show “topussy”, hostname, uptime, preset name, update interval.

Consider colors and branding matching ussy.host palette (configure later).[cite:1]

[x] Create src/ui/components/footer.ts:

Show keybinding hints: q quit, F2 options, / filter, Tab change panel, p pause, etc.[web:11][web:34]

[x] Create src/ui/components/cpuPanel.ts:

Render per-core usage as bars/sparklines using simple ASCII/Unicode blocks (braille if easy).

Show overall CPU load and load averages.

[x] Create src/ui/components/memPanel.ts:

Render RAM and swap as bars with labels: used/total and percents.

[x] Create src/ui/components/diskPanel.ts:

List disks/mounts with usage bar and read/write speeds.

Use OpenTUI box drawing to border this panel.[web:27]

[x] Create src/ui/components/netPanel.ts:

Per-interface up/down speeds; small history graph where possible.

[x] Create src/ui/components/processTable.ts:

Table with columns: PID, user, CPU%, MEM%, threads, command, state.

Scrollable list; highlight selected row; space to show tree view later.

Agent Notes / Progress:

- Header/footer plus CPU/mem/disk/net/process component files are now in place and wired.
- Process table now supports scroll windowing, selection highlighting, sort indicators, and filter-aware row rendering.

8. Input handling & keybindings (keyboard + mouse)
Mirror key workflows from btop: sort, filter, kill, tree view, pause, etc.[web:11][web:23][web:34]

[x] Create src/input/keys.ts:

Map raw key events to a Command enum, e.g.:

QUIT, OPEN_OPTIONS, TOGGLE_PAUSE, FOCUS_NEXT_PANEL,
FOCUS_PREV_PANEL, PROCESS_SCROLL_UP, PROCESS_SCROLL_DOWN,
PROCESS_KILL_DEFAULT, PROCESS_TOGGLE_TREE, PROCESS_FILTER_START,
CYCLE_PRESET, CYCLE_SORT_COLUMN, etc.

[x] Create src/input/handlers.ts:

Implement handler functions that mutate AppState given a command:

Focus changes, sort changes, toggling flags, updating filter string, etc.

For PROCESS_KILL_DEFAULT, send default SIGTERM to the selected PID.

[x] Wire OpenTUI input:

In main.ts or ui/renderer.ts, subscribe to OpenTUI’s key/mouse events and route into keys.ts mapping.[web:24]

[ ] Basic mouse support:

Scroll wheel → process list scroll.

Click on process header → change sort column.

Click on panel titles → change focus or maximize (if feasible).

Agent Notes / Progress:

- Added process navigation key handling: arrows + j/k, PageUp/PageDown, Home/End.
- Added process sort key handling (cycle/toggle + direct CPU/MEM/PID/CMD sort keys).
- Added `/` filter input mode with editable buffer, Enter commit, and Esc cancel.
- Added `F2`/`o` options modal open/close and keyboard navigation.
- Added core mouse behavior: process wheel scroll, row click selection, and process header click sorting.
- Added `h/?` help overlay and `Enter` process details popup with Esc close behavior.
- Wired renderer input stream in `src/main.ts`.
- Mouse panel-title maximize/focus click behavior is still pending.

Architecture Note / Progress:

- Added pure command reducer in `src/state/reducer.ts` to centralize command → state transitions.
- Added `src/state/uiPolicy.ts` for explicit modal priority (`help > options > processDetails > filterInput`).
- Added reducer/process-view unit tests in `tests/` for deterministic command/state behavior.

9. Config system & options UI
Take inspiration from btop’s comprehensive options menu: config synced between file and UI.[web:11][web:31][web:34]

[x] Define AppConfig in src/config/types.ts:

updateIntervalMs

defaultPreset

panel toggles (showCpu, showMem, showDisk, showNet, showProc)

theme name (e.g., "ussy-dark")

Linux-specific toggles (e.g., include loop devices, filter interfaces, etc.)

[x] Implement file IO in src/config/files.ts:

Config path: ~/.config/topussy/config.json.

loadConfig() with sane defaults when file missing.

saveConfig(config) writing JSON.

[x] Integrate with state:

On startup, load config and seed AppState.config and AppState.view.

On options changes, update config and persist.

[x] Options modal UI in src/ui/components/optionsModal.ts:

Simple navigable list of settings grouped similar to btop: General, CPU, Mem, Net, Proc.[web:31][web:34]

Use keyboard to move and toggle entries; show hints in footer.

Agent Notes / Progress:

- Added `src/config/files.ts` with `loadConfig()`/`saveConfig()` and default path `~/.config/topussy/config.json`.
- Startup now loads config, applies CLI overrides, seeds app state, and persists normalized config.
- Store-level config changes are persisted back to disk.
- Added options modal for interval/theme/panel toggles; updates apply immediately and persist to config.

10. Theming & ussyverse vibes
[x] Define theme schema in src/theme/types.ts:

Named colors for: background, panels, headers, graphs, highlights, error.

Options for graph style (ASCII vs braille) if you want to mimic btop’s network graph styles later.[web:31]

[x] Create a src/theme/themes.ts:

At least: ussy-dark (primary) and ussy-light.

Colors should align with ussy.host branding where possible.[cite:1]

[x] Implement applyTheme(themeName, renderer) in src/theme/apply.ts:

Map theme colors to OpenTUI’s color utilities (parseColor, RGBA helpers, etc.).[web:24][web:27][web:30]

[x] Make theme selectable via config and options modal.

Agent Notes / Progress:

- Added `ussy-dark` and `ussy-light` themes with basic palette fields and renderer background application.
- Extended theme application to panel backgrounds, borders, modal surfaces, and text color roles.

11. Advanced process features
[x] Implement sorting:

Allow sorting by CPU%, MEM%, PID, name, threads.

Store sortColumn and sortDirection in AppViewState.

Apply sorts before passing rows to the process table component.

[x] Implement filtering:

On /, switch into “filter input” mode: footer shows “Filter: …”.

Capture keystrokes to update processFilter.

Filter processes by substring on command/user/ PID string.

[x] Implement tree view:

Use parent PID to group processes.

Toggle tree mode with a command key (e.g., t).[web:11][web:23]

Visually indent children in the process table.

[x] Implement signal selection popup:

On K (shift + k), open a small popup listing signals (TERM, KILL, HUP, etc.).

Let user choose signal, then send to selected process.

Agent Notes / Progress:

- Sorting is wired through AppViewState and applied before rendering process rows.
- Filtering now supports interactive `/` input mode, including edit buffer, commit, and cancel behavior.
- Added process details popup for selected process with simple scroll support.
- Added process tree mode toggle (`t`) with hierarchical flattening by `ppid`, depth-aware rows, sibling sorting, and command-column indentation.
- Added signal picker popup (`K`) with selectable signals and default quick TERM action (`k`).

Help & Discoverability Note:

- Added in-app help screen (`h/?`) with grouped keybinding docs and scroll support.

12. Performance & responsiveness
[ ] Profiling hooks:

Measure average sampling time and render time; log when they exceed thresholds.

[ ] Tune default update interval:

Start at ~200–500 ms to balance smooth graphs with low CPU, similar to btop’s responsive but efficient behavior.[web:28][web:34]

[ ] Introduce frame skipping:

If render is still running from last tick, skip this render and just coalesce the latest metrics.

[ ] Ensure metrics provider does not allocate heavily each tick (reuse arrays/buffers where easy).

Agent Notes / Progress:

…

13. Packaging, CLI flags, and docs
[x] Implement CLI entry in src/main.ts:

Parse flags:

--help / -h

--config <path>

--interval <ms>

--preset <name>

--no-color (if needed)

[x] Wire metrics provider selection:

For now, detect Linux and use createLinuxMetricsProvider().

On non-Linux, show a friendly error message and exit.

[x] Build & distribute:

Compile to dist/ (TS → JS).

Add bin entry in package.json so npx topussy (or global install) works.

[ ] Write a brief README.md:

Screenshot placeholder.

Features list mirroring btop’s (CPU/Mem/Disk/Net/Proc, filters, tree view, kill).[web:28][web:34]

Keybindings table.

Config file description.

Agent Notes / Progress:

- Added CLI parsing for `--help/-h`, `--config`, `--interval`, `--preset` with override precedence over file config.
- Verified Bun build output to `dist/` via `bun run build`.

14. Stretch goals (optional after MVP)
These are nice-to-haves once the core experience is solid.

[x] GPU stats:

Add GpuStats to metrics types.

Implement Linux GPU provider(s) (e.g., NVIDIA via nvidia-smi, others via /sys).[web:31][web:34]

Add a GPU panel when GPU present.

[x] Battery & temps:

Read from /sys/class/power_supply and /sys/class/thermal.

Show small battery meter in header/footer similar to btop.[web:11]

[ ] Multiple layouts / presets:

Define preset descriptors (which panels visible, sizes, etc.).

Keys 1, 2, 3 to switch between CPU-focused, net-focused, minimal views.

[x] Remote / ussy.host integration:

Optional --remote <url> to publish metrics snapshots to a server or subscribe to remote streams for remote monitoring in the same UI.[cite:1]

Simple plugin/IPC system for Ussyverse agents to annotate spikes or anomalies.

[x] Help screen:

? opens a help popup listing keybindings and features, similar to btop’s in-app help.[web:34]

Agent Notes / Progress:

- Added Linux temperature sampling via `/sys/class/thermal/thermal_zone*/temp` and a temps panel.
- Added Linux battery sampling via `/sys/class/power_supply/BAT*` with header indicator.
- Added NVIDIA-first GPU sampling scaffold via `nvidia-smi` behind `config.linux.enableGpuStats` and a GPU panel.
- Added in-app help popup implementation (`h/?`) with scroll and close controls.
- Added GPU sampling cache/throttle in Linux provider (`GPU_SAMPLE_CACHE_MS`) plus tests for cache behavior.
- Added remote metrics HTTP protocol/provider (`/api/topussy/v1/metrics`) with shared inflight/cache fetch behavior.
- Added remote host mode wiring (CLI `--remote-host`/`--remote-url`, config remote hosts, live provider swap in sampler).
- Added host selector modal (`H`/`F6`) and renderer integration for switching between local and remote hosts.
- Updated process table to use StyledText row colors from theme for selected vs non-selected rows (not marker-only), with style regression test.
- Added options toggle for GPU sampling (`linux.enableGpuStats`) so panel visibility and collection can be controlled independently.

Manual Remote Smoke Workflow:

- Local mode: `bun run src/main.ts` and verify panels + modals behave normally.
- Start stub: `bun run remote-stub` (prints a `baseUrl`).
- Remote mode: `bun run src/main.ts --remote-url <baseUrl>`.
- Verify header target/remote status, remote metric values in panels, and offline/online transitions by toggling stub mode.
- Offline/online check: stop stub (`Ctrl+C`) and restart `bun run remote-stub`.
- Host switching: open selector (`H`/`F6`) and switch between local + configured remotes, confirming provider/status changes.

15. Final QA checklist
[ ] Runs cleanly on a typical Linux dev box with minimal CPU overhead.
[ ] Correctly shows CPU, mem, disk, net, and processes updating in real time.[web:23][web:28][web:34]
[ ] Key workflows:

Start / quit (q)

Pause / resume (p)

Filter processes (/)

Sort processes

Kill process (default signal and chosen signal)

Open options and change at least one setting

[ ] Config round-trip works (change option in UI → written to file → restored on restart).
[ ] At least one theme works and looks intentional (ussy-dark).
[ ] No crashes when processes rapidly start/exit or when some /proc entries vanish between reads.

Agent Notes / Progress:

…

16. Release Prep

[x] CLI polish (`--version`, `--debug`, updated `--help`):

- Added version constant and `-V/--version` output.
- Added `--debug` flag with config-backed toggle and stderr logger.
- Updated help text with core local/remote/version/debug flags.

[x] Debug & profiling:

- Added `src/log.ts` with leveled logging and `warn-once` helper.
- Added debug logs for provider selection, remote fetch failures, GPU cache decisions, and one-time `/proc`/`/sys` read errors.
- Added debug-only runtime footer line with avg sample/render timing + interval.

[x] Docs and examples:

- Added `README.md` with features, usage, keybindings, remote protocol payload example, and stub server usage.
- Added manpage-style docs in `docs/topussy.1.md` and config reference in `docs/config.md`.
- Added example configs in `examples/config-minimal.json`, `examples/config-laptop.json`, and `examples/config-remote.json`.

[x] Packaging metadata and contributor flow:

- Updated `package.json` with version, metadata links, `bin`, and `release:dry` script.
- Added CI workflow (`.github/workflows/ci.yml`) and contributor guidance (`CONTRIBUTING.md`).

Future Distribution Note:

- Future releases may add compiled standalone binaries (e.g. Bun single-file or alternative packaging path) after npm package flow is stable.

text

If you want, the next step can be a file-by-file prompt pack (e.g., “generate `src/metrics/linuxProvider.ts` with these exact signatures and behaviors”) tailored for how Codex 5.3 likes to work.
