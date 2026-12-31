'use strict';
window.createPiModules = function ({ $, tr, onLanguage }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  /* ==========================================================================
     6 Real Web UI Rollouts — RUABench-style live telemetry cards adapted to our
     Warm Gallery Paper + Mineral Sage + Warm Gold editorial style
     ========================================================================== */
  const DEMOS = [
    {
      id: 'r1-trash',
      tag: 'R1 Pro · BEHAVIOR-1K',
      titleZh: '一点即达，底盘随动。',
      titleEn: 'Pin once. Steer the base.',
      subZh: '真实 UI 点选地面蓝罐，驱动轮式底盘靠近抓取并入桶（Q = 0.333 vs 基线 0.000）。',
      subEn: 'Click the floor can in live UI to drive, grasp, and dispose (Q = 0.333 vs 0.000).',
      src: './qwen%20harness/demo/R1-Trash-L5-T1.mp4?v=20261230clean',
      poster: './qwen%20harness/docs/R1-Trash-L5-T1.jpg?v=20261230clean',
      meterZh: '交互预算 · 1/5',
      meterEn: 'Interaction · 1/5',
      beats: [
        { at: 0.0, tone: 'coral', pillZh: '客厅视角 · 待指认', pillEn: 'Head RGB · Ready', wordZh: '观察。', wordEn: 'Observe.', metric: t => [t.toFixed(1) + 's', 'live'], fill: (t, d) => Math.min(0.28, (t / d) * 0.9) },
        { at: 2.6, tone: 'gold', pillZh: 'UI 红准星 · 3D 投影', pillEn: 'Click Pin · 3D RGB-D', wordZh: '点选。', wordEn: 'Pin.', metric: () => ['1 / 5', 'int'], fill: (t, d) => Math.min(0.72, t / d) },
        { at: 7.2, tone: 'sage', pillZh: '移动抓取 · 入桶验收', pillEn: 'Grasp · Verified', wordZh: '执行。', wordEn: 'Act.', metric: () => ['Q 0.333', 'vs 0.000'], fill: (t, d) => t / d }
      ]
    },
    {
      id: 'r1-servo',
      tag: 'R1 Pro · BEHAVIOR-1K',
      titleZh: '连续点选，长程巡航。',
      titleEn: 'Chain pins. Cross the room.',
      subZh: '依次点选地面落点、转向书架 90° 并指定左手抓书，全程实时点选牵引。',
      subEn: 'Pin a floor waypoint, turn 90° to the shelf, then pin the target book for left-arm grasp.',
      src: './qwen%20harness/demo/R1-Servo.mp4?v=20261230clean',
      poster: './qwen%20harness/docs/R1-Servo-UI.jpg?v=20261230clean',
      meterZh: '长程点选链',
      meterEn: 'Chained click pins',
      beats: [
        { at: 0.0, tone: 'gold', pillZh: '落点 1 · 底盘行进', pillEn: 'Pin 1 · Floor Waypoint', wordZh: '行进。', wordEn: 'Move.', metric: () => ['1 / 3', 'pins'], fill: (t, d) => t / d },
        { at: 18.0, tone: 'coral', pillZh: '落点 2 · 转向书架 90°', pillEn: 'Pin 2 · Rotate 90°', wordZh: '转向。', wordEn: 'Turn.', metric: () => ['2 / 3', '90° yaw'], fill: (t, d) => t / d },
        { at: 38.0, tone: 'sage', pillZh: '落点 3 · 左手抓书', pillEn: 'Pin 3 · Left-Arm Grasp', wordZh: '抓取。', wordEn: 'Grasp.', metric: () => ['3 / 3', 'locked'], fill: (t, d) => t / d }
      ]
    },
    {
      id: 'point-ask',
      tag: 'YAM · ABC',
      titleZh: '歧义轻问，点选即答。',
      titleEn: 'Ask once. Answer by click.',
      subZh: '指令模糊时开启临时旁路轻问颜色偏好，点选目标后旁路清空（+0 词元残留）。',
      subEn: 'Ambiguous goal opens one disposable side probe; clicking the fruit executes (+0 tok).',
      src: './omni%20harness/demo/Point.mp4?v=20261230clean',
      poster: './qwen%20harness/docs/Point-UI.jpg?v=20261230clean',
      meterZh: '临时旁路 · +0 词元',
      meterEn: 'Side-channel · +0 tok',
      beats: [
        { at: 0.0, tone: 'coral', pillZh: '歧义触发 · 旁路发问', pillEn: 'Ambiguity · Side Probe', wordZh: '轻问。', wordEn: 'Ask.', metric: () => ['Ask 1×', 'probe'], fill: (t, d) => t / d },
        { at: 9.0, tone: 'gold', pillZh: '点选目标 · 答完即清', pillEn: 'Click Target · Discard', wordZh: '指认。', wordEn: 'Click.', metric: () => ['+0 tok', 'context'], fill: (t, d) => t / d },
        { at: 18.0, tone: 'sage', pillZh: '主策略直达执行', pillEn: 'Policy Executing', wordZh: '执行。', wordEn: 'Act.', metric: () => ['19 / 20', 'probe acc'], fill: (t, d) => t / d }
      ]
    },
    {
      id: 'r1-keys',
      tag: 'R1 Pro · Mobile',
      titleZh: '实时问答，听令靠台。',
      titleEn: 'See live. Approach on cue.',
      subZh: '头部视角实时作答杯子颜色，响应短指令平移底盘靠台而不误抓。',
      subEn: 'Answers cup color from head view and translates base close without false grasp.',
      src: './omni%20harness/demo/R1-Keys.mp4?v=20261230clean',
      poster: './qwen%20harness/docs/R1-Keys.jpg?v=20261230clean',
      meterZh: '在途响应 · 864 ms',
      meterEn: 'Mid-run · 864 ms',
      beats: [
        { at: 0.0, tone: 'gold', pillZh: '头部视角 · 实时问答', pillEn: 'Head View · Live VQA', wordZh: '作答。', wordEn: 'Answer.', metric: t => [t.toFixed(1) + 's', 'VQA'], fill: (t, d) => t / d },
        { at: 9.0, tone: 'coral', pillZh: '短指令 · 靠台不抓', pillEn: 'Cue · Approach Only', wordZh: '靠台。', wordEn: 'Approach.', metric: () => ['864 ms', 'redirect'], fill: (t, d) => t / d },
        { at: 18.0, tone: 'sage', pillZh: '底盘到位 · 零误抓', pillEn: 'Base Aligned · Safe', wordZh: '到位。', wordEn: 'Ready.', metric: () => ['0 miss', 'safe'], fill: (t, d) => t / d }
      ]
    },
    {
      id: 'r1-shoes',
      tag: 'R1 Pro · BEHAVIOR-1K',
      titleZh: '零交互，复现旧技能。',
      titleEn: 'Zero input. Verified reuse.',
      subZh: '0/0 交互只读冻结记忆库并展示记忆抽屉，自主穿过玄关放鞋上架（Q = 0.100 vs 纯文本 0.000）。',
      subEn: '0/0 input loads frozen skills with live memory drawer (Q = 0.100 vs text-only 0.000).',
      src: './qwen%20harness/demo/R1-Shoes-L7-T2.mp4?v=20261230clean',
      poster: './qwen%20harness/docs/R1-Shoes-L7-T2.jpg?v=20261230clean',
      meterZh: '严格 0 交互复用',
      meterEn: 'Strict 0-input reuse',
      beats: [
        { at: 0.0, tone: 'gold', pillZh: '冻结记忆库 · 只读加载', pillEn: 'Frozen DB · Read-Only', wordZh: '冻结。', wordEn: 'Frozen.', metric: () => ['0 / 0', 'int'], fill: (t, d) => t / d },
        { at: 3.4, tone: 'sage', pillZh: 'RGB-D 活体视觉重锚', pillEn: 'Live RGB-D Re-Anchor', wordZh: '重锚。', wordEn: 'Anchor.', metric: () => ['0 / 0', 'auto'], fill: (t, d) => t / d },
        { at: 7.0, tone: 'sage', pillZh: '自主放鞋 · 纯文本 0.00', pillEn: 'Placed · Text-Only 0.00', wordZh: '复用。', wordEn: 'Reuse.', metric: () => ['Q 0.100', 'vs 0.000'], fill: (t, d) => t / d }
      ]
    },
    {
      id: 'libero-pair',
      tag: 'Franka · LIBERO-Pro',
      titleZh: '双点入库，次轮快 7.9×。',
      titleEn: 'Pair once. Replay 7.9× faster.',
      subZh: '单次抓→放双点配对验稳入库，次轮双视口严格 0 交互复现（1947s → 247s）。',
      subEn: 'Single paired pick-place pin, then strictly 0-input dual-view replay (1947s → 247s).',
      src: './qwen%20harness/demo/Libero-SpatialLan-3Arm.mp4?v=20261230clean',
      poster: './qwen%20harness/docs/Libero-SpatialLan-3Arm.jpg?v=20261230clean',
      meterZh: '耗时压缩 · 1947s → 247s',
      meterEn: 'Speedup · 1947s → 247s',
      beats: [
        { at: 0.0, tone: 'gold', pillZh: '阶段 1 · 抓放双点配对', pillEn: 'Stage 1 · Paired Pin', wordZh: '双点。', wordEn: 'Pair.', metric: () => ['1 pair', 'guided'], fill: (t, d) => t / d },
        { at: 5.5, tone: 'sage', pillZh: '阶段 2 · 0 交互双视口', pillEn: 'Stage 2 · 0-Input Replay', wordZh: '复现。', wordEn: 'Replay.', metric: (t, d) => { const u = Math.min(1, Math.max(0, (t - 5.5) / Math.max(1, d - 5.5))); return [(1 + 6.9 * u).toFixed(1) + '×', 'faster']; }, fill: (t, d) => t / d },
        { at: 11.5, tone: 'sage', pillZh: '耗时压减 87% · 纯文本 0/1', pillEn: '−87% Time · Text 0/1', wordZh: '7.9×。', wordEn: '7.9×.', metric: () => ['247s', 'vs 1947s'], fill: (t, d) => t / d }
      ]
    }
  ];

  const demoGrid = $('#demo-grid');
  const demoWrap = demoGrid ? demoGrid.parentElement : null;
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
  const cardState = [];
  let modalOpen = false;
  let activeModalIdx = -1;
  let lastTrigger = null;
  let suppressClickUntil = 0;

  function getBeat(demo, t) {
    let chosen = demo.beats[0];
    for (const b of demo.beats) if (t >= b.at) chosen = b;
    return chosen;
  }

  function updateCard(st) {
    const { demo, card, video, pillTxt, metricVal, metricUnit, wordEl, fillEl, seamEl } = st;
    const dur = video.duration && isFinite(video.duration) && video.duration > 0 ? video.duration : 12.0;
    const t = video.currentTime || 0;
    const beat = getBeat(demo, t);
    const beatKey = beat.at + ':' + document.documentElement.lang;
    const pct = Math.max(0, Math.min(1, beat.fill ? beat.fill(t, dur) : t / dur));

    if (st.lastBeat !== beatKey) {
      st.lastBeat = beatKey;
      card.dataset.tone = beat.tone;
      pillTxt.textContent = tr(beat.pillZh, beat.pillEn);
      wordEl.textContent = tr(beat.wordZh, beat.wordEn);
      wordEl.classList.remove('is-pop');
      void wordEl.offsetWidth;
      wordEl.classList.add('is-pop');
    }
    const [val, unit] = beat.metric(t, dur);
    if (st.lastMetric !== val + unit) {
      st.lastMetric = val + unit;
      metricVal.textContent = val;
      metricUnit.textContent = unit;
    }
    const sx = 'scaleX(' + pct.toFixed(4) + ')';
    fillEl.style.transform = sx;
    seamEl.style.transform = sx;
  }

  function syncDemoText() {
    for (const st of cardState) {
      st.meterLbl.textContent = tr(st.demo.meterZh, st.demo.meterEn);
      st.titleEl.textContent = tr(st.demo.titleZh, st.demo.titleEn);
      st.subEl.textContent = tr(st.demo.subZh, st.demo.subEn);
      st.openHint.textContent = tr('全屏观看 ↗', 'Watch full ↗');
      st.card.setAttribute('aria-label', tr(st.demo.titleZh, st.demo.titleEn) + ' — ' + st.demo.tag);
      st.lastBeat = '';
      updateCard(st);
    }
    if (modalOpen && activeModalIdx >= 0) {
      const d = DEMOS[activeModalIdx];
      modalTitle.textContent = tr(d.titleZh, d.titleEn);
      modalNote.textContent = tr(d.subZh, d.subEn);
    }
  }

  function showModalIndex(idx, syncTime = false) {
    const n = cardState.length;
    if (!n) return;
    activeModalIdx = ((idx % n) + n) % n;
    const st = cardState[activeModalIdx];
    modalMeta.textContent = st.demo.tag + '  ·  ' + (activeModalIdx + 1) + ' / ' + n;
    modalTitle.textContent = tr(st.demo.titleZh, st.demo.titleEn);
    modalNote.textContent = tr(st.demo.subZh, st.demo.subEn);
    modalVid.poster = st.demo.poster;
    if (modalVid.dataset.src !== st.demo.src) {
      modalVid.dataset.src = st.demo.src;
      modalVid.src = st.demo.src;
    }
    try { modalVid.currentTime = syncTime ? (st.video.currentTime || 0) : 0; } catch (_) {}
    modalVid.play().catch(() => {});
  }

  function openModal(st) {
    if (!modal || !modalVid) return;
    if (performance.now() < suppressClickUntil) return;
    lastTrigger = st.card;
    modalOpen = true;
    cardState.forEach(s => { try { s.video.pause(); } catch (_) {} });
    showModalIndex(cardState.indexOf(st), true);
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
    if (!reduced.matches && !document.hidden) {
      cardState.forEach(s => { if (s.visible) s.video.play().catch(() => {}); });
    }
    if (lastTrigger) lastTrigger.focus();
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

  if (demoGrid) {
    const dotBtns = [];
    let currentReelIdx = 0;

    function scrollToReel(idx) {
      const targetIdx = Math.max(0, Math.min(cardState.length - 1, idx));
      const card = cardState[targetIdx] && cardState[targetIdx].card;
      if (!card) return;
      demoGrid.scrollTo({
        left: Math.max(0, card.offsetLeft - 4),
        behavior: reduced.matches ? 'instant' : 'smooth'
      });
    }

    function syncReelChrome() {
      const maxScroll = Math.max(0, demoGrid.scrollWidth - demoGrid.clientWidth);
      const sl = demoGrid.scrollLeft;
      if (demoWrap) {
        demoWrap.style.setProperty('--fade-left', sl > 8 ? '1' : '0');
        demoWrap.style.setProperty('--fade-right', sl < maxScroll - 8 ? '1' : '0');
      }
      if (demoPrev) demoPrev.disabled = sl <= 8;
      if (demoNext) demoNext.disabled = sl >= maxScroll - 8;

      // Highlight cards visibly inside the filmstrip viewport & track leading index
      const gridRect = demoGrid.getBoundingClientRect();
      let bestIdx = 0;
      let bestDist = Infinity;
      cardState.forEach((st, i) => {
        const r = st.card.getBoundingClientRect();
        const visW = Math.max(0, Math.min(r.right, gridRect.right) - Math.max(r.left, gridRect.left));
        const inView = r.width > 0 && (visW / r.width) >= 0.45;
        st.card.classList.toggle('is-inview', inView);
        const dist = Math.abs(r.left - gridRect.left);
        if (dist < bestDist) { bestDist = dist; bestIdx = i; }
      });
      if (sl >= maxScroll - 8 && cardState.length) bestIdx = cardState.length - 1;
      currentReelIdx = bestIdx;
      if (demoCounter) demoCounter.textContent = (bestIdx + 1) + ' / ' + cardState.length;
      dotBtns.forEach((b, i) => b.setAttribute('aria-selected', String(i === bestIdx)));
    }

    const io = new IntersectionObserver(entries => {
      for (const e of entries) {
        const st = cardState.find(s => s.card === e.target);
        if (!st) continue;
        st.visible = e.isIntersecting;
        if (st.visible && !modalOpen && !document.hidden && !reduced.matches) {
          st.video.play().catch(() => {});
        } else {
          try { st.video.pause(); } catch (_) {}
        }
      }
    }, { root: null, rootMargin: '80px 0px', threshold: 0.12 });

    DEMOS.forEach((demo, idx) => {
      const card = document.createElement('article');
      card.className = 'demo-card';
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      card.dataset.tone = demo.beats[0].tone;
      card.innerHTML = `
        <div class="demo-stage">
          <video class="demo-vid" muted loop playsinline preload="metadata" poster="${demo.poster}" src="${demo.src}"></video>
          <div class="demo-scrim" aria-hidden="true"></div>
          <div class="demo-pill"><i class="demo-dot" aria-hidden="true"></i><span class="demo-pill-txt"></span></div>
          <div class="demo-metric"><span class="demo-metric-val"></span><span class="demo-metric-unit"></span></div>
          <div class="demo-hud-bottom">
            <span class="demo-word"></span>
            <div class="demo-meter">
              <span class="demo-meter-lbl"></span>
              <span class="demo-track"><i class="demo-fill"></i></span>
            </div>
          </div>
        </div>
        <div class="demo-seam-rail" aria-hidden="true"><i class="demo-seam-fill"></i></div>
        <div class="demo-body">
          <div class="demo-meta-row">
            <span class="demo-tag">${demo.tag}</span>
            <span class="demo-open-hint"></span>
          </div>
          <h3 class="demo-title"></h3>
          <p class="demo-sub"></p>
        </div>`;

      const st = {
        demo,
        card,
        video: card.querySelector('.demo-vid'),
        pillTxt: card.querySelector('.demo-pill-txt'),
        metricVal: card.querySelector('.demo-metric-val'),
        metricUnit: card.querySelector('.demo-metric-unit'),
        wordEl: card.querySelector('.demo-word'),
        meterLbl: card.querySelector('.demo-meter-lbl'),
        fillEl: card.querySelector('.demo-fill'),
        seamEl: card.querySelector('.demo-seam-fill'),
        titleEl: card.querySelector('.demo-title'),
        subEl: card.querySelector('.demo-sub'),
        openHint: card.querySelector('.demo-open-hint'),
        visible: false,
        lastBeat: '',
        lastMetric: ''
      };
      card.addEventListener('click', () => openModal(st));
      card.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openModal(st); }
      });
      cardState.push(st);
      demoGrid.appendChild(card);
      io.observe(card);

      if (demoDots) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'demo-reel-dot';
        dot.setAttribute('role', 'tab');
        dot.setAttribute('aria-selected', String(idx === 0));
        dot.setAttribute('aria-label', (idx + 1) + ' / ' + DEMOS.length);
        dot.addEventListener('click', () => scrollToReel(idx));
        demoDots.appendChild(dot);
        dotBtns.push(dot);
      }
    });

    if (demoPrev) demoPrev.addEventListener('click', () => scrollToReel(currentReelIdx - 1));
    if (demoNext) demoNext.addEventListener('click', () => scrollToReel(currentReelIdx + 1));

    // Pointer drag-to-scrub like a cinema filmstrip (distinguishes drag from click)
    let dragging = false, dragStartX = 0, dragStartScroll = 0, dragMoved = false;
    demoGrid.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      dragging = true;
      dragMoved = false;
      dragStartX = e.clientX;
      dragStartScroll = demoGrid.scrollLeft;
      demoGrid.classList.add('is-dragging');
    });
    addEventListener('pointermove', e => {
      if (!dragging) return;
      const dx = e.clientX - dragStartX;
      if (Math.abs(dx) > 6) dragMoved = true;
      if (dragMoved) demoGrid.scrollLeft = dragStartScroll - dx;
    });
    addEventListener('pointerup', () => {
      if (!dragging) return;
      dragging = false;
      demoGrid.classList.remove('is-dragging');
      if (dragMoved) suppressClickUntil = performance.now() + 200;
    });

    demoGrid.addEventListener('scroll', syncReelChrome, { passive: true });
    addEventListener('resize', syncReelChrome);
    requestAnimationFrame(syncReelChrome);

    function tickDemos() {
      if (!modalOpen && !document.hidden) {
        for (const st of cardState) if (st.visible) updateCard(st);
      }
      requestAnimationFrame(tickDemos);
    }
    document.addEventListener('visibilitychange', () => {
      for (const st of cardState) {
        if (document.hidden || modalOpen || !st.visible || reduced.matches) {
          try { st.video.pause(); } catch (_) {}
        } else {
          st.video.play().catch(() => {});
        }
      }
    });
    syncDemoText();
    onLanguage(syncDemoText);
    tickDemos();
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
      [tr('Object套件', 'Obj 4-OOD'), 25.0, 75.0],
      [tr('双套件8项', '2 Suites'), 37.5, 62.5]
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
        note: tr('ABC 72→82%（0 退步）；Dojo 8 类 5×；LIBERO Object 3×；B1K 全 5 类 0→50%。',
                 'ABC 72→82% (0 reg), Dojo 8-cat 5×, LIBERO Object 3×, B1K 5-cat 0→50%.'),
        title: tr('任务成功率：裸基线 vs + Harness', 'Success Rate: Baseline vs + Harness'),
        legendBase: tr('裸基线 (T0)', 'Baseline (T0)'),
        legendHar: tr('+ Harness', '+ Harness'),
        mode: 'higher',
        bars: [
          ['ABC 100', baseRate, rate, '+10 pp'],
          [tr('Dojo 8类', 'Dojo 8-Cat'), 12.5, 62.5, '5.0× (+50 pp)'],
          [tr('LIB Object', 'LIB Object'), 25.0, 75.0, '3.0× (+50 pp)'],
          [tr('B1K 全5类', 'B1K 5-Cat'), 0.0, 50.0, '+50 pp (3/6)']
        ]
      },
      {
        q: tr('如何压缩耗时与成本？', 'How much faster and cheaper?'),
        note: tr('0 交互微技能提速至 21.4×、省词元 44.1×，RDE 全 3 组掉落 −75%。',
                 '0-input skills cut time up to 21.4×, tokens 44.1×, and RDE drops −75%.'),
        title: tr('残余执行成本（基线 = 100%，越低越快）', 'Residual Cost vs Baseline (= 100%, lower is faster)'),
        legendBase: tr('基线 (100%)', 'Baseline (100%)'),
        legendHar: tr('+ Harness', '+ Harness'),
        mode: 'lower',
        bars: [
          [tr('Dojo 耗时', 'Dojo Time'), 100.0, 4.7, tr('21.4× 快', '21.4× faster'), '3429s', '160s'],
          [tr('LIB 耗时', 'LIB Time'), 100.0, 5.4, tr('18.4× 快', '18.4× faster'), '2288s', '124s'],
          [tr('生成词元', 'Gen Tok'), 100.0, 2.3, tr('44.1× 省', '44.1× fewer'), '94.4k', '2.1k'],
          [tr('RDE 掉落', 'RDE Drops'), 100.0, 25.0, '−75%', tr('12次', '12'), tr('3次', '3')]
        ]
      },
      {
        q: tr('为何胜过纯文本记忆？', 'Why executable over text-only memory?'),
        note: tr('同冻结库严格 0 交互：Dojo +80 pp，LIBERO 4.0×，鞋架 0.10 vs 0.00。',
                 'Same frozen DB, 0 input: Dojo +80 pp, LIBERO 4.0×, Shoes 0.10 vs 0.00.'),
        title: tr('同冻结库 0 交互：纯文本 vs 可执行记忆', 'Frozen-DB 0-Input: Text-Only vs Executable'),
        legendBase: tr('纯文本', 'Text-Only'),
        legendHar: tr('可执行记忆', 'Executable'),
        mode: 'higher',
        bars: [
          [tr('Dojo 5胜局', 'Dojo 5/5'), 20.0, 100.0, '+80 pp'],
          [tr('LIB 16项', 'LIB All 16'), 6.2, 25.0, '4.0×'],
          [tr('LIB 语言', 'LIB Lan'), 0.0, 50.0, '+50 pp'],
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
