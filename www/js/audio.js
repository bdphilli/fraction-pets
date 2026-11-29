// Sound effects (Web Audio) and optional read-aloud narration (Web Speech).
let ctx = null;
const settings = { sound: true, narration: false };

export function configure(s) { Object.assign(settings, s); if (!settings.narration) stopSpeaking(); }

function ac() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type = 'sine', vol = 0.18) {
  const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = freq;
  const t = a.currentTime + start;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + dur + 0.05);
}

const SFX = {
  tap: () => tone(660, 0, 0.08, 'triangle', 0.08),
  correct: () => { tone(660, 0, 0.15, 'triangle'); tone(880, 0.1, 0.15, 'triangle'); tone(1320, 0.2, 0.25, 'triangle'); },
  wrong: () => { tone(300, 0, 0.18, 'sine', 0.12); tone(240, 0.15, 0.25, 'sine', 0.12); },
  levelup: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.1, 0.3, 'triangle')),
  coin: () => { tone(988, 0, 0.08, 'square', 0.06); tone(1319, 0.07, 0.2, 'square', 0.06); },
  woof: () => { tone(220, 0, 0.12, 'sawtooth', 0.08); tone(180, 0.08, 0.15, 'sawtooth', 0.06); },
  meow: () => { const a = ac(); if (!a) return; const o = a.createOscillator(), g = a.createGain(); const t = a.currentTime; o.type = 'triangle'; o.frequency.setValueAtTime(600, t); o.frequency.linearRampToValueAtTime(900, t + 0.15); o.frequency.linearRampToValueAtTime(500, t + 0.4); g.gain.setValueAtTime(0.0, t); g.gain.linearRampToValueAtTime(0.12, t + 0.05); g.gain.exponentialRampToValueAtTime(0.001, t + 0.45); o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.5); },
};

export function sfx(name) {
  if (!settings.sound) return;
  try { SFX[name] && SFX[name](); } catch (e) { /* ignore */ }
}

export function speak(text, force = false) {
  if ((!settings.narration && !force) || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/<[^>]+>/g, ' '));
    u.rate = 0.95; u.pitch = 1.15;
    window.speechSynthesis.speak(u);
  } catch (e) { /* ignore */ }
}

export function stopSpeaking() {
  try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
}

export const canSpeak = () => 'speechSynthesis' in window;
