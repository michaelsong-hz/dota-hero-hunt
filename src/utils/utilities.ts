import { captureException, setContext } from "@sentry/react";
import type { PeerOptions } from "peerjs";

import {
  GameSettingErrors,
  type GameSettings,
  GridSizeTypes,
} from "@/models/GameSettingsType";
import type { ClientDataConnection } from "@/models/MessageHostTypes";

export function prependCDN(resourceString: string): string {
  const baseUrl = (import.meta.env.VITE_CDN_URL ?? "").trim();
  const cleanResource = resourceString.replace(/^\/+/, "");
  if (!baseUrl) {
    return `/${cleanResource}`;
  }
  const normalizedBase = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  return `${normalizedBase}${cleanResource}`;
}

export function getIconPath(fileName: string): string {
  return prependCDN(`icons/${fileName}`);
}

export function getPeerConfig(): PeerOptions {
  const config: PeerOptions = {};
  const host = import.meta.env.VITE_PEER_JS_HOST?.trim();
  const portRaw = import.meta.env.VITE_PEER_JS_PORT?.trim();
  const path = import.meta.env.VITE_PEER_JS_PATH?.trim();

  if (host) {
    config.host = host;
  }
  if (portRaw) {
    const parsedPort = Number.parseInt(portRaw, 10);
    if (!Number.isNaN(parsedPort)) {
      config.port = parsedPort;
    }
  }
  if (path) {
    config.path = path;
  }

  return config;
}

export function getPlayerNameFromConn(
  incomingConn: ClientDataConnection,
): string {
  try {
    return incomingConn.metadata.playerName;
  } catch (err) {
    try {
      setContext("Invalid Connection Metadata", {
        connection: JSON.stringify(incomingConn),
      });
    } catch {
      setContext("Invalid Connection Metadata", {
        error: err,
      });
    }

    captureException(err);
    return "";
  }
}

export function getVersionFromConn(incomingConn: ClientDataConnection): string {
  try {
    return incomingConn.metadata.version;
  } catch (err) {
    try {
      setContext("Invalid Connection Metadata", {
        connection: JSON.stringify(incomingConn),
      });
    } catch {
      setContext("Invalid Connection Metadata", {
        error: err,
      });
    }

    captureException(err);
    return "";
  }
}

export function getAppVersion(): string {
  if (typeof __APP_VERSION__ === "string" && __APP_VERSION__) {
    return __APP_VERSION__;
  }
  return import.meta.env.VITE_VERSION ?? "0.0.0";
}

export function checkForSettingsErrors(
  currSettings: GameSettings,
): Array<[GameSettingErrors, string]> {
  const numHeroIcons = currSettings.columns * currSettings.rows;
  const settingsErrors: Array<[GameSettingErrors, string]> = [];

  if (
    Number.isNaN(currSettings.gridSize) ||
    !(currSettings.gridSize in GridSizeTypes)
  ) {
    settingsErrors.push([
      GameSettingErrors.INVALID_GRID_SIZE_TYPE,
      "The selected grid size is invalid.",
    ]);
  }

  if (
    currSettings.targetTotalScore !== null &&
    (!Number.isFinite(currSettings.targetTotalScore) ||
      currSettings.targetTotalScore <= 0)
  ) {
    settingsErrors.push([
      GameSettingErrors.INVALID_POINTS_TO_WIN,
      "The total points to win must be greater than 0.",
    ]);
  }

  if (
    currSettings.targetRoundScore === null ||
    currSettings.targetRoundScore === undefined ||
    !Number.isFinite(currSettings.targetRoundScore)
  ) {
    settingsErrors.push([
      GameSettingErrors.INVALID_POINTS_TO_ADVANCE,
      "You must set a target score for each round.",
    ]);
  } else if (currSettings.targetRoundScore > numHeroIcons) {
    settingsErrors.push([
      GameSettingErrors.INVALID_POINTS_TO_ADVANCE,
      `The heroes per round must not be larger than the total number of hero icons (${numHeroIcons}).`,
    ]);
  } else if (currSettings.targetRoundScore <= 0) {
    settingsErrors.push([
      GameSettingErrors.INVALID_POINTS_TO_ADVANCE,
      "The heroes per round must be greater than 0.",
    ]);
  }

  return settingsErrors;
}

export function normalizePathname(
  pathname: string = window.location.pathname,
): string {
  return pathname.replace(/\/+$/, "") || "/";
}

export function getRemoteHostIDFromPathname(
  pathname: string = window.location.pathname,
): string | null {
  const normalized = normalizePathname(pathname);
  const match = /^\/play\/([^/]+)$/.exec(normalized);
  return match ? match[1] : null;
}

export function isClient(pathname: string = window.location.pathname): boolean {
  return getRemoteHostIDFromPathname(pathname) !== null;
}

export function isGameRoute(
  pathname: string = window.location.pathname,
): boolean {
  const normalized = normalizePathname(pathname);
  return normalized === "/" || isClient(normalized);
}

export function getHostInviteLink(hostID: string | null): string {
  if (hostID !== null) {
    return `${window.location.origin}/play/${hostID}`;
  }
  return "Click generate to get an invite link";
}

export function getClientInviteLink(): string {
  return window.location.href;
}

export function isDevCheatsEnabled(): boolean {
  return import.meta.env.DEV && import.meta.env.VITE_DEV_CHEATS === "True";
}

export function readLocalStorageJson<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function writeLocalStorageJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage errors
  }
}

export function readLocalStorageString(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeLocalStorageString(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage errors
  }
}
