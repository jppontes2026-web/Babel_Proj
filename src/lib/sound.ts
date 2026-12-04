/**
 * Plays a short, warm theatrical victory fanfare via the browser Web Audio API.
 * Safe no-op during SSR or when audio playback is blocked.
 */
export function playVictorySound(): void {
  if (typeof window === "undefined") return;

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      void ctx.resume();
    }

    const now = ctx.currentTime;
    const notes: Array<{ freq: number; start: number; duration: number; gain: number }> = [
      { freq: 523.25, start: 0.0, duration: 0.16, gain: 0.14 }, // C5
      { freq: 659.25, start: 0.13, duration: 0.16, gain: 0.14 }, // E5
      { freq: 783.99, start: 0.26, duration: 0.18, gain: 0.15 }, // G5
      { freq: 1046.5, start: 0.41, duration: 0.58, gain: 0.18 }, // C6
    ];

    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(note.freq, now + note.start);

      gainNode.gain.setValueAtTime(0.0001, now + note.start);
      gainNode.gain.exponentialRampToValueAtTime(note.gain, now + note.start + 0.025);
      gainNode.gain.exponentialRampToValueAtTime(
        0.0001,
        now + note.start + note.duration,
      );

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(now + note.start);
      osc.stop(now + note.start + note.duration + 0.03);
    }

    // Warm harmonic chord shimmer on final note
    const fifthOsc = ctx.createOscillator();
    const fifthGain = ctx.createGain();
    fifthOsc.type = "sine";
    fifthOsc.frequency.setValueAtTime(783.99, now + 0.41);
    fifthGain.gain.setValueAtTime(0.0001, now + 0.41);
    fifthGain.gain.exponentialRampToValueAtTime(0.09, now + 0.44);
    fifthGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.99);
    fifthOsc.connect(fifthGain);
    fifthGain.connect(ctx.destination);
    fifthOsc.start(now + 0.41);
    fifthOsc.stop(now + 1.02);

    setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 1500);
  } catch {
    // ignore Web Audio errors
  }
}
