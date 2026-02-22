import type { ProcessInfo } from "../metrics";
import type { AppViewState, ProcessSortColumn } from "../state/types";

export interface ProcessColumn {
  id: string;
  label: string;
  width: number;
  sortable?: ProcessSortColumn;
}

export const processColumns: ProcessColumn[] = [
  { id: "pid", label: "PID", width: 7, sortable: "pid" },
  { id: "user", label: "USER", width: 10 },
  { id: "cpu", label: "CPU%", width: 5, sortable: "cpu" },
  { id: "mem", label: "MEM%", width: 5, sortable: "mem" },
  { id: "thr", label: "THR", width: 4, sortable: "threads" },
  { id: "state", label: "STATE", width: 5 },
  { id: "cmd", label: "CMD", width: 32, sortable: "command" },
];

const truncate = (value: string, width: number): string => (value.length > width ? `${value.slice(0, width - 1)}~` : value);

const pad = (value: string, width: number): string => truncate(value, width).padEnd(width);

export const renderProcessHeader = (view: AppViewState): string => {
  const direction = view.sortDirection === "asc" ? "^" : "v";
  const labels = processColumns.map((col) => {
    if (col.sortable === view.sortColumn) {
      return pad(`${col.label}${direction}`, col.width);
    }
    return pad(col.label, col.width);
  });
  return labels.join(" ");
};

export const renderProcessRow = (proc: ProcessInfo, selected: boolean, depth: number, treeMode: boolean): string => {
  const treePrefix = treeMode ? `${"  ".repeat(Math.max(0, depth))}${depth > 0 ? "|- " : ""}` : "";
  const commandCell = `${treePrefix}${proc.command}`;
  const fields = [
    pad(String(proc.pid), 7),
    pad(proc.user, 10),
    pad(proc.cpuPercent.toFixed(1), 5),
    pad(proc.memPercent.toFixed(1), 5),
    pad(String(proc.threads), 4),
    pad(proc.state, 5),
    pad(commandCell, 32),
  ];
  return `${selected ? ">>" : "  "}${fields.join(" ")}`;
};

export const getSortableColumnByHeaderX = (relativeX: number): ProcessSortColumn | null => {
  let cursor = 0;
  for (const column of processColumns) {
    const start = cursor;
    const end = cursor + column.width - 1;
    if (relativeX >= start && relativeX <= end) {
      return column.sortable ?? null;
    }
    cursor += column.width + 1;
  }
  return null;
};
