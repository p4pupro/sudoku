import { getSoundEnabled, setSoundEnabled } from './storage.js';

let ctx = null;

function getCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  return ctx;
}

function resume() {
  const c = getCtx();
  if (c && c.state === 'suspended') c.resume();
}

function beep(freq, duration, type = 'sine', gain = 0.12) {
  if (!getSoundEnabled()) return;
  const c = getCtx();
  if (!c) return;
  resume();
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, c.currentTime);
  g.gain.setValueAtTime(0, c.currentTime);
  g.gain.linearRampToValueAtTime(gain, c.currentTime + 0.02);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration / 1000);
  o.connect(g);
  g.connect(c.destination);
  o.start(c.currentTime);
  o.stop(c.currentTime + duration / 1000 + 0.05);
}

function sequence(notes, gapMs) {
  if (!getSoundEnabled()) return;
  const c = getCtx();
  if (!c) return;
  resume();
  notes.forEach((n, i) => {
    setTimeout(() => beep(n.freq, n.dur, n.type || 'sine', n.gain ?? 0.1), i * gapMs);
  });
}

export const sounds = {
  tap() {
    beep(200, 50, 'sine', 0.08);
  },
  place() {
    beep(300, 45, 'triangle', 0.1);
    setTimeout(() => beep(500, 55, 'triangle', 0.08), 40);
  },
  error() {
    beep(200, 120, 'sawtooth', 0.06);
    setTimeout(() => beep(100, 100, 'sawtooth', 0.05), 80);
  },
  hint() {
    beep(500, 80, 'sine', 0.09);
    setTimeout(() => beep(700, 70, 'sine', 0.07), 60);
  },
  complete() {
    sequence(
      [
        { freq: 261.63, dur: 90 },
        { freq: 329.63, dur: 90 },
        { freq: 392.0, dur: 90 },
        { freq: 523.25, dur: 140 },
      ],
      95
    );
  },
  star() {
    beep(800, 60, 'sine', 0.12);
    setTimeout(() => beep(1200, 80, 'sine', 0.08), 50);
  },
};

export function toggleSound() {
  const next = !getSoundEnabled();
  setSoundEnabled(next);
  return next;
}

export function isSoundOn() {
  return getSoundEnabled();
}

export function unlockAudio() {
  resume();
}
