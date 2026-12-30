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

  const links = [...document.querySelectorAll('.toc-nav > a[href^="#"], .toc-innovation-group > a[href^="#"]')];
  const targets = links.map(el => (el.hash === '#top' ? $('#scene') || document.body : $(el.hash))).filter(Boolean);
  const innovationLink = links.find(link => link.hash === '#innovations');
  const architectureLink = links.find(link => link.hash === '#interaction');
  const innovationSection = $('#innovations');
  const architectureSection = $('#interaction');
  const innovationSublinks = [...document.querySelectorAll('#innovation-toc a')];
  const architectureSublinks = [...document.querySelectorAll('#architecture-toc a')];
  const sublinks = [...innovationSublinks, ...architectureSublinks];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const menus = [
    {button:document.querySelector('[aria-controls="architecture-toc"]'), nav:$('#architecture-toc'), zh:'Harness 架构', en:'Harness architecture'},
    {button:document.querySelector('[aria-controls="innovation-toc"]'), nav:$('#innovation-toc'), zh:'通用创新', en:'general innovations'}
  ];
  const syncMenuLabel = menu => {
    const expanded = menu.button.getAttribute('aria-expanded') === 'true';
    menu.button.setAttribute('aria-label', document.documentElement.lang === 'en'
      ? `${expanded ? 'Collapse' : 'Expand'} ${menu.en} menu`
      : `${expanded ? '收起' : '展开'}${menu.zh}目录`);
  };
  menus.forEach(menu => menu.button.addEventListener('click', () => {
    const expanded = menu.button.getAttribute('aria-expanded') !== 'true';
    menu.button.setAttribute('aria-expanded', String(expanded));
    menu.nav.hidden = !expanded;
    syncMenuLabel(menu);
  }));
  env.onLanguage(() => menus.forEach(syncMenuLabel));
  [...sublinks, ...document.querySelectorAll('.inno-mobile-nav a')].forEach(link => link.addEventListener('click', event => {
    event.preventDefault();
    $(link.hash).scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth', block: 'start' });
    history.replaceState(null, '', link.hash);
  }));
  const chapters = [...document.querySelectorAll('.chapter')];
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
      innovationSublinks.forEach((link, i) => { if ($(link.hash).getBoundingClientRect().top < 220) activeSub = i; });
      if (activeSub < 0) activeSub = 0;
    }
    innovationSublinks.forEach((link, i) => {
      if (i === activeSub) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    innovationLink.classList.toggle('is-parent-active', inside);
    const archBounds = architectureSection.getBoundingClientRect();
    const insideArch = archBounds.top < 200 && archBounds.bottom > 200;
    let activeArch = -1;
    if (insideArch) {
      architectureSublinks.forEach((link, i) => { if ($(link.hash).getBoundingClientRect().top < 220) activeArch = i; });
      if (activeArch < 0) activeArch = 0;
    }
    architectureSublinks.forEach((link, i) => {
      if (i === activeArch) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    architectureLink.classList.toggle('is-parent-active', insideArch);
    document.querySelectorAll('.inno-mobile-nav a').forEach((link,i) => { if (inside && i === activeSub) link.setAttribute('aria-current','location'); else link.removeAttribute('aria-current'); });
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
