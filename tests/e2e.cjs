// End-to-end smoke test on a tablet viewport.
// Usage: node tests/e2e.cjs [baseUrl] [screenshotDir]
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://localhost:8080/';
const shots = process.argv[3] || null;

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const shot = async (n) => shots && page.screenshot({ path: `${shots}/${n}.png` });

  await page.goto(base);
  await shot('01-welcome');
  await page.fill('#pname', 'Sam');
  await page.click('.starter-card[data-id="mochi"]');
  await page.click('#start');
  await page.waitForSelector('.room');
  await shot('02-home');
  await page.click('[data-care="feed"]');
  await page.waitForTimeout(1300);
  await page.click('[data-go="map"]');
  await shot('03-map');

  async function answer(correct) {
    const q = await page.evaluate(() => {
      const q = window.__fp.q;
      return { type: q.type, choices: q.choices && q.choices.map((c) => c.ok), answer: q.answer, d: q.d, target: q.target, forceMixed: q.forceMixed };
    });
    if (q.type === 'mc') {
      const disabled = await page.evaluate(() => [...document.querySelectorAll('.choice')].map((b) => b.disabled));
      const i = q.choices.findIndex((ok, k) => ok === correct && !disabled[k]);
      await page.click(`.choice[data-i="${i}"]`);
    } else if (q.type === 'number') {
      const v = String(correct ? q.answer : q.answer + 1);
      for (const ch of v) await page.click(`.keypad [data-k="${ch}"]`);
    } else if (q.type === 'fraction') {
      const a = q.answer; const w = Math.floor(a.n / a.d);
      const parts = q.forceMixed
        ? [['w', correct ? w : w + 1], ['n', a.n - w * a.d], ['d', a.d]]
        : [['n', correct ? a.n : a.n + 1], ['d', a.d]];
      for (const [f, v] of parts) {
        await page.click(`.ibox[data-f="${f}"]`);
        for (const ch of String(v)) await page.click(`.keypad [data-k="${ch}"]`);
      }
    } else if (q.type === 'shade') {
      if (await page.$('.shade-wrap .part.on')) await page.click('.answer-area > .btn');
      const parts = await page.$$('.shade-wrap .part');
      const n = correct ? q.target : (q.target > 1 ? q.target - 1 : q.target + 1);
      const boxes = [];
      for (let i = 0; i < n; i++) boxes.push(await parts[i].boundingBox());
      const c = (b) => [b.x + b.width / 2, b.y + b.height / 2];
      await page.mouse.move(...c(boxes[0])); await page.mouse.down();
      for (const b of boxes.slice(1)) await page.mouse.move(...c(b), { steps: 4 });
      await page.mouse.up();
    } else if (q.type === 'order') {
      if (correct) {
        for (let k = 0; k < 3; k++) {
          const vals = await page.evaluate(() => [...document.querySelectorAll('.tile')].map((t) => t.querySelector('.fr-n').textContent / t.querySelector('.fr-d').textContent));
          let mi = k; for (let j = k; j < 3; j++) if (vals[j] < vals[mi]) mi = j;
          if (mi !== k) { await page.click(`.tile[data-i="${k}"]`); await page.click(`.tile[data-i="${mi}"]`); }
        }
      }
    }
    await page.click('#check');
  }

  const types = new Set();
  for (const skill of ['basics', 'add', 'divide', 'compare', 'mixed', 'equivalent', 'simplify']) {
    await page.evaluate((sk) => {
      window.__fp.state.settings.unlockAll = true;
      if (sk === 'compare') window.__fp.state.skills.compare = { attempts: 30, correct: 30, history: Array(15).fill(true), mistakes: {}, lastPracticed: Date.now() };
    }, skill);
    await page.evaluate((s) => window.__fp.go('learn', s), skill);
    if (skill === 'add') await shot('04-learn-add');
    while (await page.$('#next')) await page.click('#next');
    await page.click('#go');
    for (let i = 0; i < 8; i++) {
      await page.waitForSelector('#check');
      const t = await page.evaluate(() => window.__fp.q.type); types.add(t);
      if (i === 1) {
        await answer(false);
        await page.waitForSelector('.feedback .bad, .feedback .good');
        if (skill === 'add') await shot('05-wrong-add');
        if (await page.$('.feedback .bad')) {
          await answer(false).catch(() => {});
          await page.waitForSelector('.steps, .feedback .good');
          if (skill === 'add') await shot('06-steps-add');
        }
      } else {
        await answer(true);
        await page.waitForSelector('.feedback .good', { timeout: 3000 })
          .catch(async () => errors.push(`${skill} q${i} (${t}) not graded correct: ` + await page.innerText('#fb')));
        if (i === 3 || t === 'order') await shot(`07-q-${skill}-${t}`);
      }
      await page.click('#check'); // next
    }
    await page.waitForSelector('.results');
    const m = await page.$('.modal [data-close]');
    if (m) { await shot('08-levelup'); await m.click(); }
  }
  await shot('09-results');
  console.log('question types seen:', [...types].join(', '));

  await page.evaluate(() => { window.__fp.state.paws += 100; window.__fp.go('rescue'); });
  await shot('10-rescue');
  await page.click('[data-rescue]');
  await page.click('#mkbuddy');
  await page.waitForSelector('.room');
  await shot('11-home-new-pet');

  await page.evaluate(() => window.__fp.go('bonus'));
  await page.click('#startB');
  await page.waitForTimeout(1500);
  await shot('12-bonus');

  await page.evaluate(() => window.__fp.go('parent'));
  const b = await (await page.$('#hold')).boundingBox();
  await page.mouse.move(b.x + 20, b.y + 20); await page.mouse.down(); await page.waitForTimeout(3300); await page.mouse.up();
  await page.waitForSelector('.mastery');
  if (shots) await page.screenshot({ path: `${shots}/13-parent.png`, fullPage: true });

  await page.setViewportSize({ width: 768, height: 1024 });
  await page.evaluate(() => window.__fp.go('home'));
  await shot('14-home-portrait');

  await page.reload(); await page.waitForSelector('.room');
  console.log('pets after reload:', await page.evaluate(() => window.__fp.state.pets.length));
  console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no errors');
  await browser.close();
  process.exit(errors.length ? 1 : 0);
})();
