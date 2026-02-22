import type { DiskStats } from "../../metrics";

export const renderDiskPanel = (disks: DiskStats[]): string => {
  if (disks.length === 0) {
    return "Disk sampling: pending";
  }

  return disks
    .slice(0, 8)
    .map((disk) => {
      const percent = disk.totalBytes > 0 ? (disk.usedBytes / disk.totalBytes) * 100 : 0;
      return `${disk.mountpoint} ${percent.toFixed(1)}% r:${(disk.readBytesPerSec / 1024).toFixed(1)}KB/s w:${(
        disk.writeBytesPerSec / 1024
      ).toFixed(1)}KB/s`;
    })
    .join("\n");
};
