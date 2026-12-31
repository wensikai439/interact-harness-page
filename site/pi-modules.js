'use strict';
window.createPiModules = function ({ $, tr, onLanguage }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  /* ==========================================================================
     6 Real Web UI Rollouts — Clean 3D Curved Cinema Ribbon (RUABench Watch-
     Every-Rollout fluidity adapted to Warm Gallery Paper + Mineral Sage)
     ========================================================================== */
  const DEMOS = [
    {
      id: 'r1-trash',
      dur: '0:11',
      tag: 'R1 Pro · BEHAVIOR-1K',
      kpiZh: 'Q 0.333 vs 基线 0.000',
      kpiEn: 'Q 0.333 vs 0.000',
      titleZh: '一点即达，底盘随动',
      titleEn: 'Pin once. Steer the base.',
      subZh: '点选地面蓝罐生成红准星，驱动轮式底盘靠近抓取并入桶。',
      subEn: 'Click the floor can in live UI to drive, grasp, and dispose.',
      src: './qwen%20harness/demo/R1-Trash-L5-T1.mp4?v=20261230clean',
      poster: './qwen%20harness/docs/R1-Trash-L5-T1.jpg?v=20261230clean'
    },
    {
      id: 'r1-servo',
      dur: '0:59',
      tag: 'R1 Pro · BEHAVIOR-1K',
      kpiZh: '连续 3 点 · 转向 90°',
      kpiEn: '3 chained pins · 90° turn',
      titleZh: '连续点选，长程巡航',
      titleEn: 'Chain pins. Cross the room.',
      subZh: '依次点选地面落点、转向书架 90° 并指定左手抓书。',
      subEn: 'Pin floor waypoint, turn 90° to shelf, then pin target book.',
      src: './qwen%20harness/demo/R1-Servo.mp4?v=20261230clean',
      poster: './qwen%20harness/docs/R1-Servo-UI.jpg?v=20261230clean'
    },
    {
      id: 'point-ask',
      dur: '0:30',
      tag: 'YAM · ABC',
      kpiZh: '临时旁路 · +0 词元残留',
      kpiEn: 'Side probe · +0 tok',
      titleZh: '歧义轻问，点选即答',
      titleEn: 'Ask once. Answer by click.',
      subZh: '指令模糊时开临时旁路问偏好，点选目标水果即执行。',
      subEn: 'Ambiguous request triggers one disposable probe; click executes.',
      src: './omni%20harness/demo/Point.mp4?v=20261230clean',
      poster: './qwen%20harness/docs/Point-UI.jpg?v=20261230clean'
    },
    {
      id: 'r1-keys',
      dur: '0:26',
      tag: 'R1 Pro · Mobile',
      kpiZh: '864 ms 响应 · 零误抓',
      kpiEn: '864 ms response · 0 miss',
      titleZh: '实时问答，听令靠台',
      titleEn: 'See live. Approach on cue.',
      subZh: '头部视角实时作答杯色，响应短指令平移底盘靠台而不误抓。',
      subEn: 'Answers cup color from head view and approaches on command.',
      src: './omni%20harness/demo/R1-Keys.mp4?v=20261230clean',
      poster: './qwen%20harness/docs/R1-Keys.jpg?v=20261230clean'
    },
    {
      id: 'r1-shoes',
      dur: '0:10',
      tag: 'R1 Pro · BEHAVIOR-1K',
      kpiZh: '0 / 0 交互 · Q 0.100',
      kpiEn: '0 / 0 input · Q 0.100',
      titleZh: '零交互，复现旧技能',
      titleEn: 'Zero input. Verified reuse.',
      subZh: '0/0 交互只读冻结库并展示记忆抽屉，自主穿过玄关放鞋上架。',
      subEn: '0/0 input loads frozen skills across the hallway (vs text-only 0.000).',
      src: './qwen%20harness/demo/R1-Shoes-L7-T2.mp4?v=20261230clean',
      poster: './qwen%20harness/docs/R1-Shoes-L7-T2.jpg?v=20261230clean'
    },
    {
      id: 'libero-pair',
      dur: '0:16',
      tag: 'Franka · LIBERO-Pro',
      kpiZh: '0 交互提速 7.9×',
      kpiEn: '7.9× faster · 0-int',
      titleZh: '双点入库，次轮快 7.9×',
      titleEn: 'Pair once. Replay 7.9× faster.',
      subZh: '单次抓→放双点配对验稳入库，次轮双视口严格 0 交互复现。',
      subEn: 'Single paired pick-place pin, then strictly 0-input dual-view replay.',
      src: './qwen%20harness/demo/Libero-SpatialLan-3Arm.mp4?v=20261230clean',
      poster: './qwen%20harness/docs/Libero-SpatialLan-3Arm.jpg?v=20261230clean'
    }
  ];

  const cinemaStage = $('#demo-grid');
  const cinemaTrack = $('#cinema-track');
  const cinemaCaption = $('.cinema-caption');
  const cinemaTag = $('#cinema-tag');
  const cinemaKpi = $('#cinema-kpi');
  const cinemaTitle = $('#cinema-title');
  const cinemaSub = $('#cinema-sub');
  const demoPrev = $('#demo-prev');
  const demoNext = $('#demo-next');
  const demoCounter = $('#demo-counter');
  const demoDots = $('#demo-dots');
  const modal = $('#demo-modal');
  const modalVid = $('#demo-modal-video');
  const modalTitle = $('#demo-modal-title');
  const modalMeta = $('#demo-modal-meta');
  const modalNote = $('#demo-modal-note');
  const modalClose = $('#demo-modal-close');
  const modalPrev = $('#demo-modal-prev');
  const modalNext = $('#demo-modal-next');

  const slides = [];
  const dotBtns = [];
  const N = DEMOS.length;
  let pos = 0;
  let target = 0;
  let activeIdx = 0;
  let stageVisible = false;
  let modalOpen = false;
  let activeModalIdx = -1;
  let lastTrigger = null;
  let suppressClickUntil = 0;

  function mod(i) { return ((i % N) + N) % N; }

  function syncCaption(animate = false) {
    const d = DEMOS[activeIdx];
    if (!d) return;
    if (demoCounter) demoCounter.textContent = String(activeIdx + 1).padStart(2, '0') + ' / ' + String(N).padStart(2, '0');
    if (cinemaTag) cinemaTag.textContent = d.tag;
    if (cinemaKpi) cinemaKpi.textContent = tr(d.kpiZh, d.kpiEn);
    if (cinemaTitle) cinemaTitle.textContent = tr(d.titleZh, d.titleEn);
    if (cinemaSub) cinemaSub.textContent = tr(d.subZh, d.subEn);
    dotBtns.forEach((b, i) => b.setAttribute('aria-selected', String(i === activeIdx)));
    if (animate && cinemaCaption) {
      cinemaCaption.classList.remove('is-swap');
      void cinemaCaption.offsetWidth;
      cinemaCaption.classList.add('is-swap');
    }
    if (modalOpen && activeModalIdx >= 0) {
      const md = DEMOS[activeModalIdx];
      modalTitle.textContent = tr(md.titleZh, md.titleEn);
      modalNote.textContent = tr(md.subZh, md.subEn);
    }
  }

  function syncPlayback() {
    slides.forEach((st, i) => {
      const isCenter = i === activeIdx;
      st.el.classList.toggle('is-center', isCenter);
      if (isCenter && stageVisible && !modalOpen && !document.hidden && !reduced.matches) {
        st.video.play().catch(() => {});
      } else {
        try { st.video.pause(); } catch (_) {}
      }
    });
  }

  function goTo(newTarget) {
    target = newTarget;
    const nextIdx = mod(Math.round(target));
    if (nextIdx !== activeIdx) {
      activeIdx = nextIdx;
      syncCaption(true);
      syncPlayback();
    }
    if (reduced.matches) {
      pos = target;
      layoutSlides();
    }
  }

  function shortestStep(idx) {
    const cur = mod(Math.round(target));
    let diff = idx - cur;
    if (diff > N / 2) diff -= N;
    if (diff < -N / 2) diff += N;
    goTo(Math.round(target) + diff);
  }

  function layoutSlides() {
    if (!cinemaStage || !slides.length) return;
    if (cinemaStage.scrollLeft) cinemaStage.scrollLeft = 0;
    const cardW = slides[0].el.offsetWidth || 540;
    slides.forEach((st, i) => {
      let d = (i - pos) % N;
      if (d > N / 2) d -= N;
      if (d < -N / 2) d += N;
      const ad = Math.abs(d);
      const sign = d < 0 ? -1 : 1;
      const xFrac = ad <= 1 ? ad * 0.72 : 0.72 + (ad - 1) * 0.50;
      const xPx = sign * xFrac * cardW;
      const zPx = -Math.pow(ad, 1.35) * 140;
      const rotY = Math.max(-34, Math.min(34, -d * 18));
      const scale = Math.max(0.68, 1 - ad * 0.14);
      const opacity = ad > 2.35 ? 0 : Math.max(0, 1 - Math.pow(ad / 2.55, 1.5));
      const zIdx = Math.round(50 - ad * 10);

      st.el.style.transform =
        'translate3d(calc(-50% + ' + xPx.toFixed(1) + 'px), -50%, ' + zPx.toFixed(1) + 'px) ' +
        'rotateY(' + rotY.toFixed(2) + 'deg) scale(' + scale.toFixed(4) + ')';
      st.el.style.opacity = opacity.toFixed(3);
      st.el.style.zIndex = String(zIdx);
      st.el.style.pointerEvents = opacity < 0.08 ? 'none' : 'auto';
    });
  }

  function showModalIndex(idx, syncTime = false) {
    activeModalIdx = mod(idx);
    const st = slides[activeModalIdx];
    const d = st.demo;
    modalMeta.textContent = d.tag + '  ·  ' + String(activeModalIdx + 1).padStart(2, '0') + ' / ' + String(N).padStart(2, '0');
    modalTitle.textContent = tr(d.titleZh, d.titleEn);
    modalNote.textContent = tr(d.subZh, d.subEn);
    modalVid.poster = d.poster;
    if (modalVid.dataset.src !== d.src) {
      modalVid.dataset.src = d.src;
      modalVid.src = d.src;
    }
    try { modalVid.currentTime = syncTime ? (st.video.currentTime || 0) : 0; } catch (_) {}
    modalVid.play().catch(() => {});
  }

  function openModal(idx) {
    if (!modal || !modalVid) return;
    lastTrigger = slides[idx].el;
    modalOpen = true;
    syncPlayback();
    showModalIndex(idx, true);
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    if (modalClose) modalClose.focus();
  }

  function closeModal() {
    if (!modal || !modalOpen) return;
    modalOpen = false;
    activeModalIdx = -1;
    try { modalVid.pause(); } catch (_) {}
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    syncPlayback();
    if (lastTrigger) lastTrigger.focus({ preventScroll: true });
  }

  if (modal) {
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
    if (modalClose) modalClose.addEventListener('click', closeModal);
    if (modalPrev) modalPrev.addEventListener('click', () => showModalIndex(activeModalIdx - 1, false));
    if (modalNext) modalNext.addEventListener('click', () => showModalIndex(activeModalIdx + 1, false));
    document.addEventListener('keydown', e => {
      if (!modalOpen) return;
      if (e.key === 'Escape') closeModal();
      else if (e.key === 'ArrowLeft') showModalIndex(activeModalIdx - 1, false);
      else if (e.key === 'ArrowRight') showModalIndex(activeModalIdx + 1, false);
    });
  }

  if (cinemaStage && cinemaTrack) {
    DEMOS.forEach((demo, idx) => {
      const el = document.createElement('article');
      el.className = 'cinema-slide' + (idx === 0 ? ' is-center' : '');
      el.tabIndex = 0;
      el.setAttribute('role', 'button');
      el.innerHTML = `
        <video class="cinema-vid" muted loop playsinline preload="metadata" poster="${demo.poster}" src="${demo.src}"></video>
        <span class="cinema-dur">${demo.dur}</span>
        <div class="cinema-prog" aria-hidden="true"><i class="cinema-prog-fill"></i></div>`;

      const st = {
        demo,
        el,
        video: el.querySelector('.cinema-vid'),
        progFill: el.querySelector('.cinema-prog-fill')
      };

      function activate() {
        if (performance.now() < suppressClickUntil) return;
        if (idx === activeIdx) openModal(idx);
        else shortestStep(idx);
      }
      el.addEventListener('click', activate);
      el.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(); }
      });

      slides.push(st);
      cinemaTrack.appendChild(el);

      if (demoDots) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'demo-reel-dot';
        dot.setAttribute('role', 'tab');
        dot.setAttribute('aria-selected', String(idx === 0));
        dot.setAttribute('aria-label', (idx + 1) + ' / ' + N);
        dot.addEventListener('click', () => shortestStep(idx));
        demoDots.appendChild(dot);
        dotBtns.push(dot);
      }
    });

    if (demoPrev) demoPrev.addEventListener('click', e => { e.stopPropagation(); goTo(Math.round(target) - 1); });
    if (demoNext) demoNext.addEventListener('click', e => { e.stopPropagation(); goTo(Math.round(target) + 1); });

    // Smooth pointer drag-to-spin with velocity inertia (mouse + touch)
    let dragging = false, dragStartX = 0, dragStartPos = 0, dragMoved = false, lastX = 0, lastT = 0, velocity = 0;
    cinemaStage.addEventListener('pointerdown', e => {
      if (e.target.closest('.cinema-arrow')) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dragging = true;
      dragMoved = false;
      dragStartX = lastX = e.clientX;
      dragStartPos = pos;
      lastT = performance.now();
      velocity = 0;
      cinemaStage.classList.add('is-dragging');
    });
    addEventListener('pointermove', e => {
      if (!dragging) return;
      const dx = e.clientX - dragStartX;
      if (Math.abs(dx) > 6) dragMoved = true;
      if (!dragMoved) return;
      const now = performance.now();
      const dt = Math.max(8, now - lastT);
      const cardW = slides[0].el.offsetWidth || 540;
      velocity = -((e.clientX - lastX) / (cardW * 0.72)) / (dt / 1000);
      lastX = e.clientX;
      lastT = now;
      pos = target = dragStartPos - dx / (cardW * 0.72);
      const liveIdx = mod(Math.round(pos));
      if (liveIdx !== activeIdx) {
        activeIdx = liveIdx;
        syncCaption(false);
        syncPlayback();
      }
    });
    addEventListener('pointerup', () => {
      if (!dragging) return;
      dragging = false;
      cinemaStage.classList.remove('is-dragging');
      if (dragMoved) {
        suppressClickUntil = performance.now() + 220;
        const clampedV = Math.max(-2.4, Math.min(2.4, velocity));
        goTo(Math.round(pos + clampedV * 0.16));
      }
    });

    // Horizontal trackpad / shift-wheel swipe support
    let wheelLock = 0;
    cinemaStage.addEventListener('wheel', e => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 12) return;
      e.preventDefault();
      const now = performance.now();
      if (now < wheelLock) return;
      wheelLock = now + 260;
      goTo(Math.round(target) + (e.deltaX > 0 ? 1 : -1));
    }, { passive: false });

    const io = new IntersectionObserver(entries => {
      stageVisible = entries[0] && entries[0].isIntersecting;
      syncPlayback();
    }, { rootMargin: '80px 0px', threshold: 0.12 });
    io.observe(cinemaStage);

    document.addEventListener('visibilitychange', syncPlayback);
    addEventListener('resize', layoutSlides);

    function tickCinema() {
      if (!dragging) {
        const diff = target - pos;
        if (Math.abs(diff) > 0.0008) {
          pos += diff * 0.14;
          layoutSlides();
        } else if (pos !== target) {
          pos = target;
          layoutSlides();
        }
      } else {
        layoutSlides();
      }
      const cur = slides[activeIdx];
      if (cur && stageVisible && !modalOpen && !document.hidden) {
        const dur = cur.video.duration && isFinite(cur.video.duration) && cur.video.duration > 0 ? cur.video.duration : 12;
        const pct = Math.max(0, Math.min(1, (cur.video.currentTime || 0) / dur));
        cur.progFill.style.transform = 'scaleX(' + pct.toFixed(4) + ')';
      }
      requestAnimationFrame(tickCinema);
    }

    function syncSlideLabels() {
      slides.forEach((st, i) => {
        st.el.setAttribute('aria-label', tr(st.demo.titleZh, st.demo.titleEn) + ' — ' + st.demo.tag);
      });
      syncCaption(false);
    }
    syncSlideLabels();
    onLanguage(syncSlideLabels);
    layoutSlides();
    tickCinema();
  }

  /* ==========================================================================
     Benchmark Explorer & Embodiment Charts
     ========================================================================== */
  let chartRaf = 0, embMode = 'compare';

  function showChartTip(e, txt) {
    if (typeof window.showFigTip === 'function') window.showFigTip(e, txt);
  }

  function charts() {
    const { rate, baseRate, tasks } = window.abcResults;
    const abc = [
      [tr('全100对', 'All 100'), baseRate, rate],
      [tr('抽屉', 'Drawer'), tasks[0].baseRate, tasks[0].rate]
    ];
    const dojo = [
      [tr('8类核心', '8-Cat Core'), 12.5, 62.5],
      [tr('0交互转化', '0-Int T2'), 20.0, 100.0]
    ];
    const libero = [
      [tr('全151项', 'All 151'), 68.2, 74.8],
      [tr('任务OOD', 'Task 36'), 58.3, 77.8]
    ];
    const rde = [
      [tr('3组D2满意', '3-Seed Sat'), 23.7, 47.3],
      [tr('D2峰值', 'D2 Peak'), 45.5, 81.8]
    ];
    const r1 = [
      [tr('全5类主配', '5-Cat (6)'), 0, 50.0],
      [tr('全9场景', 'All 9'), 0, 33.3]
    ];
    return [
      {
        q: tr('交互如何提高成功率？', 'How much does interaction lift success?'),
        note: tr('ABC 72→82%（0 退步）；Dojo 8 类 5×；LIBERO 全 151 项 68.2→74.8%（任务 +19.5 pp）；B1K 0→50%。',
                 'ABC 72→82% (0 reg), Dojo 8-cat 5×, LIBERO all 151 68.2→74.8% (Task +19.5 pp), B1K 0→50%.'),
        title: tr('任务成功率：裸基线 vs + Harness', 'Success Rate: Baseline vs + Harness'),
        legendBase: tr('裸基线 (T0)', 'Baseline (T0)'),
        legendHar: tr('+ Harness', '+ Harness'),
        mode: 'higher',
        bars: [
          ['ABC 100', baseRate, rate, '+10 pp'],
          [tr('Dojo 8类', 'Dojo 8-Cat'), 12.5, 62.5, '5.0× (+50 pp)'],
          [tr('LIB 任务36', 'LIB Task 36'), 58.3, 77.8, '+19.5 pp'],
          [tr('B1K 全5类', 'B1K 5-Cat'), 0.0, 50.0, '+50 pp (3/6)']
        ]
      },
      {
        q: tr('如何压缩耗时与成本？', 'How much faster and cheaper?'),
        note: tr('0 交互微技能提速至 21.4×（LIBERO 全 151 最高 9.9×）、省词元 44.1×，RDE 掉落 −75%。',
                 '0-input skills cut time up to 21.4× (9.9× on LIBERO-151), tokens 44.1×, and RDE drops −75%.'),
        title: tr('残余执行成本（基线 = 100%，越低越快）', 'Residual Cost vs Baseline (= 100%, lower is faster)'),
        legendBase: tr('基线 (100%)', 'Baseline (100%)'),
        legendHar: tr('+ Harness', '+ Harness'),
        mode: 'lower',
        bars: [
          [tr('Dojo 耗时', 'Dojo Time'), 100.0, 4.7, tr('21.4× 快', '21.4× faster'), '3429s', '160s'],
          [tr('LIB 耗时', 'LIB Time'), 100.0, 10.1, tr('9.9× 快', '9.9× faster'), '2344s', '237s'],
          [tr('生成词元', 'Gen Tok'), 100.0, 2.3, tr('44.1× 省', '44.1× fewer'), '94.4k', '2.1k'],
          [tr('RDE 掉落', 'RDE Drops'), 100.0, 25.0, '−75%', tr('12次', '12'), tr('3次', '3')]
        ]
      },
      {
        q: tr('为何胜过纯文本记忆？', 'Why executable over text-only memory?'),
        note: tr('同冻结库严格 0 交互：Dojo +80 pp，LIBERO Obj-Task +20 pp / Spa-Swap +12.5 pp，鞋架 0.10 vs 0.00。',
                 'Same frozen DB, 0 input: Dojo +80 pp, LIBERO Obj-Task +20 pp / Spa-Swap +12.5 pp, Shoes 0.10 vs 0.00.'),
        title: tr('同冻结库 0 交互：纯文本 vs 可执行记忆', 'Frozen-DB 0-Input: Text-Only vs Executable'),
        legendBase: tr('纯文本', 'Text-Only'),
        legendHar: tr('可执行记忆', 'Executable'),
        mode: 'higher',
        bars: [
          [tr('Dojo 5胜局', 'Dojo 5/5'), 20.0, 100.0, '+80 pp'],
          [tr('LIB Obj-Task', 'LIB Obj-Task'), 70.0, 90.0, '+20 pp'],
          [tr('LIB Spa-Swap', 'LIB Spa-Swap'), 37.5, 50.0, '+12.5 pp'],
          [tr('B1K 鞋架', 'B1K Shoes'), 0.0, 10.0, '0.10 vs 0', '0.00', '0.10']
        ]
      },
      ['ABC · YAM', abc, '#a5bc8d'],
      ['RoboDojo · ARX X5', dojo, '#F2CB46'],
      ['LIBERO-Pro · Franka', libero, '#7fb3c8'],
      ['RDE · 3 Seeds (18d)', rde, '#92bfa0'],
      ['BEHAVIOR-1K · R1', r1, '#e39582']
    ];
  }

  const list = $('#pi1-q-list');
  const legendEl = $('#pi1-ablation-legend');
  let question = 0;
  const fmt = v => Number(v.toFixed(1)) + '%';
  const plots = new WeakMap();
  const animHandles = new WeakMap();

  function animateSvgNumbers(el) {
    if (reduced.matches) return;
    const prev = animHandles.get(el);
    if (prev) cancelAnimationFrame(prev);
    const nums = [...el.querySelectorAll('text[data-val]')].map(node => ({
      node, target: parseFloat(node.dataset.val), delay: parseFloat(node.dataset.delay || '0')
    }));
    if (!nums.length) return;
    const t0 = performance.now();
    function step(now) {
      let alive = false;
      for (const { node, target, delay } of nums) {
        const u = Math.min(1, Math.max(0, (now - t0 - delay) / 480));
        if (u < 1) alive = true;
        const eased = 1 - (1 - u) ** 3;
        node.textContent = fmt(target * eased);
      }
      if (alive) animHandles.set(el, requestAnimationFrame(step));
    }
    animHandles.set(el, requestAnimationFrame(step));
  }

  function replaySvg(el) {
    el.classList.remove('plotted');
    void el.getBoundingClientRect();
    el.classList.add('plotted');
    animateSvgNumbers(el);
  }

  function plot(el, sets, focus, forceReplay = false, mode = 'higher') {
    const stack = !focus && el.clientWidth < 660;
    const w = focus ? 490 : stack ? 460 : 1020;
    const h = focus ? 292 : 276;
    const topPad = focus ? 68 : 54;
    const botPad = 40;
    const y = v => h - botPad - (h - topPad - botPad) * v / 100;
    let svg = '', start = 50, labels = [];
    const text = (x, yPos, s, size = 12.5, color = 'currentColor', extra = '') =>
      '<text x="' + x + '" y="' + yPos + '" fill="' + color + '" font-size="' + size + '" text-anchor="middle"' + extra + '>' + s + '</text>';
    const rect = (x, yPos, rw, rh, fill, stroke = 'none') =>
      '<rect x="' + x + '" y="' + yPos + '" width="' + rw + '" height="' + rh + '" rx="4" fill="' + fill + '" stroke="' + stroke + '"/>';
    const count = sets.reduce((n, s) => n + s[1].length, 0);
    const baseOnly = !focus && embMode === 'base';

    sets.forEach(([title, bars, fill], group) => {
      if (stack) start = 50;
      const step = (w - 64) / (stack ? bars.length : count);
      svg += '<g transform="translate(0 ' + (stack ? h * group : 0) + ')">';
      if (!focus) svg += text(start + step * bars.length / 2, 19, title, 13);
      if (!group || stack) for (const v of [0, 25, 50, 75, 100]) {
        svg += text(23, y(v) + 4, v + '%', 11) + '<path stroke="currentColor" opacity=".14" stroke-dasharray="3 4" d="M50 ' + y(v) + ' H' + (w - 14) + '"/>';
      }
      bars.forEach(([name, base, value, tag, baseTxt, harTxt]) => {
        const cx = start + step / 2, dx = focus ? 22 : 16, bw = focus ? 34 : 22;
        const x1 = cx - dx, x2 = base === null ? cx : cx + dx;
        const shownVal = baseOnly ? 0 : value;
        const bLabel = baseTxt || fmt(base);
        const hLabel = harTxt || fmt(shownVal);
        const tipMsg = name + ': ' + (base === null ? hLabel : bLabel + ' → ' + hLabel) + (tag ? ' (' + tag + ')' : value > base ? ' (+' + parseFloat((value - base).toFixed(1)) + ' pp)' : '');

        function bar(x, v, paint, isHar, customLabel) {
          const top = y(v), height = Math.max(0, y(0) - top);
          const drawH = v > 0 ? Math.max(4, height) : 0;
          const drawTop = y(0) - drawH;
          const delay = Math.round(start / w * 200 + (isHar ? 55 : 0));
          const valAttr = customLabel ? '' : ' data-val="' + v + '" data-delay="' + delay + '"';
          const dispText = customLabel || fmt(v);
          svg += '<g class="bar-group' + (isHar && baseOnly ? ' dimmed' : '') + '" tabindex="0" data-tip="' + tipMsg.replace(/"/g, '&quot;') + '" aria-label="' + tipMsg.replace(/"/g, '&quot;') + '" style="--delay:' + delay + 'ms"><g class="column">';
          if (drawH) svg += rect(x - bw / 2, drawTop, bw, drawH, paint, isHar ? 'rgba(20,20,19,.24)' : 'rgba(20,20,19,.10)');
          else svg += '<line x1="' + (x - bw / 2) + '" y1="' + y(0) + '" x2="' + (x + bw / 2) + '" y2="' + y(0) + '" stroke="currentColor" stroke-width="1.5" opacity=".35"/>';
          svg += '</g>' + text(x, drawTop - 6, dispText, focus ? 11.5 : 10.5, isHar ? 'var(--ink)' : 'var(--muted)', valAttr + (isHar ? ' font-weight="700"' : '')) + '</g>';
        }
        if (base !== null) bar(x1, base, '#c7cbd1', false, baseTxt);
        bar(x2, shownVal, fill, true, harTxt);
        labels.push(tipMsg);

        if (focus && tag) {
          const bwTag = Math.max(66, tag.length * 7.1 + 16);
          if (mode === 'lower' && base !== null) {
            const topY = y(base) - 24;
            const lowY = Math.min(y(0) - 22, y(value) - 22);
            svg += '<g class="delta">';
            svg += '<path d="M' + x1 + ' ' + (y(base) - 18) + ' V' + topY + ' H' + x2 + ' V' + lowY + ' m-4 -5 l4 5 4 -5" stroke="currentColor" opacity=".7" stroke-width="1.3" stroke-dasharray="3 2" fill="none"/>';
            svg += rect(cx - bwTag / 2, topY - 21, bwTag, 19, '#1f1e1b', 'rgba(244,242,237,.22)') + text(cx, topY - 8, tag, 10.5, '#F2CB46', ' font-weight="700"') + '</g>';
          } else if (base !== null) {
            const peak = Math.max(base, value);
            const level = Math.max(26, y(peak) - 24);
            svg += '<g class="delta">';
            svg += '<path d="M' + x1 + ' ' + (y(base) - 18) + ' V' + level + ' H' + x2 + ' m-4 -3.5 l4 3.5 -4 3.5" stroke="currentColor" opacity=".7" stroke-width="1.2" stroke-dasharray="3 2" fill="none"/>';
            svg += rect(cx - bwTag / 2, level - 20, bwTag, 19, '#1f1e1b', 'rgba(244,242,237,.22)') + text(cx, level - 7, tag, 10.5, '#F2CB46', ' font-weight="700"') + '</g>';
          }
        }
        svg += text(cx, h - 12, name, focus ? 12 : 11.5);
        start += step;
      });
      svg += '</g>';
    });
    el.setAttribute('viewBox', '0 0 ' + w + ' ' + (h * (stack ? sets.length : 1)));
    el.setAttribute('aria-label', labels.join(', '));
    const changed = plots.get(el) !== svg;
    if (changed || forceReplay) {
      plots.set(el, svg);
      el.innerHTML = svg;
      el.querySelectorAll('.bar-group').forEach(g => {
        g.addEventListener('pointermove', e => showChartTip(e, g.dataset.tip));
        g.addEventListener('pointerleave', () => showChartTip(null, ''));
      });
      if (el.classList.contains('plotted') || forceReplay) replaySvg(el);
    }
  }

  function render(forceReplay = false) {
    const data = charts();
    const qs = data.slice(0, 3);
    while (list.children.length > qs.length) list.lastChild.remove();
    qs.forEach((item, i) => {
      const btn = list.children[i] || list.appendChild(document.createElement('button'));
      btn.innerHTML = '<strong>' + item.q + '</strong>' + item.note;
      btn.setAttribute('aria-pressed', i === question);
      btn.onclick = () => { question = i; render(true); };
    });
    const cur = qs[question];
    $('#pi1-ablation-title').textContent = cur.title;
    if (legendEl) {
      legendEl.innerHTML = `<span><i class="lg-base"></i>${cur.legendBase}</span><span><i class="lg-har"></i>${cur.legendHar}</span>`;
    }
    plot($('#pi1-ablation-svg'), [[cur.title, cur.bars, '#F2CB46']], true, forceReplay, cur.mode);
    plot($('#pi1-emb-svg'), data.slice(3), false, forceReplay, 'higher');
  }

  const embControls = $('#emb-controls');
  if (embControls) {
    embControls.querySelectorAll('button[data-mode]').forEach(btn => {
      btn.onclick = () => {
        embMode = btn.dataset.mode;
        embControls.querySelectorAll('button[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        plot($('#pi1-emb-svg'), charts().slice(3), false, true, 'higher');
      };
    });
    const replayBtn = $('#emb-replay');
    if (replayBtn) replayBtn.onclick = () => {
      embMode = 'compare';
      embControls.querySelectorAll('button[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === 'compare')));
      plot($('#pi1-emb-svg'), charts().slice(3), false, true, 'higher');
    };
  }

  const chartObserver = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) {
      replaySvg(e.target);
      chartObserver.unobserve(e.target);
    }
  }, { threshold: 0.2 });
  for (const id of ['#pi1-emb-svg', '#pi1-ablation-svg']) chartObserver.observe($(id));
  new ResizeObserver(() => { cancelAnimationFrame(chartRaf); chartRaf = requestAnimationFrame(() => render(false)); }).observe($('#pi1-emb-svg').parentNode);
  render(false);
  onLanguage(() => render(false));
};
