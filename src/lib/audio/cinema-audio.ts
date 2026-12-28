/**
 * Cinema Audio Synthesizer via Web Audio API
 * Generates crystal-clear luxury cinema chime bells, velvet curtain movement swooshes,
 * and warm auditorium room tone without any external MP3 file dependencies.
 */

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!audioCtx) {
      const AudioCtxClass =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtxClass) {
        audioCtx = new AudioCtxClass();
      }
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

/**
 * Plays a warm, prestigious 3-tone brass/orchestra cinema chime bell
 * before the curtain reveal (F4, A4, C5 harmonic chord).
 */
export function playCinemaChimeBell(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(0.22, now + 0.04);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);
    masterGain.connect(ctx.destination);

    // Chime notes: F4 (349.23 Hz), A4 (440.00 Hz), C5 (523.25 Hz), E5 (659.25 Hz)
    const frequencies = [349.23, 440.0, 523.25, 659.25];
    const detunes = [-4, 0, 3, 5];

    frequencies.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();

      osc.type = idx % 2 === 0 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime(detunes[idx] || 0, now);

      const noteVolume = 0.28 / (idx + 1);
      noteGain.gain.setValueAtTime(noteVolume, now);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2 + idx * 0.2);

      osc.connect(noteGain);
      noteGain.connect(masterGain);

      osc.start(now + idx * 0.08);
      osc.stop(now + 3.0);
    });
  } catch {
    // Audio synthesis handled gracefully
  }
}

/**
 * Plays a realistic velvet curtain parting / closing whoosh
 * (gentle filtered pink-noise sweep + deep sub-bass fabric resonance).
 */
export function playCurtainMovementWhoosh(isOpen: boolean = true): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const duration = isOpen ? 1.6 : 1.1;

    // Filtered noise for fabric rustle
    const bufferSize = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 3.5;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(isOpen ? 180 : 360, now);
    filter.frequency.exponentialRampToValueAtTime(isOpen ? 520 : 160, now + duration);
    filter.Q.setValueAtTime(1.8, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.linearRampToValueAtTime(0.12, now + 0.2);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);

    noise.start(now);
    noise.stop(now + duration);

    // Deep sub-bass resonance of theatre stage
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = "sine";
    subOsc.frequency.setValueAtTime(58, now);
    subOsc.frequency.exponentialRampToValueAtTime(40, now + duration);

    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.08, now + 0.15);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    subOsc.connect(subGain);
    subGain.connect(ctx.destination);

    subOsc.start(now);
    subOsc.stop(now + duration);
  } catch {
    // Audio synthesis handled gracefully
  }
}
