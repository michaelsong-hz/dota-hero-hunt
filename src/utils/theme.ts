import type {
  ResolvedTheme,
  ThemePreference,
} from "@/models/ApplicationSettings";
import { StorageConstants } from "./constants";

const DARK_MQ = "(prefers-color-scheme: dark)";
const LIGHT_MQ = "(prefers-color-scheme: light)";

export function canDetectSystemTheme(): boolean {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return false;
  }
  const darkMatches = window.matchMedia(DARK_MQ).matches;
  const lightMatches = window.matchMedia(LIGHT_MQ).matches;
  return Boolean(darkMatches || lightMatches);
}

export function getSystemTheme(): ResolvedTheme {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return "dark";
  }
  if (window.matchMedia(DARK_MQ).matches) {
    return "dark";
  }
  if (window.matchMedia(LIGHT_MQ).matches) {
    return "light";
  }
  return "dark";
}

export function readStoredThemePreference(): ThemePreference | null {
  try {
    const value = window.localStorage.getItem(
      StorageConstants.THEME_PREFERENCE,
    );
    if (value === "light" || value === "dark" || value === "system") {
      return value;
    }
  } catch {
    // Ignore storage access errors (e.g., restricted privacy modes)
  }
  return null;
}

export function writeStoredThemePreference(preference: ThemePreference): void {
  try {
    if (preference === "system") {
      window.localStorage.removeItem(StorageConstants.THEME_PREFERENCE);
    } else {
      window.localStorage.setItem(
        StorageConstants.THEME_PREFERENCE,
        preference,
      );
    }
  } catch {
    // Ignore storage access errors
  }
}

export function resolveTheme(
  preference: ThemePreference,
  systemSupported: boolean,
): ResolvedTheme {
  if (preference === "light" || preference === "dark") {
    return preference;
  }
  return systemSupported ? getSystemTheme() : "dark";
}

export function getInitialThemeState(): {
  preference: ThemePreference;
  resolved: ResolvedTheme;
  systemSupported: boolean;
} {
  const systemSupported = canDetectSystemTheme();
  const stored = readStoredThemePreference();
  let preference: ThemePreference;

  if (stored === "light" || stored === "dark") {
    preference = stored;
  } else if (systemSupported) {
    preference = "system";
  } else {
    preference = "dark";
  }

  return {
    preference,
    resolved: resolveTheme(preference, systemSupported),
    systemSupported,
  };
}

export function applyThemeToDocument(
  preference: ThemePreference,
  resolved: ResolvedTheme,
  systemSupported: boolean,
): void {
  if (typeof document === "undefined") {
    return;
  }
  document.documentElement.dataset.theme = resolved;
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    const content =
      preference === "system" && systemSupported ? "light dark" : resolved;
    meta.setAttribute("content", content);
  }
}
