'use strict';
(() => {
  const EPISODES = [
    {
      id: 'drawer',
      src: './site/media/cover_drawer.mp4?v=20261223hd',
      labelZh: '翻翻门',
      labelEn: 'Flip Door',
      beats: [
        { at: 0.0, kind: 'fail', tagZh: 'Day 1 · 拉不开', tagEn: 'Day 1 · Stuck', lineZh: '像抽屉，直拉两下愣住了', lineEn: 'Pulls twice — won’t slide' },
        { at: 2.2, kind: 'teach', tagZh: '示范一次', tagEn: 'Shown once', lineZh: '「抠着往下翻」立刻打开', lineEn: '“Hook and flip down” — opens' },
        { at: 5.2, kind: 'night', tagZh: '入库记忆', tagEn: 'Saved', lineZh: '记入技能库，等天亮', lineEn: 'Stored in skill memory' },
        { at: 7.4, kind: 'day2', tagZh: 'Day 2 · 秒开', tagEn: 'Day 2 · Zero input', lineZh: '零输入，一次翻开', lineEn: 'Zero input, opens first try' }
      ]
    },
    {
      id: 'jar',
      src: './site/media/cover_jar.mp4?v=20261223hd',
      labelZh: '咖啡罐',
      labelEn: 'Coffee Jar',
      beats: [
        { at: 0.0, kind: 'fail', tagZh: 'Day 1 · 卡住了', tagEn: 'Day 1 · Locked', lineZh: '侧面暗扣锁死，硬拔不开', lineEn: 'Side latch locks the lid' },
        { at: 2.2, kind: 'teach', tagZh: '教一次', tagEn: 'Shown once', lineZh: '先拨开黄铜扣，轻松掀盖', lineEn: 'Flick latch first — pops open' },
        { at: 5.2, kind: 'night', tagZh: '入库记忆', tagEn: 'Saved', lineZh: '「先拨扣、再开盖」已验稳', lineEn: '“Unlatch, then lift” verified' },
        { at: 7.4, kind: 'day2', tagZh: 'Day 2 · 秒开', tagEn: 'Day 2 · Zero input', lineZh: '零输入先拨扣再掀盖', lineEn: 'Unlatch, lift, zero help' }
      ]
    },
    {
      id: 'bowls',
      src: './site/media/cover_bowls.mp4?v=20261223hd',
      labelZh: '粉碗紫碗',
      labelEn: 'Pink Bowl',
      beats: [
        { at: 0.0, kind: 'fail', tagZh: 'Day 1 · 放哪只？', tagEn: 'Day 1 · Which bowl?', lineZh: '粉碗还是紫碗？举果轻问', lineEn: 'Pink or purple? Asks once' },
        { at: 2.2, kind: 'teach', tagZh: '指一下', tagEn: 'One point', lineZh: '指粉碗，苹果稳稳入碗', lineEn: 'Points to pink — drops right in' },
        { at: 5.2, kind: 'night', tagZh: '记住偏好', tagEn: 'Saved', lineZh: '「苹果放粉碗」写入偏好', lineEn: '“Apples → pink bowl” saved' },
        { at: 7.4, kind: 'day2', tagZh: 'Day 2 · 零发问', tagEn: 'Day 2 · Zero asks', lineZh: '不再追问，直接放进粉碗', lineEn: 'No question — straight to pink' }
      ]
    }
  ];

  window.initHeroCinema = function initHeroCinema(env) {
    const stage = env.$('#scene');
    const vidA = env.$('#hero-vid-a');
    const vidB = env.$('#hero-vid-b');
    const tagEl = env.$('#dock-tag');
    const promptEl = env.$('#prompt');
    const pillsWrap = env.$('#hero-episodes');
    const btnMotion = env.$('#btn-motion');
    const btnReplay = env.$('#btn-reset');
    if (!stage || !vidA || !vidB || !pillsWrap) return;

    let activeIdx = 0;
    let activeSlot = 0;
    let paused = false;
    let switching = false;
    let lastBeatKey = '';

    const players = [vidA, vidB];
    const currentVideo = () => players[activeSlot];
    const standbyVideo = () => players[1 - activeSlot];

    pillsWrap.innerHTML = '';
    const pillButtons = EPISODES.map((ep, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hero-ep-btn';
      btn.setAttribute('aria-pressed', idx === 0 ? 'true' : 'false');
      btn.innerHTML = `<span class="ep-label"></span><i class="ep-bar" aria-hidden="true"></i>`;
      btn.addEventListener('click', () => loadEpisode(idx, true));
      pillsWrap.appendChild(btn);
      return btn;
    });

    function syncLabels() {
      pillButtons.forEach((btn, idx) => {
        const ep = EPISODES[idx];
        btn.querySelector('.ep-label').textContent = env.tr(ep.labelZh, ep.labelEn);
      });
      lastBeatKey = '';
      updateTelemetry();
      syncMotionIcon();
    }

    function syncMotionIcon() {
      if (!btnMotion) return;
      const use = btnMotion.querySelector('use');
      if (use) use.setAttribute('href', paused ? '#play' : '#pause');
      const lbl = paused ? env.tr('继续轮播', 'Resume reel') : env.tr('暂停轮播', 'Pause reel');
      btnMotion.setAttribute('aria-label', lbl);
      btnMotion.title = lbl;
    }

    function getBeat(ep, t) {
      let chosen = ep.beats[0];
      for (const b of ep.beats) {
        if (t >= b.at) chosen = b;
      }
      return chosen;
    }

    function updateTelemetry() {
      const v = currentVideo();
      const ep = EPISODES[activeIdx];
      const dur = v.duration && isFinite(v.duration) && v.duration > 0 ? v.duration : 10.0;
      const t = v.currentTime || 0;
      const frac = Math.max(0, Math.min(1, t / dur));

      pillButtons.forEach((btn, idx) => {
        btn.setAttribute('aria-pressed', idx === activeIdx ? 'true' : 'false');
        const bar = btn.querySelector('.ep-bar');
        if (bar) bar.style.transform = `scaleX(${idx === activeIdx ? frac.toFixed(4) : 0})`;
      });

      const beat = getBeat(ep, t);
      const beatKey = `${ep.id}:${beat.kind}:${document.documentElement.lang}`;
      if (beatKey !== lastBeatKey) {
        lastBeatKey = beatKey;
        if (tagEl) {
          tagEl.dataset.kind = beat.kind;
          tagEl.textContent = env.tr(beat.tagZh, beat.tagEn);
        }
        if (promptEl) {
          promptEl.textContent = env.tr(beat.lineZh, beat.lineEn);
        }
      }
    }

    function preloadNext(idx) {
      const nextIdx = (idx + 1) % EPISODES.length;
      const nextEl = standbyVideo();
      const targetSrc = EPISODES[nextIdx].src;
      if (nextEl.getAttribute('data-ep-src') !== targetSrc) {
        nextEl.setAttribute('data-ep-src', targetSrc);
        nextEl.src = targetSrc;
        nextEl.load();
      }
    }

    function loadEpisode(idx, userTriggered = false) {
      if (switching && !userTriggered) return;
      switching = true;
      activeIdx = ((idx % EPISODES.length) + EPISODES.length) % EPISODES.length;

      const prevEl = currentVideo();
      const nextSlot = 1 - activeSlot;
      const nextEl = players[nextSlot];
      const targetSrc = EPISODES[activeIdx].src;

      if (nextEl.getAttribute('data-ep-src') !== targetSrc) {
        nextEl.setAttribute('data-ep-src', targetSrc);
        nextEl.src = targetSrc;
      }
      try { nextEl.currentTime = 0; } catch (_) {}

      const reveal = () => {
        activeSlot = nextSlot;
        nextEl.classList.add('is-active');
        prevEl.classList.remove('is-active');
        setTimeout(() => {
          try { prevEl.pause(); } catch (_) {}
          preloadNext(activeIdx);
          switching = false;
        }, 420);
        if (!paused) {
          const p = nextEl.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
        lastBeatKey = '';
        updateTelemetry();
      };

      if (nextEl.readyState >= 2) {
        reveal();
      } else {
        let done = false;
        const once = () => {
          if (done) return;
          done = true;
          nextEl.removeEventListener('canplay', once);
          nextEl.removeEventListener('loadeddata', once);
          reveal();
        };
        nextEl.addEventListener('canplay', once);
        nextEl.addEventListener('loadeddata', once);
        nextEl.load();
        setTimeout(once, 900);
      }
    }

    players.forEach((v, slot) => {
      v.addEventListener('ended', () => {
        if (slot === activeSlot && !paused) loadEpisode(activeIdx + 1, false);
      });
      v.addEventListener('timeupdate', () => {
        if (slot === activeSlot) updateTelemetry();
      });
    });

    if (btnMotion) {
      btnMotion.addEventListener('click', () => {
        paused = !paused;
        const v = currentVideo();
        if (paused) v.pause();
        else {
          const p = v.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
        syncMotionIcon();
      });
    }

    if (btnReplay) {
      btnReplay.addEventListener('click', () => {
        const v = currentVideo();
        try { v.currentTime = 0; } catch (_) {}
        paused = false;
        const p = v.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
        syncMotionIcon();
        updateTelemetry();
      });
    }

    function tick() {
      if (!paused) updateTelemetry();
      requestAnimationFrame(tick);
    }

    const io = new IntersectionObserver((entries) => {
      const vis = entries[0] && entries[0].isIntersecting;
      const v = currentVideo();
      if (!vis) {
        try { v.pause(); } catch (_) {}
      } else if (!paused) {
        const p = v.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
    }, { threshold: 0.08 });
    io.observe(stage);

    vidA.setAttribute('data-ep-src', EPISODES[0].src);
    vidA.src = EPISODES[0].src;
    vidA.classList.add('is-active');
    vidB.classList.remove('is-active');
    const p0 = vidA.play();
    if (p0 && typeof p0.catch === 'function') p0.catch(() => {});
    preloadNext(0);

    syncLabels();
    env.onLanguage(syncLabels);
    tick();
  };
})();
