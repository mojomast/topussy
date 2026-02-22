import { applyOptionAtIndex, clampOptionIndex, optionItems } from "./options";
import { clampProcessWindow, getProcessRows, getSelectedProcess } from "./processView";
import type { AppState, ProcessSortColumn } from "./types";
import type { Command } from "../input/keys";
import { getActiveModal } from "./uiPolicy";
import { SIGNAL_OPTIONS } from "./signals";
import { sendSignal } from "../platform/signals";

const focusOrder = ["cpu", "mem", "disk", "net", "process"] as const;
const sortCycle: ProcessSortColumn[] = ["cpu", "mem", "pid", "command"];

const withProcessClamp = (state: AppState): AppState => {
  const rows = getProcessRows(state.metrics.latest.processes, state.view);
  const clamped = clampProcessWindow(
    rows.length,
    state.view.selectedProcessIndex,
    state.view.processScrollOffset,
    state.view.processPageSize,
  );
  return {
    ...state,
    view: {
      ...state.view,
      selectedProcessIndex: clamped.selectedProcessIndex,
      processScrollOffset: clamped.scrollOffset,
    },
  };
};

const withSortColumn = (state: AppState, sortColumn: ProcessSortColumn): AppState =>
  withProcessClamp({
    ...state,
    view: {
      ...state.view,
      sortColumn,
      selectedProcessIndex: 0,
      processScrollOffset: 0,
    },
  });

const moveSelection = (state: AppState, delta: number): AppState =>
  withProcessClamp({
    ...state,
    view: {
      ...state.view,
      selectedProcessIndex: state.view.selectedProcessIndex + delta,
    },
  });

const isProcessCommand = (command: Command): boolean =>
  [
    "PROCESS_UP",
    "PROCESS_DOWN",
    "PROCESS_PAGE_UP",
    "PROCESS_PAGE_DOWN",
    "PROCESS_HOME",
    "PROCESS_END",
    "PROCESS_KILL_DEFAULT",
    "TOGGLE_PROCESS_TREE_MODE",
    "OPEN_SIGNAL_MODAL",
    "SORT_CYCLE",
    "SORT_TOGGLE_DIRECTION",
    "SORT_BY_CPU",
    "SORT_BY_MEM",
    "SORT_BY_PID",
    "SORT_BY_COMMAND",
  ].includes(command.type);

const clampNumber = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), max);

const withHelpScroll = (state: AppState, nextOffset: number): AppState => {
  const maxOffset = Math.max(0, 200 - state.view.helpPageSize);
  return {
    ...state,
    view: {
      ...state.view,
      helpScrollOffset: clampNumber(nextOffset, 0, maxOffset),
    },
  };
};

const withDetailsScroll = (state: AppState, nextOffset: number): AppState => {
  const selected = getSelectedProcess(state.metrics.latest.processes, state.view);
  const totalLines = selected ? 12 : 4;
  const maxOffset = Math.max(0, totalLines - state.view.processDetailsPageSize);
  return {
    ...state,
    view: {
      ...state.view,
      processDetailsScrollOffset: clampNumber(nextOffset, 0, maxOffset),
    },
  };
};

