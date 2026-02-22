import type { MouseEvent } from "@opentui/core";
import { getActiveModal } from "../state";
import type { AppState, ProcessSortColumn } from "../state/types";
import { getSortableColumnByHeaderX } from "../ui/processColumns";

export interface ProcessMouseRegions {
  headerY: number;
  rowsStartY: number;
  rowsEndY: number;
  tableX: number;
  tableWidth: number;
  scrollOffset: number;
}

export interface UiMouseRegions {
  process?: ProcessMouseRegions;
  footerY?: number;
  footerX?: number;
  footerWidth?: number;
}

export type Command =
  | { type: "QUIT" }
  | { type: "TOGGLE_PAUSE" }
  | { type: "FOCUS_NEXT_PANEL" }
  | { type: "PROCESS_UP" }
  | { type: "PROCESS_DOWN" }
  | { type: "PROCESS_PAGE_UP" }
  | { type: "PROCESS_PAGE_DOWN" }
  | { type: "PROCESS_HOME" }
  | { type: "PROCESS_END" }
  | { type: "PROCESS_SELECT_INDEX"; index: number }
  | { type: "PROCESS_SCROLL_UP" }
  | { type: "PROCESS_SCROLL_DOWN" }
  | { type: "PROCESS_KILL_DEFAULT" }
  | { type: "TOGGLE_PROCESS_TREE_MODE" }
  | { type: "SORT_CYCLE" }
  | { type: "SORT_TOGGLE_DIRECTION" }
  | { type: "SORT_BY_CPU" }
  | { type: "SORT_BY_MEM" }
  | { type: "SORT_BY_PID" }
  | { type: "SORT_BY_COMMAND" }
  | { type: "PROCESS_HEADER_SORT"; column: ProcessSortColumn }
  | { type: "START_PROCESS_FILTER_INPUT" }
  | { type: "FILTER_INPUT_CHAR"; value: string }
  | { type: "FILTER_INPUT_BACKSPACE" }
  | { type: "FILTER_INPUT_COMMIT" }
  | { type: "FILTER_INPUT_CANCEL" }
  | { type: "OPEN_OPTIONS" }
  | { type: "CLOSE_OPTIONS" }
  | { type: "OPEN_HOST_SELECTOR" }
  | { type: "CLOSE_HOST_SELECTOR" }
  | { type: "HOST_SELECTOR_UP" }
  | { type: "HOST_SELECTOR_DOWN" }
  | { type: "HOST_SELECTOR_SELECT" }
  | { type: "OPEN_SIGNAL_MODAL" }
  | { type: "CLOSE_SIGNAL_MODAL" }
  | { type: "SIGNAL_MODAL_UP" }
  | { type: "SIGNAL_MODAL_DOWN" }
  | { type: "SEND_SELECTED_SIGNAL" }
  | { type: "OPTIONS_UP" }
  | { type: "OPTIONS_DOWN" }
  | { type: "OPTIONS_ACTIVATE" }
  | { type: "OPEN_HELP" }
  | { type: "CLOSE_HELP" }
  | { type: "HELP_SCROLL_UP" }
  | { type: "HELP_SCROLL_DOWN" }
  | { type: "HELP_PAGE_UP" }
  | { type: "HELP_PAGE_DOWN" }
  | { type: "OPEN_PROCESS_DETAILS" }
  | { type: "CLOSE_PROCESS_DETAILS" }
  | { type: "PROCESS_DETAILS_SCROLL_UP" }
  | { type: "PROCESS_DETAILS_SCROLL_DOWN" }
  | { type: "PROCESS_DETAILS_PAGE_UP" }
  | { type: "PROCESS_DETAILS_PAGE_DOWN" }
  | { type: "SET_PROCESS_PAGE_SIZE"; value: number }
  | { type: "SET_HELP_PAGE_SIZE"; value: number }
  | { type: "SET_PROCESS_DETAILS_PAGE_SIZE"; value: number }
  | { type: "SET_REMOTE_STATUS"; value: "ONLINE" | "OFFLINE" | "DEGRADED" | null }
  | { type: "SET_PROVIDER_KIND"; value: "local" | "remote"; hostLabel: string }
  | { type: "NO_OP" };

