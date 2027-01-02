import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { GameStatus } from "@/models/GameStatus";
import {
  addSelectedIcon,
  resetApplication,
  saveGameSettings,
  startClientJoin,
  startGame,
  stopHosting,
  updateClientPlayerName,
  visitLobbyPage,
} from "@/services/gameController";
import { useAppStore } from "@/stores/useAppStore";
import {
  initialGameSettings,
  loadStoredGameSettings,
  useGameStore,
} from "@/stores/useGameStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { StorageConstants } from "@/utils/constants";

describe("gameController + Zustand stores", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetApplication();
    useAppStore.getState().setPlayerName("Tester", false);
  });

  afterEach(() => {
    resetApplication();
  });

  it("starts a single-player game and populates grid and targets", () => {
    startGame();
    const state = useGameStore.getState();
    expect(state.gameStatus).toBe(GameStatus.PLAYING);
    expect(state.round).toBe(1);
    expect(state.currentHeroes.flat().length).toBe(
      initialGameSettings.rows * initialGameSettings.columns,
    );
    expect(state.targetHeroes.length).toBe(
      initialGameSettings.targetRoundScore,
    );
  });

  it("updates score on valid and invalid icon selections", () => {
    startGame();
    const initialState = useGameStore.getState();
    const validHero = initialState.targetHeroes[0];
    const invalidHero = initialState.currentHeroes
      .flat()
      .find((id) => !initialState.targetHeroes.includes(id));

    expect(invalidHero).toBeDefined();
    addSelectedIcon(validHero, "Tester");
    expect(useGameStore.getState().players.Tester.score).toBe(1);
    expect(useGameStore.getState().selectedIcons).toContain(validHero);

    addSelectedIcon(invalidHero as number, "Tester");
    expect(useGameStore.getState().players.Tester.score).toBe(0);
    expect(useGameStore.getState().invalidIcons).toContain(invalidHero);
  });

  it("reaches FINISHED status when player reaches targetTotalScore", () => {
    saveGameSettings({
      ...initialGameSettings,
      targetTotalScore: 1,
      targetRoundScore: 2,
    });
    startGame();

    const targetHero = useGameStore.getState().targetHeroes[0];
    addSelectedIcon(targetHero, "Tester");

    expect(useGameStore.getState().gameStatus).toBe(GameStatus.FINISHED);
    expect(useGameStore.getState().statusText).toBe("Victory!");
  });

  it("persists saved settings synchronously to localStorage", () => {
    const custom = {
      ...initialGameSettings,
      targetTotalScore: null,
      showTargetIcons: false,
    };
    saveGameSettings(custom);
    const stored = JSON.parse(
      window.localStorage.getItem(StorageConstants.GAME_SETTINGS) ?? "{}",
    );
    expect(stored.targetTotalScore).toBeNull();
    expect(stored.showTargetIcons).toBe(false);
  });

  it("resets isInviteLinkCopied when visiting the lobby page", () => {
    useAppStore.getState().setIsInviteLinkCopied(true);
    expect(useAppStore.getState().isInviteLinkCopied).toBe(true);

    visitLobbyPage(initialGameSettings);
    expect(useAppStore.getState().isInviteLinkCopied).toBe(false);
  });

  it("falls back to initialGameSettings when stored settings are corrupted", () => {
    window.localStorage.setItem(
      StorageConstants.GAME_SETTINGS,
      JSON.stringify({ ...initialGameSettings, targetRoundScore: null }),
    );
    expect(loadStoredGameSettings()).toEqual(initialGameSettings);

    window.localStorage.setItem(
      StorageConstants.GAME_SETTINGS,
      JSON.stringify({ ...initialGameSettings, targetRoundScore: 999 }),
    );
    expect(loadStoredGameSettings()).toEqual(initialGameSettings);

    window.localStorage.setItem(
      StorageConstants.GAME_SETTINGS,
      JSON.stringify({ ...initialGameSettings, timeBetweenRounds: -1 }),
    );
    expect(loadStoredGameSettings()).toEqual(initialGameSettings);

    window.localStorage.setItem(
      StorageConstants.GAME_SETTINGS,
      JSON.stringify({ ...initialGameSettings, targetTotalScore: null }),
    );
    expect(loadStoredGameSettings().targetTotalScore).toBeNull();
  });

  it("prunes remote players when stopHosting is called", () => {
    useSessionStore.setState({ hostID: "host-1" });
    useGameStore.getState().updatePlayersList({
      Tester: { score: 2, isDisabled: false },
      Guest: { score: 1, isDisabled: false },
    });

    stopHosting();

    expect(useSessionStore.getState().hostID).toBeNull();
    expect(useGameStore.getState().players).toEqual({
      Tester: { score: 0, isDisabled: false },
    });
  });

  it("ignores blank player names on startClientJoin and restores persisted name on resetApplication", () => {
    useAppStore.getState().setPlayerName("SavedName", true);
    updateClientPlayerName("   ");
    startClientJoin();

    expect(useSessionStore.getState().isJoiningGame).toBe(false);
    expect(window.localStorage.getItem(StorageConstants.PLAYER_NAME)).toBe(
      "SavedName",
    );

    resetApplication();
    expect(useAppStore.getState().playerName).toBe("SavedName");
  });
});
