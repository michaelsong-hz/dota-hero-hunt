import { create } from "zustand";

import {
  type GameSettings,
  GridSizeTypes,
  gridSizes,
} from "@/models/GameSettingsType";
import { GameStatus } from "@/models/GameStatus";
import type { PlayerState } from "@/models/PlayerState";
import { StorageConstants } from "@/utils/constants";
import {
  checkForSettingsErrors,
  readLocalStorageJson,
  writeLocalStorageJson,
} from "@/utils/utilities";

export const initialGameSettings: GameSettings = {
  gridSize: GridSizeTypes.SMALL,
  rows: gridSizes[GridSizeTypes.SMALL].rows,
  columns: gridSizes[GridSizeTypes.SMALL].cols,
  targetTotalScore: 5,
  targetRoundScore: 3,
  showTargetIcons: true,
  timeBetweenRounds: 3, // Seconds
};

export function loadStoredGameSettings(): GameSettings {
  const stored = readLocalStorageJson<Partial<GameSettings>>(
    StorageConstants.GAME_SETTINGS,
  );
  const initialized: GameSettings = { ...initialGameSettings };

  if (typeof stored !== "object" || stored === null) {
    return initialized;
  }

  if (
    typeof stored.gridSize === "number" &&
    stored.gridSize in GridSizeTypes &&
    stored.gridSize !== GridSizeTypes.CUSTOM
  ) {
    initialized.gridSize = stored.gridSize;
    initialized.rows = gridSizes[stored.gridSize].rows;
    initialized.columns = gridSizes[stored.gridSize].cols;
  }

  if (
    typeof stored.targetTotalScore === "number" ||
    stored.targetTotalScore === null
  ) {
    initialized.targetTotalScore = stored.targetTotalScore;
  }

  if (
    typeof stored.targetRoundScore === "number" ||
    stored.targetRoundScore === null
  ) {
    initialized.targetRoundScore = stored.targetRoundScore;
  }

  if (typeof stored.showTargetIcons === "boolean") {
    initialized.showTargetIcons = stored.showTargetIcons;
  }

  if (typeof stored.timeBetweenRounds === "number") {
    initialized.timeBetweenRounds = stored.timeBetweenRounds;
  }

  const isValidTimeBetweenRounds =
    typeof initialized.timeBetweenRounds === "number" &&
    Number.isFinite(initialized.timeBetweenRounds) &&
    initialized.timeBetweenRounds >= 0;

  if (
    !isValidTimeBetweenRounds ||
    checkForSettingsErrors(initialized).length > 0
  ) {
    return { ...initialGameSettings };
  }

  return initialized;
}

export interface GameState {
  round: number;
  players: Record<string, PlayerState>;
  selectedIcons: number[];
  invalidIcons: number[];
  targetHeroes: number[];
  currentHeroes: number[][];
  gameSettings: GameSettings;
  modifiedGameSettings: GameSettings;
  statusText: string;
  gameStatus: GameStatus;
  countdown: number;

  setRound: (payload: {
    round: number;
    targetHeroes: number[];
    currentHeroes: number[][];
    statusText: string;
    gameStatus: GameStatus;
    players?: Record<string, PlayerState>;
    preserveBoardWhenRoundZero?: boolean;
  }) => void;
  updatePlayersList: (players: Record<string, PlayerState>) => void;
  applyIconSelectionResult: (payload: {
    players: Record<string, PlayerState>;
    selectedIcons: number[];
    invalidIcons: number[];
    statusText: string;
    gameStatus: GameStatus;
  }) => void;
  setCountdownTick: (payload: {
    countdown: number;
    statusText: string;
    isFirstTick?: boolean;
  }) => void;
  clearBoard: () => void;
  enterLobby: (settings?: GameSettings) => void;
  setGameSettings: (settings: GameSettings, persist?: boolean) => void;
  setModifiedGameSettings: (settings: GameSettings) => void;
  resetGameState: () => void;
}

const initialSettings = loadStoredGameSettings();

export const useGameStore = create<GameState>((set) => ({
  round: 0,
  players: {},
  selectedIcons: [],
  invalidIcons: [],
  targetHeroes: [],
  currentHeroes: [[]],
  gameSettings: initialSettings,
  modifiedGameSettings: initialSettings,
  statusText: "",
  gameStatus: GameStatus.PLAYING,
  countdown: 0,

  setRound: ({
    round,
    targetHeroes,
    currentHeroes,
    statusText,
    gameStatus,
    players,
    preserveBoardWhenRoundZero = false,
  }) => {
    set((state) => ({
      round,
      targetHeroes,
      currentHeroes:
        preserveBoardWhenRoundZero && round === 0
          ? state.currentHeroes
          : currentHeroes,
      selectedIcons: [],
      invalidIcons: [],
      statusText,
      gameStatus,
      players: players ?? state.players,
    }));
  },

  updatePlayersList: (players) => set({ players }),

  applyIconSelectionResult: ({
    players,
    selectedIcons,
    invalidIcons,
    statusText,
    gameStatus,
  }) => {
    set({
      players,
      selectedIcons,
      invalidIcons,
      statusText,
      gameStatus,
    });
  },

  setCountdownTick: ({ countdown, statusText, isFirstTick }) => {
    set((state) => {
      if (isFirstTick) {
        const resetPlayers: Record<string, PlayerState> = {};
        for (const [name, player] of Object.entries(state.players)) {
          resetPlayers[name] = { ...player, score: 0 };
        }
        return {
          round: 0,
          selectedIcons: [],
          invalidIcons: [],
          targetHeroes: [],
          currentHeroes: [[]],
          gameStatus: GameStatus.PLAYING_COUNTDOWN,
          players: resetPlayers,
          countdown,
          statusText,
        };
      }
      return { countdown, statusText };
    });
  },

  clearBoard: () =>
    set({
      selectedIcons: [],
      invalidIcons: [],
      targetHeroes: [],
      currentHeroes: [[]],
    }),

  enterLobby: (settings) =>
    set((state) => ({
      countdown: -1,
      gameStatus: GameStatus.LOBBY,
      modifiedGameSettings: settings ?? state.gameSettings,
    })),

  setGameSettings: (gameSettings, persist = false) => {
    if (persist) {
      writeLocalStorageJson(StorageConstants.GAME_SETTINGS, gameSettings);
    }
    set({ gameSettings, modifiedGameSettings: gameSettings });
  },

  setModifiedGameSettings: (modifiedGameSettings) =>
    set({ modifiedGameSettings }),

  resetGameState: () => {
    const stored = loadStoredGameSettings();
    set({
      round: 0,
      players: {},
      selectedIcons: [],
      invalidIcons: [],
      targetHeroes: [],
      currentHeroes: [[]],
      gameSettings: stored,
      modifiedGameSettings: stored,
      statusText: "",
      gameStatus: GameStatus.PLAYING,
      countdown: 0,
    });
  },
}));
