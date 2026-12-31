'use strict';
window.createStudy = function ({ $, tr, onLanguage }) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = x => Math.min(1, Math.max(0, x));

  function choices(selector, change) {
    const buttons = [...document.querySelectorAll(selector + ' button')];
    buttons.forEach((b, i) => b.onclick = () => {
      buttons.forEach(x => x.setAttribute('aria-pressed', x === b));
      change(i);
    });
  }
  if (typeof window.createWalkthrough === 'function') {
    try { window.createWalkthrough($); } catch (err) { console.error(err); }
  }

  /* Shared Emil-style tooltip: smooth 135ms entrance, 0ms instant retarget between neighbours */
  const tip = $('#fig-tip');
  let warmUntil = 0;
  let open = false;

  function tooltip(e, txt) {
    if (!tip) return;
    const now = performance.now();
    if (!txt) {
      if (open) warmUntil = now + 240;
      open = false;
      tip.classList.remove('is-open');
      tip.setAttribute('aria-hidden', 'true');
      return;
    }
    const instant = open || now < warmUntil;
    if (instant) tip.setAttribute('data-instant', '');
    else tip.removeAttribute('data-instant');
    tip.textContent = txt;
    tip.setAttribute('aria-hidden', 'false');
    const x = e.clientX, y = e.clientY;
    const w = tip.offsetWidth || 200;
    const h = tip.offsetHeight || 36;
    tip.style.left = Math.max(8, Math.min(x + 12, innerWidth - w - 10)) + 'px';
    tip.style.top = (y > h + 18 ? y - h - 10 : y + 14) + 'px';
    tip.classList.add('is-open');
    open = true;
  }

  window.showFigTip = tooltip;
  addEventListener('scroll', () => tooltip(null, ''), { passive: true });

  function playButton(el, running) {
    const title = running ? tr('暂停', 'Pause') : tr('播放', 'Play');
    el.title = title;
    el.setAttribute('aria-label', title);
    el.textContent = running ? 'Ⅱ' : '▶';
  }
  const shared = { $, tr, onLanguage, motion, choices, tooltip, playButton, clamp };
  if (typeof window.createInnovations === 'function') createInnovations(shared);
  if (typeof window.createLoop === 'function') createLoop(shared);
};
