// WORDROP sounds: tiny WebAudio bleeps, synthesized at runtime, no files.
// The context is created lazily on the first user gesture (browsers block
// audio before one), and M toggles mute.

export function createSound() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx === null) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      ctx = new AudioContext();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  /** One oscillator note: frequency, seconds, wave shape, volume. */
  function tone(freq, seconds, type, volume, when = 0) {
    if (muted) return;
    const audio = ensure();
    if (audio === null) return;
    const start = audio.currentTime + when;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    /** Called on any click/key so the context exists before play. */
    unlock() {
      ensure();
    },
    click() {
      tone(660, 0.07, 'triangle', 0.12);
    },
    /** A correct catch: a bright note that climbs with the streak. */
    good(streak) {
      const base = 520 + Math.min(streak, 5) * 60;
      tone(base, 0.12, 'sine', 0.18);
      tone(base * 1.5, 0.1, 'sine', 0.1, 0.05);
    },
    /** A wrong catch: a low dull buzz. */
    bad() {
      tone(140, 0.25, 'sawtooth', 0.14);
      tone(105, 0.3, 'sawtooth', 0.1, 0.05);
    },
    /** A finished word: a short rising fanfare. */
    word() {
      [523, 659, 784, 1047].forEach((freq, i) => tone(freq, 0.16, 'triangle', 0.16, i * 0.09));
    },
    gameOver() {
      [392, 330, 262, 196].forEach((freq, i) => tone(freq, 0.22, 'triangle', 0.14, i * 0.14));
    },
  };
}
