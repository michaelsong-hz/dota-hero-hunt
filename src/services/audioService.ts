import { type SoundEffects, soundEffectList } from "@/utils/SoundEffectList";
import { prependCDN } from "@/utils/utilities";

const MAX_GAIN = 0.5;
const UNLOCK_EVENTS: ReadonlyArray<keyof WindowEventMap> = [
  "touchstart",
  "touchend",
  "pointerdown",
  "pointerup",
  "click",
  "keydown",
];

type WebkitWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

class AudioService {
  private context: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private scratchBuffer: AudioBuffer | null = null;
  private rawBuffers = new Map<SoundEffects, Promise<ArrayBuffer | null>>();
  private bufferPromises = new Map<SoundEffects, Promise<AudioBuffer | null>>();
  private decodedBuffers = new Map<SoundEffects, AudioBuffer>();
  private activeSources = new Map<SoundEffects, AudioBufferSourceNode>();
  private volume = 30;
  private initialized = false;
  private silentUnlocked = false;
  private resumePromise: Promise<void> | null = null;
  private cleanupListeners: (() => void) | null = null;

  init(): void {
    if (typeof window === "undefined" || this.initialized) {
      return;
    }
    this.initialized = true;

    this.preloadRawAssets();
    if (this.volume > 0) {
      this.preloadDecodedBuffers();
    }

    const handleGesture = () => {
      this.unlock();
    };

    for (const eventName of UNLOCK_EVENTS) {
      window.addEventListener(eventName, handleGesture, {
        capture: true,
        passive: true,
      });
    }

    this.cleanupListeners = () => {
      for (const eventName of UNLOCK_EVENTS) {
        window.removeEventListener(eventName, handleGesture, true);
      }
    };
  }

  destroy(): void {
    this.cleanupListeners?.();
    this.cleanupListeners = null;
    this.initialized = false;
    this.silentUnlocked = false;
    this.resumePromise = null;
    this.activeSources.clear();
    this.decodedBuffers.clear();
    this.bufferPromises.clear();
    this.rawBuffers.clear();
    this.scratchBuffer = null;
    this.masterGain = null;
    const currentContext = this.context;
    this.context = null;
    void currentContext?.close?.()?.catch(() => {
      // Ignore close errors during teardown
    });
  }

  private applyMasterGain(context: AudioContext): void {
    if (!this.masterGain) {
      return;
    }
    const targetGain = (this.volume / 100) * MAX_GAIN;
    if (typeof this.masterGain.gain.setValueAtTime === "function") {
      this.masterGain.gain.setValueAtTime(targetGain, context.currentTime);
    } else {
      this.masterGain.gain.value = targetGain;
    }
  }

  setVolume(volume: number): void {
    const previousVolume = this.volume;
    this.volume = Math.max(0, Math.min(100, volume));

    if (this.context) {
      this.applyMasterGain(this.context);
    }

    if (this.initialized && previousVolume === 0 && this.volume > 0) {
      this.preloadDecodedBuffers();
    }
  }

  private ensureResuming(
    context: AudioContext,
    fromUserGesture = false,
  ): Promise<void> {
    if ((context.state as string) === "running") {
      return Promise.resolve();
    }
    if (!fromUserGesture && this.resumePromise) {
      return this.resumePromise;
    }

    const promise = context
      .resume()
      .catch(() => {
        // Ignore resume errors outside valid user gestures
      })
      .finally(() => {
        if (this.resumePromise === promise) {
          this.resumePromise = null;
        }
      });

    this.resumePromise = promise;
    return promise;
  }

  unlock(): void {
    if (this.volume <= 0) {
      return;
    }

    const context = this.getContext();
    if (!context) {
      return;
    }

    if (this.silentUnlocked && (context.state as string) === "running") {
      return;
    }

    if (!this.silentUnlocked) {
      try {
        const buffer = this.scratchBuffer ?? context.createBuffer(1, 1, 22050);
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.connect(context.destination);
        source.onended = () => {
          try {
            source.disconnect();
          } catch {
            // Ignore disconnect errors
          }
          this.silentUnlocked = true;
        };
        source.start(0);
      } catch {
        // Ignore unlock errors on restricted environments
      }
    }

    if ((context.state as string) !== "running") {
      void this.ensureResuming(context, true);
    }
  }

