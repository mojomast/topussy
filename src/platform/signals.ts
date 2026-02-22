type SignalInput = string | number;

type SignalSender = (pid: number, signal: SignalInput) => Promise<void>;

let sender: SignalSender = async (pid, signal) => {
  try {
    process.kill(pid, typeof signal === "number" ? signal : signal);
  } catch {
    // ignore process race/permission errors in TUI flow
  }
};

export const sendSignal = async (pid: number, signal: SignalInput): Promise<void> => sender(pid, signal);

export const setSignalSenderForTests = (nextSender: SignalSender): void => {
  sender = nextSender;
};

export const resetSignalSenderForTests = (): void => {
  sender = async (pid, signal) => {
    try {
      process.kill(pid, typeof signal === "number" ? signal : signal);
    } catch {
      // ignore process race/permission errors in TUI flow
    }
  };
};
