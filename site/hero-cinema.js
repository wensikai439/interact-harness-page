'use strict';
(() => {
  const EPISODES = [
    {
      id: 'drawer',
      src: './site/media/cover_drawer.mp4?v=20261223r3',
      labelZh: '01 翻转暗门',
      labelEn: '01 Flip-Down Door',
      beats: [
        {
          at: 0.0,
          kind: 'fail',
          tagZh: '第 1 天 · 尝试失败',
          tagEn: 'Day 1 · Pull fails',
          lineZh: '面板有凹槽，机器人当成平拉抽屉硬拉打滑，亮出 ?',
          lineEn: 'Recessed pull looks like a slider — straight pull fails ?'
        },
        {
          at: 2.2,
          kind: 'teach',
          tagZh: '示范一次 · 立刻学会',
          tagEn: 'Shown once · Learned',
          lineZh: '小狐狸拉住凹槽向下翻开，机器人照做打开',
          lineEn: 'Fox hooks the recess and flips it down — robot follows'
        },
        {
          at: 5.2,
          kind: 'night',
          tagZh: '入夜 · 次日早晨',
          tagEn: 'Overnight · Day 2',
          lineZh: '下翻轨迹已记下，等到第二天早上',
          lineEn: 'Flip-down motion saved for the next morning'
        },
        {
          at: 7.4,
          kind: 'day2',
          tagZh: '第 2 天 · 直接打开',
          tagEn: 'Day 2 · Zero input',
          lineZh: '小狐狸没再出手，机器人一次就翻开了门',
          lineEn: 'No help needed — robot flips the door open on try one'
        }
      ]
    },
    {
      id: 'jar',
      src: './site/media/cover_jar.mp4?v=20261223r3',
      labelZh: '02 侧扣咖啡罐',
      labelEn: '02 Side-Latch Jar',
      beats: [
        {
          at: 0.0,
          kind: 'fail',
          tagZh: '第 1 天 · 尝试失败',
          tagEn: 'Day 1 · Lid stuck',
          lineZh: '侧面有黄铜扣卡住，机器人直拔盖子打不开',
          lineEn: 'Brass side latch blocks a straight upward pull'
        },
        {
          at: 2.2,
          kind: 'teach',
          tagZh: '示范一次 · 立刻学会',
          tagEn: 'Shown once · Learned',
          lineZh: '小狐狸拨开侧扣，机器人顺手掀开了盖子',
          lineEn: 'Fox flicks the side latch — robot lifts the lid cleanly'
        },
        {
          at: 5.2,
          kind: 'night',
          tagZh: '入夜 · 次日早晨',
          tagEn: 'Overnight · Day 2',
          lineZh: '先拨扣再掀盖的顺序已记下',
          lineEn: 'Unlatch-then-lift order saved overnight'
        },
        {
          at: 7.4,
          kind: 'day2',
          tagZh: '第 2 天 · 直接打开',
          tagEn: 'Day 2 · Zero input',
          lineZh: '第二天不用提醒，机器人先拨扣再开盖',
          lineEn: 'Next morning, robot unlatches and opens on its own'
        }
      ]
    },
    {
      id: 'bowls',
      src: './site/media/cover_bowls.mp4?v=20261223r3',
      labelZh: '03 选哪只碗',
      labelEn: '03 Which Bowl',
      beats: [
        {
          at: 0.0,
          kind: 'fail',
          tagZh: '第 1 天 · 拿不准先问',
          tagEn: 'Day 1 · Asks once',
          lineZh: '桌上有粉碗和紫碗，机器人停下来亮出 ?',
          lineEn: 'Pink or purple bowl? Robot pauses and asks ?'
        },
        {
          at: 2.2,
          kind: 'teach',
          tagZh: '指一次 · 放对了',
          tagEn: 'Point once · Placed',
          lineZh: '小狐狸指向粉碗，机器人把苹果放了进去',
          lineEn: 'Fox points to the pink bowl — apple placed right in'
        },
        {
          at: 5.2,
          kind: 'night',
          tagZh: '入夜 · 次日早晨',
          tagEn: 'Overnight · Day 2',
          lineZh: '放进粉碗的习惯已记下',
          lineEn: 'Pink-bowl preference kept overnight'
        },
        {
          at: 7.4,
          kind: 'day2',
          tagZh: '第 2 天 · 不用再问',
          tagEn: 'Day 2 · Zero questions',
          lineZh: '第二天没再发问，机器人直接放进粉碗',
          lineEn: 'No question asked — placed straight into the pink bowl'
        }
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
    let activeSlot = 0; // 0 -> vidA, 1 -> vidB
    let paused = false;
    let switching = false;
    let lastBeatKey = '';

    const players = [vidA, vidB];
    const currentVideo = () => players[activeSlot];
    const standbyVideo = () => players[1 - activeSlot];

    // Build sleek 3-episode switcher pills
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

    // Bind ended event on both video slots for seamless infinite rotation
    players.forEach((v, slot) => {
      v.addEventListener('ended', () => {
        if (slot === activeSlot && !paused) {
          loadEpisode(activeIdx + 1, false);
        }
      });
      v.addEventListener('timeupdate', () => {
        if (slot === activeSlot) updateTelemetry();
      });
    });

    if (btnMotion) {
      btnMotion.addEventListener('click', () => {
        paused = !paused;
        const v = currentVideo();
        if (paused) {
          v.pause();
        } else {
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

    // Smooth 30fps progress bar animation
    let rafId = 0;
    function tick() {
      if (!paused) updateTelemetry();
      rafId = requestAnimationFrame(tick);
    }

    // Pause when scrolled completely offscreen to save GPU/battery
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

    // Boot Episode 0 on vidA immediately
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
