import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import App from "@/App";
import { useAppStore } from "@/stores/useAppStore";
import { mockMatchMedia } from "@/test/setup";

describe("App component", () => {
  it("shows 3-option theme toggle when system theme is detectable", () => {
    mockMatchMedia("dark");
    useAppStore.getState().syncWithSystemTheme();

    render(<App />);

    expect(
      screen.getByRole("button", { name: /light theme/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /system theme/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /dark theme/i }),
    ).toBeInTheDocument();
  });

  it("collapses to 2-option theme toggle when system theme cannot be detected", () => {
    mockMatchMedia("none");
    useAppStore.getState().syncWithSystemTheme();

    render(<App />);

    expect(
      screen.getByRole("button", { name: /light theme/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /system theme/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /dark theme/i }),
    ).toBeInTheDocument();
  });

  it("switches theme attribute on document root and navigates to About and Settings", async () => {
    const user = userEvent.setup();
    mockMatchMedia("dark");
    useAppStore.getState().setThemePreference("system");

    render(<App />);

    await user.click(screen.getByRole("button", { name: /light theme/i }));
    expect(document.documentElement.dataset.theme).toBe("light");

    await user.click(screen.getByRole("link", { name: /^about$/i }));
    expect(
      screen.getByRole("heading", { name: /about dota hero hunt/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /attributions\.txt/i }),
    ).toHaveAttribute("href", "/attributions.txt");

    await user.click(screen.getByRole("link", { name: /dota hero hunt/i }));
    await user.click(screen.getByRole("link", { name: /settings/i }));
    expect(
      screen.getByRole("heading", { name: /game settings/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole("switch")).toBeInTheDocument();
  });
});
