import { captureException, captureMessage, setContext } from "@sentry/react";
import Peer, { type DataConnection } from "peerjs";

import type {
  ClientTypes,
  HostDataConnection,
} from "@/models/MessageClientTypes";
import {
  type ClientDataConnection,
  HostTypeConstants,
  type HostTypes,
} from "@/models/MessageHostTypes";
import { type Modals, OtherErrorTypes } from "@/models/Modals";
import { type PeerError, PeerJSErrorTypes } from "@/models/PeerErrors";
import { useAppStore } from "@/stores/useAppStore";
import { useGameStore } from "@/stores/useGameStore";
import { useSessionStore } from "@/stores/useSessionStore";
import {
  getAppVersion,
  getPeerConfig,
  getPlayerNameFromConn,
  getRemoteHostIDFromPathname,
  getVersionFromConn,
  normalizePathname,
} from "@/utils/utilities";

export interface HostPeerCallbacks {
  onHostOpen: (hostID: string) => void;
  onClientAction: (data: ClientTypes, fromPlayerName: string) => void;
  onHostForceDisconnect: (modal: Modals, message?: string[]) => void;
}

export interface ClientPeerCallbacks {
  onHostMessage: (data: HostTypes) => void;
  onClientForceDisconnect: (modal: Modals, message?: string[]) => void;
}

let hostPeer: Peer | null = null;
let clientPeer: Peer | null = null;
const hostClientConnections = new Set<ClientDataConnection>();
const pendingRejectTimers = new Set<ReturnType<typeof setTimeout>>();
let activeHostConnection: HostDataConnection | null = null;
let isCleaningUpHost = false;
let isCleaningUpClient = false;

function scheduleRejectedClose(conn: ClientDataConnection): void {
  const timer = setTimeout(() => {
    pendingRejectTimers.delete(timer);
    try {
      conn.close();
    } catch {
      // Ignore close errors
    }
  }, 500);
  pendingRejectTimers.add(timer);
}

function destroyPeer(peer: Peer | null): void {
  if (!peer) return;
  try {
    if (!peer.disconnected) {
      peer.disconnect();
    }
    if (!peer.destroyed) {
      peer.destroy();
    }
  } catch {
    // Ignore errors during teardown
  }
}

export function cleanupHostPeer(): void {
  if (isCleaningUpHost) return;
  isCleaningUpHost = true;
  for (const timer of pendingRejectTimers) {
    clearTimeout(timer);
  }
  pendingRejectTimers.clear();
  hostClientConnections.clear();
  destroyPeer(hostPeer);
  hostPeer = null;
  isCleaningUpHost = false;
}

export function cleanupClientPeer(): void {
  if (isCleaningUpClient) return;
  isCleaningUpClient = true;
  activeHostConnection = null;
  destroyPeer(clientPeer);
  clientPeer = null;
  isCleaningUpClient = false;
}

export function cleanupAllPeers(): void {
  cleanupHostPeer();
  cleanupClientPeer();
}

export function broadcastToClients(data: HostTypes): void {
  if (!hostPeer) return;
  for (const conn of hostClientConnections) {
    try {
      if (conn.open) {
        conn.send(data);
      }
    } catch {
      // Ignore send failures on closing connections
    }
  }
}

export function sendToHost(data: ClientTypes): void {
  if (!activeHostConnection?.open) return;
  try {
    activeHostConnection.send(data);
  } catch {
    // Ignore send failures on closing connections
  }
}

