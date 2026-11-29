// Skills, their mini-lessons, and question generators.
import {
  gcd, lcm, frac, simplify, isSimplest, equal, add, sub, mul, div, compare,
  toMixed, fromMixed, factors, multiples, rand, pick, shuffle, fh, mh, fracText, mixedText, sayFrac,
} from './fractions.js';
import { pieSVG, barSVG, multiPieSVG } from './visuals.js';

// ---------- answer checking helpers ----------

// ans: { w, n, d } from the fraction pad (any may be NaN/empty)
function ansToFrac(ans) {
  const w = Number.isFinite(ans.w) ? ans.w : 0;
  if (!Number.isFinite(ans.d) || ans.d === 0) {
    if (Number.isFinite(ans.n) && !Number.isFinite(ans.d)) return null;
    if (!Number.isFinite(ans.n) && Number.isFinite(ans.w)) return frac(w, 1);
    return null;
  }
  const n = Number.isFinite(ans.n) ? ans.n : 0;
  return fromMixed(w, n, ans.d);
}

// Generic check for a fraction answer. Equivalent answers are accepted, with a tip to simplify.
function fractionCheck(correct, { requireSimplest = false, mistakes = [], mixedTip = true } = {}) {
  return (ans) => {
    const f = ansToFrac(ans);
    if (!f) return { ok: false, note: 'Fill in the top and bottom numbers.', incomplete: true };
    if (equal(f, correct)) {
      const simple = isSimplest(frac(Number.isFinite(ans.n) ? ans.n : f.n, Number.isFinite(ans.d) ? ans.d : f.d));
      const isProper = !Number.isFinite(ans.w) && f.n > f.d;
      if (requireSimplest && !simple) {
        return { ok: false, note: `So close! That equals the answer, but it can be simplified to ${mh(correct)}.`, mistake: 'Did not fully simplify' };
      }
      let note = '';
      if (!simple) note = `Correct! Tip: it simplifies to ${mh(correct)}.`;
      else if (mixedTip && isProper && correct.d !== 1) note = `Correct! You can also write it as ${mh(correct)}.`;
      return { ok: true, note };
    }
    for (const m of mistakes) {
      if (m.f && equal(f, m.f)) return { ok: false, mistake: m.label, note: m.note || '' };
    }
    return { ok: false };
  };
}

function numberCheck(correct, mistakes = []) {
  return (ans) => {
    if (!Number.isFinite(ans.v)) return { ok: false, incomplete: true, note: 'Type a number first.' };
    if (ans.v === correct) return { ok: true };
    for (const m of mistakes) if (m.v === ans.v) return { ok: false, mistake: m.label, note: m.note || '' };
    return { ok: false };
  };
}

// Build multiple-choice options from distractor fractions.
function fracChoices(correct, distractors, render = mh) {
  const seen = new Set();
  const list = [];
  const push = (f, ok) => {
    if (!f || f.d <= 0 || f.n < 0) return;
    const key = fracText(simplify(f));
    if (seen.has(key)) return;
    seen.add(key);
    list.push({ html: render(f), ok, key });
  };
  push(correct, true);
  distractors.forEach((f) => push(f, false));
  let guard = 0;
  while (list.length < 4 && guard++ < 50) push(frac(Math.max(1, correct.n + rand(-3, 3)), Math.max(2, correct.d + rand(-2, 3))), false);
  return shuffle(list.slice(0, 4));
}

function numChoices(correct, distractors) {
  const set = new Set([correct]);
  distractors.forEach((x) => x > 0 && set.add(x));
  let guard = 0;
  while (set.size < 4 && guard++ < 50) set.add(Math.max(1, correct + rand(-6, 6)));
  return shuffle([...set].slice(0, 4).map((v) => ({ html: `<span class="whole">${v}</span>`, ok: v === correct, key: String(v) })));
}

const properFrac = (dMax = 12, dMin = 2) => {
  const d = rand(dMin, dMax);
  return frac(rand(1, d - 1), d);
};

// ---------- skills ----------

