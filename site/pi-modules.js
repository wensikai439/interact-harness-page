'use strict';
window.createPiModules = function ({ $, tr, onLanguage }) {
  function bind(root, render) {
    const buttons = [...document.querySelectorAll(root + ' button')];
    let index = 0;
    buttons.forEach((b, i) => {
      b.onclick = () => {
        buttons.forEach(x => x.setAttribute('aria-pressed', x === b));
        render(index = i, true);
      };
    });
    render(index, false);
    onLanguage(() => render(index, false));
  }

  /* 6 real Web UI interactive rollouts (mobile manipulation first) */
  const films = [
    [
      "BEHAVIOR-1K 移动捡垃圾 · 点选引导",
      "BEHAVIOR-1K R1 Pro · Click-Pin Guidance",
      "./qwen%20harness/demo/R1-Trash-L5-T1.mp4?v=20261230clean",
      "./qwen%20harness/docs/R1-Trash-L5-T1.jpg?v=20261230clean",
      "点选地面蓝罐生成红准星，驱动底盘靠近抓取并入桶（Q = 0.333 vs 基线 0.000）。",
      "Click the floor can to drop a live crosshair; R1 Pro navigates, grasps, and disposes (Q = 0.333 vs 0.000)."
    ],
    [
      "BEHAVIOR-1K 书架巡航 · 连续点选",
      "BEHAVIOR-1K R1 Pro · Chained Click Steering",
      "./qwen%20harness/demo/R1-Servo.mp4?v=20261230clean",
      "./qwen%20harness/docs/R1-Servo-UI.jpg?v=20261230clean",
      "依次点选地面落点、转向书架 90° 并点选书本，完成长程移动抓取。",
      "Pin a floor waypoint, rotate 90° to the shelf, then pin the target book for left-arm grasp."
    ],
    [
      "水果分装 · 主动提问与点选",
      "Fruit Sorting · Active Probe & Click",
      "./omni%20harness/demo/Point.mp4?v=20261230clean",
      "./qwen%20harness/docs/Point-UI.jpg?v=20261230clean",
      "指令模糊时机器人主动问颜色，人直接点选目标水果立即执行。",
      "Ambiguous request triggers one color question; clicking the fruit executes immediately."
    ],
    [
      "R1 Pro 移动操作 · 视觉问答与靠近",
      "R1 Pro Mobile · Live Q&A & Approach",
      "./omni%20harness/demo/R1-Keys.mp4?v=20261230clean",
      "./qwen%20harness/docs/R1-Keys.jpg?v=20261230clean",
      "头部视角实时答杯色，响应短指令平移底盘靠台而不误抓。",
      "Answers cup color from head feed and approaches on command without grasping."
    ],
    [
      "BEHAVIOR-1K 玄关鞋架 · 0 交互复用",
      "BEHAVIOR-1K R1 Pro · Zero-Input Reuse",
      "./qwen%20harness/demo/R1-Shoes-L7-T2.mp4?v=20261230clean",
      "./qwen%20harness/docs/R1-Shoes-L7-T2.jpg?v=20261230clean",
      "0/0 交互只读冻结记忆库，自主穿过玄关放鞋上架（Q = 0.100 vs 纯文本 0.000）。",
      "0/0 interactions loading frozen skills; retains Q = 0.100 where baseline and text-only score 0.000."
    ],
    [
      "LIBERO-Pro 双点配对与 0 交互复现",
      "LIBERO-Pro · Paired Pin & 0-Input Replay",
      "./qwen%20harness/demo/Libero-SpatialLan-3Arm.mp4?v=20261230clean",
      "./qwen%20harness/docs/Libero-SpatialLan-3Arm.jpg?v=20261230clean",
      "单次抓→放双点入库，次轮切双视口严格 0 交互复现，提速 7.9×。",
      "Single paired pick-place click, followed by strictly 0-input dual-view replay 7.9× faster."
    ]
  ];

  bind('#films', (i, reload) => {
    const [tz, te, src, poster, z, e] = films[i];
    const v = $('#pi-video');
    const title = tr(tz, te);
    if (reload) {
      v.pause();
      v.poster = poster;
      v.src = src;
      v.load();
    }
    $('#film-name').textContent = title;
    v.setAttribute('aria-label', title);
    $('#film-note').textContent = tr(z, e);
  });

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let chartRaf = 0, embMode = 'compare';

  function showChartTip(e, txt) {
    if (typeof window.showFigTip === 'function') window.showFigTip(e, txt);
  }

  /* 3 high-signal paired comparisons: concise 1-line takeaways, charts carry full numbers */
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
