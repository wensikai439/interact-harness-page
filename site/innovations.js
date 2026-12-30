"use strict";
window.createInnovations = function ({ tr, onLanguage }) {
  const root = document.querySelector('#innovations');
  const sections = [...root.querySelectorAll('.inno-slide')];
  const images = sections.map(section => section.querySelector('img'));
  const altZh = images.map(img => img.alt);
  const syncAlts = () => images.forEach((img,i) => img.alt = tr(altZh[i],img.dataset.enAlt));
  onLanguage(syncAlts); syncAlts();
  sections.forEach(section => section.querySelector('video').addEventListener('play', event => {
    sections.forEach(other => { const video = other.querySelector('video'); if (video !== event.target) video.pause(); });
  }));

};
