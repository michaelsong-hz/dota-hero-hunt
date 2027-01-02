import { create } from "zustand";

import type {
  ResolvedTheme,
  ThemePreference,
} from "@/models/ApplicationSettings";
import { InstallStatus } from "@/models/InstallStatus";
import type { Modals } from "@/models/Modals";
import { audioService } from "@/services/audioService";
import { StorageConstants } from "@/utils/constants";
import {
  applyThemeToDocument,
  canDetectSystemTheme,
  getInitialThemeState,
  getSystemTheme,
  resolveTheme,
  writeStoredThemePreference,
} from "@/utils/theme";
import {
  readLocalStorageJson,
  readLocalStorageString,
  writeLocalStorageJson,
  writeLocalStorageString,
} from "@/utils/utilities";

const DEFAULT_VOLUME = 30;

function readInitialVolume(): number {
  const stored = readLocalStorageJson<unknown>(StorageConstants.VOLUME);
  if (typeof stored === "number" && Number.isFinite(stored)) {
    return Math.max(0, Math.min(100, stored));
  }
  return DEFAULT_VOLUME;
}

function readInitialPlayerName(): string {
  return readLocalStorageString(StorageConstants.PLAYER_NAME) ?? "";
}

const initialTheme = getInitialThemeState();
const initialVolume = readInitialVolume();
audioService.setVolume(initialVolume);
applyThemeToDocument(
  initialTheme.preference,
  initialTheme.resolved,
  initialTheme.systemSupported,
);

export interface AppState {
  themePreference: ThemePreference;
  resolvedTheme: ResolvedTheme;
  systemTheme: ResolvedTheme;
  systemThemeSupported: boolean;
  volume: number;
  playerName: string;
  modalToShow: Modals | null;
  modalCustomMessage: string[];
  installStatus: InstallStatus;
  isInviteLinkCopied: boolean;

  setThemePreference: (preference: ThemePreference) => void;
  syncWithSystemTheme: () => void;
  setVolume: (volume: number) => void;
  setPlayerName: (playerName: string, persist?: boolean) => void;
  openModal: (modal: Modals, message?: string[]) => void;
  closeModal: () => void;
  setInstallStatus: (status: InstallStatus) => void;
  setIsInviteLinkCopied: (copied: boolean) => void;
  resetTransientAppState: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  themePreference: initialTheme.preference,
  resolvedTheme: initialTheme.resolved,
  systemTheme: getSystemTheme(),
  systemThemeSupported: initialTheme.systemSupported,
  volume: initialVolume,
  playerName: readInitialPlayerName(),
  modalToShow: null,
  modalCustomMessage: [],
  installStatus: InstallStatus.CHECKING,
  isInviteLinkCopied: false,

  setThemePreference: (preference) => {
    const systemSupported = canDetectSystemTheme();
    const effectivePreference =
      preference === "system" && !systemSupported ? "dark" : preference;
    const resolved = resolveTheme(effectivePreference, systemSupported);
    writeStoredThemePreference(effectivePreference);
    applyThemeToDocument(effectivePreference, resolved, systemSupported);
    set({
      themePreference: effectivePreference,
      resolvedTheme: resolved,
      systemTheme: getSystemTheme(),
      systemThemeSupported: systemSupported,
    });
  },

  syncWithSystemTheme: () => {
    const systemSupported = canDetectSystemTheme();
    const current = get().themePreference;
    const effectivePreference =
      current === "system" && !systemSupported ? "dark" : current;
    const resolved = resolveTheme(effectivePreference, systemSupported);
    applyThemeToDocument(effectivePreference, resolved, systemSupported);
    set({
      themePreference: effectivePreference,
      resolvedTheme: resolved,
      systemTheme: getSystemTheme(),
      systemThemeSupported: systemSupported,
    });
  },

  setVolume: (volume) => {
    const clamped = Math.max(0, Math.min(100, Math.round(volume)));
    audioService.setVolume(clamped);
    writeLocalStorageJson(StorageConstants.VOLUME, clamped);
    set({ volume: clamped });
  },

  setPlayerName: (playerName, persist = false) => {
    if (persist) {
      writeLocalStorageString(StorageConstants.PLAYER_NAME, playerName);
    }
    set({ playerName });
  },

  openModal: (modal, message = []) => {
    set({ modalToShow: modal, modalCustomMessage: message });
  },

  closeModal: () => {
    set({ modalToShow: null, modalCustomMessage: [] });
  },

  setInstallStatus: (installStatus) => {
    set({ installStatus });
  },

  setIsInviteLinkCopied: (isInviteLinkCopied) => {
    set({ isInviteLinkCopied });
  },

  resetTransientAppState: () => {
    set({
      playerName: readInitialPlayerName(),
      modalToShow: null,
      modalCustomMessage: [],
      isInviteLinkCopied: false,
    });
  },
}));

export function setupThemeListeners(): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleMediaChange = () => {
    useAppStore.getState().syncWithSystemTheme();
  };

  const handleStorageChange = (event: StorageEvent) => {
    if (event.key !== StorageConstants.THEME_PREFERENCE) {
      return;
    }
    const systemSupported = canDetectSystemTheme();
    let preference: ThemePreference;
    if (event.newValue === "light" || event.newValue === "dark") {
      preference = event.newValue;
    } else if (systemSupported) {
      preference = "system";
    } else {
      preference = "dark";
    }
    const resolved = resolveTheme(preference, systemSupported);
    applyThemeToDocument(preference, resolved, systemSupported);
    useAppStore.setState({
      themePreference: preference,
      resolvedTheme: resolved,
      systemTheme: getSystemTheme(),
      systemThemeSupported: systemSupported,
    });
  };

  let darkMq: MediaQueryList | null = null;
  let lightMq: MediaQueryList | null = null;
  if (typeof window.matchMedia === "function") {
    darkMq = window.matchMedia("(prefers-color-scheme: dark)");
    lightMq = window.matchMedia("(prefers-color-scheme: light)");
    darkMq.addEventListener("change", handleMediaChange);
    lightMq.addEventListener("change", handleMediaChange);
  }
  window.addEventListener("storage", handleStorageChange);

  return () => {
    darkMq?.removeEventListener("change", handleMediaChange);
    lightMq?.removeEventListener("change", handleMediaChange);
    window.removeEventListener("storage", handleStorageChange);
  };
}
