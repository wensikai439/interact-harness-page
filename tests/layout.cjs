// Run with node tests/layout.cjs [site URL] using playwright-core and Chrome.
// Set CHROME_PATH for a local Chromium binary instead of the Chrome channel.
const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');

async function check() {
  const url = new URL(process.argv[2] || pathToFileURL(resolve(__dirname, '../index.html')));
  const browser = await chromium.launch(process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    await page.route('**/*', route => {
      const req = route.request();
      return req.resourceType() === 'media' || !req.url().startsWith(url.origin === 'null' ? 'file:' : url.origin + '/')
        ? route.abort() : route.continue();
    });
    for (const lang of ['zh', 'en']) {
      url.hash = '';
      url.searchParams.set('lang', lang);
      await page.goto(url.href, { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => document.fonts.ready);
      for (const width of [1920, 1440, 1201, 1024, 768, 390]) {
        await page.setViewportSize({ width, height: 1080 });
        const errors = await page.evaluate(() => {
          const errors = [];
          const box = el => el.getBoundingClientRect();
          const center = el => (box(el).left + box(el).right) / 2;
          const main = document.documentElement;
          if (main.scrollWidth > main.clientWidth + 1) errors.push('horizontal overflow');
          for (const el of document.querySelectorAll(
            '.chapter, .editorial-lead, .intro p, .results-strip, .arch-overview-figure img'
          )) {
            if (Math.abs(center(el) - main.clientWidth / 2) > 2) errors.push(el.className || el.tagName);
          }
          return errors;
        });
        if (errors.length) throw Error(lang + ' ' + width + 'px: ' + errors.join(', '));
      }
    }
    console.log('Layout OK (Chinese and English, 6 widths each)');
  } finally {
    await browser.close();
  }
}
check().catch(error => { console.error(error); process.exitCode = 1; });
