// Small, exact fraction helpers. Fractions are plain objects { n, d } with d > 0.

export function gcd(a, b) {
  a = Math.abs(a); b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
}

export function lcm(a, b) {
  return Math.abs(a * b) / gcd(a, b);
}

export function frac(n, d = 1) {
  if (d < 0) { n = -n; d = -d; }
  return { n, d };
}

export function simplify(f) {
  const g = gcd(f.n, f.d);
  return frac(f.n / g, f.d / g);
}

export function isSimplest(f) {
  return gcd(f.n, f.d) === 1;
}

export function equal(a, b) {
  return a.n * b.d === b.n * a.d;
}

export function add(a, b) { return simplify(frac(a.n * b.d + b.n * a.d, a.d * b.d)); }
export function sub(a, b) { return simplify(frac(a.n * b.d - b.n * a.d, a.d * b.d)); }
export function mul(a, b) { return simplify(frac(a.n * b.n, a.d * b.d)); }
export function div(a, b) { return simplify(frac(a.n * b.d, a.d * b.n)); }

export function compare(a, b) {
  const x = a.n * b.d, y = b.n * a.d;
  return x === y ? 0 : x < y ? -1 : 1;
}

// Mixed number helpers: { w, n, d }
export function toMixed(f) {
  const s = simplify(f);
  const w = Math.floor(s.n / s.d);
  return { w, n: s.n - w * s.d, d: s.d };
}

export function fromMixed(w, n, d) {
  return frac(w * d + n, d);
}

export function factors(x) {
  const out = [];
  for (let i = 1; i <= x; i++) if (x % i === 0) out.push(i);
  return out;
}

export function multiples(x, count = 8) {
  return Array.from({ length: count }, (_, i) => x * (i + 1));
}

// Random helpers
export function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Text helpers (for speech and plain text)
export function fracText(f) {
  return `${f.n}/${f.d}`;
}

export function mixedText(f) {
  const m = toMixed(f);
  if (m.n === 0) return `${m.w}`;
  if (m.w === 0) return `${m.n}/${m.d}`;
  return `${m.w} ${m.n}/${m.d}`;
}

// HTML for a stacked fraction. Pass { n, d } or a whole number.
export function fh(f, cls = '') {
  if (typeof f === 'number') return `<span class="whole ${cls}">${f}</span>`;
  return `<span class="fr ${cls}"><span class="fr-n">${f.n}</span><span class="fr-d">${f.d}</span></span>`;
}

// HTML for a mixed number (simplified). Shows whole numbers plainly.
export function mh(f, cls = '') {
  const m = toMixed(f);
  if (m.n === 0) return `<span class="whole ${cls}">${m.w}</span>`;
  if (m.w === 0) return fh({ n: m.n, d: m.d }, cls);
  return `<span class="mixed ${cls}"><span class="whole">${m.w}</span>${fh({ n: m.n, d: m.d })}</span>`;
}

// Speakable text for fractions, e.g. "3 fourths"
const ORD = { 2: 'half', 3: 'third', 4: 'fourth', 5: 'fifth', 6: 'sixth', 7: 'seventh', 8: 'eighth', 9: 'ninth', 10: 'tenth', 11: 'eleventh', 12: 'twelfth' };
export function sayFrac(f) {
  const word = ORD[f.d];
  if (!word) return `${f.n} over ${f.d}`;
  if (f.d === 2) return f.n === 1 ? 'one half' : `${f.n} halves`;
  return `${f.n} ${word}${f.n === 1 ? '' : 's'}`;
}