export const SKILLS = [
  {
    id: 'basics', name: 'What is a Fraction?', emoji: '🥧', group: 'Fundamentals',
    blurb: 'Parts of a whole: numerator and denominator.',
    learn: [
      `<p>A <b>fraction</b> is part of a whole that is cut into <b>equal</b> pieces.</p>
       <div class="learn-vis">${pieSVG(3, 4, { size: 140 })}<div class="big">${fh({ n: 3, d: 4 })}</div></div>`,
      `<p>The <b class="c-pink">top number</b> is the <b>numerator</b>. It counts the pieces we have.</p>
       <p>The <b class="c-blue">bottom number</b> is the <b>denominator</b>. It tells how many equal pieces the whole is cut into.</p>
       <div class="learn-vis">${barSVG(2, 5, { width: 280 })}<div class="big">${fh({ n: 2, d: 5 })}</div></div>
       <p class="tip">🐾 Tip: <b>D</b>enominator is <b>D</b>own below.</p>`,
    ],
    gen(tier) {
      const t = pick(tier === 1 ? ['shade', 'read', 'read', 'vocab'] : ['shade', 'read', 'vocab', 'shade']);
      if (t === 'shade') {
        const d = rand(3, tier === 1 ? 8 : 12), n = rand(1, d - 1);
        const kind = pick(['pie', 'bar']);
        return {
          type: 'shade', kind, d, target: n,
          prompt: `Drag your finger to shade ${fh(frac(n, d))} of the ${kind === 'pie' ? 'pizza' : 'treat bar'}.`,
          say: `Shade ${sayFrac(frac(n, d))}.`,
          check: (count) => count === n ? { ok: true } : { ok: false, note: `You shaded ${count} out of ${d} parts.` },
          steps: [`The denominator is <b>${d}</b>, so the whole is cut into ${d} equal parts.`, `The numerator is <b>${n}</b>, so shade ${n} of them.`, barSVG(n, d)],
        };
      }
      if (t === 'read') {
        const d = rand(2, tier === 1 ? 8 : 12), n = rand(1, d - 1);
        const kind = pick(['pie', 'bar']);
        return {
          type: 'mc',
          prompt: 'What fraction is shaded?',
          say: 'What fraction is shaded?',
          visual: kind === 'pie' ? pieSVG(n, d, { size: 160 }) : barSVG(n, d, { width: 320, height: 64 }),
          choices: fracChoices(frac(n, d), [frac(d - n, d), frac(n, d + 1), frac(d, n), frac(n, Math.max(2, d - 1))], fh),
          rawChoices: true,
          steps: [`Count the shaded parts: <b>${n}</b>. That is the top number.`, `Count all the parts: <b>${d}</b>. That is the bottom number.`, `So the answer is ${fh(frac(n, d))}.`],
          mistakeFor: (choiceKey) => choiceKey === `${d}/${n}` ? 'Mixed up top and bottom' : null,
        };
      }
      const d = rand(3, 12), n = rand(1, d - 1);
      const askTop = Math.random() < 0.5;
      return {
        type: 'mc',
        prompt: `In the fraction ${fh(frac(n, d))}, which number is the <b>${askTop ? 'numerator' : 'denominator'}</b>?`,
        say: `In ${sayFrac(frac(n, d))}, which number is the ${askTop ? 'numerator' : 'denominator'}?`,
        choices: shuffle([
          { html: `<span class="whole">${n}</span>`, ok: askTop, key: 'n' },
          { html: `<span class="whole">${d}</span>`, ok: !askTop, key: 'd' },
          { html: `<span class="whole">${n + d}</span>`, ok: false, key: 's' },
        ]),
        steps: ['The <b>numerator</b> is on top. It counts the pieces you have.', 'The <b>denominator</b> is on the bottom. It counts the equal pieces in the whole.'],
        mistakeFor: (k) => (k === 'n' || k === 'd') ? 'Mixed up numerator and denominator' : null,
      };
    },
  },

  {
    id: 'times', name: 'Times Tables', emoji: '✖️', group: 'Fundamentals',
    blurb: 'Fast facts make every fraction easier.',
    learn: [
      `<p>Fractions use <b>multiplication</b> all the time: making equal fractions, finding common denominators, and multiplying fractions.</p>
       <p>3 × 4 means 3 groups of 4:</p><div class="learn-vis emoji-row">🐶🐶🐶🐶<br>🐶🐶🐶🐶<br>🐶🐶🐶🐶</div><p class="big-text">3 × 4 = 12</p>`,
      `<p><b>Division</b> is multiplication backwards. If 3 × 4 = 12, then 12 ÷ 4 = 3.</p><p class="tip">🐾 Tip: if you forget a fact, start from one you know. 7 × 8 is 7 × 7 + 7 = 56.</p>`,
    ],
    gen(tier) {
      const max = tier === 1 ? 6 : tier === 2 ? 9 : 12;
      const a = rand(2, max), b = rand(2, max);
      const isDiv = tier > 1 && Math.random() < 0.35;
      if (isDiv) {
        return {
          type: Math.random() < 0.5 ? 'number' : 'mc',
          prompt: `<span class="big-text">${a * b} ÷ ${b} = ?</span>`,
          say: `${a * b} divided by ${b}`,
          answer: a, check: numberCheck(a),
          choices: numChoices(a, [a + 1, a - 1, b, a * b - b]),
          steps: [`Think: what times ${b} makes ${a * b}?`, `${a} × ${b} = ${a * b}, so ${a * b} ÷ ${b} = <b>${a}</b>.`],
          quick: true,
        };
      }
      return {
        type: Math.random() < 0.6 ? 'number' : 'mc',
        prompt: `<span class="big-text">${a} × ${b} = ?</span>`,
        say: `${a} times ${b}`,
        answer: a * b,
        check: numberCheck(a * b, [{ v: a + b, label: 'Added instead of multiplied' }]),
        choices: numChoices(a * b, [a * b + a, a * b - b, a + b, (a + 1) * b]),
        steps: [`${a} × ${b} means ${a} groups of ${b}.`, `${Array(Math.min(a, 12)).fill(b).join(' + ')} = <b>${a * b}</b>`],
        quick: true,
      };
    },
  },

  {
    id: 'factors', name: 'Factors & GCF', emoji: '🧩', group: 'Fundamentals',
    blurb: 'Greatest common factor, the key to simplifying.',
    learn: [
      `<p><b>Factors</b> are numbers that multiply together to make a number.</p><p>Factors of 12: <b>1, 2, 3, 4, 6, 12</b> (because 1×12, 2×6, 3×4).</p>`,
      `<p>The <b>Greatest Common Factor (GCF)</b> is the biggest factor two numbers share.</p>
       <p>12: 1, 2, 3, 4, <b class="c-pink">6</b>, 12<br>18: 1, 2, 3, <b class="c-pink">6</b>, 9, 18</p><p>The GCF of 12 and 18 is <b>6</b>. We use the GCF to simplify fractions!</p>`,
    ],
    gen(tier) {
      if (Math.random() < 0.35) {
        const x = pick([12, 16, 18, 20, 24, 30, 36]);
        const fs = factors(x);
        const yes = pick(fs.filter((f) => f > 1 && f < x));
        const nos = shuffle([5, 7, 8, 9, 10, 11, 13, 14].filter((v) => x % v !== 0)).slice(0, 3);
        return {
          type: 'mc', prompt: `Which number is a <b>factor</b> of ${x}?`, say: `Which number is a factor of ${x}?`,
          choices: shuffle([yes, ...nos].map((v) => ({ html: `<span class="whole">${v}</span>`, ok: v === yes, key: String(v) }))),
          steps: [`A factor divides ${x} with nothing left over.`, `Factors of ${x}: ${fs.join(', ')}.`, `${yes} × ${x / yes} = ${x}, so <b>${yes}</b> is a factor.`],
        };
      }
      const g = pick(tier === 1 ? [2, 3, 4, 5] : [2, 3, 4, 5, 6, 8]);
      let p, q;
      do { p = rand(1, tier === 3 ? 7 : 5); q = rand(1, tier === 3 ? 7 : 5); } while (p === q || gcd(p, q) !== 1);
      const a = g * p, b = g * q;
      const fa = factors(a), fb = factors(b);
      const hl = (list, other) => list.map((v) => other.includes(v) ? `<b class="c-pink">${v}</b>` : v).join(', ');
      return {
        type: Math.random() < 0.5 ? 'number' : 'mc',
        prompt: `What is the <b>greatest common factor</b> of ${a} and ${b}?`, say: `What is the greatest common factor of ${a} and ${b}?`,
        check: numberCheck(g), answer: g,
        choices: numChoices(g, [1, a * b, Math.min(a, b), fa.filter((v) => fb.includes(v) && v < g).pop() || g + 1]),
        steps: [`Factors of ${a}: ${hl(fa, fb)}`, `Factors of ${b}: ${hl(fb, fa)}`, `The biggest one they share is <b>${g}</b>.`],
      };
    },
  },

  {
    id: 'multiples', name: 'Multiples & LCM', emoji: '🔁', group: 'Fundamentals',
    blurb: 'Least common multiple, for common denominators.',
    learn: [
      `<p><b>Multiples</b> are what you get when you skip count.</p><p>Multiples of 4: 4, 8, <b class="c-pink">12</b>, 16, 20...<br>Multiples of 6: 6, <b class="c-pink">12</b>, 18, 24...</p>`,
      `<p>The <b>Least Common Multiple (LCM)</b> is the smallest multiple they share. The LCM of 4 and 6 is <b>12</b>.</p><p>We use the LCM to give fractions the same denominator so we can add and subtract them!</p>`,
    ],
    gen(tier) {
      const pool = tier === 1 ? [[2, 3], [2, 4], [3, 4], [2, 5], [3, 6], [4, 8]] : tier === 2 ? [[4, 6], [3, 5], [6, 8], [4, 10], [2, 7], [3, 9], [5, 10]] : [[6, 9], [8, 12], [4, 7], [6, 10], [9, 12], [5, 6], [10, 15]];
      const [a, b] = shuffle(pick(pool));
      const l = lcm(a, b);
      const ma = multiples(a, Math.max(4, l / a + 1)), mb = multiples(b, Math.max(4, l / b + 1));
      const hl = (list) => list.map((v) => v === l ? `<b class="c-pink">${v}</b>` : v).join(', ');
      return {
        type: Math.random() < 0.5 ? 'number' : 'mc',
        prompt: `What is the <b>least common multiple</b> of ${a} and ${b}?`, say: `What is the least common multiple of ${a} and ${b}?`,
        check: numberCheck(l, a * b !== l ? [{ v: a * b, label: 'Multiplied instead of finding the smallest shared multiple', note: `${a * b} is a common multiple, but there is a smaller one!` }] : []),
        answer: l,
        choices: numChoices(l, [a * b === l ? l * 2 : a * b, a + b, Math.max(a, b), l + Math.min(a, b)]),
        steps: [`Multiples of ${a}: ${hl(ma)}...`, `Multiples of ${b}: ${hl(mb)}...`, `The first one they share is <b>${l}</b>.`],
      };
    },
  },

  {
    id: 'equivalent', name: 'Equal Fractions', emoji: '🪞', group: 'Fundamentals',
    blurb: 'Different numbers, same amount.',
    learn: [
      `<p><b>Equivalent fractions</b> look different but are the same amount.</p>
       <div class="learn-vis col">${barSVG(1, 2, { width: 280 })}${barSVG(2, 4, { width: 280 })}${barSVG(4, 8, { width: 280 })}</div>
       <p class="big-text">${fh({ n: 1, d: 2 })} = ${fh({ n: 2, d: 4 })} = ${fh({ n: 4, d: 8 })}</p>`,
      `<p>To make an equal fraction, <b>multiply (or divide) the top and bottom by the same number</b>.</p>
       <p class="big-text">${fh({ n: 2, d: 3 })} <span class="op">× 4/4 →</span> ${fh({ n: 8, d: 12 })}</p><p class="tip">🐾 Multiplying by 4/4 is like multiplying by 1, so the amount stays the same.</p>`,
    ],
    gen(tier) {
      const base = simplify(properFrac(tier === 1 ? 5 : 8));
      const k = rand(2, tier === 1 ? 4 : 6);
      const big = frac(base.n * k, base.d * k);
      const t = pick(['missing', 'missing', 'mc', 'shade']);
      if (t === 'missing') {
        const hideTop = Math.random() < 0.6;
        return {
          type: 'number',
          prompt: `Fill in the missing number:<div class="big-text eq">${fh(base)} = ${hideTop ? fh({ n: '?', d: big.d }) : fh({ n: big.n, d: '?' })}</div>`,
          say: `${sayFrac(base)} equals how many ${hideTop ? `out of ${big.d}` : ''}?`,
          check: numberCheck(hideTop ? big.n : big.d, [{ v: hideTop ? base.n + (big.d - base.d) : base.d + (big.n - base.n), label: 'Added instead of multiplied' }]),
          answer: hideTop ? big.n : big.d,
          steps: [hideTop ? `The bottom went from ${base.d} to ${big.d}. That is × ${k}.` : `The top went from ${base.n} to ${big.n}. That is × ${k}.`, `Do the same to the ${hideTop ? 'top' : 'bottom'}: ${hideTop ? base.n : base.d} × ${k} = <b>${hideTop ? big.n : big.d}</b>.`, `${fh(base)} = ${fh(big)}`],
        };
      }
      if (t === 'shade' && base.d * k <= 12) {
        const d = base.d * k;
        return {
          type: 'shade', kind: 'bar', d, target: base.n * k,
          prompt: `This bar has ${d} parts. Shade an amount equal to ${fh(base)}.`,
          visual: barSVG(base.n, base.d, { width: 520, height: 70, color: 2 }),
          say: `Shade an amount equal to ${sayFrac(base)}.`,
          check: (c) => c === base.n * k ? { ok: true } : { ok: false, note: `You shaded ${c} out of ${d}. Compare with the blue bar.` },
          steps: [`${base.d} × ${k} = ${d}, so each part of ${fh(base)} is split into ${k}.`, `${base.n} × ${k} = <b>${base.n * k}</b> parts to shade.`, barSVG(base.n * k, d)],
        };
      }
      const wrong1 = frac(base.n + k, base.d + k); // added the same number
      return {
        type: 'mc',
        prompt: `Which fraction is <b>equal</b> to ${fh(base)}?`, say: `Which fraction is equal to ${sayFrac(base)}?`,
        choices: fracChoices(big, [wrong1, frac(base.n * k, base.d * (k + 1)), frac(base.n + 1, base.d * k), frac(base.d, base.n)].filter((f) => !equal(f, base)), fh),
        rawChoices: true,
        mistakeFor: (key) => key === fracText(simplify(wrong1)) ? 'Added instead of multiplied' : null,
        steps: [`Multiply the top and bottom by the same number.`, `${fh(base)} × ${fh({ n: k, d: k })} = ${fh(big)}`],
      };
    },
  },

  {
    id: 'simplify', name: 'Simplify', emoji: '✨', group: 'Fundamentals',
    blurb: 'Make fractions as small as they can be.',
    learn: [
      `<p>A fraction is in <b>simplest form</b> when the top and bottom can not be divided by any number except 1.</p>`,
      `<p>To simplify, find the <b>GCF</b> and divide the top and bottom by it.</p>
       <p class="big-text">${fh({ n: 8, d: 12 })} <span class="op">÷ 4/4 →</span> ${fh({ n: 2, d: 3 })}</p>
       <div class="learn-vis col">${barSVG(8, 12, { width: 280 })}${barSVG(2, 3, { width: 280 })}</div>`,
    ],
    gen(tier) {
      const base = simplify(properFrac(tier === 1 ? 5 : 9));
      const k = rand(2, tier === 1 ? 4 : 6);
      const big = frac(base.n * k, base.d * k);
      const g = gcd(big.n, big.d);
      const steps = [`Find the GCF of ${big.n} and ${big.d}: it is <b>${g}</b>.`, `${big.n} ÷ ${g} = ${base.n} and ${big.d} ÷ ${g} = ${base.d}.`, `${fh(big)} = ${fh(base)}`];
      if (Math.random() < 0.3) {
        const partial = g % 2 === 0 && g > 2 ? frac(big.n / 2, big.d / 2) : frac(big.n + 1, big.d);
        return {
          type: 'mc', prompt: `Simplify ${fh(big)}`, say: `Simplify ${sayFrac(big)}`,
          choices: fracChoices(base, [partial, frac(base.d, base.n), frac(base.n, base.d + 1), frac(big.n - 1, big.d - 1)], fh),
          rawChoices: true, steps,
          mistakeFor: (key) => key === fracText(simplify(partial)) && equal(partial, base) ? 'Did not fully simplify' : null,
        };
      }
      return {
        type: 'fraction', prompt: `Simplify ${fh(big)}`, say: `Simplify ${sayFrac(big)}`,
        check: fractionCheck(base, { requireSimplest: true }), answer: base, steps,
      };
    },
  },

  {
    id: 'compare', name: 'Compare & Order', emoji: '⚖️', group: 'Fundamentals',
    blurb: 'Which fraction is bigger?',
    learn: [
      `<p>When the <b>bottoms are the same</b>, the bigger top wins: ${fh({ n: 3, d: 5 })} &gt; ${fh({ n: 2, d: 5 })}</p>
       <p>When the <b>tops are the same</b>, the smaller bottom wins (bigger pieces!): ${fh({ n: 1, d: 3 })} &gt; ${fh({ n: 1, d: 8 })}</p>
       <div class="learn-vis">${pieSVG(1, 3, { size: 110 })}${pieSVG(1, 8, { size: 110 })}</div>`,
      `<p>Otherwise, give them a <b>common denominator</b> first, then compare the tops.</p><p class="big-text">${fh({ n: 2, d: 3 })} = ${fh({ n: 8, d: 12 })} &nbsp; ${fh({ n: 3, d: 4 })} = ${fh({ n: 9, d: 12 })}</p><p>So ${fh({ n: 3, d: 4 })} is bigger.</p>`,
    ],
    gen(tier) {
      if (tier >= 2 && Math.random() < 0.4) {
        // Drag to order
        const items = [];
        const used = new Set();
        while (items.length < 3) {
          const f = simplify(properFrac(tier === 2 ? 8 : 12));
          const key = f.n / f.d;
          if ([...used].some((u) => Math.abs(u - key) < 0.02)) continue;
          used.add(key); items.push(f);
        }
        const sorted = items.slice().sort(compare);
        const L = sorted.reduce((acc, f) => lcm(acc, f.d), 1);
        return {
          type: 'order', items: shuffle(items),
          prompt: 'Drag the fractions into order from <b>smallest</b> to <b>biggest</b>.', say: 'Drag the fractions into order from smallest to biggest.',
          check: (arr) => arr.every((f, i) => equal(f, sorted[i])) ? { ok: true } : { ok: false },
          steps: [`Use a common denominator of ${L}:`, sorted.map((f) => `${fh(f)} = ${fh(frac(f.n * L / f.d, L))}`).join(' &nbsp; '), `Smallest to biggest: ${sorted.map((f) => fh(f)).join(' , ')}`],
        };
      }
      let a, b;
      const mode = tier === 1 ? pick(['sameD', 'sameN']) : pick(['sameD', 'sameN', 'diff', 'diff']);
      if (mode === 'sameD') { const d = rand(3, 12); a = frac(rand(1, d - 1), d); b = frac(rand(1, d - 1), d); }
      else if (mode === 'sameN') { const n = rand(1, 4); a = frac(n, rand(n + 1, 12)); b = frac(n, rand(n + 1, 12)); }
      else { a = properFrac(10); b = properFrac(10); }
      const c = compare(a, b);
      const sym = c === 0 ? '=' : c < 0 ? '&lt;' : '&gt;';
      const L = lcm(a.d, b.d);
      return {
        type: 'mc', prompt: `Which sign goes in the box?<div class="big-text eq">${fh(a)} <span class="box">?</span> ${fh(b)}</div>`,
        say: `Compare ${sayFrac(a)} and ${sayFrac(b)}.`,
        visual: `<div class="learn-vis">${barSVG(a.n, a.d, { width: 240, height: 44 })}${barSVG(b.n, b.d, { width: 240, height: 44, color: 1 })}</div>`,
        hideVisualUntilHint: true,
        choices: [
          { html: '<span class="whole">&lt;</span>', ok: c < 0, key: '<' },
          { html: '<span class="whole">=</span>', ok: c === 0, key: '=' },
          { html: '<span class="whole">&gt;</span>', ok: c > 0, key: '>' },
        ],
        mistakeFor: (k) => mode === 'sameN' && c !== 0 && k !== '=' ? 'Thought a bigger denominator means a bigger fraction' : null,
        steps: [`Common denominator: ${L}.`, `${fh(a)} = ${fh(frac(a.n * L / a.d, L))} and ${fh(b)} = ${fh(frac(b.n * L / b.d, L))}`, `${a.n * L / a.d} ${sym} ${b.n * L / b.d}, so ${fh(a)} <b>${sym}</b> ${fh(b)}`],
      };
    },
  },

  {
    id: 'mixed', name: 'Mixed Numbers', emoji: '🍕', group: 'Fundamentals',
    blurb: 'Improper fractions and mixed numbers.',
    learn: [
      `<p>An <b>improper fraction</b> has a top that is bigger than the bottom, like ${fh({ n: 7, d: 4 })}.</p><div class="learn-vis">${multiPieSVG(7, 4, { size: 110 })}</div><p>That is 1 whole pizza and 3 more slices: the <b>mixed number</b> ${mh({ n: 7, d: 4 })}.</p>`,
      `<p><b>Improper → mixed:</b> divide. 7 ÷ 4 = 1 remainder 3, so ${fh({ n: 7, d: 4 })} = ${mh({ n: 7, d: 4 })}.</p><p><b>Mixed → improper:</b> multiply the whole by the bottom, then add the top. ${mh({ n: 7, d: 4 })} → 1 × 4 + 3 = 7, so ${fh({ n: 7, d: 4 })}.</p>`,
    ],
    gen(tier) {
      const d = rand(2, tier === 1 ? 5 : 9);
      const w = rand(1, tier === 1 ? 3 : 5);
      const n = rand(1, d - 1);
      const imp = fromMixed(w, n, d);
      if (Math.random() < 0.5) {
        return {
          type: 'fraction', allowMixed: true, forceMixed: true,
          prompt: `Write ${fh(imp)} as a <b>mixed number</b>.`, say: `Write ${imp.n} over ${d} as a mixed number.`,
          visual: imp.n <= 24 ? `<div class="learn-vis">${multiPieSVG(imp.n, d, { size: 90 })}</div>` : '',
          hideVisualUntilHint: true,
          check: (ans) => {
            if (!Number.isFinite(ans.w)) return { ok: false, incomplete: true, note: 'Put the whole number in the big box.' };
            const r = fractionCheck(imp)(ans);
            if (r.ok && (ans.n >= ans.d)) return { ok: false, note: 'The fraction part should be smaller than 1. Can you make another whole?' };
            return r;
          },
          answer: imp,
          steps: [`${imp.n} ÷ ${d} = <b>${w}</b> remainder <b>${n}</b>.`, `${w} wholes and ${n} out of ${d} left over.`, `${fh(imp)} = ${mh(imp)}`],
        };
      }
      return {
        type: 'fraction',
        prompt: `Write ${mh(imp)} as an <b>improper fraction</b>.`, say: `Write ${w} and ${sayFrac(frac(n, d))} as an improper fraction.`,
        check: (ans) => {
          if (Number.isFinite(ans.w) && ans.w > 0) return { ok: false, note: 'No whole number this time. Put it all in the top!' };
          return fractionCheck(imp, { mixedTip: false, mistakes: [{ f: frac(w + n, d), label: 'Added whole to numerator without multiplying' }, { f: frac(w * n, d), label: 'Multiplied whole by numerator' }] })(ans);
        },
        answer: imp,
        steps: [`Whole × bottom: ${w} × ${d} = ${w * d}.`, `Add the top: ${w * d} + ${n} = <b>${imp.n}</b>.`, `Keep the bottom: ${mh(imp)} = ${fh(imp)}`],
      };
    },
  },

  // ---------- operations ----------
  {
    id: 'add', name: 'Adding Fractions', emoji: '➕', group: 'Operations',
    blurb: 'Same bottoms, then different bottoms.',
    learn: [
      `<p>When the <b>bottoms match</b>, add the tops and keep the bottom.</p><p class="big-text">${fh({ n: 1, d: 5 })} + ${fh({ n: 2, d: 5 })} = ${fh({ n: 3, d: 5 })}</p><div class="learn-vis">${barSVG(3, 5, { width: 280 })}</div><p class="tip">🐾 Never add the bottoms! Fifths plus fifths are still fifths.</p>`,
      `<p>When the <b>bottoms are different</b>, change them to a common denominator (use the LCM) first.</p><p class="big-text">${fh({ n: 1, d: 2 })} + ${fh({ n: 1, d: 3 })} = ${fh({ n: 3, d: 6 })} + ${fh({ n: 2, d: 6 })} = ${fh({ n: 5, d: 6 })}</p>`,
    ],
    gen(tier) { return opQuestion('add', tier); },
  },
  {
    id: 'subtract', name: 'Subtracting Fractions', emoji: '➖', group: 'Operations',
    blurb: 'Take away with common denominators.',
    learn: [
      `<p>Same idea as adding: with <b>matching bottoms</b>, subtract the tops and keep the bottom.</p><p class="big-text">${fh({ n: 5, d: 8 })} − ${fh({ n: 2, d: 8 })} = ${fh({ n: 3, d: 8 })}</p>`,
      `<p>Different bottoms? Find a common denominator first.</p><p class="big-text">${fh({ n: 3, d: 4 })} − ${fh({ n: 1, d: 6 })} = ${fh({ n: 9, d: 12 })} − ${fh({ n: 2, d: 12 })} = ${fh({ n: 7, d: 12 })}</p>`,
    ],
    gen(tier) { return opQuestion('sub', tier); },
  },
  {
    id: 'multiply', name: 'Multiplying Fractions', emoji: '🌟', group: 'Operations',
    blurb: 'Top times top, bottom times bottom.',
    learn: [
      `<p>Multiplying is the easy one! <b>Top × top</b> and <b>bottom × bottom</b>.</p><p class="big-text">${fh({ n: 2, d: 3 })} × ${fh({ n: 1, d: 4 })} = ${fh({ n: 2, d: 12 })} = ${fh({ n: 1, d: 6 })}</p><p>No common denominator needed. Simplify at the end.</p>`,
      `<p>"×" can mean "<b>of</b>". ${fh({ n: 1, d: 2 })} × 6 means half <b>of</b> 6 = 3.</p><p>A whole number is a fraction over 1: 6 = ${fh({ n: 6, d: 1 })}.</p>`,
    ],
    gen(tier) { return opQuestion('mul', tier); },
  },
  {
    id: 'divide', name: 'Dividing Fractions', emoji: '🔄', group: 'Operations',
    blurb: 'Keep, change, flip!',
    learn: [
      `<p>Dividing asks "<b>how many fit?</b>" How many halves fit in 3 pizzas?</p><div class="learn-vis">${multiPieSVG(6, 2, { size: 90 })}</div><p>6 halves! So 3 ÷ ${fh({ n: 1, d: 2 })} = 6.</p>`,
      `<p>The trick: <b>Keep, Change, Flip</b>.</p><p>Keep the first fraction, change ÷ to ×, flip the second fraction.</p><p class="big-text">${fh({ n: 3, d: 4 })} ÷ ${fh({ n: 1, d: 2 })} = ${fh({ n: 3, d: 4 })} × ${fh({ n: 2, d: 1 })} = ${fh({ n: 6, d: 4 })} = ${mh({ n: 3, d: 2 })}</p>`,
    ],
    gen(tier) { return opQuestion('div', tier); },
  },
];

