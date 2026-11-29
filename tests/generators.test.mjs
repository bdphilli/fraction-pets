// Fuzz test: every skill generator, every tier, many times.
import { SKILLS } from '../www/js/skills.js';
import { equal, simplify, frac } from '../www/js/fractions.js';
let fails = 0, count = 0;
const fail = (s, t, msg, q) => { fails++; if (fails < 25) console.log(`FAIL ${s}/t${t}: ${msg}`, JSON.stringify({ type: q && q.type, prompt: q && q.prompt && q.prompt.replace(/<[^>]+>/g, ' ').replace(/\s+/g,' ').slice(0, 120) })); };
for (const s of SKILLS) for (const t of [1, 2, 3]) for (let i = 0; i < 2000; i++) {
  let q;
  try { q = s.gen(t); } catch (e) { fail(s.id, t, 'threw ' + e.stack, null); continue; }
  count++;
  if (!q.prompt || !Array.isArray(q.steps) || !q.steps.length) fail(s.id, t, 'missing prompt/steps', q);
  if (/NaN|undefined|Infinity/.test(q.prompt + q.steps.join('') + (q.visual || ''))) fail(s.id, t, 'NaN/undefined in text', q);
  if (q.type === 'mc') {
    const ok = q.choices.filter((c) => c.ok).length;
    if (ok !== 1) fail(s.id, t, `mc has ${ok} correct`, q);
    if (q.choices.length < 3) fail(s.id, t, 'too few choices', q);
    if (new Set(q.choices.map((c) => c.key)).size !== q.choices.length) fail(s.id, t, 'dup choices', q);
    if (/NaN|undefined/.test(q.choices.map(c=>c.html).join(''))) fail(s.id, t, 'bad choice html', q);
  } else if (q.type === 'number') {
    if (!q.check({ v: q.answer }).ok) fail(s.id, t, 'number answer fails own check', q);
    if (!(q.answer > 0)) fail(s.id, t, 'nonpositive answer', q);
  } else if (q.type === 'fraction') {
    const a = q.answer;
    const w = Math.floor(a.n / a.d);
    const ans = q.forceMixed ? { w, n: a.n - w * a.d, d: a.d } : { w: NaN, n: a.n, d: a.d };
    if (!q.check(ans).ok) fail(s.id, t, 'fraction answer fails own check ' + JSON.stringify(ans), q);
    if (a.n <= 0) fail(s.id, t, 'nonpositive fraction answer', q);
    if (q.check({ w: NaN, n: a.n + 1, d: a.d }).ok) fail(s.id, t, 'wrong answer accepted', q);
  } else if (q.type === 'shade') {
    if (!q.check(q.target).ok || q.check(q.target + 1).ok) fail(s.id, t, 'shade check', q);
    if (q.target <= 0 || q.target >= q.d + 1) fail(s.id, t, 'shade target', q);
  } else if (q.type === 'order') {
    const sorted = q.items.slice().sort((x, y) => x.n * y.d - y.n * x.d);
    if (!q.check(sorted).ok) fail(s.id, t, 'order check', q);
  } else fail(s.id, t, 'unknown type ' + q.type, q);
}
console.log(`${count} questions generated, ${fails} failures`);
process.exit(fails ? 1 : 0);
