import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ClientTypeConstants } from "@/models/MessageClientTypes";
import { HostTypeConstants } from "@/models/MessageHostTypes";
import { PeerJSErrorTypes } from "@/models/PeerErrors";
import { useAppStore } from "@/stores/useAppStore";
import { useGameStore } from "@/stores/useGameStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { getAppVersion } from "@/utils/utilities";

type Listener = (...args: unknown[]) => void;

class MockEventEmitter {
  private listeners = new Map<string, Listener[]>();

  on(event: string, listener: Listener): void {
    const existing = this.listeners.get(event) ?? [];
    existing.push(listener);
    this.listeners.set(event, existing);
  }

  emit(event: string, ...args: unknown[]): void {
    for (const listener of this.listeners.get(event) ?? []) {
      listener(...args);
    }
  }
}

class MockConnection extends MockEventEmitter {
  open = true;
  label = "conn-1";
  metadata: Record<string, unknown>;
  send = vi.fn();
  close = vi.fn();

  constructor(metadata: Record<string, unknown> = {}) {
    super();
    this.metadata = metadata;
  }
}

const mockPeers: MockPeer[] = [];

class MockPeer extends MockEventEmitter {
  disconnected = false;
  destroyed = false;
  lastConnection: MockConnection | null = null;

  constructor() {
    super();
    mockPeers.push(this);
  }

  connect(_hostId: string, options: { metadata?: Record<string, unknown> }) {
    this.lastConnection = new MockConnection(options.metadata);
    return this.lastConnection;
  }

  disconnect(): void {
    this.disconnected = true;
  }

  destroy(): void {
    this.destroyed = true;
  }
}

vi.mock("peerjs", () => ({
  default: MockPeer,
}));

const { cleanupAllPeers, startClientPeer, startHostPeer } = await import(
  "@/services/peerService"
);

describe("peerService security and error handling", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockPeers.length = 0;
    useAppStore.getState().setPlayerName("HostPlayer", false);
    useGameStore.getState().updatePlayersList({
      HostPlayer: { score: 0, isDisabled: false },
    });
    useSessionStore.getState().resetSessionState();
  });

  afterEach(() => {
    cleanupAllPeers();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("ignores data from rejected connections and closes them after a delay", () => {
    const onClientAction = vi.fn();
    startHostPeer({
      onHostOpen: vi.fn(),
      onClientAction,
      onHostForceDisconnect: vi.fn(),
    });

    const hostPeer = mockPeers[0];
    const spoofedConn = new MockConnection({
      playerName: "HostPlayer",
      version: getAppVersion(),
    });

    hostPeer.emit("connection", spoofedConn);
    spoofedConn.emit("open");

    expect(spoofedConn.send).toHaveBeenCalledWith(
      expect.objectContaining({
        type: HostTypeConstants.PLAYER_NAME_TAKEN,
      }),
    );

    spoofedConn.emit("data", {
      type: ClientTypeConstants.PLAYER_ACTION,
      selected: 0,
    });
    expect(onClientAction).not.toHaveBeenCalled();

    expect(spoofedConn.close).not.toHaveBeenCalled();
    vi.advanceTimersByTime(500);
    expect(spoofedConn.close).toHaveBeenCalledTimes(1);
  });

  it("only classifies negotiation errors as LOST_CONN_TO_HOST after CONNECTION_ACCEPTED", () => {
    window.history.replaceState({}, "", "/play/host-abc/");
    const onClientForceDisconnect = vi.fn();

    startClientPeer({
      onHostMessage: vi.fn(),
      onClientForceDisconnect,
    });

    const clientPeer = mockPeers[0];
    clientPeer.emit("open");
    const conn = clientPeer.lastConnection;
    expect(conn).not.toBeNull();

    // Before CONNECTION_ACCEPTED (remoteHostID is null)
    conn?.emit("error", {
      type: undefined,
      message: "Negotiation of connection to host-abc failed.",
    });
    expect(onClientForceDisconnect).toHaveBeenLastCalledWith(undefined);

    // After CONNECTION_ACCEPTED (remoteHostID is set)
    useSessionStore.getState().setRemoteHostID("host-abc");
    conn?.emit("error", {
      type: undefined,
      message: "Negotiation of connection to host-abc failed.",
    });
    expect(onClientForceDisconnect).toHaveBeenLastCalledWith(
      PeerJSErrorTypes.LOST_CONN_TO_HOST,
    );
  });
});
