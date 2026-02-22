import type { AppState } from "../../state/types";

export const renderHostSelectorModal = (state: AppState): string => {
  const hosts = [
    { id: "local", name: "local", baseUrl: "" },
    ...state.config.remoteHosts.map((host) => ({ id: host.id, name: host.name, baseUrl: host.baseUrl })),
  ];

  const lines = ["select host", ""];
  hosts.forEach((host, index) => {
    const selected = index === state.view.hostSelectorSelectedIndex ? ">" : " ";
    const active =
      index === 0
        ? !state.config.remoteModeEnabled
        : state.config.remoteModeEnabled && state.config.activeRemoteHostId === hosts[index]?.id;
    const suffix = active ? " (active)" : "";
    lines.push(`${selected} ${host.name}${suffix}`);
    if (index !== 0) {
      lines.push(`    ${host.baseUrl}`);
    }
  });
  lines.push("");
  lines.push("Enter select | Esc cancel | j/k move");
  return lines.join("\n");
};