  private getContext(): AudioContext | null {
    if (typeof window === "undefined") {
      return null;
    }
    if (this.context) {
      return this.context;
    }
    const AudioCtx =
      window.AudioContext ?? (window as WebkitWindow).webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }
    try {
      this.context = new AudioCtx();
      this.scratchBuffer = this.context.createBuffer(1, 1, 22050);
      this.masterGain = this.context.createGain();
      this.applyMasterGain(this.context);
      this.masterGain.connect(this.context.destination);
      return this.context;
    } catch {
      return null;
    }
  }

  private preloadRawAssets(): void {
    for (const entry of soundEffectList) {
      void this.loadRawBuffer(entry.name);
    }
  }

  private preloadDecodedBuffers(): void {
    const context = this.getContext();
    if (!context) {
      return;
    }
    for (const entry of soundEffectList) {
      void this.loadBuffer(entry.name);
    }
  }

  private loadRawBuffer(
    soundEffect: SoundEffects,
  ): Promise<ArrayBuffer | null> {
    const existing = this.rawBuffers.get(soundEffect);
    if (existing) {
      return existing;
    }

    const entry = soundEffectList.find((item) => item.name === soundEffect);
    if (!entry || typeof fetch !== "function") {
      return Promise.resolve(null);
    }

    const promise = fetch(prependCDN(entry.url))
      .then((response) => {
        if (!response.ok) {
          this.rawBuffers.delete(soundEffect);
          return null;
        }
        return response.arrayBuffer();
      })
      .catch(() => {
        this.rawBuffers.delete(soundEffect);
        return null;
      });

    this.rawBuffers.set(soundEffect, promise);
    return promise;
  }

  private loadBuffer(soundEffect: SoundEffects): Promise<AudioBuffer | null> {
    const decoded = this.decodedBuffers.get(soundEffect);
    if (decoded) {
      return Promise.resolve(decoded);
    }

    const existing = this.bufferPromises.get(soundEffect);
    if (existing) {
      return existing;
    }

    const context = this.getContext();
    if (!context) {
      return Promise.resolve(null);
    }

    const promise = this.loadRawBuffer(soundEffect)
      .then((arrayBuffer) => {
        if (!arrayBuffer) {
          this.bufferPromises.delete(soundEffect);
          return null;
        }
        return context.decodeAudioData(arrayBuffer.slice(0));
      })
      .then((buffer) => {
        if (buffer) {
          this.decodedBuffers.set(soundEffect, buffer);
        } else {
          this.bufferPromises.delete(soundEffect);
        }
        return buffer;
      })
      .catch(() => {
        this.bufferPromises.delete(soundEffect);
        return null;
      });

    this.bufferPromises.set(soundEffect, promise);
    return promise;
  }

  private startBuffer(
    context: AudioContext,
    soundEffect: SoundEffects,
    buffer: AudioBuffer,
  ): void {
    const previousSource = this.activeSources.get(soundEffect);
    if (previousSource) {
      try {
        previousSource.stop();
      } catch {
        // Ignore if already stopped
      }
      this.activeSources.delete(soundEffect);
    }

    const source = context.createBufferSource();
    source.buffer = buffer;

    if (this.masterGain) {
      this.applyMasterGain(context);
      source.connect(this.masterGain);
    } else {
      source.connect(context.destination);
    }

    source.onended = () => {
      if (this.activeSources.get(soundEffect) === source) {
        this.activeSources.delete(soundEffect);
      }
    };

    this.activeSources.set(soundEffect, source);
    source.start(0);
  }

  private async playAsync(
    context: AudioContext,
    soundEffect: SoundEffects,
  ): Promise<void> {
    try {
      const [, buffer] = await Promise.all([
        this.ensureResuming(context),
        this.loadBuffer(soundEffect),
      ]);
      if (!buffer || this.volume <= 0) {
        return;
      }

      this.startBuffer(context, soundEffect, buffer);
    } catch {
      // Gracefully ignore playback errors (e.g., autoplay policies)
    }
  }

  play(soundEffect: SoundEffects): void | Promise<void> {
    // Only touch AudioContext when unmuted so mobile background music is never interrupted
    if (this.volume <= 0) {
      return;
    }

    const context = this.getContext();
    if (!context) {
      return;
    }

    const decoded = this.decodedBuffers.get(soundEffect);
    if (decoded) {
      // Synchronous fast-path avoids microtask/decode delay when already running
      if ((context.state as string) === "running") {
        try {
          this.startBuffer(context, soundEffect, decoded);
        } catch {
          // Ignore playback errors
        }
        return;
      }

      // Attach directly to the in-flight resume promise started by touchend/pointerup
      return this.ensureResuming(context).then(() => {
        if (this.volume <= 0) {
          return;
        }
        try {
          this.startBuffer(context, soundEffect, decoded);
        } catch {
          // Ignore playback errors
        }
      });
    }

    return this.playAsync(context, soundEffect);
  }
}

export const audioService = new AudioService();
