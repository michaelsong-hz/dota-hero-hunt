import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import App from "@/App";
import PlayerNameModal from "@/components/GameHost/PlayerNameModal";
import LobbyView from "@/components/GameShared/LobbyView";
import StatusBar from "@/components/GameShared/StatusBar";
import TargetScore from "@/components/GameShared/TargetScore";
import Header from "@/components/Header";
import { GameStatus } from "@/models/GameStatus";
import {
  openPlayerNameModal,
  resetApplication,
} from "@/services/gameController";
import { useAppStore } from "@/stores/useAppStore";
import { initialGameSettings, useGameStore } from "@/stores/useGameStore";
import { useSessionStore } from "@/stores/useSessionStore";

describe("UI refinements", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetApplication();
  });

  afterEach(() => {
    resetApplication();
    vi.restoreAllMocks();
  });

  it("renders single-player score pill and multiplayer target score heading", () => {
    useSessionStore.setState({ hostID: null });
    useGameStore.setState({
      gameSettings: { ...initialGameSettings, targetTotalScore: 5 },
      players: { Tester: { score: 2, isDisabled: false } },
    });

    const { rerender } = render(<TargetScore />);
    expect(screen.getByText("Score")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.queryByText("Score to win:")).not.toBeInTheDocument();

    act(() => {
      useSessionStore.setState({ hostID: "host-123" });
    });
    rerender(<TargetScore />);
    expect(screen.getByText("Score to win:")).toBeInTheDocument();
    expect(screen.queryByText("Score")).not.toBeInTheDocument();
  });

  it("applies single-row layout for <= 3 target heroes and wraps for > 3", () => {
    useGameStore.setState({
      gameStatus: GameStatus.PLAYING,
      statusText: "Find the following heroes:",
      targetHeroes: [0, 1, 2],
    });

    const { container, rerender } = render(<StatusBar />);
    const singleRow = container.querySelector('[class*="targetsRow"]');
    expect(singleRow?.className).toMatch(/targetsRowSingle/);

    act(() => {
      useGameStore.setState({ targetHeroes: [0, 1, 2, 3] });
    });
    rerender(<StatusBar />);
    const wrappedRow = container.querySelector('[class*="targetsRow"]');
    expect(wrappedRow?.className).not.toMatch(/targetsRowSingle/);
  });

  it("reserves target slot height with hidden sizer during countdown", () => {
    useGameStore.setState({
      gameStatus: GameStatus.PLAYING_COUNTDOWN,
      statusText: "3",
      targetHeroes: [],
      gameSettings: { ...initialGameSettings, targetRoundScore: 3 },
    });

    const { container } = render(<StatusBar />);
    expect(screen.getByRole("heading", { name: "3" })).toBeInTheDocument();
    const sizer = container.querySelector('[class*="countdownSizer"]');
    expect(sizer).toBeInTheDocument();
    expect(sizer).toHaveAttribute("aria-hidden", "true");
    expect(sizer?.querySelectorAll('[class*="targetCard"]')).toHaveLength(3);
  });

  it("clears isInviteLinkCopied when LobbyView unmounts", () => {
    useAppStore.getState().setIsInviteLinkCopied(true);

    const { unmount } = render(
      <MemoryRouter>
        <LobbyView />
      </MemoryRouter>,
    );

    // visitLobbyPage resets on mount; simulate user copying link while on /settings
    act(() => {
      useAppStore.getState().setIsInviteLinkCopied(true);
    });
    expect(useAppStore.getState().isInviteLinkCopied).toBe(true);

    unmount();
    expect(useAppStore.getState().isInviteLinkCopied).toBe(false);
  });

  it("portals multi-layer winning particles to document.body when game finishes", () => {
    const { container, unmount } = render(<App />);

    act(() => {
      useGameStore.setState({
        gameStatus: GameStatus.FINISHED,
        statusText: "Victory!",
        currentHeroes: [[0, 1, 2]],
      });
    });

    expect(container.querySelector('[class*="fly"]')).not.toBeInTheDocument();

    const portalFlyNodes = document.body.querySelectorAll('[class*="fly"]');
    expect(portalFlyNodes.length).toBeGreaterThanOrEqual(26);
    expect(
      portalFlyNodes[0].querySelector('[class*="spin"] img'),
    ).toBeInTheDocument();

    unmount();
  });

  it("animates PlayerNameModal exit with data-closing before calling dialog.close", async () => {
    let finishAnimation!: () => void;
    const animationFinished = new Promise<void>((resolve) => {
      finishAnimation = resolve;
    });

    const { container } = render(<PlayerNameModal />);
    const dialog = container.querySelector("dialog");
    expect(dialog).not.toBeNull();
    if (!dialog) return;

    Object.defineProperty(dialog, "getAnimations", {
      configurable: true,
      value: vi.fn(() => [{ finished: animationFinished }]),
    });

    act(() => {
      openPlayerNameModal();
    });
    expect(dialog).toHaveAttribute("open");

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(dialog).toHaveAttribute("data-closing");
    expect(dialog).toHaveAttribute("open");

    await act(async () => {
      finishAnimation();
      await animationFinished;
    });

    await waitFor(() => {
      expect(dialog).not.toHaveAttribute("data-closing");
      expect(dialog).not.toHaveAttribute("open");
    });
  });

  it("keeps Continue button label stable while PlayerNameModal exits after initial submit", async () => {
    let finishAnimation!: () => void;
    const animationFinished = new Promise<void>((resolve) => {
      finishAnimation = resolve;
    });

    const { container } = render(<PlayerNameModal />);
    const dialog = container.querySelector("dialog");
    expect(dialog).not.toBeNull();
    if (!dialog) return;

    Object.defineProperty(dialog, "getAnimations", {
      configurable: true,
      value: vi.fn(() => [{ finished: animationFinished }]),
    });

    act(() => {
      useAppStore.getState().setPlayerName("", false);
      openPlayerNameModal();
    });

    expect(
      screen.getByRole("button", { name: "Continue" }),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Player name"), {
      target: { value: "Invoker" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(dialog).toHaveAttribute("data-closing");
    expect(
      screen.getByRole("button", { name: "Continue" }),
    ).toBeInTheDocument();

    await act(async () => {
      finishAnimation();
      await animationFinished;
    });

    await waitFor(() => {
      expect(dialog).not.toHaveAttribute("open");
    });
  });

  it("animates volume popover exit with data-closing before hiding", async () => {
    let finishAnimation!: () => void;
    const animationFinished = new Promise<void>((resolve) => {
      finishAnimation = resolve;
    });

    const { container } = render(
      <MemoryRouter>
        <Header />
      </MemoryRouter>,
    );

    const volumeBtn = screen.getByRole("button", {
      name: /adjust sound volume/i,
    });
    const popover = container.querySelector('[popover="manual"]');
    expect(popover).not.toBeNull();
    if (!popover) return;

    Object.defineProperty(popover, "getAnimations", {
      configurable: true,
      value: vi.fn(() => [{ finished: animationFinished }]),
    });

    fireEvent.click(volumeBtn);
    expect(volumeBtn).toHaveAttribute("aria-expanded", "true");
    expect(popover.classList.contains(":popover-open")).toBe(true);

    fireEvent.click(volumeBtn);
    expect(volumeBtn).toHaveAttribute("aria-expanded", "false");
    expect(popover).toHaveAttribute("data-closing");
    expect(popover.classList.contains(":popover-open")).toBe(true);

    await act(async () => {
      finishAnimation();
      await animationFinished;
    });

    await waitFor(() => {
      expect(popover).not.toHaveAttribute("data-closing");
      expect(popover.classList.contains(":popover-open")).toBe(false);
    });
  });

  it("updates sliding indicator --theme-index when switching theme options", () => {
    useAppStore.getState().setThemePreference("system");

    render(
      <MemoryRouter>
        <Header />
      </MemoryRouter>,
    );

    const themeGroup = screen.getByRole("group", { name: /color theme/i });
    expect(themeGroup.style.getPropertyValue("--theme-index")).toBe("1");

    fireEvent.click(screen.getByRole("button", { name: /light theme/i }));
    expect(themeGroup.style.getPropertyValue("--theme-index")).toBe("0");

    fireEvent.click(screen.getByRole("button", { name: /dark theme/i }));
    expect(themeGroup.style.getPropertyValue("--theme-index")).toBe("2");
  });
});
