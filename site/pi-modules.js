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

  /* 6 curated 100% REAL Web UI interactive rollouts (mobile manipulation first) */
  const films = [
    [
      "BEHAVIOR-1K 移动捡垃圾 · 点选标点引导",
      "BEHAVIOR-1K R1 Pro · Click-Pin Guidance",
      "./qwen%20harness/demo/R1-Trash-L5-T1.mp4?v=20261230clean",
      "./qwen%20harness/docs/R1-Trash-L5-T1.jpg?v=20261230clean",
      "真实 Interact Qwen 网页 UI：在客厅画面点击蓝罐生成红准星与裁切缩略图，驱动轮式底盘靠近、抓取并投放至垃圾桶（Q = 0.333 vs 裸基线 0.000）。",
      "Real Interact Qwen web UI: clicking the floor can places a live crosshair & crop thumbnail, guiding R1 Pro to navigate, grasp, and dispose (Q = 0.333 vs bare 0.000)."
    ],
    [
      "BEHAVIOR-1K 书架巡航 · 连续点选与转向",
      "BEHAVIOR-1K R1 Pro · Floor-to-Shelf Click Steering",
      "./qwen%20harness/demo/R1-Servo.mp4?v=20261230clean",
      "./qwen%20harness/docs/R1-Servo-UI.jpg?v=20261230clean",
      "真实 Interact Qwen 网页 UI：依次点击客厅地面移动落点、右转 90° 对准书架，再点击书本指定左手抓取，展示全流程长程移动点选引导。",
      "Real Interact Qwen web UI: click a floor waypoint to move across the living room, rotate 90° toward the shelf, then click the target book for left-hand grasping."
    ],
    [
      "水果分装 · 主动提问与点选指认",
      "Fruit Sorting · Active Questioning & Click Pin",
      "./omni%20harness/demo/Point.mp4?v=20261230clean",
      "./qwen%20harness/docs/Point-UI.jpg?v=20261230clean",
      "真实 Interact Omni 网页 UI：面对模糊指令机器人主动发问“你同事喜欢什么颜色的水果？”，人直接点击画面目标水果回答“这个”，机械臂立即执行。",
      "Real Interact Omni web UI: facing an ambiguous request, the robot asks which fruit color is preferred; the user answers by clicking the fruit directly on screen."
    ],
    [
      "R1 Pro 移动操作 · 视觉问答与底盘靠近",
      "R1 Pro Mobile Manipulation · Live Q&A & Approach",
      "./omni%20harness/demo/R1-Keys.mp4?v=20261230clean",
      "./qwen%20harness/docs/R1-Keys.jpg?v=20261230clean",
      "真实 Interact Omni 网页 UI：轮式双臂基于实时头部视角回答物体颜色，响应“靠近蓝杯子，不要抓”驱动底盘靠台，并支持随时追问刚完成的动作。",
      "Real Interact Omni web UI: R1 Pro answers visual questions from its live head feed, approaches the blue cup without grasping, and explains its executed motion."
    ],
    [
      "BEHAVIOR-1K 玄关鞋架 · 0 交互记忆复用",
      "BEHAVIOR-1K R1 Pro · Zero-Input Memory Reuse",
      "./qwen%20harness/demo/R1-Shoes-L7-T2.mp4?v=20261230clean",
      "./qwen%20harness/docs/R1-Shoes-L7-T2.jpg?v=20261230clean",
      "真实 Interact Qwen 网页 UI：交互上限 0/0 只读加载冻结技能库，界面提示“已复用经验”并展示记忆抽屉，自主穿过玄关放鞋上架构（Q = 0.100 vs 纯文本 0.000）。",
      "Real Interact Qwen web UI: strictly 0/0 interactions reusing frozen skills with live memory drawer inspection, retaining Q = 0.100 where bare T0 and Text-Only score 0.000."
    ],
    [
      "LIBERO-Pro 双点配对与 0 交互复现",
      "LIBERO-Pro · Paired Click Pin & Zero-Input Replay",
      "./qwen%20harness/demo/Libero-SpatialLan-3Arm.mp4?v=20261230clean",
      "./qwen%20harness/docs/Libero-SpatialLan-3Arm.jpg?v=20261230clean",
      "真实 Interact Qwen 网页 UI：桌面视角一次双点配对（抓取黑碗 + 放至条纹盘），次轮切至双路视口严格 0 交互复用，耗时压缩 7.9×。",
      "Real Interact Qwen web UI: single paired click pin (pick bowl + drop on plate) in Stage 1, followed by strictly 0-input dual-view replay 7.9× faster."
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
  const tip = $('#fig-tip');
  let chartRaf = 0, embMode = 'compare';

  function showChartTip(e, txt) {
    if (!tip) return;
    tip.hidden = !txt;
    if (!txt) return;
    tip.textContent = txt;
    const x = e.clientX, y = e.clientY;
    tip.style.left = Math.max(8, Math.min(x + 12, innerWidth - tip.offsetWidth - 10)) + 'px';
    tip.style.top = (y > tip.offsetHeight + 18 ? y - tip.offsetHeight - 10 : y + 14) + 'px';
  }

  function charts() {
    const { rate, baseRate, tasks } = window.abcResults;
    const abc = [
      [tr('抽屉', 'Drawer'), tasks[0].baseRate, tasks[0].rate],
      [tr('分类', 'Sort'), tasks[3].baseRate, tasks[3].rate]
    ];
    const dojo = [
      [tr('全33类', '33-Cat'), 3.0, 15.2],
      [tr('胜局T2', 'Wins T2'), 20.0, 100.0]
    ];
    const libero = [
      [tr('配对四臂', '4-Arm'), 18.8, 25.0],
      [tr('语言OOD', 'Lan OOD'), 0.0, 50.0]
    ];
    const rde = [
      [tr('v3均分', 'v3 Mean'), 60.6, 63.6],
      [tr('D2-3完', 'D2-3'), 55.0, 70.0]
    ];
    const r1 = [
      [tr('捡垃圾', 'Trash'), 0, 33.3],
      [tr('鞋架T2', 'Shoes'), 0, 10.0]
    ];
    return [
      [
        tr('跨五大基准，成功率提升了多少？', 'How much did success improve across 5 benchmarks?'),
        tr('ABC 升至 82%；RoboDojo 全 33 类增至 15.2% (5×)；LIBERO-Pro 四类 OOD 扰动严格 0 交互 T2-Full 达 25.0%（语言扰动 0% → 50%）；RDE v3 跨日均分与 D2–3 全面领先。',
           'ABC rose to 82%; RoboDojo all 33 categories scaled 5× to 15.2%; LIBERO-Pro 0-input T2-Full reached 25.0% (lan 0%→50%); RDE v3 swept multi-day reward & completion.'),
        tr('跨基准基线 → Harness 对比', 'Cross-benchmark Baseline → Harness'),
        [['ABC', baseRate, rate], [tr('Dojo 33类', 'Dojo 33'), 3.0, 15.2], [tr('LIBERO 0交互', 'LIBERO T2'), 18.8, 25.0], [tr('RDE D2-3', 'RDE D2-3'), 55.0, 70.0]]
      ],
      [
        tr('可执行记忆比纯文本强多少？', 'Executable vs text-only memory?'),
        tr('同冻结库严格 0 交互消融：RoboDojo 5 胜局 T2-Full 100% vs 纯文本 20% (+80 pp)；LIBERO-Pro T2-Full 25.0% (4/16) vs 纯文本 6.2% (1/16，4 项胜局纯文本 0/4)，耗时提速 5.7–18.4×。',
           'Frozen-DB strictly 0-input ablation: RoboDojo 100% vs 20% (+80 pp); LIBERO-Pro T2-Full 25.0% (4/16) vs Text-Only 6.2% (1/16; 0/4 on T2-Full wins), 5.7–18.4× faster.'),
        tr('同冻结库 0 交互消融（Full vs Text-Only）', 'Frozen-DB 0-input ablation (Full vs Text)'),
        [[tr('Dojo 纯文本', 'Dojo Text'), null, 20.0, '1/5'], [tr('Dojo 全开', 'Dojo Full'), null, 100.0, '5/5 (+80 pp)'], [tr('LIBERO 纯文本', 'LIB Text'), null, 6.2, '1/16'], [tr('LIBERO 全开', 'LIB Full'), null, 25.0, '4/16 (4.0×)']]
      ],
      [
        tr('跨日多任务记忆如何减少物理失误？', 'How does cross-day memory cut physical failures?'),
        tr('Robot Daily Exam 三组 18 天配对（18/18 零渲染降级）：跨日记忆生效后的 Days 2–3，物理掉落由 12 次降至 3 次（−75%），v3 满意度达裸 Codex 3.3×，Day 2 峰值 0.8182 且居民消息降 31%。',
           'Across 3 paired RDE seeds (18 days, 18/18 fb=0): post-memory Days 2–3 drops fell −75% (3 vs 12), v3 satisfaction hit 3.3× Stock, and Day 2 jumped to 0.8182 with −31% resident messages.'),
        tr('跨日安全与提问门控表现', 'Cross-day safety & question gating'),
        [[tr('RDE 掉落降幅', 'RDE −Drops'), null, 75.0, '3 vs 12 (−75%)'], [tr('LIBERO 过审', 'LIB Audit'), null, 100, '100%'], [tr('提问准确', 'Accuracy'), null, 95, '19/20'], [tr('提问精确', 'Precision'), null, 100, '9/9']]
      ],
      [
        tr('移动操作完成了多少子目标？', 'How far did the mobile robot get?'),
        tr('BEHAVIOR-1K 15k 步五大类 6 套完整四臂（39 局全过审）：裸 T0 全 0.000；T1 外部引导升至均值 0.128（3/6 正分），putting_shoes_on_rack L7 实证 0 交互 T2-Full 0.100 > 纯文本 0.000。',
           'On 15k-step BEHAVIOR-1K across 5 categories (39 audited trials): bare T0 scored 0.000; T1 external guidance lifted mean Q to 0.128 (3/6 positive), and Shoes L7 proved 0-input T2-Full 0.100 > Text-Only 0.000.'),
        tr('BEHAVIOR-1K · 五大类 15k 原生 Q', 'BEHAVIOR-1K · 5-cat 15k native Q'),
        [[tr('T0 基线 (6组)', 'T0 Base'), null, 0.0, '0.000'], [tr('T1 引导均值', 'T1 Mean'), null, 12.8, '0.128 (3/6)'], [tr('鞋架 L7 0交互', 'Shoes T2'), null, 10.0, '0.100 vs 0.00'], [tr('捡垃圾 L5/12', 'Trash L5/12'), null, 33.3, '0.333']]
      ],
      ['ABC · YAM', abc, '#a5bc8d'],
      [tr('RoboDojo · 33 类', 'RoboDojo · 33-cat'), dojo, '#F2CB46'],
      ['LIBERO-Pro · Franka', libero, '#7fb3c8'],
      ['RDE · 18d Home', rde, '#92bfa0'],
      ['BEHAVIOR-1K · R1', r1, '#e39582']
    ];
  }

  const list = $('#pi1-q-list');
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
        const u = Math.min(1, Math.max(0, (now - t0 - delay) / 680));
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

  function plot(el, sets, focus, forceReplay = false) {
    const stack = !focus && el.clientWidth < 660;
    const w = focus ? 480 : stack ? 460 : 1020, h = focus ? 262 : 270;
    const y = v => h - 40 - (h - 91) * v / 100;
    let svg = '', start = 50, labels = [];
    const text = (x, y, s, size = 13, color = 'currentColor', extra = '') =>
      '<text x="' + x + '" y="' + y + '" fill="' + color + '" font-size="' + size + '" text-anchor="middle"' + extra + '>' + s + '</text>';
    const rect = (x, y, w, h, fill, stroke = 'none') =>
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="2.5" fill="' + fill + '" stroke="' + stroke + '"/>';
    const count = sets.reduce((n, s) => n + s[1].length, 0);
    const baseOnly = !focus && embMode === 'base';

    sets.forEach(([title, bars, fill], group) => {
      if (stack) start = 50;
      const step = (w - 64) / (stack ? bars.length : count);
      svg += '<g transform="translate(0 ' + (stack ? h * group : 0) + ')">';
      if (!focus) svg += text(start + step * bars.length / 2, 19, title, 14);
      if (!group || stack) for (const v of [0, 25, 50, 75, 100]) {
        svg += text(23, y(v) + 4, v + '%', 12) + '<path stroke="currentColor" opacity=".19" stroke-dasharray="3 4" d="M50 ' + y(v) + ' H' + (w - 14) + '"/>';
      }
      bars.forEach(([name, base, value, tag]) => {
        const cx = start + step / 2, dx = focus ? 26 : 17, bw = focus ? 37 : 22;
        const x1 = cx - dx, x2 = base === null ? cx : cx + dx;
        const shownVal = baseOnly ? 0 : value;
        const tipMsg = name + (base === null ? ': ' + fmt(value) : ': ' + tr('基线 ', 'Base ') + fmt(base) + ' → +Harness ' + fmt(value) + (value > base ? ' (+' + parseFloat((value - base).toFixed(1)) + ' pp)' : ''));
        function bar(x, v, paint, shadow, isHar) {
          const top = y(v), height = y(0) - top;
          const delay = Math.round(start / w * 340 + (shadow ? 95 : 0));
          svg += '<g class="bar-group' + (isHar && baseOnly ? ' dimmed' : '') + '" tabindex="0" data-tip="' + tipMsg.replace(/"/g, '&quot;') + '" aria-label="' + tipMsg.replace(/"/g, '&quot;') + '" style="--delay:' + delay + 'ms"><g class="column">';
          if (shadow && v) svg += rect(x - bw / 2 + 3, top + 3, bw, height, '#24231f');
          if (v) svg += rect(x - bw / 2, top, bw, height, paint, '#24231f');
          svg += '</g>' + text(x, top - 6, fmt(v), focus ? 13 : 11, 'currentColor', ' data-val="' + v + '" data-delay="' + delay + '"') + '</g>';
        }
        if (base !== null) bar(x1, base, '#c7cbd1', false, false);
        bar(x2, shownVal, fill, true, true);
        labels.push(tipMsg);
        if (focus && (tag || value > base)) {
          const level = y(value) - 25;
          svg += '<g class="delta">';
          if (!tag) svg += '<path d="M' + x1 + ' ' + (y(base) - 20) + ' V' + level + ' H' + x2 + ' m-5 -4 l5 4 -5 4" stroke="currentColor" stroke-dasharray="3 2" fill="none"/>';
          svg += rect(cx - 52, level - 20, 104, 18, '#262621') + text(cx, level - 7, tag || '+' + parseFloat((value - base).toFixed(1)) + tr(' 个百分点', ' pp'), 11, '#F2CB46') + '</g>';
        }
        svg += text(cx, h - 12, name, focus ? 14 : 13);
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
    data.slice(0, 4).forEach(([q, note], i) => {
      const btn = list.children[i] || list.appendChild(document.createElement('button'));
      btn.innerHTML = '<strong>' + q + '</strong>' + note;
      btn.setAttribute('aria-pressed', i === question);
      btn.onclick = () => { question = i; render(true); };
    });
    const [, , title, bars] = data[question];
    $('#pi1-ablation-title').textContent = title;
    plot($('#pi1-ablation-svg'), [[title, bars, '#F2CB46']], true, forceReplay);
    plot($('#pi1-emb-svg'), data.slice(4), false, forceReplay);
  }

  const embControls = $('#emb-controls');
  if (embControls) {
    embControls.querySelectorAll('button[data-mode]').forEach(btn => {
      btn.onclick = () => {
        embMode = btn.dataset.mode;
        embControls.querySelectorAll('button[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        plot($('#pi1-emb-svg'), charts().slice(4), false, true);
      };
    });
    const replayBtn = $('#emb-replay');
    if (replayBtn) replayBtn.onclick = () => {
      embMode = 'compare';
      embControls.querySelectorAll('button[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === 'compare')));
      plot($('#pi1-emb-svg'), charts().slice(4), false, true);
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
