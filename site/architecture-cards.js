"use strict";
(() => {
  const stages = document.querySelectorAll('#interaction .arch-trio .arch-stage, #interaction .arch-runtime');
  const illustrations = [...document.querySelectorAll('#interaction .arch-overview-figure img[data-en-alt], #interaction .arch-trio .arch-art-wrap img[data-en-alt], #interaction .arch-runtime-art img[data-en-alt]')];
  const chineseAlts = illustrations.map(img => img.alt);
  const syncAlts = () => illustrations.forEach((img, index) => {
    img.alt = document.documentElement.lang === 'en' ? img.dataset.enAlt : chineseAlts[index];
  });
  new MutationObserver(syncAlts).observe(document.documentElement, { attributes:true, attributeFilter:['lang'] });
  syncAlts();
  stages.forEach(stage => {
    const overview = stage.querySelector('.arch-overview');
    const detail = stage.querySelector('.arch-detail-view');
    const open = stage.querySelector('.arch-view-toggle');
    const back = stage.querySelector('.arch-view-back');
    let overviewScroll = 0;
    open.addEventListener('click', () => {
      overviewScroll = overview.scrollTop;
      overview.hidden = true;
      detail.hidden = false;
      detail.scrollTop = 0;
      open.setAttribute('aria-expanded', 'true');
      back.focus({ preventScroll: true });
    });
    back.addEventListener('click', () => {
      detail.hidden = true;
      overview.hidden = false;
      overview.scrollTop = overviewScroll;
      open.setAttribute('aria-expanded', 'false');
      open.focus({ preventScroll: true });
    });
  });
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const targets = [...document.querySelectorAll('#interaction [data-arch-target]')];
  targets.forEach(button => button.addEventListener('click', () => {
    const target = document.getElementById(button.dataset.archTarget);
    if (!target) return;
    document.querySelectorAll('#interaction .is-arch-target').forEach(node => node.classList.remove('is-arch-target'));
    target.classList.add('is-arch-target');
    target.scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth', block: 'start' });
    target.focus({ preventScroll: true });
  }));
})();
