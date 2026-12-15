'use strict';
/* The Old Study — tiny WebAudio synth. No audio files, everything is
   oscillators and filtered noise, mutable with M. */

const Sound = (() => {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    const now = ac.currentTime;
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    amp.gain.setValueAtTime(gain || 0.12, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(amp).connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  return {
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    found(combo) {
      const base = 620 + Math.min(combo, 6) * 60;
      tone(base, 0.16, 'sine', 0.14);
      setTimeout(() => tone(base * 1.5, 0.22, 'sine', 0.12), 70);
    },
    wrong() { tone(160, 0.22, 'triangle', 0.14, 110); },
    hint() { tone(880, 0.3, 'sine', 0.08, 1320); },
    tick() { tone(1200, 0.05, 'square', 0.03); },
    page() { tone(440, 0.12, 'triangle', 0.07, 660); },
    win() {
      [523, 659, 784, 1046].forEach((f, i) =>
        setTimeout(() => tone(f, 0.34, 'sine', 0.13), i * 120));
    },
    lose() {
      [392, 330, 262].forEach((f, i) =>
        setTimeout(() => tone(f, 0.36, 'triangle', 0.12), i * 160));
    },
  };
})();
