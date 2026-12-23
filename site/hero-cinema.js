'use strict';
(() => {
  const EPISODES = [
    {
      id: 'drawer',
      src: './site/media/cover_drawer.mp4?v=20261223r3',
      labelZh: '01 翻转暗门',
      labelEn: '01 Flip-Down Drawer',
      beats: [
        {
          at: 0.0,
          kind: 'fail',
          tagZh: '第 1 天 · 裸策略受阻',
          tagEn: 'Day 1 · Policy Stalled',
          lineZh: '顶沿抠手凹槽像平拉抽屉，机器人水平硬拉打滑亮出 ?',
          lineEn: 'Recessed pull looks like a slider — horizontal pull fails ?'
        },
        {
          at: 2.2,
          kind: 'teach',
          tagZh: '教一次 · 当场成功',
          tagEn: 'Shown Once · Instant Fix',
          lineZh: '小狐狸拉住凹槽向下翻转打开示范，机器人立刻学会',
          lineEn: 'Fox hooks the recess & flips it down — robot mirrors right away'
        },
        {
          at: 5.2,
          kind: 'night',
          tagZh: '日落入夜 · 次日日出',
          tagEn: 'Sunset · Night · Day 2',
          lineZh: '下翻弧线轨迹偏置自动凝结进可执行记忆库',
          lineEn: 'Flip-down arc trajectory saved into executable memory'
        },
        {
          at: 7.4,
          kind: 'day2',
          tagZh: '第 2 天 · 零输入一次成功',
          tagEn: 'Day 2 · Zero-Input Success',
          lineZh: '小狐狸全程未出手，机器人首次尝试顺着凹槽一键翻开',
          lineEn: 'Zero intervention — robot flips cabinet open on try one'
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
          tagZh: '第 1 天 · 裸策略受阻',
          tagEn: 'Day 1 · Policy Stalled',
          lineZh: '咖啡罐带侧边黄铜暗扣，直拔木盖纹丝不动',
          lineEn: 'Hidden brass side latch blocks straight lid pull'
        },
        {
          at: 2.2,
          kind: 'teach',
          tagZh: '教一次 · 当场成功',
          tagEn: 'Shown Once · Instant Fix',
          lineZh: '小狐狸拨开侧扣示范一次，机器人当场掀盖成功',
          lineEn: 'Fox flicks the side latch — robot lifts lid cleanly'
        },
        {
          at: 5.2,
          kind: 'night',
          tagZh: '日落入夜 · 次日日出',
          tagEn: 'Sunset · Night · Day 2',
          lineZh: '先拨扣再掀盖的接触顺序写入场景记忆',
          lineEn: 'Unlatch-then-lift sequence saved to scene memory'
        },
        {
          at: 7.4,
          kind: 'day2',
          tagZh: '第 2 天 · 零输入一次成功',
          tagEn: 'Day 2 · Zero-Input Success',
          lineZh: '次日无需提醒，机器人主动先拨黄铜扣再顺手开盖',
          lineEn: 'Next morning, robot unlatches & opens autonomously'
        }
      ]
    },
    {
      id: 'bowls',
      src: './site/media/cover_bowls.mp4?v=20261223r3',
      labelZh: '03 粉紫碗偏好',
      labelEn: '03 Bowl Preference',
      beats: [
        {
          at: 0.0,
          kind: 'fail',
          tagZh: '第 1 天 · 歧义停顿发问',
          tagEn: 'Day 1 · Ambiguity Probe',
          lineZh: '桌上有粉碗与紫碗，机器人停在半空轻声亮出 ?',
          lineEn: 'Pink or purple bowl? Robot pauses & probes once'
        },
        {
          at: 2.2,
          kind: 'teach',
          tagZh: '指一次 · 当场放准',
          tagEn: 'One Point · Placed Right',
          lineZh: '小狐狸抬手指向粉碗，机器人立刻把红苹果放入',
          lineEn: 'Fox points to the pink bowl — apple placed right in'
        },
        {
          at: 5.2,
          kind: 'night',
          tagZh: '日落入夜 · 次日日出',
          tagEn: 'Sunset · Night · Day 2',
          lineZh: '“以后放粉碗”的个性化偏好跨夜保留',
          lineEn: 'Personal bowl preference persists overnight'
        },
        {
          at: 7.4,
          kind: 'day2',
          tagZh: '第 2 天 · 零输入零发问',
          tagEn: 'Day 2 · Zero-Question',
          lineZh: '第 2 天不再发问，机器人零输入直接放进粉碗',
          lineEn: 'No question needed — placed straight into pink bowl'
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
