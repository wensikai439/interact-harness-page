'use strict';
window.createWalkthrough = function ($) {
  const root = $('#walkthrough');
  const tabs = [...root.querySelectorAll('[role="tab"]')];
  const panel = $('#walk-panel');
  const film = $('#drawer-film'), spotlight = $('#pi-video');
  const notes = panel.querySelectorAll('.walk-note');
  const clips = [...panel.querySelectorAll('.events')].map(group => ({
    group,
    src: group.dataset.src || film.getAttribute('src'),
    poster: group.dataset.poster || film.getAttribute('poster'),
    chapters: [...group.querySelectorAll('button')].map(button => ({
      button, start: Number(button.dataset.start)
    }))
  }));
  let current = 0;

  function sync() {
    const { chapters } = clips[current];
    const time = film.currentTime;
    chapters.forEach(({button, start}, i) => {
      const end = chapters[i + 1]?.start ?? film.duration;
      const active = time >= start && (i === chapters.length - 1 || time < end);
      if (active) button.setAttribute('aria-current', 'time');
      else button.removeAttribute('aria-current');
      const fraction = active && end > start ? Math.min(1, (time - start) / (end - start)) : 0;
      button.style.setProperty('--elapsed', fraction);
    });
  }

  function select(index) {
    if (current === index) return;
    film.pause();
    film.onloadedmetadata = null;
    current = index;
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', i === index);
      tab.tabIndex = i === index ? 0 : -1;
      notes[i].hidden = clips[i].group.hidden = i !== index;
    });
    for (const el of [panel, film]) el.setAttribute('aria-labelledby', tabs[index].id);
    film.poster = clips[index].poster;
    film.src = clips[index].src;
    film.load();
    sync();
  }

  tabs.forEach((tab, i) => {
    tab.onclick = () => select(i);
    tab.onkeydown = event => {
      const next = {ArrowLeft: (i + tabs.length - 1) % tabs.length, ArrowRight: (i + 1) % tabs.length,
        Home: 0, End: tabs.length - 1}[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(next);
      tabs[next].focus();
    };
    for (const {button, start} of clips[i].chapters) {
      button.onclick = () => {
        spotlight.pause();
        const seek = () => {
          film.onloadedmetadata = null;
          film.currentTime = start;
          sync();
        };
        // With preload="none" only the latest chapter request should survive loading.
        if (film.readyState) seek();
        else film.onloadedmetadata = seek;
        film.play().catch(() => { /* Native controls remain available. */ });
      };
    }
  });
  for (const event of ['seeking', 'seeked', 'timeupdate', 'ended']) film.addEventListener(event, sync);
  film.addEventListener('play', () => spotlight.pause());
  spotlight.addEventListener('play', () => film.pause());
};
