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
      for (const width of [2353, 1969, 1440, 1201, 1024, 768, 681, 390, 320]) {
        await page.setViewportSize({ width, height: 1080 });
        const errors = await page.evaluate(() => {
          const errors = [];
          const box = el => el.getBoundingClientRect();
          const center = el => (box(el).left + box(el).right) / 2;
          const main = document.documentElement;
          if (main.scrollWidth > main.clientWidth) errors.push('horizontal overflow');
          for (const el of document.querySelectorAll(
            '.chapter, .editorial-lead, .intro p, .results-strip, .result-feature-head, .result-panel:not([hidden]), .arch-overview-figure img, .inno-summary'
          )) {
            if (Math.abs(center(el) - main.clientWidth / 2) > 1) errors.push(el.className || el.tagName);
          }
          const strip = document.querySelector('.results-strip');
          const cards = [...strip.querySelectorAll('a')];
          const row = cards.filter(card => Math.abs(box(card).top - box(cards[0]).top) < 1);
          if (row.length !== (innerWidth <= 680 ? 1 : cards.length) ||
              Math.abs(box(row.at(-1)).right - box(strip).right) > 1) errors.push('empty metric column');
          const valueTop = box(row[0].querySelector('strong')).top;
          if (row.some(card => Math.abs(box(card.querySelector('strong')).top - valueTop) > 1))
            errors.push('metric baselines');
          for (const card of cards) {
            const value = card.querySelector('strong');
            if (value.scrollWidth > value.clientWidth + 1 ||
                box(value).height > parseFloat(getComputedStyle(value).lineHeight) + 1) errors.push(value.textContent);
          }
          for (const panel of document.querySelectorAll('[data-benchmark-preview]')) {
            const id = panel.dataset.benchmarkPreview;
            document.querySelector('.benchmark-tabs [aria-controls="' + id + '"]').click();
            if (panel.hidden || Math.abs(center(panel) - main.clientWidth / 2) > 1) errors.push(id);
            const tracks = [...panel.querySelectorAll('.result-bar-track')].map(box);
            if (tracks.some(t => Math.abs(t.left - tracks[0].left) > 1 ||
                Math.abs(t.right - tracks[0].right) > 1)) errors.push(id + ' bar alignment');
          }
          const prose = getComputedStyle(document.querySelector('.lead-body'));
          if (!['left', 'start'].includes(prose.textAlign) ||
              Math.abs(parseFloat(prose.lineHeight) / parseFloat(prose.fontSize) - 1.6) > .01) errors.push('prose');
          return errors;
        });
        if (errors.length) throw Error(lang + ' ' + width + 'px: ' + errors.join(', '));
      }
    }
    console.log('Layout OK (Chinese and English, 9 widths each)');
  } finally {
    await browser.close();
  }
}
check().catch(error => { console.error(error); process.exitCode = 1; });
