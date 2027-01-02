import { setTag } from "@sentry/react";
import { create } from "zustand";

export interface SessionState {
  hostID: string | null;
  isGeneratingLink: boolean;
  remoteHostID: string | null;
  isJoiningGame: boolean;
  isNameTaken: boolean;

  setHostID: (hostID: string | null) => void;
  setIsGeneratingLink: (isGeneratingLink: boolean) => void;
  setRemoteHostID: (remoteHostID: string | null) => void;
  setIsJoiningGame: (isJoiningGame: boolean) => void;
  setIsNameTaken: (isNameTaken: boolean) => void;
  resetSessionState: () => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  hostID: null,
  isGeneratingLink: false,
  remoteHostID: null,
  isJoiningGame: false,
  isNameTaken: false,

  setHostID: (hostID) => set({ hostID, isGeneratingLink: false }),
  setIsGeneratingLink: (isGeneratingLink) => set({ isGeneratingLink }),
  setRemoteHostID: (remoteHostID) => set({ remoteHostID }),
  setIsJoiningGame: (isJoiningGame) => set({ isJoiningGame }),
  setIsNameTaken: (isNameTaken) => set({ isNameTaken }),
  resetSessionState: () =>
    set({
      hostID: null,
      isGeneratingLink: false,
      remoteHostID: null,
      isJoiningGame: false,
      isNameTaken: false,
    }),
}));

let prevIsHosting: boolean | null = null;
let prevIsClient: boolean | null = null;

useSessionStore.subscribe((state) => {
  const isHosting = state.hostID !== null;
  const isClient = state.remoteHostID !== null;

  if (isHosting !== prevIsHosting) {
    prevIsHosting = isHosting;
    setTag("isHosting", isHosting);
  }
  if (isClient !== prevIsClient) {
    prevIsClient = isClient;
    setTag("isClient", isClient);
  }
});

export function isSinglePlayerMode(hostID: string | null): boolean {
  const isClientRoute =
    (window.location.pathname.match(/\//g) || []).length === 2;
  return hostID === null && !isClientRoute;
}
