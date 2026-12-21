'use strict';
(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const langBtn = $('#lang-btn');
  const themeBtn = $('#theme');
  const renderers = [];

  const text = [...document.querySelectorAll('[data-en]')].map(el => [el, el.innerHTML]);
  const labels = [...document.querySelectorAll('[data-en-label]')].map(el => [el, el.getAttribute('aria-label')]);
  const tips = [...document.querySelectorAll('[data-en-title]')].map(el => [el, el.title]);
  const tr = (zh, en) => (document.documentElement.lang === 'en' ? en : zh);

  function syncAppearance() {
    const night = document.documentElement.dataset.theme === 'dark';
    $('use', themeBtn).setAttribute('href', night ? '#sun' : '#moon');
    const label = night ? tr('切换到日间', 'Switch to light mode') : tr('切换到夜间', 'Switch to dark mode');
    themeBtn.title = label;
    themeBtn.setAttribute('aria-label', label);
    themeBtn.setAttribute('aria-pressed', String(night));
  }

  function translate() {
    const en = document.documentElement.lang === 'en';
    document.title = tr('Interact-Harness · Act for You · 人机交互执行框架', 'Interact-Harness · Act for You · Interactive Execution Harness');
    const desc = document.querySelector('meta[name=description]');
    if (desc) {
      desc.content = tr(
        'Interact-Harness · 越互动，越懂你，越会做事。机器人遇到拿不准主动举手问你，执行途中随时纠偏并记住习惯。',
        'Interact-Harness lets robots raise a hand when unsure, accept mid-flight corrections, and remember your habits.'
      );
    }
    langBtn.textContent = en ? '中文' : 'EN';
    langBtn.setAttribute('aria-label', en ? '切换为中文' : 'Switch to English');
    for (const [el, zhHtml] of text) {
      if (en) el.textContent = el.dataset.en;
      else el.innerHTML = zhHtml;
    }
    for (const [el, zh] of labels) el.setAttribute('aria-label', tr(zh, el.dataset.enLabel));
    for (const [el, zh] of tips) el.title = tr(zh, el.dataset.enTitle);
    syncAppearance();
    renderers.forEach(fn => fn());
  }

  langBtn.addEventListener('click', () => {
    window.chooseDisplay('lang', document.documentElement.lang === 'en' ? 'zh' : 'en');
    translate();
  });
  themeBtn.addEventListener('click', () => {
    window.chooseDisplay('theme', document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  });
  document.addEventListener('themechange', syncAppearance);

  const env = { $, tr, onLanguage: fn => renderers.push(fn) };
  translate();
  if (typeof window.cleaning === 'function') window.cleaning(env);
  if (typeof window.createStudy === 'function') window.createStudy(env);
  if (typeof window.createBench === 'function') window.createBench(env);
  if (typeof window.createPiModules === 'function') window.createPiModules(env);

  const links = [...document.querySelectorAll('.toc-nav a[href^="#"]')];
  const chapters = links.map(el => $(el.hash)).filter(Boolean);
  let current = -1;
  function onScroll() {
    const idx = chapters.reduce((last, ch, i) => (ch.getBoundingClientRect().top < 170 ? i : last), -1);
    if (idx !== current) {
      current = idx;
      links.forEach((el, j) => {
        if (j === idx) el.setAttribute('aria-current', 'location');
        else el.removeAttribute('aria-current');
      });
    }
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();
})();
