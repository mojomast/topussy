import type { AppTheme } from "./types";
import { themes } from "./themes";

export const getTheme = (themeName: string): AppTheme => themes[themeName] ?? themes["ussy-dark"] ?? Object.values(themes)[0]!;
