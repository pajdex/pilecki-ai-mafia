// npm run miasto  ->  generuje warstwy tła do img/ (wymaga zainstalowanego Chrome)
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');
const out = path.join(__dirname, '..', 'img');
const save = (name, url) => fs.writeFileSync(path.join(out, name), Buffer.from(url.split(',')[1], 'base64'));

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage();
  await page.goto('file://' + path.join(__dirname, 'miasto.html'));
  for (const [suffix, w, h] of [['', 1920, 1100], ['-pion', 900, 1700]]) {
    const layers = await page.evaluate(([a, b]) => window.render(a, b), [w, h]);
    for (const [name, url] of Object.entries(layers)) save(`${name}${suffix}.webp`, url);
  }
  save('plakat-tlo.webp', await page.evaluate(() => window.poster()));
  save('ziarno.png', await page.evaluate(() => window.grain()));
  await browser.close();
})();
