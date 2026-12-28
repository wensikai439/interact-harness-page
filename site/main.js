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
    document.title = tr('Interact-Harness · 机器人操作中的人机交互', 'Interact-Harness · Human feedback in robot manipulation');
    $('meta[name=description]').content = tr('研究机器人如何在操作过程中使用人的反馈。','How robots use corrections and remember preferences during manipulation.');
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
  if (typeof window.initHeroCinema === 'function') window.initHeroCinema(env);
  if (typeof window.initEasterEggs === 'function') window.initEasterEggs(env);
  if (typeof window.createStudy === 'function') window.createStudy(env);
  if (typeof window.createBench === 'function') window.createBench(env);
  if (typeof window.createPiModules === 'function') window.createPiModules(env);

  const links = [...document.querySelectorAll('.toc-nav > a[href^="#"]')];
  const targets = links.map(el => (el.hash === '#top' ? $('#scene') || document.body : $(el.hash))).filter(Boolean);
  const sublinks = [...document.querySelectorAll('.toc-subnav a')];
  const subtargets = sublinks.map(link => $(link.hash));
  const innovationLink = links.find(link => link.hash === '#innovations');
  const innovationSection = $('#innovations');
  sublinks.forEach(link => link.addEventListener('click', event => {
    event.preventDefault();
    if (window.selectInnovation) window.selectInnovation(link.hash);
    $(link.hash).scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth', block: 'start' });
    history.replaceState(null, '', link.hash);
  }));
  const chapters = [...document.querySelectorAll('.chapter')];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const reveal=new IntersectionObserver(entries=>{
    for(const e of entries)if(e.isIntersecting){
      e.target.classList.add('revealed');
      reveal.unobserve(e.target);
    }
  },{rootMargin:'0px 0px -4% 0px'});
  for(const chapter of chapters)reveal.observe(chapter);
  for(const tile of document.querySelectorAll('.architecture button')){
    tile.addEventListener('pointermove',e=>{
      if(reduced.matches||e.pointerType==='touch')return;
      const r=tile.getBoundingClientRect();
      tile.style.setProperty('--spot-x',(e.clientX-r.left)+'px');
      tile.style.setProperty('--spot-y',(e.clientY-r.top)+'px');
    });
  }
  const topbar=$('#topbar');
  let current = -1;
  function onScroll() {
    const range=document.documentElement.scrollHeight-innerHeight;
    topbar.style.setProperty('--progress',Math.min(1,Math.max(0,scrollY/Math.max(1,range))));
    let idx = 0;
    targets.forEach((el, i) => {
      if (i > 0 && el.getBoundingClientRect().top < 200) idx = i;
    });
    const bounds = innovationSection.getBoundingClientRect();
    const inside = bounds.top < 200 && bounds.bottom > 200;
    let activeSub = -1;
    if (inside) {
      activeSub = Number(innovationSection.dataset.activeInnovation ?? -1);
    }
    sublinks.forEach((link, i) => {
      if (i === activeSub) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    innovationLink.classList.toggle('is-parent-active', inside);
    if (idx !== current) {
      current = idx;
      links.forEach((el, j) => {
        if (j === idx) el.setAttribute('aria-current', 'location');
        else el.removeAttribute('aria-current');
      });
    }
  }
  document.addEventListener('innovationchange', onScroll);
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  new ResizeObserver(onScroll).observe(document.body);
  onScroll();
})();