export const reduceAppState = (state: AppState, command: Command): AppState => {
  if (command.type === "NO_OP" || command.type === "QUIT") {
    return state;
  }

  const activeModal = getActiveModal(state);

  if (command.type === "SET_PROCESS_PAGE_SIZE") {
    const next = {
      ...state,
      view: {
        ...state.view,
        processPageSize: Math.max(1, command.value),
      },
    };
    return withProcessClamp(next);
  }

  if (command.type === "SET_REMOTE_STATUS") {
    return {
      ...state,
      view: {
        ...state.view,
        remoteStatus: command.value,
      },
    };
  }

  if (command.type === "SET_PROVIDER_KIND") {
    return {
      ...state,
      view: {
        ...state.view,
        providerKind: command.value,
        currentHostLabel: command.hostLabel,
      },
    };
  }

  if (command.type === "SET_HELP_PAGE_SIZE") {
    return withHelpScroll(
      {
        ...state,
        view: {
          ...state.view,
          helpPageSize: Math.max(1, command.value),
        },
      },
      state.view.helpScrollOffset,
    );
  }

  if (command.type === "SET_PROCESS_DETAILS_PAGE_SIZE") {
    return withDetailsScroll(
      {
        ...state,
        view: {
          ...state.view,
          processDetailsPageSize: Math.max(1, command.value),
        },
      },
      state.view.processDetailsScrollOffset,
    );
  }

  if (command.type === "START_PROCESS_FILTER_INPUT") {
    return {
      ...state,
      view: {
        ...state.view,
        isFilterInputActive: true,
        filterInputBuffer: state.view.processFilter,
      },
    };
  }

  if (command.type === "FILTER_INPUT_CHAR") {
    if (!state.view.isFilterInputActive) {
      return state;
    }
    return {
      ...state,
      view: {
        ...state.view,
        filterInputBuffer: `${state.view.filterInputBuffer}${command.value}`,
      },
    };
  }

  if (command.type === "FILTER_INPUT_BACKSPACE") {
    if (!state.view.isFilterInputActive) {
      return state;
    }
    return {
      ...state,
      view: {
        ...state.view,
        filterInputBuffer: state.view.filterInputBuffer.slice(0, -1),
      },
    };
  }

  if (command.type === "FILTER_INPUT_CANCEL") {
    return {
      ...state,
      view: {
        ...state.view,
        isFilterInputActive: false,
        filterInputBuffer: "",
      },
    };
  }

  if (command.type === "FILTER_INPUT_COMMIT") {
    if (!state.view.isFilterInputActive) {
      return state;
    }
    return withProcessClamp({
      ...state,
      view: {
        ...state.view,
        processFilter: state.view.filterInputBuffer.trim(),
        isFilterInputActive: false,
        filterInputBuffer: "",
        selectedProcessIndex: 0,
        processScrollOffset: 0,
      },
    });
  }

  if (command.type === "OPEN_OPTIONS") {
    return {
      ...state,
      view: {
        ...state.view,
        isOptionsOpen: true,
        optionsSelectedIndex: clampOptionIndex(state.view.optionsSelectedIndex),
      },
    };
  }

  if (command.type === "TOGGLE_PROCESS_TREE_MODE") {
    if (state.view.focusedPanel !== "process") {
      return state;
    }
    return withProcessClamp({
      ...state,
      view: {
        ...state.view,
        processTreeMode: !state.view.processTreeMode,
        selectedProcessIndex: 0,
        processScrollOffset: 0,
      },
    });
  }

  if (command.type === "PROCESS_KILL_DEFAULT") {
    if (state.view.focusedPanel !== "process") {
      return state;
    }
    const selected = getSelectedProcess(state.metrics.latest.processes, state.view);
    if (selected) {
      void sendSignal(selected.pid, "TERM");
    }
    return state;
  }

  if (command.type === "OPEN_SIGNAL_MODAL") {
    if (state.view.focusedPanel !== "process") {
      return state;
    }
    return {
      ...state,
      view: {
        ...state.view,
        signalModalOpen: true,
        signalModalSelectedIndex: Math.max(0, Math.min(SIGNAL_OPTIONS.length - 1, state.view.signalModalSelectedIndex)),
      },
    };
  }

  if (command.type === "CLOSE_SIGNAL_MODAL") {
    return {
      ...state,
      view: {
        ...state.view,
        signalModalOpen: false,
      },
    };
  }

  if (command.type === "SIGNAL_MODAL_UP") {
    if (!state.view.signalModalOpen) {
      return state;
    }
    return {
      ...state,
      view: {
        ...state.view,
        signalModalSelectedIndex: Math.max(0, state.view.signalModalSelectedIndex - 1),
      },
    };
  }

  if (command.type === "SIGNAL_MODAL_DOWN") {
    if (!state.view.signalModalOpen) {
      return state;
    }
    return {
      ...state,
      view: {
        ...state.view,
        signalModalSelectedIndex: Math.min(SIGNAL_OPTIONS.length - 1, state.view.signalModalSelectedIndex + 1),
      },
    };
  }

  if (command.type === "SEND_SELECTED_SIGNAL") {
    if (!state.view.signalModalOpen) {
      return state;
    }
    const selected = getSelectedProcess(state.metrics.latest.processes, state.view);
    const signal = SIGNAL_OPTIONS[state.view.signalModalSelectedIndex] ?? SIGNAL_OPTIONS[0];
    if (selected && signal) {
      void sendSignal(selected.pid, signal.name);
    }
    return {
      ...state,
      view: {
        ...state.view,
        signalModalOpen: false,
      },
    };
  }

  if (command.type === "OPEN_HOST_SELECTOR") {
    const activeIndex = state.config.remoteModeEnabled
      ? Math.max(
          0,
          state.config.remoteHosts.findIndex((host) => host.id === state.config.activeRemoteHostId) + 1,
        )
      : 0;
    return {
      ...state,
      view: {
        ...state.view,
        hostSelectorOpen: true,
        hostSelectorSelectedIndex: activeIndex,
      },
    };
  }

  if (command.type === "CLOSE_HOST_SELECTOR") {
    return {
      ...state,
      view: {
        ...state.view,
        hostSelectorOpen: false,
      },
    };
  }

  if (command.type === "HOST_SELECTOR_UP") {
    if (!state.view.hostSelectorOpen) {
      return state;
    }
    return {
      ...state,
      view: {
        ...state.view,
        hostSelectorSelectedIndex: Math.max(0, state.view.hostSelectorSelectedIndex - 1),
      },
    };
  }

  if (command.type === "HOST_SELECTOR_DOWN") {
    if (!state.view.hostSelectorOpen) {
      return state;
    }
    const max = state.config.remoteHosts.length;
    return {
      ...state,
      view: {
        ...state.view,
        hostSelectorSelectedIndex: Math.min(max, state.view.hostSelectorSelectedIndex + 1),
      },
    };
  }

  if (command.type === "HOST_SELECTOR_SELECT") {
    if (!state.view.hostSelectorOpen) {
      return state;
    }

    if (state.view.hostSelectorSelectedIndex === 0) {
      return {
        ...state,
        config: {
          ...state.config,
          remoteModeEnabled: false,
          activeRemoteHostId: null,
        },
        view: {
          ...state.view,
          hostSelectorOpen: false,
          providerKind: "local",
          currentHostLabel: "local",
        },
      };
    }

    const host = state.config.remoteHosts[state.view.hostSelectorSelectedIndex - 1];
    if (!host) {
      return {
        ...state,
        view: {
          ...state.view,
          hostSelectorOpen: false,
        },
      };
    }

    return {
      ...state,
      config: {
        ...state.config,
        remoteModeEnabled: true,
        activeRemoteHostId: host.id,
      },
      view: {
        ...state.view,
        hostSelectorOpen: false,
        providerKind: "remote",
        currentHostLabel: host.name,
      },
    };
  }

  if (command.type === "OPEN_HELP") {
    return {
      ...state,
      view: {
        ...state.view,
        isHelpOpen: true,
        helpScrollOffset: 0,
      },
    };
  }

  if (command.type === "CLOSE_HELP") {
    return {
      ...state,
      view: {
        ...state.view,
        isHelpOpen: false,
      },
    };
  }

  if (command.type === "HELP_SCROLL_UP") {
    return withHelpScroll(state, state.view.helpScrollOffset - 1);
  }
  if (command.type === "HELP_SCROLL_DOWN") {
    return withHelpScroll(state, state.view.helpScrollOffset + 1);
  }
  if (command.type === "HELP_PAGE_UP") {
    return withHelpScroll(state, state.view.helpScrollOffset - state.view.helpPageSize);
  }
  if (command.type === "HELP_PAGE_DOWN") {
    return withHelpScroll(state, state.view.helpScrollOffset + state.view.helpPageSize);
  }

  if (command.type === "OPEN_PROCESS_DETAILS") {
    if (state.view.focusedPanel !== "process") {
      return state;
    }
    return {
      ...state,
      view: {
        ...state.view,
        isProcessDetailsOpen: true,
        processDetailsScrollOffset: 0,
      },
    };
  }

  if (command.type === "CLOSE_PROCESS_DETAILS") {
    return {
      ...state,
      view: {
        ...state.view,
        isProcessDetailsOpen: false,
      },
    };
  }

  if (command.type === "PROCESS_DETAILS_SCROLL_UP") {
    return withDetailsScroll(state, state.view.processDetailsScrollOffset - 1);
  }
  if (command.type === "PROCESS_DETAILS_SCROLL_DOWN") {
    return withDetailsScroll(state, state.view.processDetailsScrollOffset + 1);
  }
  if (command.type === "PROCESS_DETAILS_PAGE_UP") {
    return withDetailsScroll(state, state.view.processDetailsScrollOffset - state.view.processDetailsPageSize);
  }
  if (command.type === "PROCESS_DETAILS_PAGE_DOWN") {
    return withDetailsScroll(state, state.view.processDetailsScrollOffset + state.view.processDetailsPageSize);
  }

  if (command.type === "CLOSE_OPTIONS") {
    return {
      ...state,
      view: {
        ...state.view,
        isOptionsOpen: false,
      },
    };
  }

  if (command.type === "OPTIONS_UP") {
    if (!state.view.isOptionsOpen) {
      return state;
    }
    return {
      ...state,
      view: {
        ...state.view,
        optionsSelectedIndex: clampOptionIndex(state.view.optionsSelectedIndex - 1),
      },
    };
  }

  if (command.type === "OPTIONS_DOWN") {
    if (!state.view.isOptionsOpen) {
      return state;
    }
    return {
      ...state,
      view: {
        ...state.view,
        optionsSelectedIndex: clampOptionIndex(state.view.optionsSelectedIndex + 1),
      },
    };
  }

  if (command.type === "OPTIONS_ACTIVATE") {
    if (!state.view.isOptionsOpen) {
      return state;
    }
    const config = applyOptionAtIndex(state.config, state.view.optionsSelectedIndex);
    return {
      ...state,
      config,
      view: {
        ...state.view,
        updateIntervalMs: config.updateIntervalMs,
        debugEnabled: config.debug,
      },
    };
  }

  if (command.type === "TOGGLE_PAUSE") {
    return {
      ...state,
      view: {
        ...state.view,
        paused: !state.view.paused,
      },
    };
  }

  if (command.type === "FOCUS_NEXT_PANEL") {
    const currentIndex = focusOrder.indexOf(state.view.focusedPanel);
    const next = focusOrder[(currentIndex + 1) % focusOrder.length] ?? "cpu";
    return {
      ...state,
      view: {
        ...state.view,
        focusedPanel: next,
      },
    };
  }

  if (activeModal && activeModal !== "filterInput") {
    return state;
  }

  if (command.type === "PROCESS_SELECT_INDEX") {
    return withProcessClamp({
      ...state,
      view: {
        ...state.view,
        focusedPanel: "process",
        selectedProcessIndex: command.index,
      },
    });
  }

  if (command.type === "PROCESS_SCROLL_UP") {
    return moveSelection(state, -1);
  }
  if (command.type === "PROCESS_SCROLL_DOWN") {
    return moveSelection(state, 1);
  }

  if (command.type === "PROCESS_HEADER_SORT") {
    if (state.view.sortColumn === command.column) {
      return withProcessClamp({
        ...state,
        view: {
          ...state.view,
          sortDirection: state.view.sortDirection === "asc" ? "desc" : "asc",
          selectedProcessIndex: 0,
          processScrollOffset: 0,
        },
      });
    }
    return withSortColumn(state, command.column);
  }

  if (isProcessCommand(command) && state.view.focusedPanel !== "process") {
    return state;
  }

  if (command.type === "PROCESS_UP") {
    return moveSelection(state, -1);
  }
  if (command.type === "PROCESS_DOWN") {
    return moveSelection(state, 1);
  }
  if (command.type === "PROCESS_PAGE_UP") {
    return moveSelection(state, -state.view.processPageSize);
  }
  if (command.type === "PROCESS_PAGE_DOWN") {
    return moveSelection(state, state.view.processPageSize);
  }
  if (command.type === "PROCESS_HOME") {
    return withProcessClamp({
      ...state,
      view: {
        ...state.view,
        selectedProcessIndex: 0,
        processScrollOffset: 0,
      },
    });
  }
  if (command.type === "PROCESS_END") {
    const total = getProcessRows(state.metrics.latest.processes, state.view).length;
    return withProcessClamp({
      ...state,
      view: {
        ...state.view,
        selectedProcessIndex: Math.max(0, total - 1),
      },
    });
  }
  if (command.type === "SORT_CYCLE") {
    const index = sortCycle.indexOf(state.view.sortColumn);
    const next = sortCycle[(index + 1) % sortCycle.length] ?? "cpu";
    return withSortColumn(state, next);
  }
  if (command.type === "SORT_TOGGLE_DIRECTION") {
    return withProcessClamp({
      ...state,
      view: {
        ...state.view,
        sortDirection: state.view.sortDirection === "asc" ? "desc" : "asc",
        selectedProcessIndex: 0,
        processScrollOffset: 0,
      },
    });
  }
  if (command.type === "SORT_BY_CPU") {
    return withSortColumn(state, "cpu");
  }
  if (command.type === "SORT_BY_MEM") {
    return withSortColumn(state, "mem");
  }
  if (command.type === "SORT_BY_PID") {
    return withSortColumn(state, "pid");
  }
  if (command.type === "SORT_BY_COMMAND") {
    return withSortColumn(state, "command");
  }

  return state;
};

export const optionsCount = optionItems.length;
