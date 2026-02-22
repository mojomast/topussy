import { reduceAppState } from "../state";
import type { AppStore } from "../state";
import type { Command } from "./keys";

export const handleCommand = (command: Command, store: AppStore): boolean => {
  if (command.type === "NO_OP" || command.type === "QUIT") {
    return false;
  }

  const current = store.getState();
  const next = reduceAppState(current, command);
  if (next === current) {
    return false;
  }
  store.setState(next);
  return true;
};
