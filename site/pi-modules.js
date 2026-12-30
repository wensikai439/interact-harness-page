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
      "真实 Interact Qwen 网页 UI：交互上限 0/0 只读加载冻结技能库，界面提示“已复用经验”并展示记忆抽屉，自主穿过玄关放鞋上架（Q = 0.100 vs 纯文本 0.000）。",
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

  /* 3 high-signal paired comparisons: every chart ALWAYS pairs Grey Baseline vs Gold Harness!
     Bar tuple: [label, baseVal, harVal, badgeTag, baseTextOverride, harTextOverride] */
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
        q: tr('交互如何大幅提高任务成功率？', 'How much does interaction raise success rate?'),
        note: tr('兼顾高覆盖范围与显著提升率：ABC 全 100 组配对从 72% 升至 82%（+10 pp、0 退步）；RoboDojo 8 类堆叠与抓取核心从 12.5% 跃升至 62.5%（5.0×、+50 pp，全 33 类同样 5.0×）；LIBERO-Pro Object 全 4 类 OOD 套件从 25% 升至 75%（3.0×、+50 pp，Object+Spatial 双套件 8 项 37.5%→62.5%）；BEHAVIOR-1K 全 5 类主配对从 0% 突破至 50%（3/6 正分）。',
                 'High uplift across broad multi-category scopes: ABC all 100 pairs rise 72%→82% (+10 pp, 0 regressions), RoboDojo 8-category stacking & pickup core jumps 5.0× from 12.5%→62.5% (+50 pp; 5.0× across all 33 cats too), LIBERO-Pro full Object 4-OOD suite triples 25%→75% (+50 pp; Object+Spatial 8 tasks 37.5%→62.5%), and BEHAVIOR-1K all 5 categories break through 0%→50% (3/6 positive).'),
        title: tr('任务成功率大幅提升：裸基线 vs + Harness', 'Success Rate Uplift: Baseline vs + Harness'),
        legendBase: tr('裸基线 (T0)', 'Baseline (T0)'),
        legendHar: tr('+ Interact-Harness', '+ Interact-Harness'),
        mode: 'higher',
        bars: [
          ['ABC 100', baseRate, rate, '+10 pp'],
          [tr('Dojo 8类核心', 'Dojo 8-Cat'), 12.5, 62.5, '5.0× (+50 pp)'],
          [tr('LIBERO Object', 'LIB Object'), 25.0, 75.0, '3.0× (+50 pp)'],
          [tr('B1K 全5类', 'B1K 5-Cat'), 0.0, 50.0, '+50 pp (3/6)']
        ]
      },
      {
        q: tr('交互与记忆如何大幅提高任务完成效率？', 'How much does it accelerate task efficiency?'),
        note: tr('把基线耗时、生成词元与全 3 组掉落次数归一化为 100%，金色柱直观看见残余成本骤降：RoboDojo 耗时 3429s → 160s（提速 21.4×）、生成词元 94.4k → 2.1k（省 44.1×）；LIBERO-Pro 耗时 2288s → 124s（提速 18.4×）；Robot Daily Exam 全 3 组 18 天跨日掉落 12 → 3 次（−75%）。',
                 'With baseline cost normalized to 100% (lower is faster/cheaper), gold bars show residual cost collapsing: RoboDojo 3429s → 160s (21.4× faster), generated tokens 94.4k → 2.1k (44.1× fewer), LIBERO-Pro 2288s → 124s (18.4× faster), and all-3-seed RDE drops 12 → 3 (−75%).'),
        title: tr('执行成本对比（基线=100%，越低越快/越省）', 'Execution Cost vs Baseline (=100%, lower is faster)'),
        legendBase: tr('裸基线成本 (100%)', 'Baseline cost (100%)'),
        legendHar: tr('+ Harness 残余成本', '+ Harness residual cost'),
        mode: 'lower',
        bars: [
          [tr('Dojo 耗时', 'Dojo Time'), 100.0, 4.7, tr('21.4× 快', '21.4× faster'), '3429s', '160s'],
          [tr('LIBERO 耗时', 'LIB Time'), 100.0, 5.4, tr('18.4× 快', '18.4× faster'), '2288s', '124s'],
          [tr('生成词元', 'Gen Tok'), 100.0, 2.3, tr('44.1× 省', '44.1× fewer'), '94.4k', '2.1k'],
          [tr('RDE 3组掉落', 'RDE 3-Seed'), 100.0, 25.0, '−75%', tr('12次', '12'), tr('3次', '3')]
        ]
      },
      {
        q: tr('为什么可执行记忆远胜纯文本记忆？', 'Why does executable memory beat text-only RAG?'),
        note: tr('在完全相同的冻结经验库与严格 0 交互条件下，仅把文字教训塞进提示词难以落地为精准 3D 接触：RoboDojo 全部 5 项胜局 0 交互复测达 100% vs 纯文本 20%（+80 pp）；LIBERO-Pro 全 16 项达 25.0% vs 纯文本 6.2%（4.0×，4 项胜局纯文本全败）；BEHAVIOR-1K 鞋架完整保留 0.100 vs 纯文本 0.000。',
                 'Under strictly 0 new interactions on the exact same frozen DB, text prompts alone fail to ground 3D contact: RoboDojo converts all 5 solved tasks (100% vs 20% Text-Only, +80 pp), LIBERO-Pro reaches 4.0× across all 16 tasks (25.0% vs 6.2%; Text-Only 0/4 on our wins), and BEHAVIOR-1K Shoes retains 0.100 vs 0.000.'),
        title: tr('同冻结库严格 0 交互：纯文本 vs 可执行记忆', 'Strict 0-Input Frozen-DB: Text-Only vs Executable'),
        legendBase: tr('纯文本记忆', 'Text-Only'),
        legendHar: tr('可执行记忆', 'Executable'),
        mode: 'higher',
        bars: [
          [tr('Dojo 全5胜局', 'Dojo 5/5'), 20.0, 100.0, '+80 pp (5/5)'],
          [tr('LIBERO 16项', 'LIB All 16'), 6.2, 25.0, '4.0× (4/16)'],
          [tr('LIBERO 语言', 'LIB Lan'), 0.0, 50.0, '+50 pp (2/4)'],
          [tr('B1K 鞋架', 'B1K Shoes'), 0.0, 10.0, '0.10 vs 0.00', '0.00', '0.10']
        ]
      },
      ['ABC · YAM', abc, '#a5bc8d'],
      [tr('RoboDojo · ARX X5', 'RoboDojo · ARX X5'), dojo, '#F2CB46'],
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
      '<rect x="' + x + '" y="' + yPos + '" width="' + rw + '" height="' + rh + '" rx="3" fill="' + fill + '" stroke="' + stroke + '"/>';
    const count = sets.reduce((n, s) => n + s[1].length, 0);
    const baseOnly = !focus && embMode === 'base';

    sets.forEach(([title, bars, fill], group) => {
      if (stack) start = 50;
      const step = (w - 64) / (stack ? bars.length : count);
      svg += '<g transform="translate(0 ' + (stack ? h * group : 0) + ')">';
      if (!focus) svg += text(start + step * bars.length / 2, 19, title, 13.5);
      if (!group || stack) for (const v of [0, 25, 50, 75, 100]) {
        svg += text(23, y(v) + 4, v + '%', 11.5) + '<path stroke="currentColor" opacity=".17" stroke-dasharray="3 4" d="M50 ' + y(v) + ' H' + (w - 14) + '"/>';
      }
      bars.forEach(([name, base, value, tag, baseTxt, harTxt]) => {
        const cx = start + step / 2, dx = focus ? 23 : 17, bw = focus ? 34 : 22;
        const x1 = cx - dx, x2 = base === null ? cx : cx + dx;
        const shownVal = baseOnly ? 0 : value;
        const bLabel = baseTxt || fmt(base);
        const hLabel = harTxt || fmt(shownVal);
        const tipMsg = name + ': ' + (base === null ? hLabel : bLabel + ' → ' + hLabel) + (tag ? ' (' + tag + ')' : value > base ? ' (+' + parseFloat((value - base).toFixed(1)) + ' pp)' : '');

        function bar(x, v, paint, shadow, isHar, customLabel) {
          const top = y(v), height = Math.max(0, y(0) - top);
          const drawH = v > 0 ? Math.max(4, height) : 0;
          const drawTop = y(0) - drawH;
          const delay = Math.round(start / w * 320 + (shadow ? 90 : 0));
          const valAttr = customLabel ? '' : ' data-val="' + v + '" data-delay="' + delay + '"';
          const dispText = customLabel || fmt(v);
          svg += '<g class="bar-group' + (isHar && baseOnly ? ' dimmed' : '') + '" tabindex="0" data-tip="' + tipMsg.replace(/"/g, '&quot;') + '" aria-label="' + tipMsg.replace(/"/g, '&quot;') + '" style="--delay:' + delay + 'ms"><g class="column">';
          if (shadow && drawH) svg += rect(x - bw / 2 + 3, drawTop + 3, bw, drawH, '#24231f');
          if (drawH) svg += rect(x - bw / 2, drawTop, bw, drawH, paint, '#24231f');
          else svg += '<line x1="' + (x - bw / 2) + '" y1="' + y(0) + '" x2="' + (x + bw / 2) + '" y2="' + y(0) + '" stroke="#24231f" stroke-width="1.5" opacity=".45"/>';
          svg += '</g>' + text(x, drawTop - 6, dispText, focus ? 11.5 : 10.5, isHar ? 'var(--ink)' : 'var(--muted)', valAttr + (isHar ? ' font-weight="700"' : '')) + '</g>';
        }
        if (base !== null) bar(x1, base, '#c7cbd1', false, false, baseTxt);
        bar(x2, shownVal, fill, true, true, harTxt);
        labels.push(tipMsg);

        if (focus && tag) {
          const bwTag = Math.max(72, tag.length * 7.2 + 16);
          if (mode === 'lower' && base !== null) {
            /* Dramatic downward cost-crush arrow from towering grey 100% bar down to tiny gold bar */
            const topY = y(base) - 24;
            const lowY = Math.min(y(0) - 22, y(value) - 22);
            svg += '<g class="delta">';
            svg += '<path d="M' + x1 + ' ' + (y(base) - 18) + ' V' + topY + ' H' + x2 + ' V' + lowY + ' m-4 -5 l4 5 4 -5" stroke="#24231f" stroke-width="1.4" stroke-dasharray="3 2" fill="none"/>';
            svg += rect(cx - bwTag / 2, topY - 21, bwTag, 19, '#24231f') + text(cx, topY - 8, tag, 10.5, '#F2CB46', ' font-weight="700"') + '</g>';
          } else if (base !== null) {
            const peak = Math.max(base, value);
            const level = Math.max(26, y(peak) - 24);
            svg += '<g class="delta">';
            svg += '<path d="M' + x1 + ' ' + (y(base) - 18) + ' V' + level + ' H' + x2 + ' m-4 -3.5 l4 3.5 -4 3.5" stroke="#24231f" stroke-width="1.2" stroke-dasharray="3 2" fill="none"/>';
            svg += rect(cx - bwTag / 2, level - 20, bwTag, 19, '#24231f') + text(cx, level - 7, tag, 10.5, '#F2CB46', ' font-weight="700"') + '</g>';
          }
        }
        svg += text(cx, h - 12, name, focus ? 12.5 : 12);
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