export const SKILL_BY_ID = Object.fromEntries(SKILLS.map((s) => [s.id, s]));

// ---------- operation question builder ----------

function opQuestion(op, tier) {
  let a, b;
  const sym = { add: '+', sub: '−', mul: '×', div: '÷' }[op];
  const word = { add: 'plus', sub: 'minus', mul: 'times', div: 'divided by' }[op];
  if (op === 'add' || op === 'sub') {
    let guard = 0;
    do {
      if (tier === 1) { const d = rand(3, 10); a = frac(rand(1, d - 1), d); b = frac(rand(1, d - 1), d); }
      else if (tier === 2) { const d = rand(2, 6); const k = rand(2, 3); a = frac(rand(1, d - 1), d); b = frac(rand(1, d * k - 1), d * k); if (Math.random() < 0.5) [a, b] = [b, a]; }
      else { do { a = properFrac(8); b = properFrac(8); } while (a.d === b.d); }
      if (op === 'sub' && compare(a, b) < 0) [a, b] = [b, a];
    } while (op === 'sub' && equal(a, b) && guard++ < 50);
  } else if (op === 'mul') {
    if (tier === 1) { a = properFrac(6); const k = rand(1, 3); b = Math.random() < 0.5 && a.d * k <= 12 ? frac(a.d * k, 1) : frac(rand(2, 6), 1); if (Math.random() < 0.5) [a, b] = [b, a]; }
    else if (tier === 2) { a = properFrac(6); b = properFrac(6); }
    else { a = properFrac(9); b = properFrac(9); if (Math.random() < 0.4) a = fromMixed(rand(1, 2), rand(1, 2), 3); }
  } else {
    if (tier === 1) { a = frac(rand(1, 5), 1); b = frac(1, rand(2, 5)); }
    else if (tier === 2) { a = properFrac(6); b = properFrac(6); }
    else { a = properFrac(9); b = properFrac(9); if (Math.random() < 0.4) a = fromMixed(rand(1, 2), 1, 2); }
  }
  const fn = { add, sub, mul, div }[op];
  const ans = fn(a, b);
  const steps = [];
  const mistakes = [];
  const aH = mh(a), bH = mh(b);
  if (op === 'add' || op === 'sub') {
    const L = lcm(a.d, b.d);
    const an = a.n * L / a.d, bn = b.n * L / b.d;
    const raw = op === 'add' ? an + bn : an - bn;
    if (a.d !== b.d) {
      steps.push(`The bottoms are different (${a.d} and ${b.d}). The LCM is <b>${L}</b>.`);
      steps.push(`${fh(a)} = ${fh(frac(an, L))} and ${fh(b)} = ${fh(frac(bn, L))}`);
    } else steps.push(`The bottoms match (${L}), so keep the bottom.`);
    steps.push(`${op === 'add' ? 'Add' : 'Subtract'} the tops: ${an} ${sym} ${bn} = ${raw}, so ${fh(frac(raw, L))}`);
    if (!equal(frac(raw, L), ans) || gcd(raw, L) !== 1 || raw > L) steps.push(`Simplify: <b>${mh(ans)}</b>`);
    mistakes.push({ f: frac(op === 'add' ? a.n + b.n : Math.abs(a.n - b.n), op === 'add' ? a.d + b.d : Math.max(1, Math.abs(a.d - b.d))), label: op === 'add' ? 'Added the denominators' : 'Subtracted the denominators', note: 'Remember: we never add or subtract the bottoms!' });
    if (a.d !== b.d) mistakes.push({ f: frac(op === 'add' ? a.n + b.n : Math.abs(a.n - b.n), L), label: 'Forgot to rename the numerators' });
  } else if (op === 'mul') {
    steps.push(`Top × top: ${a.n} × ${b.n} = ${a.n * b.n}`);
    steps.push(`Bottom × bottom: ${a.d} × ${b.d} = ${a.d * b.d}`);
    steps.push(`${fh(frac(a.n * b.n, a.d * b.d))}${gcd(a.n * b.n, a.d * b.d) > 1 || ans.n > ans.d ? ` = <b>${mh(ans)}</b>` : ''}`);
    if (b.d === 1 || a.d === 1) { const [fr, wh] = b.d === 1 ? [a, b] : [b, a]; mistakes.push({ f: frac(fr.n * wh.n, fr.d * wh.n), label: 'Multiplied the denominator by the whole number too' }); }
    mistakes.push({ f: frac(a.n * b.d, a.d * b.n), label: 'Cross-multiplied instead of straight across' });
  } else {
    const flip = frac(b.d, b.n);
    steps.push(`<b>Keep</b> ${fh(a)}, <b>change</b> ÷ to ×, <b>flip</b> ${fh(b)} to ${fh(flip)}.`);
    steps.push(`${fh(a)} × ${fh(flip)} = ${fh(frac(a.n * flip.n, a.d * flip.d))}`);
    if (gcd(a.n * flip.n, a.d * flip.d) > 1 || ans.n > ans.d) steps.push(`Simplify: <b>${mh(ans)}</b>`);
    mistakes.push({ f: mul(a, b), label: 'Forgot to flip (multiplied instead)', note: 'Keep, change, <b>flip</b>!' });
    mistakes.push({ f: mul(frac(a.d, a.n), b), label: 'Flipped the first fraction instead of the second' });
  }
  const prompt = `<div class="big-text eq">${a.d === 1 ? `<span class="whole">${a.n}</span>` : aH} <span class="op">${sym}</span> ${b.d === 1 ? `<span class="whole">${b.n}</span>` : bH} = ?</div>`;
  let visual = '';
  if ((op === 'add' || op === 'sub') && a.d === b.d && tier === 1) visual = `<div class="learn-vis">${barSVG(a.n, a.d, { width: 240, height: 44 })}<span class="op">${sym}</span>${barSVG(b.n, b.d, { width: 240, height: 44, color: 1 })}</div>`;
  const useMC = Math.random() < (tier === 1 ? 0.45 : 0.3);
  const q = {
    type: useMC ? 'mc' : 'fraction',
    allowMixed: true,
    prompt, visual, hideVisualUntilHint: tier > 1,
    say: `${a.d === 1 ? a.n : mixedText(a).replace('/', ' over ')} ${word} ${b.d === 1 ? b.n : mixedText(b).replace('/', ' over ')}`,
    check: fractionCheck(ans, { mistakes }),
    answer: ans,
    steps,
  };
  if (useMC) {
    q.choices = fracChoices(ans, mistakes.map((m) => m.f).concat([frac(ans.n + 1, ans.d), frac(ans.n, ans.d + 1)]));
    q.mistakeFor = (key) => { const m = mistakes.find((m) => fracText(simplify(m.f)) === key); return m ? m.label : null; };
  }
  return q;
}

// Difficulty tier from mastery (0..1)
export function tierFor(stat) {
  if (!stat || stat.attempts < 8) return 1;
  const recent = stat.history.slice(-10);
  const acc = recent.filter(Boolean).length / recent.length;
  if (acc < 0.7) return 1;
  return acc >= 0.85 && stat.attempts >= 20 ? 3 : 2;
}
