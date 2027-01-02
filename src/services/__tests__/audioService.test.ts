import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { audioService } from "@/services/audioService";
import { SoundEffects, soundEffectList } from "@/utils/SoundEffectList";

interface MockSource {
  buffer: AudioBuffer | null;
  connect: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
  onended: (() => void) | null;
}

function installMockAudioContext(
  initialState: string = "suspended",
  customResume?: (instance: { state: string }) => Promise<void>,
) {
  const sources: MockSource[] = [];
  const gainNode = {
    gain: { value: 0, setValueAtTime: vi.fn() },
    connect: vi.fn(),
  };
  const mockBuffer = { duration: 0.5 } as AudioBuffer;
  const instance = {
    state: initialState,
    currentTime: 0,
    destination: {},
    resume: vi.fn(async () => {
      if (customResume) {
        await customResume(instance);
        return;
      }
      instance.state = "running";
    }),
    close: vi.fn(async () => {
      instance.state = "closed";
    }),
    createGain: vi.fn(() => gainNode),
    createBuffer: vi.fn(() => ({ duration: 0 }) as AudioBuffer),
    createBufferSource: vi.fn(() => {
      const source: MockSource = {
        buffer: null,
        connect: vi.fn(),
        disconnect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
        onended: null,
      };
      sources.push(source);
      return source;
    }),
    decodeAudioData: vi.fn(async () => mockBuffer),
  };

  // biome-ignore lint/complexity/useArrowFunction: Vitest 5 requires a constructable function for new AudioContext()
  const AudioContextMock = vi.fn(function () {
    return instance;
  });
  vi.stubGlobal("AudioContext", AudioContextMock);

  return { AudioContextMock, instance, gainNode, sources, mockBuffer };
}

describe("audioService", () => {
  const fetchMock = vi.fn(async () => ({
    ok: true,
    arrayBuffer: async () => new ArrayBuffer(16),
  }));

  beforeEach(() => {
    audioService.destroy();
    audioService.setVolume(30);
    fetchMock.mockClear();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    audioService.destroy();
    vi.unstubAllGlobals();
  });

  it("pre-fetches and decodes all sound effects on init when unmuted", async () => {
    const { AudioContextMock, instance } = installMockAudioContext("suspended");

    audioService.init();
    await vi.waitFor(() => {
      expect(instance.decodeAudioData).toHaveBeenCalledTimes(
        soundEffectList.length,
      );
    });

    expect(AudioContextMock).toHaveBeenCalledWith();
    expect(fetchMock).toHaveBeenCalledTimes(soundEffectList.length);
    expect(instance.resume).not.toHaveBeenCalled();
  });

  it("skips AudioContext creation when muted and decodes when volume rises above 0", async () => {
    const { AudioContextMock, instance } = installMockAudioContext("suspended");
    audioService.setVolume(0);

    audioService.init();
    await Promise.resolve();
    expect(AudioContextMock).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(soundEffectList.length);

    audioService.setVolume(50);
    await vi.waitFor(() => {
      expect(instance.decodeAudioData).toHaveBeenCalledTimes(
        soundEffectList.length,
      );
    });
    expect(AudioContextMock).toHaveBeenCalledTimes(1);
  });

  it("keeps unlocking on touchend/pointerup/click until scratch buffer onended confirms unlock", async () => {
    const { instance, sources } = installMockAudioContext(
      "suspended",
      async () => {
        // Simulate rejected/non-activating touchstart leaving context suspended
      },
    );

    audioService.init();
    window.dispatchEvent(new Event("touchstart"));
    expect(sources).toHaveLength(1);
    expect(instance.resume).toHaveBeenCalledTimes(1);

    // Since onended never fired, touchend retries unlock
    window.dispatchEvent(new Event("touchend"));
    expect(sources).toHaveLength(2);
    expect(instance.resume).toHaveBeenCalledTimes(2);

    // Simulate CoreAudio actually playing the scratch buffer and becoming running
    sources[1].onended?.();
    instance.state = "running";
    expect(sources[1].disconnect).toHaveBeenCalledTimes(1);

    // Once unlocked and running, subsequent clicks skip unlock overhead
    window.dispatchEvent(new Event("click"));
    expect(sources).toHaveLength(2);
    expect(instance.resume).toHaveBeenCalledTimes(2);

    // Simulate iOS WebKit switching context to "interrupted"
    instance.state = "interrupted";
    window.dispatchEvent(new Event("pointerup"));
    expect(instance.resume).toHaveBeenCalledTimes(3);
  });

  it("deduplicates in-flight resume promises across touchend and play", async () => {
    let resolveResume!: () => void;
    const { instance, sources, mockBuffer } = installMockAudioContext(
      "suspended",
      (inst) =>
        new Promise<void>((resolve) => {
          resolveResume = () => {
            inst.state = "running";
            resolve();
          };
        }),
    );

    audioService.init();
    await vi.waitFor(() => {
      expect(instance.decodeAudioData).toHaveBeenCalledTimes(
        soundEffectList.length,
      );
    });

    window.dispatchEvent(new Event("touchend"));
    expect(instance.resume).toHaveBeenCalledTimes(1);

    const playPromise = audioService.play(SoundEffects.PartyHorn);
    expect(instance.resume).toHaveBeenCalledTimes(1);

    resolveResume();
    await playPromise;

    const lastSource = sources[sources.length - 1];
    expect(lastSource.buffer).toBe(mockBuffer);
    expect(lastSource.start).toHaveBeenCalledWith(0);
  });

  it("plays pre-decoded sounds synchronously when AudioContext is running", async () => {
    const { instance, sources, mockBuffer } =
      installMockAudioContext("running");

    audioService.init();
    await vi.waitFor(() => {
      expect(instance.decodeAudioData).toHaveBeenCalledTimes(
        soundEffectList.length,
      );
    });

    const result = audioService.play(SoundEffects.PartyHorn);
    expect(result).toBeUndefined();
    expect(sources).toHaveLength(1);
    expect(sources[0].buffer).toBe(mockBuffer);
    expect(sources[0].start).toHaveBeenCalledWith(0);
  });

  it("closes AudioContext on destroy", () => {
    const { instance } = installMockAudioContext("running");
    audioService.init();
    audioService.destroy();
    expect(instance.close).toHaveBeenCalledTimes(1);
  });

  it("retries fetching a sound effect after a non-2xx HTTP response", async () => {
    const { instance, sources } = installMockAudioContext("running");
    const retryFetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        arrayBuffer: async () => new ArrayBuffer(0),
      })
      .mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(16),
      });
    vi.stubGlobal("fetch", retryFetch);

    await audioService.play(SoundEffects.PartyHorn);
    expect(sources).toHaveLength(0);
    expect(retryFetch).toHaveBeenCalledTimes(1);

    await audioService.play(SoundEffects.PartyHorn);
    expect(retryFetch).toHaveBeenCalledTimes(2);
    expect(instance.decodeAudioData).toHaveBeenCalledTimes(1);
    expect(sources).toHaveLength(1);
  });
});
