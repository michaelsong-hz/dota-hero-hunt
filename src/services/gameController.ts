import { captureException, setContext } from "@sentry/react";

import type { GameSettings } from "@/models/GameSettingsType";
import { GameStatus } from "@/models/GameStatus";
import {
  ClientTypeConstants,
  type ClientTypes,
} from "@/models/MessageClientTypes";
import { HostTypeConstants, type HostTypes } from "@/models/MessageHostTypes";
import { type Modals, OtherErrorTypes, RegularModals } from "@/models/Modals";
import type { PlayerState } from "@/models/PlayerState";
import { audioService } from "@/services/audioService";
import {
  broadcastToClients,
  cleanupAllPeers,
  cleanupClientPeer,
  cleanupHostPeer,
  sendToHost,
  startClientPeer,
  startHostPeer,
} from "@/services/peerService";
import { useAppStore } from "@/stores/useAppStore";
import { useGameStore } from "@/stores/useGameStore";
import { isSinglePlayerMode, useSessionStore } from "@/stores/useSessionStore";
import { Constants } from "@/utils/constants";
import { heroList } from "@/utils/HeroList";
import { SoundEffects } from "@/utils/SoundEffectList";
import { getHostInviteLink } from "@/utils/utilities";

let countdownTimeoutId: ReturnType<typeof setTimeout> | null = null;
let countdownIntervalId: ReturnType<typeof setInterval> | null = null;
let nextRoundTimeoutId: ReturnType<typeof setTimeout> | null = null;

export function clearGameTimers(): void {
  if (countdownTimeoutId !== null) {
    clearTimeout(countdownTimeoutId);
    countdownTimeoutId = null;
  }
  if (countdownIntervalId !== null) {
    clearInterval(countdownIntervalId);
    countdownIntervalId = null;
  }
  if (nextRoundTimeoutId !== null) {
    clearTimeout(nextRoundTimeoutId);
    nextRoundTimeoutId = null;
  }
}

