import { describe, expect, it } from "vitest";

import { mockMatchMedia } from "@/test/setup";
import { StorageConstants } from "@/utils/constants";
import {
  applyThemeToDocument,
  canDetectSystemTheme,
  getInitialThemeState,
  resolveTheme,
} from "@/utils/theme";

describe("theme utilities", () => {
  it("defaults to system when OS dark mode is detectable", () => {
    mockMatchMedia("dark");
    const state = getInitialThemeState();
    expect(state.systemSupported).toBe(true);
    expect(state.preference).toBe("system");
    expect(state.resolved).toBe("dark");
  });

  it("defaults to system resolving to light when OS light mode is detectable", () => {
    mockMatchMedia("light");
    const state = getInitialThemeState();
    expect(state.systemSupported).toBe(true);
    expect(state.preference).toBe("system");
    expect(state.resolved).toBe("light");
  });

  it("falls back to dark when system theme cannot be detected", () => {
    mockMatchMedia("none");
    expect(canDetectSystemTheme()).toBe(false);
    const state = getInitialThemeState();
    expect(state.systemSupported).toBe(false);
    expect(state.preference).toBe("dark");
    expect(state.resolved).toBe("dark");
  });

  it("respects stored light/dark overrides even when system preference differs", () => {
    mockMatchMedia("dark");
    window.localStorage.setItem(StorageConstants.THEME_PREFERENCE, "light");
    const state = getInitialThemeState();
    expect(state.preference).toBe("light");
    expect(state.resolved).toBe("light");
  });

  it("resolves theme and applies dataset + color-scheme meta tag", () => {
    const meta = document.createElement("meta");
    meta.name = "color-scheme";
    meta.content = "light dark";
    document.head.appendChild(meta);

    mockMatchMedia("light");
    expect(resolveTheme("system", true)).toBe("light");
    applyThemeToDocument("system", "light", true);
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(meta.getAttribute("content")).toBe("light dark");

    applyThemeToDocument("dark", "dark", true);
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(meta.getAttribute("content")).toBe("dark");

    meta.remove();
  });
});
