# Contributing to topussy

## Dev setup

- Prereqs: Bun (1.3+), Node.js (for ecosystem tooling), Linux for full local metrics support.
- Install deps: `bun install`
- Run app: `bun run src/main.ts`
- Run tests: `bun test`
- Type-check: `bunx tsc --noEmit`

## Coding guidelines

- Keep TypeScript strictness; avoid `any` unless unavoidable.
- Prefer reducer-driven input behavior (`src/state/reducer.ts`) over ad-hoc state writes.
- Respect modal priority rules in `src/state/uiPolicy.ts`.
- Add tests for new input flows and reducer transitions.

## Feature guidelines

- For new user-visible features, include config wiring, help text updates, and tests.
- Keep remote protocol changes backward-compatible when practical.
- Prefer additive schema evolution for config and protocol fields.

## CI expectations

PRs should pass the same checks as CI:

- `bunx tsc --noEmit`
- `bun test`
