import { BoxRenderable, createCliRenderer, TextRenderable, type CliRenderer, type MouseEvent } from "@opentui/core";
import { handleCommand } from "../input";
import { mapMouseEventToCommand, type UiMouseRegions } from "../input/keys";
import type { AppStore } from "../state";
import { getProcessWindow, reduceAppState } from "../state";
import { getTheme } from "../theme";
import { renderCpuPanel } from "./components/cpuPanel";
import { renderDiskPanel } from "./components/diskPanel";
import { renderFooter } from "./components/footer";
import { renderHeader } from "./components/header";
import { renderHelpModal } from "./components/helpModal";
import { renderMemPanel } from "./components/memPanel";
import { renderNetPanel } from "./components/netPanel";
import { renderOptionsModal } from "./components/optionsModal";
import { renderProcessDetailsModal } from "./components/processDetailsModal";
import { renderProcessTable } from "./components/processTable";
import { renderHostSelectorModal } from "./components/hostSelectorModal";
import { renderSignalModal } from "./components/signalModal";
import { renderTempPanel } from "./components/tempPanel";
import { renderGpuPanel } from "./components/gpuPanel";

export interface AppRenderer {
  renderer: CliRenderer;
  render(): void;
  dispose(): void;
}

export const createAppRenderer = async (store: AppStore): Promise<AppRenderer> => {
  const renderer = await createCliRenderer({
    useMouse: true,
    enableMouseMovement: true,
    useAlternateScreen: true,
    exitOnCtrlC: true,
  });

  renderer.setTerminalTitle("topussy");

  const mouseRegions: UiMouseRegions = {};
  let renderAvgMs = 0;
  let renderCount = 0;

  const dispatchMouse = (event: MouseEvent): void => {
    const command = mapMouseEventToCommand(event, mouseRegions);
    if (command.type === "NO_OP") {
      return;
    }
    handleCommand(command, store);
  };

  const root = new BoxRenderable(renderer, {
    id: "topussy-root",
    width: "100%",
    height: "100%",
    flexDirection: "column",
    padding: 1,
    gap: 1,
  });

  const headerBox = new BoxRenderable(renderer, {
    id: "header-box",
    border: true,
    title: "TOPUSSY",
    height: 3,
    paddingX: 1,
  });
  const headerText = new TextRenderable(renderer, { content: "booting topussy..." });
  headerBox.add(headerText);

  const middle = new BoxRenderable(renderer, {
    id: "middle-grid",
    flexGrow: 1,
    flexDirection: "row",
    gap: 1,
  });

  const leftCol = new BoxRenderable(renderer, { flexGrow: 1, flexDirection: "column", gap: 1 });
  const rightCol = new BoxRenderable(renderer, { flexGrow: 1, flexDirection: "column", gap: 1 });

  const cpuPanel = new BoxRenderable(renderer, { border: true, title: "CPU", flexGrow: 1, paddingX: 1, paddingY: 1 });
  const cpuText = new TextRenderable(renderer, { content: "CPU PANEL" });
  cpuPanel.add(cpuText);

  const memPanel = new BoxRenderable(renderer, { border: true, title: "Memory", flexGrow: 1, paddingX: 1, paddingY: 1 });
  const memText = new TextRenderable(renderer, { content: "MEM PANEL" });
  memPanel.add(memText);

  const tempPanel = new BoxRenderable(renderer, { border: true, title: "Temps", flexGrow: 1, paddingX: 1, paddingY: 1 });
  const tempText = new TextRenderable(renderer, { content: "TEMP PANEL" });
  tempPanel.add(tempText);

  const diskPanel = new BoxRenderable(renderer, { border: true, title: "Disk", flexGrow: 1, paddingX: 1, paddingY: 1 });
  const diskText = new TextRenderable(renderer, { content: "DISK PANEL" });
  diskPanel.add(diskText);

  const netPanel = new BoxRenderable(renderer, { border: true, title: "Network", flexGrow: 1, paddingX: 1, paddingY: 1 });
  const netText = new TextRenderable(renderer, { content: "NET PANEL" });
  netPanel.add(netText);

  const gpuPanel = new BoxRenderable(renderer, { border: true, title: "GPU", flexGrow: 1, paddingX: 1, paddingY: 1 });
  const gpuText = new TextRenderable(renderer, { content: "GPU PANEL" });
  gpuPanel.add(gpuText);

  leftCol.add(cpuPanel);
  leftCol.add(memPanel);
  leftCol.add(tempPanel);
  rightCol.add(diskPanel);
  rightCol.add(netPanel);
  rightCol.add(gpuPanel);
  middle.add(leftCol);
  middle.add(rightCol);

  const processPanel = new BoxRenderable(renderer, {
    id: "process-panel",
    border: true,
    title: "Processes",
    height: "35%",
    paddingX: 1,
    paddingY: 1,
    onMouse: dispatchMouse,
    onMouseScroll: dispatchMouse,
    onMouseDown: dispatchMouse,
  });
  const processText = new TextRenderable(renderer, { content: "PROCESS TABLE PANEL" });
  processPanel.add(processText);

  const footerBox = new BoxRenderable(renderer, {
    id: "footer-box",
    border: true,
    height: 3,
    paddingX: 1,
    onMouseDown: dispatchMouse,
  });
  const footerText = new TextRenderable(renderer, { content: "" });
  footerBox.add(footerText);

  const dimOverlay = new BoxRenderable(renderer, {
    id: "overlay-dim",
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    visible: false,
    zIndex: 90,
  });

  const optionsModal = new BoxRenderable(renderer, {
    id: "options-modal",
    border: true,
    title: "Options",
    position: "absolute",
    top: "16%",
    left: "20%",
    width: "60%",
    height: "64%",
    paddingX: 1,
    paddingY: 1,
    visible: false,
    zIndex: 100,
  });
  const optionsText = new TextRenderable(renderer, { content: "" });
  optionsModal.add(optionsText);

  const helpModal = new BoxRenderable(renderer, {
    id: "help-modal",
    border: true,
    title: "topussy help",
    position: "absolute",
    top: "10%",
    left: "14%",
    width: "72%",
    height: "78%",
    paddingX: 1,
    paddingY: 1,
    visible: false,
    zIndex: 101,
  });
  const helpText = new TextRenderable(renderer, { content: "" });
  helpModal.add(helpText);

  const detailsModal = new BoxRenderable(renderer, {
    id: "process-details-modal",
    border: true,
    title: "Process Details",
    position: "absolute",
    top: "18%",
    left: "18%",
    width: "64%",
    height: "58%",
    paddingX: 1,
    paddingY: 1,
    visible: false,
    zIndex: 102,
  });
  const detailsText = new TextRenderable(renderer, { content: "" });
  detailsModal.add(detailsText);

  const hostSelectorModal = new BoxRenderable(renderer, {
    id: "host-selector-modal",
    border: true,
    title: "Host Selector",
    position: "absolute",
    top: "20%",
    left: "24%",
    width: "52%",
    height: "52%",
    paddingX: 1,
    paddingY: 1,
    visible: false,
    zIndex: 103,
  });
  const hostSelectorText = new TextRenderable(renderer, { content: "" });
  hostSelectorModal.add(hostSelectorText);

  const signalModal = new BoxRenderable(renderer, {
    id: "signal-modal",
    border: true,
    title: "Signals",
    position: "absolute",
    top: "24%",
    left: "26%",
    width: "48%",
    height: "44%",
    paddingX: 1,
    paddingY: 1,
    visible: false,
    zIndex: 104,
  });
  const signalText = new TextRenderable(renderer, { content: "" });
  signalModal.add(signalText);

  root.add(headerBox);
  root.add(middle);
  root.add(processPanel);
  root.add(footerBox);
  root.add(dimOverlay);
  root.add(optionsModal);
  root.add(helpModal);
  root.add(detailsModal);
  root.add(hostSelectorModal);
  root.add(signalModal);
  renderer.root.add(root);

  const draw = (): void => {
    const drawStartedAt = Date.now();
    const state = store.getState();
    const theme = getTheme(state.config.themeName);
    footerBox.height = state.view.debugEnabled ? 4 : 3;

    const processPageSize = Math.max(1, processPanel.height - 4);
    if (processPageSize !== state.view.processPageSize) {
      const next = reduceAppState(state, { type: "SET_PROCESS_PAGE_SIZE", value: processPageSize });
      if (next !== state) {
        store.setState(next);
        return;
      }
    }

    const helpPageSize = Math.max(1, helpModal.height - 5);
    if (helpPageSize !== state.view.helpPageSize) {
      const next = reduceAppState(state, { type: "SET_HELP_PAGE_SIZE", value: helpPageSize });
      if (next !== state) {
        store.setState(next);
        return;
      }
    }

    const detailsPageSize = Math.max(1, detailsModal.height - 5);
    if (detailsPageSize !== state.view.processDetailsPageSize) {
      const next = reduceAppState(state, { type: "SET_PROCESS_DETAILS_PAGE_SIZE", value: detailsPageSize });
      if (next !== state) {
        store.setState(next);
        return;
      }
    }

    root.backgroundColor = theme.background;

    for (const panel of [
      cpuPanel,
      memPanel,
      tempPanel,
      diskPanel,
      netPanel,
      gpuPanel,
      processPanel,
      footerBox,
      headerBox,
      optionsModal,
      helpModal,
      detailsModal,
      hostSelectorModal,
      signalModal,
    ]) {
      panel.borderColor = theme.panelBorder;
      panel.backgroundColor = theme.panelBg;
    }
    headerBox.backgroundColor = theme.headerBg;
    footerBox.backgroundColor = theme.footerBg;
    dimOverlay.backgroundColor = theme.background;
    dimOverlay.opacity = 0.65;

    headerText.fg = theme.headerFg;
    footerText.fg = theme.footerFg;
    cpuText.fg = theme.graphCpu;
    memText.fg = theme.graphMem;
    tempText.fg = theme.accent;
    diskText.fg = theme.graphDisk;
    netText.fg = theme.graphNet;
    gpuText.fg = theme.accent;
    processText.fg = theme.textNormal;
    optionsText.fg = theme.textHighlight;
    helpText.fg = theme.textHighlight;
    detailsText.fg = theme.textHighlight;
    hostSelectorText.fg = theme.textHighlight;
    signalText.fg = theme.textHighlight;

    headerText.content = renderHeader(state);
    cpuText.content = renderCpuPanel(state.metrics.latest.cpu);
    memText.content = renderMemPanel(state.metrics.latest.mem);
    tempText.content = renderTempPanel(state.metrics.latest.temps);
    diskText.content = renderDiskPanel(state.metrics.latest.disks);
    netText.content = renderNetPanel(state.metrics.latest.net);
    gpuText.content = renderGpuPanel(state.metrics.latest.gpus);
    processText.content = renderProcessTable(state.metrics.latest.processes, state.view, theme);
    footerText.content = renderFooter(state, renderAvgMs);

    cpuPanel.visible = state.config.panels.showCpu;
    memPanel.visible = state.config.panels.showMem;
    tempPanel.visible = state.config.panels.showTemp && state.metrics.latest.temps !== null;
    diskPanel.visible = state.config.panels.showDisk;
    netPanel.visible = state.config.panels.showNet;
    gpuPanel.visible = state.config.panels.showGpu && !!state.metrics.latest.gpus?.length;
    processPanel.visible = state.config.panels.showProc;

    const isAnyModalOpen =
      state.view.isOptionsOpen ||
      state.view.isHelpOpen ||
      state.view.isProcessDetailsOpen ||
      state.view.hostSelectorOpen ||
      state.view.signalModalOpen;
    dimOverlay.visible = isAnyModalOpen;

    optionsModal.visible = state.view.isOptionsOpen;
    optionsText.content = state.view.isOptionsOpen ? renderOptionsModal(state) : "";

    helpModal.visible = state.view.isHelpOpen;
    helpText.content = state.view.isHelpOpen ? renderHelpModal(state) : "";

    detailsModal.visible = state.view.isProcessDetailsOpen;
    detailsText.content = state.view.isProcessDetailsOpen ? renderProcessDetailsModal(state) : "";

    hostSelectorModal.visible = state.view.hostSelectorOpen;
    hostSelectorText.content = state.view.hostSelectorOpen ? renderHostSelectorModal(state) : "";

    signalModal.visible = state.view.signalModalOpen;
    signalText.content = state.view.signalModalOpen ? renderSignalModal(state) : "";

    const processWindow = getProcessWindow(state.metrics.latest.processes, state.view);
    mouseRegions.process = {
      headerY: processText.y,
      rowsStartY: processText.y + 1,
      rowsEndY: processText.y + processWindow.rows.length,
      tableX: processText.x,
      tableWidth: processText.width,
      scrollOffset: processWindow.scrollOffset,
    };
    mouseRegions.footerY = footerText.y;
    mouseRegions.footerX = footerText.x;
    mouseRegions.footerWidth = footerText.width;

    const renderMs = Date.now() - drawStartedAt;
    renderCount += 1;
    renderAvgMs = renderAvgMs + (renderMs - renderAvgMs) / renderCount;

    renderer.requestRender();
  };

  const unsubscribe = store.subscribe(() => {
    draw();
  });

  draw();
  renderer.start();

  return {
    renderer,
    render: draw,
    dispose: () => {
      unsubscribe();
      renderer.destroy();
    },
  };
};