export function startHostPeer(callbacks: HostPeerCallbacks): void {
  cleanupHostPeer();
  hostPeer = new Peer(getPeerConfig());

  hostPeer.on("open", (id) => {
    callbacks.onHostOpen(id);
  });

  hostPeer.on("connection", (rawConn: DataConnection) => {
    const incomingConn = rawConn as ClientDataConnection;

    incomingConn.on("open", () => {
      const appVersion = getAppVersion();
      const incomingVersion = getVersionFromConn(incomingConn);
      const incomingPlayerName = getPlayerNameFromConn(incomingConn);
      const gameState = useGameStore.getState();
      const currentPlayers = { ...gameState.players };

      if (incomingVersion !== appVersion) {
        incomingConn.send({
          type: HostTypeConstants.APP_VERSION_MISMATCH,
          hostVersion: appVersion,
          clientVersion: incomingVersion,
        });
        scheduleRejectedClose(incomingConn);
        return;
      }

      if (incomingPlayerName in currentPlayers || incomingPlayerName === "") {
        incomingConn.send({
          type: HostTypeConstants.PLAYER_NAME_TAKEN,
          currentPlayers: Object.keys(currentPlayers),
        });
        scheduleRejectedClose(incomingConn);
        return;
      }

      hostClientConnections.add(incomingConn);

      const gameSettings =
        normalizePathname() === "/settings"
          ? gameState.modifiedGameSettings
          : gameState.gameSettings;

      currentPlayers[incomingPlayerName] = {
        score: 0,
        isDisabled: false,
      };

      incomingConn.send({
        type: HostTypeConstants.CONNECTION_ACCEPTED,
        settings: gameSettings,
        players: gameState.players,
        round: gameState.round,
        targetHeroes: Array.from(gameState.targetHeroes),
        currentHeroes: gameState.currentHeroes,
        selected: Array.from(gameState.selectedIcons),
        invalidIcons: Array.from(gameState.invalidIcons),
        statusText: gameState.statusText,
        gameStatus: gameState.gameStatus,
        hostID: useSessionStore.getState().hostID ?? "",
      });

      broadcastToClients({
        type: HostTypeConstants.UPDATE_PLAYERS_LIST,
        players: currentPlayers,
      });
      useGameStore.getState().updatePlayersList(currentPlayers);
    });

    incomingConn.on("data", (data) => {
      if (!hostClientConnections.has(incomingConn)) {
        return;
      }
      const fromPlayerName = getPlayerNameFromConn(incomingConn);
      callbacks.onClientAction(data as ClientTypes, fromPlayerName);
    });

    incomingConn.on("close", () => {
      const wasAccepted = hostClientConnections.delete(incomingConn);
      if (wasAccepted && !isCleaningUpHost) {
        const playerToRemove = getPlayerNameFromConn(incomingConn);
        const currentPlayers = { ...useGameStore.getState().players };
        delete currentPlayers[playerToRemove];
        useGameStore.getState().updatePlayersList(currentPlayers);
        broadcastToClients({
          type: HostTypeConstants.UPDATE_PLAYERS_LIST,
          players: currentPlayers,
        });
      }
    });

    incomingConn.on("error", (err) => {
      try {
        setContext("Error From Peer", {
          incomingConn: JSON.stringify(incomingConn),
        });
      } catch {
        setContext("Error From Peer", {
          incomingConn: getPlayerNameFromConn(incomingConn),
        });
      }
      captureException(err);
    });
  });

  hostPeer.on("disconnected", () => {
    if (!isCleaningUpHost) {
      callbacks.onHostForceDisconnect(
        OtherErrorTypes.PEER_JS_SERVER_DISCONNECTED,
      );
    }
  });

  hostPeer.on("close", () => {
    if (!isCleaningUpHost) {
      callbacks.onHostForceDisconnect(
        OtherErrorTypes.PEER_JS_SERVER_DISCONNECTED,
      );
    }
  });

  hostPeer.on("error", (error) => {
    const typedError = error as PeerError;
    if (typedError.type !== PeerJSErrorTypes.PEER_UNAVAILABLE) {
      captureMessage(typedError.type);
      captureException(typedError);
      callbacks.onHostForceDisconnect(typedError.type);
    }
  });
}

export function startClientPeer(callbacks: ClientPeerCallbacks): void {
  cleanupClientPeer();
  clientPeer = new Peer(getPeerConfig());

  clientPeer.on("open", () => {
    if (!clientPeer) return;
    const hostConnection = clientPeer.connect(
      getRemoteHostIDFromPathname() ?? "",
      {
        metadata: {
          playerName: useAppStore.getState().playerName,
          version: getAppVersion(),
        },
      },
    ) as HostDataConnection;

    activeHostConnection = hostConnection;

    hostConnection.on("data", (rawData) => {
      const data = rawData as HostTypes;
      if (data.type === HostTypeConstants.PLAYER_NAME_TAKEN) {
        hostConnection.metadata = {
          playerName: "",
          version: getAppVersion(),
        };
      }
      callbacks.onHostMessage(data);
    });

    hostConnection.on("close", () => {
      if (!isCleaningUpClient) {
        callbacks.onClientForceDisconnect(OtherErrorTypes.HOST_DISCONNECTED);
      }
    });

    hostConnection.on("error", (error) => {
      const typedError = error as unknown as PeerError;
      if (
        useSessionStore.getState().remoteHostID !== null &&
        typedError.type === undefined &&
        typedError.message?.startsWith("Negotiation of connection to")
      ) {
        typedError.type = PeerJSErrorTypes.LOST_CONN_TO_HOST;
      } else {
        captureMessage(typedError.type);
        captureException(typedError);
      }
      callbacks.onClientForceDisconnect(typedError.type);
    });
  });

  clientPeer.on("disconnected", () => {
    if (!isCleaningUpClient) {
      callbacks.onClientForceDisconnect(
        OtherErrorTypes.PEER_JS_SERVER_DISCONNECTED,
      );
    }
  });

  clientPeer.on("close", () => {
    if (!isCleaningUpClient) {
      callbacks.onClientForceDisconnect(
        OtherErrorTypes.PEER_JS_SERVER_DISCONNECTED,
      );
    }
  });

  clientPeer.on("error", (error) => {
    const typedError = error as PeerError;
    callbacks.onClientForceDisconnect(typedError.type);
  });
}