const isPrintable = (sequence: string): boolean => sequence.length === 1 && /^[\x20-\x7E]$/.test(sequence);
const isF2 = (sequence: string): boolean => ["\u001bOQ", "\u001b[12~", "\u001b[[B"].includes(sequence);

export const mapMouseEventToCommand = (event: MouseEvent, regions: UiMouseRegions): Command => {
  const process = regions.process;
  if (process) {
    if (event.type === "scroll" && event.scroll?.direction === "up") {
      if (event.y >= process.headerY && event.y <= process.rowsEndY) {
        return { type: "PROCESS_SCROLL_UP" };
      }
    }
    if (event.type === "scroll" && event.scroll?.direction === "down") {
      if (event.y >= process.headerY && event.y <= process.rowsEndY) {
        return { type: "PROCESS_SCROLL_DOWN" };
      }
    }

    if (event.type === "down") {
      if (event.y === process.headerY) {
        const column = getSortableColumnByHeaderX(event.x - process.tableX);
        if (column) {
          return { type: "PROCESS_HEADER_SORT", column };
        }
      }

      if (event.y >= process.rowsStartY && event.y <= process.rowsEndY) {
        const row = event.y - process.rowsStartY;
        return {
          type: "PROCESS_SELECT_INDEX",
          index: process.scrollOffset + Math.max(0, row),
        };
      }
    }
  }

  if (
    event.type === "down" &&
    regions.footerY !== undefined &&
    regions.footerX !== undefined &&
    regions.footerWidth !== undefined
  ) {
    if (event.y === regions.footerY && event.x >= regions.footerX && event.x <= regions.footerX + regions.footerWidth) {
      return { type: "OPEN_OPTIONS" };
    }
  }

  return { type: "NO_OP" };
};

