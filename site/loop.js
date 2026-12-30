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
      art: './site/media/mech_stage1_steer.png?v=20261230v2',
      artAltZh: '空间点选与在途改向机制图：点击画面目标、8 ms 撤回旧轨迹并经深度核验直达末端执行',
      artAltEn: 'Spatial click steering diagram: live crosshair pin, 8 ms queue cancel, RGB-D depth check, and mid-run redirect',
      artCapZh: '01 · 点选与在途改口：8 ms 撤销待发队列，RGB-D 深度核验后直达末端执行',
      artCapEn: '01 · Click steering & mid-run redirect: 8 ms queue cancel, RGB-D depth check, immediate execution',
      src: './qwen%20harness/demo/R1-Trash-L5-T1.mp4?v=20261230clean',
      poster: './qwen%20harness/docs/R1-Trash-L5-T1.jpg?v=20261230clean',
      vidCapZh: 'R1 Pro 真实 UI · 头部点选地板蓝罐并引导底盘抓取投放',
      vidCapEn: 'Real R1 Pro UI · Clicking the floor can to guide mobile grasping and bin disposal'
    },
    {
      duration: 10500,
      art: './site/media/mech_stage2_probe.png?v=20261230v2',
      artAltZh: '遇阻自救与独立旁路提问机制图：先微抬腕视重看，仍存歧义时开启临时旁路提问并在答完后清空',
      artAltEn: 'Self-rescue and isolated side-channel probe diagram: lift-back re-look first, ask once in a disposable side channel, discard after answer',
      artCapZh: '02 · 自救与克制轻问：先微抬重看，确有歧义才开临时旁路短问、答完即释放（+0 词元残留）',
      artCapEn: '02 · Self-rescue & restrained probe: lift-back first, ask once in an isolated channel, discard immediately (+0 tok)',
      src: './omni%20harness/demo/Point.mp4?v=20261230clean',
      poster: './qwen%20harness/docs/Point-UI.jpg?v=20261230clean',
      vidCapZh: '真实 UI · 机器人主动追问水果颜色偏好，人点选目标即刻执行',
      vidCapEn: 'Real UI · Robot asks for the preferred fruit color; user answers with a single click'
    },
    {
      duration: 9500,
      art: './site/media/mech_stage3_memory.png?v=20261230v2',
      artAltZh: '物理验收与零输入技能复用机制图：起提核验入库视觉锚点与绕障技能，次轮零人工输入重锚定越障执行',
      artAltEn: 'Physical verification and zero-input reuse diagram: lift-checked visual anchors and obstacle detour skills replayed with 0 human input',
      artCapZh: '03 · 物理验收与双层记忆：仅起提验稳轨迹入库技能，次轮零交互按实时画面重锚定越障',
      artCapEn: '03 · Physical verification & executable memory: lift-checked skills re-anchor from live RGB-D with zero input',
      src: './qwen%20harness/demo/R1-Shoes-L7-T2.mp4?v=20261230clean',
      poster: './qwen%20harness/docs/R1-Shoes-L7-T2.jpg?v=20261230clean',
      vidCapZh: 'R1 Pro 真实 UI · 严格 0 交互读取冻结记忆库完成玄关鞋架整理',
      vidCapEn: 'Real R1 Pro UI · Strictly 0-input reuse of frozen skills in hallway shoe sorting'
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