function shuffle(array: number[]): number[] {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function reportTargetRoundScoreNotSet(): void {
  captureException(
    new Error("Target round score was not set during the game."),
  );
  useAppStore.getState().openModal(OtherErrorTypes.GENERIC_ERROR);
}

export function incrementRound(overrideRound?: number): void {
  const gameState = useGameStore.getState();
  const playerName = useAppStore.getState().playerName;

  if (gameState.gameSettings.targetRoundScore === null) {
    reportTargetRoundScoreNotSet();
  }

  const round = overrideRound ?? gameState.round + 1;
  const allHeroIcons = heroList.map((_, i) => i);
  const rowTarget = gameState.gameSettings.columns;
  const totalHeroes =
    gameState.gameSettings.columns * gameState.gameSettings.rows;

  const currentHeroesFlat = shuffle(allHeroIcons).slice(0, totalHeroes);
  const currentHeroes: number[][] = [];
  for (let i = 0; i < currentHeroesFlat.length; i += rowTarget) {
    currentHeroes.push(currentHeroesFlat.slice(i, i + rowTarget));
  }

  const targetRoundScore = gameState.gameSettings.targetRoundScore ?? 0;
  const targetHeroes = shuffle(currentHeroesFlat).slice(0, targetRoundScore);
  const statusText = Constants.GAME_STATUS_DEFAULT;

  const players: Record<string, PlayerState> = { ...gameState.players };
  if (round === 1) {
    players[playerName] = { score: 0, isDisabled: false };
    for (const key of Object.keys(players)) {
      players[key] = { ...players[key], score: 0 };
    }
  }

  gameState.setRound({
    round,
    targetHeroes,
    currentHeroes,
    statusText,
    gameStatus: GameStatus.PLAYING,
    players,
  });

  broadcastToClients({
    type: HostTypeConstants.UPDATE_ROUND,
    round,
    targetHeroes,
    currentHeroes,
    statusText,
    gameStatus: GameStatus.PLAYING,
    players,
  });
}

export function startGame(): void {
  const { hostID } = useSessionStore.getState();
  const gameState = useGameStore.getState();

  if (isSinglePlayerMode(hostID)) {
    clearGameTimers();
    gameState.clearBoard();
    incrementRound(1);
    return;
  }

  if (
    gameState.gameStatus === GameStatus.PLAYING ||
    gameState.gameStatus === GameStatus.PLAYING_COUNTDOWN ||
    gameState.gameStatus === GameStatus.PLAYING_ROUND_END
  ) {
    return;
  }

  clearGameTimers();

  gameState.setCountdownTick({
    countdown: 4,
    statusText: "Get Ready!",
    isFirstTick: true,
  });
  broadcastToClients({
    type: HostTypeConstants.COUNTDOWN_TICK,
    countdown: 4,
    statusText: "Get Ready!",
    isFirstTick: true,
  });

  countdownTimeoutId = setTimeout(() => {
    countdownTimeoutId = null;
    countdownIntervalId = setInterval(() => {
      const currentCountdown = useGameStore.getState().countdown - 1;
      if (currentCountdown <= 0) {
        clearGameTimers();
        if (currentCountdown === 0) {
          incrementRound(1);
        }
        return;
      }

      const statusText = currentCountdown.toString();
      useGameStore.getState().setCountdownTick({
        countdown: currentCountdown,
        statusText,
      });
      broadcastToClients({
        type: HostTypeConstants.COUNTDOWN_TICK,
        countdown: currentCountdown,
        statusText,
      });
    }, 1000);
  }, 1000);
}

export function addSelectedIcon(
  selectedIcon: number,
  selectedPlayerName: string,
): void {
  const gameState = useGameStore.getState();
  const { hostID } = useSessionStore.getState();
  const isSinglePlayer = isSinglePlayerMode(hostID);
  const localPlayerName = useAppStore.getState().playerName;

  if (gameState.gameSettings.targetRoundScore === null) {
    reportTargetRoundScoreNotSet();
    return;
  }

  const player = gameState.players[selectedPlayerName];
  if (
    !player ||
    gameState.selectedIcons.length >= gameState.gameSettings.targetRoundScore ||
    gameState.selectedIcons.includes(selectedIcon) ||
    gameState.invalidIcons.includes(selectedIcon) ||
    player.isDisabled ||
    gameState.gameStatus !== GameStatus.PLAYING
  ) {
    return;
  }

  const selectedIcons = [...gameState.selectedIcons];
  const invalidIcons = [...gameState.invalidIcons];
  const players: Record<string, PlayerState> = { ...gameState.players };
  let gameStatus: GameStatus = gameState.gameStatus;
  let isCorrectHero = false;
  let statusText: string = Constants.GAME_STATUS_DEFAULT;
  let soundEffect: SoundEffects | undefined;

  if (!gameState.targetHeroes.includes(selectedIcon)) {
    isCorrectHero = false;
    invalidIcons.push(selectedIcon);
    players[selectedPlayerName] = {
      ...player,
      score: player.score - 1,
    };
    if (selectedPlayerName === localPlayerName) {
      soundEffect = SoundEffects.Headshake;
    }
  } else {
    isCorrectHero = true;
    selectedIcons.push(selectedIcon);
    const updatedPlayer = { ...player, score: player.score + 1 };
    players[selectedPlayerName] = updatedPlayer;

    if (gameState.gameSettings.targetTotalScore === updatedPlayer.score) {
      soundEffect = SoundEffects.Applause;
      statusText = isSinglePlayer ? "Victory!" : `${selectedPlayerName} wins!`;
      gameStatus = GameStatus.FINISHED;
    } else {
      soundEffect =
        selectedPlayerName === localPlayerName
          ? SoundEffects.PartyHorn
          : SoundEffects.Frog;

      if (gameState.gameSettings.targetRoundScore === selectedIcons.length) {
        statusText = "All heroes found! Get ready for the next round...";
        gameStatus = GameStatus.PLAYING_ROUND_END;

        if (nextRoundTimeoutId !== null) {
          clearTimeout(nextRoundTimeoutId);
        }
        nextRoundTimeoutId = setTimeout(() => {
          nextRoundTimeoutId = null;
          incrementRound();
        }, gameState.gameSettings.timeBetweenRounds * 1000);
      }
    }
  }

  if (soundEffect !== undefined) {
    void audioService.play(soundEffect);
  }

  gameState.applyIconSelectionResult({
    players,
    selectedIcons,
    invalidIcons,
    statusText,
    gameStatus,
  });

  broadcastToClients({
    type: HostTypeConstants.SELECT_ICON,
    isCorrectHero,
    lastClickedPlayerName: selectedPlayerName,
    players,
    selected: selectedIcons,
    invalidIcons,
    statusText,
    gameStatus,
  });
}

export function sendClientIconSelection(heroNumber: number): void {
  sendToHost({
    type: ClientTypeConstants.PLAYER_ACTION,
    selected: heroNumber,
  });
}

export function visitLobbyPage(settings: GameSettings): void {
  clearGameTimers();
  useAppStore.getState().setIsInviteLinkCopied(false);
  const gameState = useGameStore.getState();
  gameState.enterLobby(settings);
  broadcastToClients({
    type: HostTypeConstants.UPDATE_ROUND,
    round: 0,
    targetHeroes: [],
    currentHeroes: [],
    statusText: "",
    gameStatus: GameStatus.LOBBY,
    players: useGameStore.getState().players,
  });
}

export function modifyGameSettings(settings: GameSettings): void {
  useGameStore.getState().setModifiedGameSettings(settings);
  broadcastToClients({
    type: HostTypeConstants.UPDATE_SETTINGS,
    settings,
  });
}

export function saveGameSettings(settings: GameSettings): void {
  useGameStore.getState().setGameSettings(settings, true);
}

export function openPlayerNameModal(): void {
  useAppStore.getState().openModal(RegularModals.PLAYER_NAME_MODAL);
}

function resetPlayersToLocalHost(): void {
  const { playerName } = useAppStore.getState();
  const nextPlayers: Record<string, PlayerState> = playerName
    ? { [playerName]: { score: 0, isDisabled: false } }
    : {};
  useGameStore.getState().updatePlayersList(nextPlayers);
}

function handleHostForceDisconnect(modal: Modals, message?: string[]): void {
  clearGameTimers();
  cleanupHostPeer();
  const session = useSessionStore.getState();
  session.setHostID(null);
  session.setIsGeneratingLink(false);
  useAppStore.getState().setIsInviteLinkCopied(false);
  resetPlayersToLocalHost();
  useAppStore.getState().openModal(modal, message);
}

function handleClientAction(data: ClientTypes, fromPlayerName: string): void {
  if (data.type === ClientTypeConstants.PLAYER_ACTION) {
    addSelectedIcon(data.selected, fromPlayerName);
    return;
  }

  try {
    setContext("Invalid Data From Client", {
      fromClient: fromPlayerName,
      invalidData: JSON.stringify(data),
    });
  } catch {
    setContext("Invalid Data From Client", { fromClient: fromPlayerName });
  }
  captureException(new Error("Invalid data received from client"));
}

async function setHostIDAndCopyLink(hostID: string): Promise<void> {
  useSessionStore.getState().setHostID(hostID);
  try {
    await navigator.clipboard.writeText(getHostInviteLink(hostID));
    useAppStore.getState().setIsInviteLinkCopied(true);
  } catch {
    // Safari blocks clipboard writes outside direct user gestures
  }
}

export function startHosting(): void {
  const { playerName } = useAppStore.getState();
  if (!playerName) {
    openPlayerNameModal();
    return;
  }

  useSessionStore.getState().setIsGeneratingLink(true);
  const currentPlayers = { ...useGameStore.getState().players };
  currentPlayers[playerName] = { score: 0, isDisabled: false };
  useGameStore.getState().updatePlayersList(currentPlayers);

  startHostPeer({
    onHostOpen: (hostID) => {
      void setHostIDAndCopyLink(hostID);
    },
    onClientAction: handleClientAction,
    onHostForceDisconnect: handleHostForceDisconnect,
  });
}

export function stopHosting(): void {
  cleanupHostPeer();
  useSessionStore.getState().setHostID(null);
  useAppStore.getState().setIsInviteLinkCopied(false);
  resetPlayersToLocalHost();
}

export function submitPlayerName(submittedPlayerName: string): void {
  const appState = useAppStore.getState();
  const previousPlayerName = appState.playerName;
  const wasPlayerNameSet = previousPlayerName !== "";

  appState.setPlayerName(submittedPlayerName, true);
  appState.closeModal();

  const players = useGameStore.getState().players;
  const updatedPlayers: Record<string, PlayerState> = {};
  for (const [name, player] of Object.entries(players)) {
    if (name !== previousPlayerName) {
      updatedPlayers[name] = player;
    } else {
      updatedPlayers[submittedPlayerName] = player;
    }
  }

  useGameStore.getState().updatePlayersList(updatedPlayers);
  broadcastToClients({
    type: HostTypeConstants.UPDATE_PLAYERS_LIST,
    players: updatedPlayers,
  });

  if (!wasPlayerNameSet) {
    startHosting();
  }
}

function stopClientPeer(nameTaken = false): void {
  cleanupClientPeer();
  const session = useSessionStore.getState();
  session.setRemoteHostID(null);
  session.setIsJoiningGame(false);
  session.setIsNameTaken(nameTaken);

  const playerName = useAppStore.getState().playerName;
  useGameStore.getState().updatePlayersList({
    [playerName]: { score: 0, isDisabled: false },
  });
}

function handleClientForceDisconnect(modal: Modals, message?: string[]): void {
  stopClientPeer(false);
  useAppStore.getState().openModal(modal, message);
}

function handleHostMessage(data: HostTypes): void {
  const gameState = useGameStore.getState();
  const appState = useAppStore.getState();
  const sessionState = useSessionStore.getState();

  switch (data.type) {
    case HostTypeConstants.CONNECTION_ACCEPTED: {
      sessionState.setRemoteHostID(data.hostID);
      sessionState.setIsJoiningGame(false);
      gameState.setGameSettings(data.settings, false);
      gameState.setRound({
        round: data.round,
        targetHeroes: data.targetHeroes,
        currentHeroes: data.currentHeroes,
        statusText: data.statusText,
        gameStatus: data.gameStatus,
        players: data.players,
      });
      if (data.selected.length > 0 || data.invalidIcons.length > 0) {
        gameState.applyIconSelectionResult({
          players: data.players,
          selectedIcons: data.selected,
          invalidIcons: data.invalidIcons,
          statusText: data.statusText,
          gameStatus: data.gameStatus,
        });
      }
      break;
    }

    case HostTypeConstants.PLAYER_NAME_TAKEN: {
      stopClientPeer(true);
      break;
    }

    case HostTypeConstants.APP_VERSION_MISMATCH: {
      handleClientForceDisconnect(OtherErrorTypes.APP_VERSION_MISMATCH, [
        "The application version does not match between yourself and the person who invited you.",
        `Your version: ${data.clientVersion}`,
        `The inviter's version: ${data.hostVersion}`,
        "Please try reloading your game, or tell the person who invited you to reload their game in order to get the latest update.",
      ]);
      break;
    }

    case HostTypeConstants.UPDATE_ROUND: {
      if (data.gameStatus === GameStatus.LOBBY) {
        appState.setIsInviteLinkCopied(false);
      }
      gameState.setRound({
        round: data.round,
        targetHeroes: data.targetHeroes,
        currentHeroes: data.currentHeroes,
        statusText: data.statusText,
        gameStatus: data.gameStatus,
        players: data.players,
        preserveBoardWhenRoundZero: true,
      });
      break;
    }

    case HostTypeConstants.SELECT_ICON: {
      let soundEffect: SoundEffects | undefined;
      if (data.gameStatus === GameStatus.FINISHED) {
        soundEffect = SoundEffects.Applause;
      } else if (data.lastClickedPlayerName === appState.playerName) {
        soundEffect = data.isCorrectHero
          ? SoundEffects.PartyHorn
          : SoundEffects.Headshake;
      } else if (data.isCorrectHero) {
        soundEffect = SoundEffects.Frog;
      }

      if (soundEffect !== undefined) {
        void audioService.play(soundEffect);
      }

      gameState.applyIconSelectionResult({
        players: data.players,
        selectedIcons: data.selected,
        invalidIcons: data.invalidIcons,
        statusText: data.statusText,
        gameStatus: data.gameStatus,
      });
      break;
    }

    case HostTypeConstants.COUNTDOWN_TICK: {
      gameState.setCountdownTick({
        countdown: data.countdown,
        statusText: data.statusText,
        isFirstTick: data.isFirstTick,
      });
      break;
    }

    case HostTypeConstants.UPDATE_SETTINGS: {
      gameState.setGameSettings(data.settings, false);
      break;
    }

    case HostTypeConstants.UPDATE_PLAYERS_LIST: {
      gameState.updatePlayersList(data.players);
      break;
    }

    default: {
      try {
        setContext("Invalid Data From Host", {
          fromHost: JSON.stringify(data),
        });
      } catch (err) {
        captureException(err);
      }
      captureException(new Error("Invalid data received from host"));
    }
  }
}

export function startClientJoin(): void {
  const session = useSessionStore.getState();
  if (session.isJoiningGame) {
    return;
  }

  const trimmedName = useAppStore.getState().playerName.trim();
  if (trimmedName === "") {
    return;
  }

  session.setIsJoiningGame(true);
  session.setIsNameTaken(false);

  useAppStore.getState().setPlayerName(trimmedName, true);

  startClientPeer({
    onHostMessage: handleHostMessage,
    onClientForceDisconnect: handleClientForceDisconnect,
  });
}

export function updateClientPlayerName(newPlayerName: string): void {
  useSessionStore.getState().setIsNameTaken(false);
  useAppStore.getState().setPlayerName(newPlayerName, false);
}

export function resetApplication(): void {
  clearGameTimers();
  cleanupAllPeers();
  useSessionStore.getState().resetSessionState();
  useGameStore.getState().resetGameState();
  useAppStore.getState().resetTransientAppState();
}
