"use strict";
(() => {
  const stages = document.querySelectorAll('#interaction .arch-trio .arch-stage');
  const illustrations = [...document.querySelectorAll('#interaction .arch-overview-figure img[data-en-alt], #interaction .arch-trio .arch-art-wrap img[data-en-alt]')];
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
    open.addEventListener('click', () => {
      overview.hidden = true;
      detail.hidden = false;
      detail.scrollTop = 0;
      open.setAttribute('aria-expanded', 'true');
      back.focus({ preventScroll: true });
    });
    back.addEventListener('click', () => {
      detail.hidden = true;
      overview.hidden = false;
      open.setAttribute('aria-expanded', 'false');
      open.focus({ preventScroll: true });
    });
  });
})();
