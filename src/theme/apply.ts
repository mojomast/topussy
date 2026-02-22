import type { CliRenderer } from "@opentui/core";
import { getTheme } from "./useTheme";

export const applyTheme = (themeName: string, renderer: CliRenderer): void => {
  const theme = getTheme(themeName);
  renderer.setBackgroundColor(theme.background);
};
