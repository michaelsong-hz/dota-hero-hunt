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
import ConnectionView from "@/components/GameClient/ConnectionView";
import PlayerNameModal from "@/components/GameHost/PlayerNameModal";
import LobbyView from "@/components/GameShared/LobbyView";
import StatusBar from "@/components/GameShared/StatusBar";
import TargetScore from "@/components/GameShared/TargetScore";
import Header from "@/components/Header";
import SharedModal from "@/components/Modals/SharedModal";
import { GameStatus } from "@/models/GameStatus";
import { OtherErrorTypes, RegularModals } from "@/models/Modals";
import {
  openPlayerNameModal,
  resetApplication,
} from "@/services/gameController";
import { useAppStore } from "@/stores/useAppStore";
import { initialGameSettings, useGameStore } from "@/stores/useGameStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { mockMatchMedia } from "@/test/setup";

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

  it("hides winning particles when navigating to /about", () => {
    window.history.replaceState({}, "", "/");
    const { unmount } = render(<App />);

    act(() => {
      useGameStore.setState({
        gameStatus: GameStatus.FINISHED,
        statusText: "Victory!",
        currentHeroes: [[0, 1, 2]],
      });
    });

    expect(
      document.body.querySelectorAll('[class*="fly"]').length,
    ).toBeGreaterThanOrEqual(26);

    fireEvent.click(screen.getByRole("link", { name: /^about$/i }));
    expect(document.body.querySelectorAll('[class*="fly"]').length).toBe(0);

    unmount();
  });

  it("clears PLAYER_NAME_MODAL state when PlayerNameModal unmounts", () => {
    const { unmount } = render(<PlayerNameModal />);
    act(() => {
      openPlayerNameModal();
    });
    expect(useAppStore.getState().modalToShow).toBe(
      RegularModals.PLAYER_NAME_MODAL,
    );

    unmount();
    expect(useAppStore.getState().modalToShow).toBeNull();
  });

  it("validates empty and whitespace-only names in ConnectionView", () => {
    render(<ConnectionView />);
    const input = screen.getByLabelText("Set your player name");

    fireEvent.change(input, { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: /join game/i }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Please enter a player name.",
    );
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(useSessionStore.getState().isJoiningGame).toBe(false);
  });

  it("focuses Try Again and animates exit for APP_VERSION_MISMATCH modal", async () => {
    let finishAnimation!: () => void;
    const animationFinished = new Promise<void>((resolve) => {
      finishAnimation = resolve;
    });

    useAppStore
      .getState()
      .openModal(OtherErrorTypes.APP_VERSION_MISMATCH, ["Mismatch"]);

    const { container } = render(
      <MemoryRouter>
        <SharedModal />
      </MemoryRouter>,
    );

    const dialog = container.querySelector("dialog");
    expect(dialog).not.toBeNull();
    if (!dialog) return;

    const tryAgainBtn = screen.getByRole("button", { name: "Try Again" });
    expect(document.activeElement).toBe(tryAgainBtn);

    Object.defineProperty(dialog, "getAnimations", {
      configurable: true,
      value: vi.fn(() => [{ finished: animationFinished }]),
    });

    fireEvent.click(tryAgainBtn);
    expect(dialog).toHaveAttribute("data-closing");
    expect(useAppStore.getState().modalToShow).toBe(
      OtherErrorTypes.APP_VERSION_MISMATCH,
    );

    await act(async () => {
      finishAnimation();
      await animationFinished;
    });

    await waitFor(() => {
      expect(useAppStore.getState().modalToShow).toBeNull();
    });
  });

  it("updates Header system theme label live when OS theme changes", () => {
    mockMatchMedia("dark");
    useAppStore.getState().setThemePreference("system");

    render(
      <MemoryRouter>
        <Header />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("button", { name: /system theme \(currently dark\)/i }),
    ).toBeInTheDocument();

    act(() => {
      mockMatchMedia("light");
      useAppStore.getState().syncWithSystemTheme();
    });

    expect(
      screen.getByRole("button", { name: /system theme \(currently light\)/i }),
    ).toBeInTheDocument();
  });
});
