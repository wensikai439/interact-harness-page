"use strict";
window.createInnovations = function ({ tr, onLanguage }) {
  const root = document.querySelector('#innovations');
  const slides = [...root.querySelectorAll('.inno-slide')];
  const tabs = [...root.querySelectorAll('[role="tab"]')];
  const carousel = root.querySelector('.inno-carousel');
  let current = 0;
  const images = slides.map(slide => slide.querySelector('img'));
  const altZh = images.map(img => img.alt);
  onLanguage(() => images.forEach((img,i) => img.alt = tr(altZh[i],img.dataset.enAlt)));
  images.forEach((img,i) => img.alt = tr(altZh[i],img.dataset.enAlt));
  function select(index, updateHash = true) {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide,i) => {
      if (i !== current) slide.querySelector('video').pause();
      slide.hidden = i !== current;
      tabs[i].setAttribute('aria-selected',String(i === current));
      tabs[i].tabIndex = i === current ? 0 : -1;
    });
    root.dataset.activeInnovation = String(current);
    root.querySelector('.inno-position').textContent = `0${current + 1} / 03`;
    if (updateHash) history.replaceState(null,'','#' + slides[current].id);
    document.dispatchEvent(new Event('innovationchange'));
  }
  window.selectInnovation = hash => {
    const index = slides.findIndex(slide => '#' + slide.id === hash);
    if (index >= 0) select(index);
  };
  tabs.forEach((tab,i) => {
    tab.addEventListener('click',() => select(i));
    tab.addEventListener('keydown',event => {
      const next = {ArrowRight:current+1,ArrowLeft:current-1,Home:0,End:2}[event.key];
      if (next === undefined) return;
      event.preventDefault(); select(next); tabs[current].focus();
    });
  });
  root.querySelector('.inno-prev').addEventListener('click',() => select(current-1));
  root.querySelector('.inno-next').addEventListener('click',() => select(current+1));
  let start = null;
  carousel.addEventListener('touchstart',event => {
    start = event.touches.length === 1 && !event.target.closest('video,button') ? {x:event.touches[0].clientX,y:event.touches[0].clientY} : null;
  },{passive:true});
  carousel.addEventListener('touchend',event => {
    if (!start) return;
    const dx=event.changedTouches[0].clientX-start.x,dy=event.changedTouches[0].clientY-start.y;
    if (Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)*1.4) select(current+(dx<0?1:-1));
    start=null;
  },{passive:true});
  carousel.addEventListener('touchcancel',() => start=null,{passive:true});
  slides.forEach(slide => slide.querySelector('video').addEventListener('play',event => {
    slides.forEach(other => {const video=other.querySelector('video');if(video!==event.target)video.pause();});
  }));
  const fromHash = () => {const index=slides.findIndex(slide=>'#'+slide.id===location.hash);if(index>=0)select(index,false);};
  addEventListener('hashchange',fromHash);
  document.addEventListener('inspect-point',() => {select(0);root.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});});
  select(0,false); fromHash();
};
