// Progress is saved in this browser only (localStorage).
const KEY = 'fractionPets.save.v1';

export function defaultState() {
  return {
    version: 1,
    player: '',
    paws: 0,
    pets: [],
    activePetId: null,
    rescued: 0,
    skills: {},
    sessions: [],
    bonusBest: 0,
    settings: { narration: false, sound: true, unlockAll: false },
    createdAt: Date.now(),
  };
}

let memoryCopy = null;

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...defaultState(), ...JSON.parse(raw) };
  } catch (e) { /* storage blocked: fall back to memory */ }
  return memoryCopy || defaultState();
}

export function save(state) {
  memoryCopy = state;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
}

export function reset() {
  memoryCopy = null;
  try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
}

export function skillStat(state, id) {
  if (!state.skills[id]) state.skills[id] = { attempts: 0, correct: 0, history: [], mistakes: {}, best: 0, lastPracticed: null, stars: 0 };
  return state.skills[id];
}

// Stars from recent accuracy and volume
export function starsFor(stat) {
  if (!stat || stat.attempts < 5) return 0;
  const recent = stat.history.slice(-15);
  const acc = recent.filter(Boolean).length / recent.length;
  if (acc >= 0.9 && stat.attempts >= 20) return 3;
  if (acc >= 0.75 && stat.attempts >= 10) return 2;
  if (acc >= 0.5) return 1;
  return 0;
}

export function accuracy(stat, last = 15) {
  if (!stat || !stat.history.length) return null;
  const r = stat.history.slice(-last);
  return r.filter(Boolean).length / r.length;
}
