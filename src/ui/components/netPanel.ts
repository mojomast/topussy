import type { NetStats } from "../../metrics";

export const renderNetPanel = (net: NetStats[]): string => {
  if (net.length === 0) {
    return "Network sampling: pending";
  }

  return net
    .slice(0, 8)
    .map(
      (iface) =>
        `${iface.iface.padEnd(8)} up:${(iface.upBytesPerSec / 1024).toFixed(1).padStart(7)}KB/s down:${(
          iface.downBytesPerSec / 1024
        )
          .toFixed(1)
          .padStart(7)}KB/s`,
    )
    .join("\n");
};
