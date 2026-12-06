const MIN_EAR_FREQUENCY = 165;
const MAX_EAR_FREQUENCY = 920;
const EAR_TONE_THROTTLE_MS = 70;
const EAR_TONE_DURATION_S = 0.2;
const HEARTBEAT_THROTTLE_MS = 50;

let sharedAudioContext: AudioContext | null = null;
let lastEarToneTimestamp = -Infinity;
let lastHeartbeatTimestamp = -Infinity;

type AudioContextConstructor = new () => AudioContext;

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function nowMs(): number {
  if (typeof performance !== "undefined" && typeof performance.now === "function") {
    return performance.now();
  }
  return Date.now();
}

function resolveAudioContextConstructor(): AudioContextConstructor | null {
  const scope = typeof window !== "undefined" ? window : globalThis;
  const candidate = scope as {
    AudioContext?: AudioContextConstructor;
    webkitAudioContext?: AudioContextConstructor;
  };
  return candidate.AudioContext ?? candidate.webkitAudioContext ?? null;
}

function getAudioContext(): AudioContext | null {
  if (sharedAudioContext && sharedAudioContext.state !== "closed") {
    if (sharedAudioContext.state === "suspended") {
      void sharedAudioContext.resume().catch(() => {});
    }
    return sharedAudioContext;
  }

  const AudioCtx = resolveAudioContextConstructor();
  if (!AudioCtx) return null;

  try {
    const context = new AudioCtx();
    if (context.state === "suspended") {
      void context.resume().catch(() => {});
    }
    sharedAudioContext = context;
    return context;
  } catch {
    return null;
  }
}

/**
 * Maps pitch percentage `[0..100]` to a clearly distinguishable audio frequency
 * along a smooth exponential curve from a low drum tone (165 Hz) to a high whistle (920 Hz).
 */
export function pitchToFrequency(pitchPercent: number): number {
  const clamped = clamp(pitchPercent, 0, 100);
  return MIN_EAR_FREQUENCY * Math.pow(MAX_EAR_FREQUENCY / MIN_EAR_FREQUENCY, clamped / 100);
}

/**
 * Plays a gentle ~0.2s sine tone with subtle second-harmonic warmth for the ear experiment.
 * Throttled to 70 ms so dragging the pitch or loudness slider never stacks harsh tones.
 */
export function playEarTone(pitchPercent: number, loudnessPercent: number): boolean {
  const context = getAudioContext();
  if (!context) return false;

  const timestamp = nowMs();
  if (timestamp - lastEarToneTimestamp < EAR_TONE_THROTTLE_MS) {
    return false;
  }
  lastEarToneTimestamp = timestamp;

  try {
    const frequency = pitchToFrequency(pitchPercent);
    const loudness = clamp(loudnessPercent, 0, 100) / 100;
    const peakGain = 0.015 + loudness * 0.165;
    const startTime = context.currentTime;
    const endTime = startTime + EAR_TONE_DURATION_S;

    const masterGain = context.createGain();
    masterGain.gain.setValueAtTime(0.0001, startTime);
    masterGain.gain.linearRampToValueAtTime(peakGain, startTime + 0.02);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, endTime);
    masterGain.connect(context.destination);

    const fundamental = context.createOscillator();
    fundamental.type = "sine";
    fundamental.frequency.setValueAtTime(frequency, startTime);
    fundamental.connect(masterGain);

    const overtoneGain = context.createGain();
    overtoneGain.gain.setValueAtTime(0.18, startTime);
    overtoneGain.connect(masterGain);

    const overtone = context.createOscillator();
    overtone.type = "sine";
    overtone.frequency.setValueAtTime(frequency * 2, startTime);
    overtone.connect(overtoneGain);

    fundamental.onended = () => {
      fundamental.disconnect();
      overtone.disconnect();
      overtoneGain.disconnect();
      masterGain.disconnect();
    };

    fundamental.start(startTime);
    overtone.start(startTime);
    fundamental.stop(endTime + 0.02);
    overtone.stop(endTime + 0.02);
    return true;
  } catch {
    return false;
  }
}

function schedulePulse(
  context: AudioContext,
  startTime: number,
  frequency: number,
  peakGain: number,
  duration: number,
) {
  const gain = context.createGain();
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  gain.connect(context.destination);

  const osc = context.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(frequency, startTime);
  osc.connect(gain);

  osc.onended = () => {
    osc.disconnect();
    gain.disconnect();
  };

  osc.start(startTime);
  osc.stop(startTime + duration + 0.015);
}

/**
 * Plays a gentle two-beat low-frequency heartbeat ("lub-dub", ~58 Hz and ~72 Hz
 * separated by ~120 ms) for the heartbeat lab. Returns false safely without AudioContext.
 */
export function playHeartbeatPulse(bpm = 72): boolean {
  const context = getAudioContext();
  if (!context) return false;

  const timestamp = nowMs();
  if (timestamp - lastHeartbeatTimestamp < HEARTBEAT_THROTTLE_MS) {
    return false;
  }
  lastHeartbeatTimestamp = timestamp;

  try {
    const safeBpm = clamp(bpm, 30, 220);
    const beatGap = clamp(0.12 * (72 / safeBpm), 0.085, 0.15);
    const t0 = context.currentTime;

    schedulePulse(context, t0, 58, 0.22, 0.095);
    schedulePulse(context, t0 + beatGap, 72, 0.16, 0.085);
    return true;
  } catch {
    return false;
  }
}
