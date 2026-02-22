export interface SignalOption {
  name: string;
  description: string;
  value: number;
}

export const SIGNAL_OPTIONS: SignalOption[] = [
  { name: "TERM", description: "Graceful terminate", value: 15 },
  { name: "KILL", description: "Force kill", value: 9 },
  { name: "HUP", description: "Reload", value: 1 },
  { name: "INT", description: "Interrupt (Ctrl-C)", value: 2 },
  { name: "STOP", description: "Pause process", value: 19 },
  { name: "CONT", description: "Resume process", value: 18 },
  { name: "USR1", description: "User signal 1", value: 10 },
  { name: "USR2", description: "User signal 2", value: 12 },
];
