// Touch test for the grown-ups press-and-hold gate on an emulated iPad.
const { chromium, devices } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['iPad (gen 7)'] });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(process.argv[2] || 'http://localhost:8080/');
  await page.click('.starter-card[data-id="biscuit"]'); await page.click('#start');
  await page.waitForSelector('#parent'); await page.tap('#parent');
  const cdp = await ctx.newCDPSession(page);
  const b = await (await page.$('#hold')).boundingBox();
  const x = b.x + b.width / 2, y = b.y + b.height / 2;
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  // 1) short press must NOT open
  await touch('touchStart', [{ x, y }]); await page.waitForTimeout(800); await touch('touchEnd', []);
  await page.waitForTimeout(3000);
  const early = !!(await page.$('.mastery'));
  // 2) long press with a wobbly finger must open
  await touch('touchStart', [{ x, y }]);
  for (let i = 0; i < 16; i++) { await page.waitForTimeout(200); await touch('touchMove', [{ x: x + (i % 2 ? 6 : -6), y: y + (i % 3) * 14 }]); }
  await page.waitForTimeout(300);
  const opened = !!(await page.$('.mastery'));
  await touch('touchEnd', []);
  console.log({ shortPressOpened: early, longPressOpened: opened, errors });
  await browser.close();
  process.exit(!early && opened && !errors.length ? 0 : 1);
})();