export const mapSequenceToCommand = (sequence: string, state: AppState): Command => {
  const activeModal = getActiveModal(state);

  if (activeModal === "filterInput") {
    if (sequence === "q") {
      return { type: "QUIT" };
    }
    if (sequence === "\r" || sequence === "\n") {
      return { type: "FILTER_INPUT_COMMIT" };
    }
    if (sequence === "\x1b") {
      return { type: "FILTER_INPUT_CANCEL" };
    }
    if (sequence === "\x7f" || sequence === "\b") {
      return { type: "FILTER_INPUT_BACKSPACE" };
    }
    if (isPrintable(sequence)) {
      return { type: "FILTER_INPUT_CHAR", value: sequence };
    }
    return { type: "NO_OP" };
  }

  if (activeModal === "help") {
    if (sequence === "\u001b[A" || sequence === "k") {
      return { type: "HELP_SCROLL_UP" };
    }
    if (sequence === "\u001b[B" || sequence === "j") {
      return { type: "HELP_SCROLL_DOWN" };
    }
    if (sequence === "\u001b[5~") {
      return { type: "HELP_PAGE_UP" };
    }
    if (sequence === "\u001b[6~") {
      return { type: "HELP_PAGE_DOWN" };
    }
    if (sequence === "\x1b" || sequence === "h" || sequence === "?") {
      return { type: "CLOSE_HELP" };
    }
    return { type: "NO_OP" };
  }

  if (activeModal === "hostSelector") {
    if (sequence === "\u001b[A" || sequence === "k") {
      return { type: "HOST_SELECTOR_UP" };
    }
    if (sequence === "\u001b[B" || sequence === "j") {
      return { type: "HOST_SELECTOR_DOWN" };
    }
    if (sequence === "\r" || sequence === "\n") {
      return { type: "HOST_SELECTOR_SELECT" };
    }
    if (sequence === "\x1b" || sequence === "H" || sequence === "\u001b[17~") {
      return { type: "CLOSE_HOST_SELECTOR" };
    }
    return { type: "NO_OP" };
  }

  if (activeModal === "signal") {
    if (sequence === "\u001b[A" || sequence === "k") {
      return { type: "SIGNAL_MODAL_UP" };
    }
    if (sequence === "\u001b[B" || sequence === "j") {
      return { type: "SIGNAL_MODAL_DOWN" };
    }
    if (sequence === "\r" || sequence === "\n") {
      return { type: "SEND_SELECTED_SIGNAL" };
    }
    if (sequence === "\x1b" || sequence === "K") {
      return { type: "CLOSE_SIGNAL_MODAL" };
    }
    return { type: "NO_OP" };
  }

  if (activeModal === "options") {
    if (sequence === "\u001b[A" || sequence === "k") {
      return { type: "OPTIONS_UP" };
    }
    if (sequence === "\u001b[B" || sequence === "j") {
      return { type: "OPTIONS_DOWN" };
    }
    if (sequence === "\r" || sequence === "\n") {
      return { type: "OPTIONS_ACTIVATE" };
    }
    if (sequence === "\x1b" || isF2(sequence) || sequence === "o") {
      return { type: "CLOSE_OPTIONS" };
    }
    return { type: "NO_OP" };
  }

  if (activeModal === "processDetails") {
    if (sequence === "\u001b[A" || sequence === "k") {
      return { type: "PROCESS_DETAILS_SCROLL_UP" };
    }
    if (sequence === "\u001b[B" || sequence === "j") {
      return { type: "PROCESS_DETAILS_SCROLL_DOWN" };
    }
    if (sequence === "\u001b[5~") {
      return { type: "PROCESS_DETAILS_PAGE_UP" };
    }
    if (sequence === "\u001b[6~") {
      return { type: "PROCESS_DETAILS_PAGE_DOWN" };
    }
    if (sequence === "\x1b" || sequence === "\r" || sequence === "\n") {
      return { type: "CLOSE_PROCESS_DETAILS" };
    }
    return { type: "NO_OP" };
  }

  if (sequence === "q") {
    return { type: "QUIT" };
  }
  if (sequence === "p") {
    return { type: "TOGGLE_PAUSE" };
  }
  if (sequence === "\t") {
    return { type: "FOCUS_NEXT_PANEL" };
  }
  if (sequence === "/") {
    return { type: "START_PROCESS_FILTER_INPUT" };
  }
  if (isF2(sequence) || sequence === "o") {
    return { type: "OPEN_OPTIONS" };
  }
  if (sequence === "H" || sequence === "\u001b[17~") {
    return { type: "OPEN_HOST_SELECTOR" };
  }
  if (sequence === "h" || sequence === "?") {
    return { type: "OPEN_HELP" };
  }
  if (sequence === "t") {
    return { type: "TOGGLE_PROCESS_TREE_MODE" };
  }
  if (sequence === "k") {
    return { type: "PROCESS_KILL_DEFAULT" };
  }
  if (sequence === "K") {
    return { type: "OPEN_SIGNAL_MODAL" };
  }
  if (sequence === "\r" || sequence === "\n") {
    return { type: "OPEN_PROCESS_DETAILS" };
  }

  if (sequence === "\u001b[A" || sequence === "k") {
    return { type: "PROCESS_UP" };
  }
  if (sequence === "\u001b[B" || sequence === "j") {
    return { type: "PROCESS_DOWN" };
  }
  if (sequence === "\u001b[5~") {
    return { type: "PROCESS_PAGE_UP" };
  }
  if (sequence === "\u001b[6~") {
    return { type: "PROCESS_PAGE_DOWN" };
  }
  if (sequence === "\u001b[H" || sequence === "\u001b[1~") {
    return { type: "PROCESS_HOME" };
  }
  if (sequence === "\u001b[F" || sequence === "\u001b[4~") {
    return { type: "PROCESS_END" };
  }
  if (sequence === "s") {
    return { type: "SORT_CYCLE" };
  }
  if (sequence === "S") {
    return { type: "SORT_TOGGLE_DIRECTION" };
  }
  if (sequence === "c") {
    return { type: "SORT_BY_CPU" };
  }
  if (sequence === "m") {
    return { type: "SORT_BY_MEM" };
  }
  if (sequence === "i") {
    return { type: "SORT_BY_PID" };
  }
  if (sequence === "n") {
    return { type: "SORT_BY_COMMAND" };
  }

  return { type: "NO_OP" };
};
