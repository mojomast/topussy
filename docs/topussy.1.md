# TOPUSSY(1)

## NAME

topussy - btop-style, ussycoded terminal system monitor with local and remote providers.

## SYNOPSIS

`topussy [--config <path>] [--interval <ms>] [--preset <name>] [--remote-host <id>] [--remote-url <url>] [--debug] [--version] [--help]`

## DESCRIPTION

topussy is an OpenTUI-based Linux system monitor showing CPU, memory, disk, network, and process data, plus optional temperature, battery, and GPU metrics. It supports local `/proc` sampling and remote HTTP JSON metrics with an ussyverse-first operator workflow.

## OPTIONS

- `-h`, `--help` show help and exit
- `-V`, `--version` print version and exit
- `--config <path>` override config path
- `--interval <ms>` override update interval (minimum 100)
- `--preset <name>` select preset name
- `--remote <id>` alias of `--remote-host`
- `--remote-host <id>` enable remote mode and choose configured host
- `--remote-url <url>` ad-hoc remote URL
- `--debug` enable debug logging and profiling line

## INTERACTIVE COMMANDS

- `q` quit
- `p` pause/resume sampling
- `Tab` cycle focused panel
- `/` open process filter input
- `F2`/`o` options modal
- `H`/`F6` host selector modal
- `h`/`?` help modal
- process: arrows/`j`, page keys, `Home`/`End`, `s`/`S`, `c`/`m`/`i`/`n`, `t`, `k`, `K`, `Enter`

## CONFIGURATION FILES

- default: `~/.config/topussy/config.json`
- examples: `examples/config-minimal.json`, `examples/config-laptop.json`, `examples/config-remote.json`

## FILES

- `src/metrics/linuxProvider.ts` local Linux sampler
- `src/metrics/remoteProvider.ts` remote HTTP sampler
- `src/remote/protocol.ts` remote payload schema

## BUGS / LIMITATIONS

- Linux-only provider for now.
- GPU support is NVIDIA-first (`nvidia-smi`).
- Tree view is fully expanded (no per-node collapse yet).
