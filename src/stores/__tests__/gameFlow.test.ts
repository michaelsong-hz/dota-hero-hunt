import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { GameStatus } from "@/models/GameStatus";
import {
  addSelectedIcon,
  resetApplication,
  saveGameSettings,
  startGame,
  visitLobbyPage,
} from "@/services/gameController";
import { useAppStore } from "@/stores/useAppStore";
import { initialGameSettings, useGameStore } from "@/stores/useGameStore";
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
});
