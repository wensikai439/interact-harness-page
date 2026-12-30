'use strict';
window.createLoop = function ({ $, tr, onLanguage, motion, playButton }) {
  const root = $('#loop');
  if (!root) return;
  const art = $('#loop-art');
  const artCap = $('#loop-art-cap');
  const video = $('#scene-film');
  const vidCap = $('#loop-vid-cap');
  const playBtn = $('#loop-play');
  const steps = [...root.querySelectorAll('#modes button')];

  const STAGES = [
    {
      duration: 9500,
      art: './site/media/arch_v6_guidance.png',
      artAltZh: '机器人经腕部深度扫描与人手点选准星锁定绿色目标方块',
      artAltEn: 'Robot combining wrist RGB-D scan and human click crosshair to lock the target block',
      artCapZh: '01 · 空间点选引导：点击画面即完成深度核验并直达末端执行',
      artCapEn: '01 · Spatial click guidance: depth-verified click pins steer execution directly',
      src: './qwen%20harness/demo/R1-Trash-L5-T1.mp4?v=20261230clean',
      poster: './qwen%20harness/docs/R1-Trash-L5-T1.jpg?v=20261230clean',
      vidCapZh: 'R1 Pro 真实 UI · 头部点选地板蓝罐并引导投放至垃圾桶',
      vidCapEn: 'Real R1 Pro UI · Clicking the floor can to guide grasping and bin disposal'
    },
    {
      duration: 10500,
      art: './site/media/inno_probe.webp',
      artAltZh: '机器人面对歧义目标发起克制短问，点选确认后直接执行',
      artAltEn: 'Robot asking a brief clarifying question under ambiguity, then executing after selection',
      artCapZh: '02 · 不确定时提问：遇阻先自救，确有歧义再开独立旁路轻问',
      artCapEn: '02 · Restrained questioning: self-recover first, ask once in an isolated side channel',
      src: './omni%20harness/demo/Point.mp4?v=20261230clean',
      poster: './qwen%20harness/docs/Point-UI.jpg?v=20261230clean',
      vidCapZh: '真实 UI · 机器人主动追问水果颜色偏好，人点选目标即执行',
      vidCapEn: 'Real UI · Robot asks for the fruit preference; user answers with a single click'
    },
    {
      duration: 9500,
      art: './site/media/arch_v6_memory.png',
      artAltZh: '已验稳的视觉锚点与越障绕行经验驱动机械爪零输入完成任务',
      artAltEn: 'Verified visual anchors and arched detour skills guiding zero-input execution',
      artCapZh: '03 · 物理验收与记忆：起提验稳后沉淀可执行技能，次轮零交互复用',
      artCapEn: '03 · Verified executable memory: lift-checked skills replay with zero new input',
      src: './qwen%20harness/demo/R1-Shoes-L7-T2.mp4?v=20261230clean',
      poster: './qwen%20harness/docs/R1-Shoes-L7-T2.jpg?v=20261230clean',
      vidCapZh: 'R1 Pro 真实 UI · 零交互读取冻结记忆库完成玄关鞋架整理',
      vidCapEn: 'Real R1 Pro UI · Strictly zero-input reuse of frozen skills in hallway shoe sorting'
    }
  ];

  let idx = 0;
  let playing = !motion.matches;
  let visible = false;
  let elapsed = 0;
  let lastTs = 0;
  let raf = 0;

  function renderText() {
    const s = STAGES[idx];
    art.alt = tr(s.artAltZh, s.artAltEn);
    artCap.textContent = tr(s.artCapZh, s.artCapEn);
    vidCap.textContent = tr(s.vidCapZh, s.vidCapEn);
    video.setAttribute('aria-label', vidCap.textContent);
    playButton(playBtn, playing);
  }

  function updateBars() {
    const dur = STAGES[idx].duration;
    const pct = Math.min(1, Math.max(0, elapsed / dur));
    steps.forEach((btn, i) => {
      const bar = btn.querySelector('.mech-step-bar');
      if (!bar) return;
      bar.style.transform = 'scaleX(' + (i < idx ? 1 : i === idx ? pct : 0).toFixed(4) + ')';
    });
  }

  function syncVideo() {
    if (playing && visible && !document.hidden) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }

  function showStage(nextIdx, resetTimer = true) {
    idx = (nextIdx + STAGES.length) % STAGES.length;
    if (resetTimer) elapsed = 0;
    const s = STAGES[idx];

    steps.forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === idx)));

    if (art.dataset.src !== s.art) {
      art.dataset.src = s.art;
      art.classList.remove('is-in');
      art.src = s.art;
      void art.offsetWidth;
      art.classList.add('is-in');
    }

    if (video.dataset.src !== s.src) {
      video.dataset.src = s.src;
      video.pause();
      video.poster = s.poster;
      video.src = s.src;
      video.currentTime = 0;
      video.load();
    } else if (resetTimer) {
      try { video.currentTime = 0; } catch (_) {}
    }

    renderText();
    updateBars();
    syncVideo();
  }

  function tick(ts) {
    if (!playing || !visible || document.hidden) {
      lastTs = 0;
      raf = 0;
      return;
    }
    if (!lastTs) lastTs = ts;
    elapsed += Math.min(120, ts - lastTs);
    lastTs = ts;
    if (elapsed >= STAGES[idx].duration) {
      showStage(idx + 1, true);
    } else {
      updateBars();
    }
    raf = requestAnimationFrame(tick);
  }

  function syncLoop() {
    cancelAnimationFrame(raf);
    raf = 0;
    lastTs = 0;
    syncVideo();
    if (playing && visible && !document.hidden && !motion.matches) {
      raf = requestAnimationFrame(tick);
    }
    playButton(playBtn, playing);
  }

  steps.forEach((btn, i) => {
    btn.addEventListener('click', () => {
      showStage(i, true);
      syncLoop();
    });
  });

  playBtn.addEventListener('click', () => {
    playing = !playing;
    syncLoop();
  });

  video.addEventListener('loadeddata', syncVideo);
  video.addEventListener('ended', () => {
    if (playing && visible && !motion.matches) {
      showStage(idx + 1, true);
    }
  });

  document.addEventListener('visibilitychange', syncLoop);
  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    syncLoop();
  }, { threshold: 0.12 }).observe(root);

  onLanguage(renderText);
  showStage(0, true);
  syncLoop();
};
