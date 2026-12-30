"use strict";
(() => {
  const image = document.querySelector('#interaction .arch-overview-figure img[data-en-alt]');
  if (!image) return;
  const zhAlt = image.alt;
  const syncAlt = () => { image.alt = document.documentElement.lang === 'en' ? image.dataset.enAlt : zhAlt; };
  new MutationObserver(syncAlt).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
  syncAlt();
})();
