'use strict';
(() => {
  const EPISODES = [
    {
      id: 'drawer',
      src: './site/media/cover_drawer.mp4?v=20261223r3',
      labelZh: '01 翻翻门',
      labelEn: '01 Flip Door',
      beats: [
        {
          at: 0.0,
          kind: 'fail',
          tagZh: 'Day 1 · 咦，拉不开？',
          tagEn: 'Day 1 · Huh? Stuck?',
          lineZh: '看起来像抽屉，机器人直拉两下愣住了：？',
          lineEn: 'Looks like a slider — robot pulls twice and goes ?'
        },
        {
          at: 2.2,
          kind: 'teach',
          tagZh: '小狐狸示范一下',
          tagEn: 'Fox shows once',
          lineZh: '「要抠着往下翻啦～」机器人照做立刻打开！',
          lineEn: '"Hook it and flip down~" — robot copies right away!'
        },
        {
          at: 5.2,
          kind: 'night',
          tagZh: '天黑啦 · 睡一觉',
          tagEn: 'Starry night · Zzz',
          lineZh: '记在小本本里了，窗外星星亮起，等天亮～',
          lineEn: 'Jotted into memory while stars twinkle outside~'
        },
        {
          at: 7.4,
          kind: 'day2',
          tagZh: '第 2 天 · 秒开！',
          tagEn: 'Day 2 · Nailed it!',
          lineZh: '小狐狸叉腰看戏，机器人自己一次就翻开啦 ✨',
          lineEn: 'Fox just watches — robot flips it open on try one ✨'
        }
      ]
    },
    {
      id: 'jar',
      src: './site/media/cover_jar.mp4?v=20261223r3',
      labelZh: '02 咖啡罐',
      labelEn: '02 Coffee Jar',
      beats: [
        {
          at: 0.0,
          kind: 'fail',
          tagZh: 'Day 1 · 盖子卡住啦',
          tagEn: 'Day 1 · Lid stuck!',
          lineZh: '侧面藏着小黄铜扣，机器人硬拔半天纹丝不动：？',
          lineEn: 'Tiny brass side latch keeps the lid locked tight ?'
        },
        {
          at: 2.2,
          kind: 'teach',
          tagZh: '踩上小凳教一次',
          tagEn: 'Step-stool lesson',
          lineZh: '小狐狸踩上木凳「啪」地拨开侧扣，盖子轻松掀开！',
          lineEn: 'Fox hops onto the stool, flicks the latch — pop!'
        },
        {
          at: 5.2,
          kind: 'night',
          tagZh: '天黑啦 · 睡一觉',
          tagEn: 'Starry night · Zzz',
          lineZh: '「先拨扣、再开盖」，偷偷背下来啦～',
          lineEn: '"Unlatch first, then lift" — safely remembered~'
        },
        {
          at: 7.4,
          kind: 'day2',
          tagZh: '第 2 天 · 自己搞定！',
          tagEn: 'Day 2 · All set!',
          lineZh: '第二天不用教，先拨扣再掀盖，一气呵成 ✨',
          lineEn: 'Next morning: unlatch, lift, zero help needed ✨'
        }
      ]
    },
    {
      id: 'bowls',
      src: './site/media/cover_bowls.mp4?v=20261223r3',
      labelZh: '03 粉碗紫碗',
      labelEn: '03 Which Bowl',
      beats: [
        {
          at: 0.0,
          kind: 'fail',
          tagZh: 'Day 1 · 放哪只呀？',
          tagEn: 'Day 1 · Which one?',
          lineZh: '粉碗还是紫碗？机器人举着红苹果小心发问：？',
          lineEn: 'Pink or purple? Robot holds the apple and asks ?'
        },
        {
          at: 2.2,
          kind: 'teach',
          tagZh: '指一下就懂了',
          tagEn: 'One happy point',
          lineZh: '小狐狸开心指指粉碗，红苹果稳稳落进去啦！',
          lineEn: 'Fox points happily to pink — apple lands right in!'
        },
        {
          at: 5.2,
          kind: 'night',
          tagZh: '天黑啦 · 睡一觉',
          tagEn: 'Starry night · Zzz',
          lineZh: '「以后苹果都放粉碗」，悄悄记住主人偏好～',
          lineEn: '"Apples go in the pink bowl" — tucked away overnight~'
        },
        {
          at: 7.4,
          kind: 'day2',
          tagZh: '第 2 天 · 默契满分！',
          tagEn: 'Day 2 · Zero asks!',
          lineZh: '第二天都不用问，直接放进最爱的粉碗 ✨',
          lineEn: 'No question asked — straight into the pink bowl ✨'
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

    // Expose clean API for interactive Easter eggs (switch episode, peek starry night!)
    window.__heroCinema = {
      loadEpisode: (i) => loadEpisode(i, true),
      peekNight: () => {
        const v = currentVideo();
        try { v.currentTime = 6.02; } catch (_) {}
        paused = false;
        const p = v.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
        syncMotionIcon();
        lastBeatKey = '';
        updateTelemetry();
      },
      getActiveIndex: () => activeIdx
    };

    syncLabels();
    env.onLanguage(syncLabels);
    tick();
  };
})();
