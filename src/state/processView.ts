import type { ProcessInfo } from "../metrics";
import type { AppViewState, ProcessSortColumn } from "./types";

export interface ProcessViewRow {
  proc: ProcessInfo;
  depth: number;
}

interface ProcessTreeNode {
  proc: ProcessInfo;
  children: ProcessTreeNode[];
}

const compareByColumn = (left: ProcessInfo, right: ProcessInfo, column: ProcessSortColumn): number => {
  if (column === "cpu") {
    return left.cpuPercent - right.cpuPercent;
  }
  if (column === "mem") {
    return left.memPercent - right.memPercent;
  }
  if (column === "pid") {
    return left.pid - right.pid;
  }
  if (column === "threads") {
    return left.threads - right.threads;
  }
  return left.command.localeCompare(right.command);
};

export const getFilteredAndSortedProcesses = (processes: ProcessInfo[], view: AppViewState): ProcessInfo[] => {
  const filter = view.processFilter.trim().toLowerCase();
  const filtered =
    filter.length === 0
      ? processes
      : processes.filter((proc) => {
          const pid = String(proc.pid);
          return (
            proc.command.toLowerCase().includes(filter) || proc.user.toLowerCase().includes(filter) || pid.includes(filter)
          );
        });

  const direction = view.sortDirection === "asc" ? 1 : -1;
  return [...filtered].sort((a, b) => compareByColumn(a, b, view.sortColumn) * direction);
};

const getTreeRows = (processes: ProcessInfo[], view: AppViewState): ProcessViewRow[] => {
  const filter = view.processFilter.trim().toLowerCase();
  const direction = view.sortDirection === "asc" ? 1 : -1;
  const nodesByPid = new Map<number, ProcessTreeNode>();

  for (const proc of processes) {
    nodesByPid.set(proc.pid, { proc, children: [] });
  }

  const roots: ProcessTreeNode[] = [];
  for (const node of nodesByPid.values()) {
    const parent = nodesByPid.get(node.proc.ppid);
    if (!parent || node.proc.ppid === node.proc.pid) {
      roots.push(node);
      continue;
    }
    parent.children.push(node);
  }

  const sortNodes = (nodes: ProcessTreeNode[]): ProcessTreeNode[] => {
    const sorted = [...nodes].sort((left, right) => compareByColumn(left.proc, right.proc, view.sortColumn) * direction);
    for (const node of sorted) {
      node.children = sortNodes(node.children);
    }
    return sorted;
  };

  const matchesFilter = (proc: ProcessInfo): boolean => {
    if (filter.length === 0) {
      return true;
    }
    const pid = String(proc.pid);
    return proc.command.toLowerCase().includes(filter) || proc.user.toLowerCase().includes(filter) || pid.includes(filter);
  };

  const shouldIncludeNode = (node: ProcessTreeNode): boolean => {
    if (matchesFilter(node.proc)) {
      return true;
    }
    return node.children.some((child) => shouldIncludeNode(child));
  };

  const output: ProcessViewRow[] = [];
  const visited = new Set<number>();
  const flatten = (node: ProcessTreeNode, depth: number): void => {
    if (visited.has(node.proc.pid)) {
      return;
    }
    visited.add(node.proc.pid);
    if (!shouldIncludeNode(node)) {
      return;
    }
    output.push({ proc: node.proc, depth });
    for (const child of node.children) {
      flatten(child, depth + 1);
    }
  };

  for (const root of sortNodes(roots)) {
    flatten(root, 0);
  }

  return output;
};

export const getProcessRows = (processes: ProcessInfo[], view: AppViewState): ProcessViewRow[] => {
  if (!view.processTreeMode) {
    return getFilteredAndSortedProcesses(processes, view).map((proc) => ({ proc, depth: 0 }));
  }
  return getTreeRows(processes, view);
};

export interface ProcessWindow {
  rows: ProcessViewRow[];
  totalRows: number;
  selectedProcessIndex: number;
  scrollOffset: number;
}

export const clampProcessWindow = (
  totalRows: number,
  selectedProcessIndex: number,
  scrollOffset: number,
  pageSize: number,
): ProcessWindow => {
  const safePageSize = Math.max(1, pageSize);
  const maxIndex = Math.max(0, totalRows - 1);
  const clampedIndex = Math.min(Math.max(0, selectedProcessIndex), maxIndex);
  const maxScroll = Math.max(0, totalRows - safePageSize);

  let nextOffset = Math.min(Math.max(0, scrollOffset), maxScroll);
  if (clampedIndex < nextOffset) {
    nextOffset = clampedIndex;
  }
  if (clampedIndex >= nextOffset + safePageSize) {
    nextOffset = clampedIndex - safePageSize + 1;
  }

  return {
    rows: [],
    totalRows,
    selectedProcessIndex: clampedIndex,
    scrollOffset: nextOffset,
  };
};

export const getProcessWindow = (processes: ProcessInfo[], view: AppViewState): ProcessWindow => {
  const rows = getProcessRows(processes, view);
  const clamped = clampProcessWindow(rows.length, view.selectedProcessIndex, view.processScrollOffset, view.processPageSize);
  return {
    ...clamped,
    rows: rows.slice(clamped.scrollOffset, clamped.scrollOffset + Math.max(1, view.processPageSize)),
  };
};

export const getSelectedProcess = (processes: ProcessInfo[], view: AppViewState): ProcessInfo | undefined => {
  const rows = getProcessRows(processes, view);
  if (rows.length === 0) {
    return undefined;
  }
  const index = Math.max(0, Math.min(rows.length - 1, view.selectedProcessIndex));
  return rows[index]?.proc;
};
