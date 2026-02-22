# topussy

topussy is a btop-style system monitor with OpenTUI, multi-host support, GPU/temps/battery metrics, and unapologetically ussycoded terminal vibes.

## Features

- CPU, memory, disk, network, and process panels with live updates.
- Process filter, tree view (`t`), and signal sending (`k`/`K`).
- Linux temps and battery indicators plus NVIDIA-first GPU stats.
- Remote mode (`--remote-host` / `--remote-url`) with host selector (`H`/`F6`).
- Mouse support, help/options/details modals, and theme switching.

## Ussycoded Principles

- Keep the interface fast, legible, and a little loud.
- Prefer practical operator workflows over novelty.
- Ship features with config support, in-app help, and tests.

## Installation

### Local development

Requires Bun (1.3+ recommended).

```sh
bun install
bun run src/main.ts
```

### Global usage (scaffold)

`topussy` is wired for npm `bin` packaging (`dist/main.js`).

```sh
bun run build
npm install -g .
topussy --help
```

## Usage

```sh
topussy
topussy --config ~/.config/topussy/config.json
topussy --remote-url http://127.0.0.1:9090
topussy --version
```

## Sample TUI

```text
┌ TOPUSSY ─ host:mybox | target:local | cpu:14.2% | ram:37.8% | tick:500ms ────────────┐
│ CPU panel                     │ Disk panel                                             │
│ Memory panel                  │ Network panel                                          │
│ Temps panel                   │ GPU panel                                              │
├ Processes ─ [filter:none] [tree:on] ────────────────────────────────────────────────────┤
│ >>1    root ... systemd
│   2222 mojo ... |- bun run src/main.ts
└ q quit | / filter | t tree | k TERM | K signals | F2 options | H hosts | h help ───────┘
```

## Keybindings

| Area | Key | Action |
|---|---|---|
| Global | `q` | Quit |
| Global | `Tab` | Focus next panel |
| Global | `p` | Pause/resume sampling |
| Global | `/` | Open process filter input |
| Global | `F2` / `o` | Open options |
| Global | `H` / `F6` | Open host selector |
| Global | `h` / `?` | Open help |
| Process | `j` / `Down` | Move selection down |
| Process | `Up` | Move selection up |
| Process | `PageUp` / `PageDown` | Move by page |
| Process | `Home` / `End` | Jump top/bottom |
| Process | `Enter` | Open process details |
| Process | `t` | Toggle tree mode |
| Process | `k` | Send TERM to selected process |
| Process | `K` | Open signal picker |
| Process | `s` / `S` | Cycle sort / reverse sort |
| Process | `c` / `m` / `i` / `n` | Sort by CPU / MEM / PID / CMD |
| Modals | `Esc` | Close current modal |
| Mouse | Wheel on process panel | Scroll process list |
| Mouse | Click process row | Select process |
| Mouse | Click process header | Sort by column |

## Remote Mode

topussy polls `GET /api/topussy/v1/metrics` and expects `RemoteMetricsPayload` JSON.

Example payload:

```json
{
  "cpu": { "usagePercent": 33, "perCore": [{ "core": "cpu0", "usagePercent": 33 }], "loadAverages": [1, 2, 3] },
  "mem": { "totalBytes": 1000, "usedBytes": 400, "freeBytes": 600, "availableBytes": 700, "cachedBytes": 50, "buffersBytes": 20, "swapTotalBytes": 500, "swapUsedBytes": 100, "swapFreeBytes": 400 },
  "disks": [],
  "net": [],
  "processes": [],
  "temps": null,
  "batteries": null,
  "gpus": null,
  "timestampMs": 1700000000000
}
```

Run local stub server for testing:

```sh
bun run remote-stub
topussy --remote-url http://127.0.0.1:<printed-port>
```

See `docs/topussy.1.md`, `docs/config.md`, and `examples/` for more detail.
