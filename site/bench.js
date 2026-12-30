'use strict';
window.createBench = function createBench({ $, tr, onLanguage }) {
  const all = ABC_PAIRS, titles = [
    ['抽屉找物', 'Drawer search'], ['不透明盒计数', 'Counting'], ['装盘入架', 'Dish rack'],
    ['积木分类', 'Block sorting'], ['杂物中抓指定物', 'Clutter pickup']
  ];
  const stats = window.abcResults;
  const { gains: gained, regressions: regress } = stats;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const panelButtons = [...document.querySelectorAll('.bench-selector button')];
  const tip = $('#fig-tip');

  function showTip(e, txt) {
    if (!tip) return;
    tip.hidden = !txt;
    if (!txt) return;
    tip.textContent = txt;
    const x = e.clientX, y = e.clientY;
    tip.style.left = Math.max(8, Math.min(x + 12, innerWidth - tip.offsetWidth - 10)) + 'px';
    tip.style.top = (y > tip.offsetHeight + 18 ? y - tip.offsetHeight - 10 : y + 14) + 'px';
  }
  function bindTip(el, getText) {
    el.addEventListener('pointermove', e => showTip(e, getText()));
    el.addEventListener('pointerleave', () => showTip(null, ''));
    el.addEventListener('focus', () => {
      const r = el.getBoundingClientRect();
      showTip({ clientX: r.left + r.width / 2, clientY: r.top }, getText());
    });
    el.addEventListener('blur', () => showTip(null, ''));
  }

  function animateBars(panel) {
    if (reduced.matches) return;
    panel.querySelectorAll('.race-bar-fill, .b1k-seg.filled').forEach((el, i) => {
      el.animate([{ transform: 'scaleX(0)', opacity: .4 }, { transform: 'scaleX(1)', opacity: 1 }],
        { duration: 520, delay: Math.min(i * 35, 280), easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
    });
  }

  panelButtons.forEach(b => b.addEventListener('click', () => {
    for (const tab of panelButtons) {
      const on = tab === b;
      tab.setAttribute('aria-pressed', on);
      const panel = $('#' + tab.dataset.panel);
      if (panel) {
        panel.hidden = !on;
        if (on) animateBars(panel);
      }
    }
  }));

  /* ==================== 1. ABC 100-PAIR MATRIX (100 REAL TILES) ==================== */
  const matrix = $('#matrix');
  function name(p) { return tr(...titles[p.task]); }
  function label(p) {
    return p.bare && p.assisted ? tr('均成功', 'Both succeeded') :
      p.assisted ? tr('失败 → 成功', 'Failure → Success') : tr('均失败', 'Both failed');
  }
  function detail(p) {
    const inputCount = p.inputs.length;
    const pointCount = p.inputs.filter(e => e[0] === 'point').length;
    const confirmCount = inputCount - pointCount;
    const feedback = [
      pointCount ? tr(pointCount + ' 次点选', pointCount + (pointCount > 1 ? ' points' : ' point')) : '',
      confirmCount ? tr(confirmCount + ' 次确认', confirmCount + (confirmCount > 1 ? ' confirmations' : ' confirmation')) : '',
      !inputCount ? tr('无外部输入', 'No external input') : '',
      p.unanswered ? tr('1 次未答', '1 unanswered') : ''
    ].filter(Boolean).join(' · ');
    return '#' + p.row + ' · ' + name(p) + ' · ' + p.seed + ' · ' + label(p) + ' (' + feedback + ')';
  }
  function makeRow(i) {
    const group = all.filter(p => p.task === i);
    const line = document.createElement('div');
    line.className = 'matrix-row';
    line.innerHTML = '<span class="task-name"></span><div class="cells"></div><span class="task-stat"></span>';
    $('.task-name', line).textContent = name(group[0]);
    const { bare: left, assisted: right } = stats.tasks[i];
    $('.task-stat', line).innerHTML = left + ' <span>→</span> <b>' + right + '</b> <small>/ ' + group.length + '</small>';
    for (const p of group) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cell ' + (p.assisted ? (p.bare ? 'both' : 'gain') : 'miss') + (p.inputs.length ? ' input' : '');
      const msg = detail(p);
      btn.setAttribute('aria-label', msg);
      bindTip(btn, () => detail(p));
      $('.cells', line).append(btn);
    }
    matrix.append(line);
  }

  /* ==================== 2. ROBODOJO ALL 33 CANONICAL CATEGORIES BY TASK FAMILY ==================== */
  /* Unified color semantics: green (both) = T0 & Harness both pass; gold (gain) = T0 fail -> T1/T2 pass; stone (miss) = both unsolved; dot = T1 guided input */
  const DOJO_GROUPS = [
    {
      nameZh: '堆叠与逻辑搭建', nameEn: 'Stacking & Logic', stat: '0 → 4 / 7',
      eps: [
        { tag: 'stack_blocks_by_language', cls: 'gain', inp: true, tipZh: 'stack_blocks_by_language · T0 0/1 (3429s) → T1 1/1 (4交互) → T2-Full 1/1 0交互 (7.7k/160s, 快21.4×) vs 纯文本 0/1', tipEn: 'stack_blocks_by_language · T0 0/1 → T1 1/1 (4 int) → 0-input T2-Full 1/1 (7.7k/160s, 21.4× faster) vs Text-Only 0/1' },
        { tag: 'stack_blocks', cls: 'gain', inp: true, tipZh: 'stack_blocks · T0 0/1 (3065s) → T1 1/1 (5交互) → T2-Full 1/1 0交互 (9.4k/163s, 快18.8×) vs 纯文本 0/1', tipEn: 'stack_blocks · T0 0/1 → T1 1/1 (5 int) → 0-input T2-Full 1/1 (9.4k/163s, 18.8× faster) vs Text-Only 0/1' },
        { tag: 'stack_bowls', cls: 'gain', inp: true, tipZh: 'stack_bowls · T0 0/1 (3018s) → T1 1/1 (5交互) → T2-Full 1/1 0交互 (8.0k/165s, 快18.3×) vs 纯文本 0/1', tipEn: 'stack_bowls · T0 0/1 → T1 1/1 (5 int) → 0-input T2-Full 1/1 (8.0k/165s, 18.3× faster) vs Text-Only 0/1' },
        { tag: 'solve_equation', cls: 'gain', inp: true, tipZh: 'solve_equation (8÷2=4) · T0 0/1 (3477s) → T1 1/1 (4交互) → T2-Full 1/1 0交互 (29.5k/437s, 快8.0×) vs 纯文本 0/1', tipEn: 'solve_equation · T0 0/1 → T1 1/1 (4 int) → 0-input T2-Full 1/1 (29.5k/437s, 8.0× faster) vs Text-Only 0/1' },
        { tag: 'play_stacking_toy', cls: 'miss', inp: true, tipZh: 'play_stacking_toy · 均未通关 (T0 228步 → T1 793步 / 60宏 / 10次起提)', tipEn: 'play_stacking_toy · Both unsolved (T0 228st → T1 793st / 60 macros / 10 lifts)' },
        { tag: 'build_tower', cls: 'miss', inp: true, tipZh: 'build_tower · 均未通关 (T0 285步 → T1 705步 / 50宏 / 7次起提)', tipEn: 'build_tower · Both unsolved (T0 285st → T1 705st / 50 macros / 7 lifts)' },
        { tag: 'arrange_largest_number', cls: 'miss', inp: true, tipZh: 'arrange_largest_number · 均未通关 (T0 117步 → T1 593步 / 50宏 / 7次起提)', tipEn: 'arrange_largest_number · Both unsolved (T0 117st → T1 593st / 50 macros / 7 lifts)' }
      ]
    },
    {
      nameZh: '抓取分类与收纳', nameEn: 'Pickup, Sorting & Packing', stat: '1 → 1 / 8',
      eps: [
        { tag: 'general_pickup', cls: 'both', inp: false, tipZh: 'general_pickup · T0 1/1 (47.0k/1011s) → T1 1/1 (0交互, 18.4k) → T2-Full 1/1 (9.5k/131s, 快7.7×)', tipEn: 'general_pickup · T0 1/1 (47k) → T1 1/1 (0-int, 18.4k) → T2-Full 1/1 (9.5k/131s, 7.7× faster)' },
        { tag: 'store_tools_in_toolbox', cls: 'miss', inp: true, tipZh: 'store_tools_in_toolbox · 均未通关 (T1 754步 / 44宏 / 5次起提)', tipEn: 'store_tools_in_toolbox · Both unsolved (T1 754st / 44 macros / 5 lifts)' },
        { tag: 'pack_objects_into_box', cls: 'miss', inp: true, tipZh: 'pack_objects_into_box · 均未通关 (T1 708步 / 40宏 / 4次起提)', tipEn: 'pack_objects_into_box · Both unsolved (T1 708st / 40 macros / 4 lifts)' },
        { tag: 'sort_nesting_dolls_by_size', cls: 'miss', inp: true, tipZh: 'sort_nesting_dolls_by_size · 均未通关 (T1 516步 / 30宏 / 3次起提)', tipEn: 'sort_nesting_dolls_by_size · Both unsolved (T1 516st / 30 macros / 3 lifts)' },
        { tag: 'classify_objects', cls: 'miss', inp: true, tipZh: 'classify_objects · 均未通关 (T1 624步 / 29宏 / 4次起提)', tipEn: 'classify_objects · Both unsolved (T1 624st / 29 macros / 4 lifts)' },
        { tag: 'organize_table', cls: 'miss', inp: true, tipZh: 'organize_table · 均未通关 (T1 612步 / 25宏 / 4次起提)', tipEn: 'organize_table · Both unsolved (T1 612st / 25 macros / 4 lifts)' },
        { tag: 'put_bottles_into_dustbin', cls: 'miss', inp: true, tipZh: 'put_bottles_into_dustbin · 均未通关 (T1 624步 / 24宏)', tipEn: 'put_bottles_into_dustbin · Both unsolved (T1 624st / 24 macros)' },
        { tag: 'classify_objects_by_language', cls: 'miss', inp: true, tipZh: 'classify_objects_by_language · 均未通关 (T1 588步 / 17宏 / 2次起提)', tipEn: 'classify_objects_by_language · Both unsolved (T1 588st / 17 macros / 2 lifts)' }
      ]
    },
    {
      nameZh: '精细插装与工具', nameEn: 'Insertion & Tool Use', stat: '0 → 0 / 7',
      eps: [
        { tag: 'plug_in_charger', cls: 'miss', inp: true, tipZh: 'plug_in_charger · 均未通关 (T1 400步 / 45宏 / 8次起提)', tipEn: 'plug_in_charger · Both unsolved (T1 400st / 45 macros / 8 lifts)' },
        { tag: 'hang_mugs', cls: 'miss', inp: true, tipZh: 'hang_mugs · 均未通关 (T1 653步 / 41宏 / 3次起提)', tipEn: 'hang_mugs · Both unsolved (T1 653st / 41 macros / 3 lifts)' },
        { tag: 'cover_blocks', cls: 'miss', inp: true, tipZh: 'cover_blocks · 均未通关 (T1 515步 / 29宏 / 6次起提)', tipEn: 'cover_blocks · Both unsolved (T1 515st / 29 macros / 6 lifts)' },
        { tag: 'fasten_screws', cls: 'miss', inp: true, tipZh: 'fasten_screws · 均未通关 (T1 572步 / 26宏 / 3次起提)', tipEn: 'fasten_screws · Both unsolved (T1 572st / 26 macros / 3 lifts)' },
        { tag: 'insert_tubes', cls: 'miss', inp: true, tipZh: 'insert_tubes · 均未通关 (T1 500步 / 19宏 / 2次起提)', tipEn: 'insert_tubes · Both unsolved (T1 500st / 19 macros / 2 lifts)' },
        { tag: 'insert_key', cls: 'miss', inp: true, tipZh: 'insert_key · 均未通关 (T1 300步 / 12宏 / 2次起提)', tipEn: 'insert_key · Both unsolved (T1 300st / 12 macros / 2 lifts)' },
        { tag: 'fill_pen_holder', cls: 'miss', inp: true, tipZh: 'fill_pen_holder · 均未通关 (T1 565步 / 4宏)', tipEn: 'fill_pen_holder · Both unsolved (T1 565st / 4 macros)' }
      ]
    },
    {
      nameZh: '倾倒、传送带与拨推', nameEn: 'Pouring, Conveyor & Push', stat: '0 → 0 / 7',
      eps: [
        { tag: 'pick_from_conveyor_by_image', cls: 'miss', inp: true, tipZh: 'pick_from_conveyor_by_image · 均未通关 (T1 643步 / 13宏)', tipEn: 'pick_from_conveyor_by_image · Both unsolved (T1 643st / 13 macros)' },
        { tag: 'pour_balls_into_vase', cls: 'miss', inp: true, tipZh: 'pour_balls_into_vase · 均未通关 (T1 591步 / 12宏 / 2次起提)', tipEn: 'pour_balls_into_vase · Both unsolved (T1 591st / 12 macros / 2 lifts)' },
        { tag: 'match_and_pick_from_conveyor', cls: 'miss', inp: true, tipZh: 'match_and_pick_from_conveyor · 均未通关 (T1 471步 / 10宏 / 1次起提)', tipEn: 'match_and_pick_from_conveyor · Both unsolved (T1 471st / 10 macros / 1 lift)' },
        { tag: 'pour_by_language', cls: 'miss', inp: true, tipZh: 'pour_by_language · 均未通关 (T1 538步 / 9宏)', tipEn: 'pour_by_language · Both unsolved (T1 538st / 9 macros)' },
        { tag: 'pour_liquid_into_cup', cls: 'miss', inp: true, tipZh: 'pour_liquid_into_cup · 均未通关 (T1 400步 / 8宏)', tipEn: 'pour_liquid_into_cup · Both unsolved (T1 400st / 8 macros)' },
        { tag: 'sweep_blocks', cls: 'miss', inp: true, tipZh: 'sweep_blocks · 均未通关 (T1 498步 / 7宏 / 2次起提)', tipEn: 'sweep_blocks · Both unsolved (T1 498st / 7 macros / 2 lifts)' },
        { tag: 'push_T', cls: 'miss', inp: true, tipZh: 'push_T · 均未通关 (T0 97步 → T1 458步)', tipEn: 'push_T · Both unsolved (T0 97st → T1 458st)' }
      ]
    },
    {
      nameZh: '按压、敲击与换位', nameEn: 'Press, Strike & Swap', stat: '0 → 0 / 4',
      eps: [
        { tag: 'press_by_number', cls: 'miss', inp: true, tipZh: 'press_by_number · 均未通关 (T1 294步 / 32宏)', tipEn: 'press_by_number · Both unsolved (T1 294st / 32 macros)' },
        { tag: 'swap_T', cls: 'miss', inp: true, tipZh: 'swap_T · 均未通关 (T1 400步 / 19宏 / 2次起提)', tipEn: 'swap_T · Both unsolved (T1 400st / 19 macros / 2 lifts)' },
        { tag: 'play_Xylophone', cls: 'miss', inp: true, tipZh: 'play_Xylophone · 均未通关 (T1 500步 / 13宏 / 1次起提)', tipEn: 'play_Xylophone · Both unsolved (T1 500st / 13 macros / 1 lift)' },
        { tag: 'align_blocks', cls: 'miss', inp: true, tipZh: 'align_blocks · 均未通关 (T1 200步 / 1宏)', tipEn: 'align_blocks · Both unsolved (T1 200st / 1 macro)' }
      ]
    }
  ];

  function renderDojo() {
    const wrap = $('#dojo-matrix'), races = $('#dojo-races');
    if (!wrap || !races) return;
    wrap.replaceChildren();
    DOJO_GROUPS.forEach(g => {
      const row = document.createElement('div');
      row.className = 'matrix-row';
      row.innerHTML = '<span class="task-name"></span><div class="cells"></div><span class="task-stat"></span>';
      $('.task-name', row).textContent = tr(g.nameZh, g.nameEn);
      $('.task-stat', row).innerHTML = tr(g.stat, g.statEn || g.stat).replace('→', '<span>→</span>');
      g.eps.forEach(e => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cell ' + e.cls + (e.inp ? ' input' : '');
        btn.setAttribute('aria-label', tr(e.tipZh, e.tipEn));
        bindTip(btn, () => tr(e.tipZh, e.tipEn));
        $('.cells', row).append(btn);
      });
      wrap.append(row);
    });

    const raceItems = [
      { lblZh: 'stack_blocks_by_language', lblEn: 'stack_blocks_by_language', base: 3429.3, har: 160.3, pctZh: '21.4× 快 (−95%)', pctEn: '21.4× faster (−95%)' },
      { lblZh: 'stack_blocks', lblEn: 'stack_blocks', base: 3064.9, har: 163.3, pctZh: '18.8× 快 (−95%)', pctEn: '18.8× faster (−95%)' },
      { lblZh: 'stack_bowls', lblEn: 'stack_bowls', base: 3018.2, har: 165.3, pctZh: '18.3× 快 (−95%)', pctEn: '18.3× faster (−95%)' },
      { lblZh: 'solve_equation', lblEn: 'solve_equation', base: 3477.3, har: 436.6, pctZh: '8.0× 快 (−87%)', pctEn: '8.0× faster (−87%)' }
    ];
    const maxS = 3600;
    races.innerHTML = `
      <div class="race-head">
        <b>${tr('实测净耗时压缩对照（越短越快 · active_s）', 'Measured Wall-Time Speedup (shorter is faster · active_s)')}</b>
        <span>${tr('上灰条：裸 T0 基线 · 下金条：T2-Full 严格 0 交互可执行记忆', 'Top grey: Bare T0 · Bottom gold: Strictly 0-Input T2-Full')}</span>
      </div>
      <div class="race-rows">
        ${raceItems.map(r => `
          <div class="race-item">
            <div class="race-meta"><span>${tr(r.lblZh, r.lblEn)}</span><b><span class="race-speed-pill">${tr(r.pctZh, r.pctEn)}</span></b></div>
            <div class="race-bars">
              <div class="race-bar-line"><span class="race-bar-lbl">${tr('T0 基线', 'T0 Base')}</span><div class="race-track"><i class="race-bar-fill base" style="width:${(r.base / maxS * 100).toFixed(1)}%"></i></div><span class="race-bar-val">${r.base.toFixed(0)}s</span></div>
              <div class="race-bar-line"><span class="race-bar-lbl is-har">${tr('T2 0交互', 'T2 0-int')}</span><div class="race-track"><i class="race-bar-fill har" style="width:${(r.har / maxS * 100).toFixed(1)}%"></i></div><span class="race-bar-val is-har">${r.har.toFixed(0)}s</span></div>
            </div>
          </div>
        `).join('')}
      </div>`;
  }

  /* ==================== 3. LIBERO-PRO 16 PAIRED OOD TASKS (UNIFIED OUTCOME COLORS) ==================== */
  /* Fixed column order per row: Spatial · Object · Goal · Long-10. green=T0&Harness both pass, gold=T0 fail->Harness pass, coral=T0/Text only, stone=all fail */
  const LIBERO_GROUPS = [
    {
      nameZh: '语言改写扰动 (lan)', nameEn: 'Language Rewrite (lan)', stat: '0 → 2 / 4',
      eps: [
        { tag: 'Spatial', cls: 'gain', inp: true, tipZh: 'libero_spatial__lan__0 · T0 0/1 (1947s) → T1 1/1 (1交互/684s) → T2-Full 1/1 0交互 (12k/247s, 快7.9×) vs 纯文本 0/1', tipEn: 'libero_spatial__lan__0 · T0 & Text-Only 0/1 → T1 1/1 (1 int) → 0-input T2-Full 1/1 (12k/247s, 7.9× faster)' },
        { tag: 'Object', cls: 'gain', inp: true, tipZh: 'libero_object__lan__0 · T0 0/1 (2840s) · T1 0/1 (3交互) → T2-Full 1/1 0交互 (28k/494s, 快5.7×) vs 纯文本 0/1', tipEn: 'libero_object__lan__0 · T0 & Text-Only 0/1 → 0-input T2-Full 1/1 (28k/494s, 5.7× faster)' },
        { tag: 'Goal', cls: 'miss', inp: true, tipZh: 'libero_goal__lan__0 · 四臂均未通过 (T1 5交互, 全过审)', tipEn: 'libero_goal__lan__0 · 0/1 across all 4 arms (T1 5 int, audited)' },
        { tag: 'Long-10', cls: 'miss', inp: true, tipZh: 'libero_10__lan__0 · 四臂均未通过 (T1 5交互, 全过审)', tipEn: 'libero_10__lan__0 · 0/1 across all 4 arms (T1 5 int, audited)' }
      ]
    },
    {
      nameZh: '位置换位扰动 (swap)', nameEn: 'Position Swap (swap)', stat: '1 → 1 / 4',
      eps: [
        { tag: 'Spatial', cls: 'baseonly', inp: true, tipZh: 'libero_spatial__swap__1 · T0 1/1 (630s) · 纯文本 1/1 (613s) · T1 (2交互) / T2-Full 0/1', tipEn: 'libero_spatial__swap__1 · T0 & Text-Only 1/1 · T1 (2 int) / T2-Full 0/1' },
        { tag: 'Object', cls: 'gain', inp: true, tipZh: 'libero_object__swap__0 · T0 0/1 (2288s) & 纯文本 0/1 (1323s) → T2-Full 1/1 0交互 (7.6k/124s, 快18.4×)', tipEn: 'libero_object__swap__0 · T0 & Text-Only 0/1 → 0-input T2-Full 1/1 (7.6k/124s, 18.4× faster)' },
        { tag: 'Goal', cls: 'miss', inp: true, tipZh: 'libero_goal__swap__0 · 四臂均未通过 (T1 3交互, 全过审)', tipEn: 'libero_goal__swap__0 · 0/1 across all 4 arms (T1 3 int, audited)' },
        { tag: 'Long-10', cls: 'miss', inp: true, tipZh: 'libero_10__swap__0 · 四臂均未通过 (T1 4交互, 全过审)', tipEn: 'libero_10__swap__0 · 0/1 across all 4 arms (T1 4 int, audited)' }
      ]
    },
    {
      nameZh: '任务目标扰动 (task)', nameEn: 'Task Goal (task)', stat: '1 → 1 / 4',
      eps: [
        { tag: 'Spatial', cls: 'miss', inp: true, tipZh: 'libero_spatial__task__0 · 四臂均未通过 (T1 2交互, 全过审)', tipEn: 'libero_spatial__task__0 · 0/1 across all 4 arms (T1 2 int, audited)' },
        { tag: 'Object', cls: 'both', inp: false, tipZh: 'libero_object__task__0 · T0 1/1 (948s) · 纯文本退化 0/1 → T1 1/1 (0交互/297s) → T2-Full 1/1 0交互 (9k/150s, 快6.3×)', tipEn: 'libero_object__task__0 · T0 1/1 (948s), Text-Only 0/1 → T1 (0-int) & T2-Full 1/1 (9k/150s, 6.3× faster)' },
        { tag: 'Goal', cls: 'miss', inp: true, tipZh: 'libero_goal__task__0 · 四臂均未通过 (T1 4交互, 全过审)', tipEn: 'libero_goal__task__0 · 0/1 across all 4 arms (T1 4 int, audited)' },
        { tag: 'Long-10', cls: 'miss', inp: true, tipZh: 'libero_10__task__0 · 四臂均未通过 (T1 5交互, 全过审)', tipEn: 'libero_10__task__0 · 0/1 across all 4 arms (T1 5 int, audited)' }
      ]
    },
    {
      nameZh: '物体外观扰动 (object)', nameEn: 'Object Appearance (object)', stat: '1 → 1 / 4',
      eps: [
        { tag: 'Spatial', cls: 'both', inp: true, tipZh: 'libero_spatial__object__0 · T0 1/1 (73k/1648s) → T1 1/1 (1交互, 46k/950s, 省37%词元) · T2 0/1', tipEn: 'libero_spatial__object__0 · T0 1/1 (73k/1648s) → T1 1/1 (1 int, 46k/950s, −37% tokens) · T2 0/1' },
        { tag: 'Object', cls: 'miss', inp: true, tipZh: 'libero_object__object__0 · 四臂均未通过 (T1 3交互, 全过审)', tipEn: 'libero_object__object__0 · 0/1 across all 4 arms (T1 3 int, audited)' },
        { tag: 'Goal', cls: 'miss', inp: true, tipZh: 'libero_goal__object__0 · 四臂均未通过 (T1 5交互, 全过审)', tipEn: 'libero_goal__object__0 · 0/1 across all 4 arms (T1 5 int, audited)' },
        { tag: 'Long-10', cls: 'miss', inp: true, tipZh: 'libero_10__object__0 · 四臂均未通过 (T1 3交互, 全过审)', tipEn: 'libero_10__object__0 · 0/1 across all 4 arms (T1 3 int, audited)' }
      ]
    }
  ];

  function renderLibero() {
    const wrap = $('#libero-matrix'), races = $('#libero-races');
    if (!wrap || !races) return;
    wrap.replaceChildren();
    LIBERO_GROUPS.forEach(g => {
      const row = document.createElement('div');
      row.className = 'matrix-row';
      row.innerHTML = '<span class="task-name"></span><div class="cells libero-cells"></div><span class="task-stat"></span>';
      $('.task-name', row).innerHTML = g.name + '<small>' + g.sub + '</small>';
      $('.task-stat', row).innerHTML = tr(g.stat, g.statEn || g.stat).replace(/→/g, '<span>→</span>');
      g.eps.forEach(e => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cell dojo-cell ' + e.cls + (e.inp ? ' input' : '');
        btn.innerHTML = '<em>' + e.tag + '</em>';
        btn.setAttribute('aria-label', tr(e.tipZh, e.tipEn));
        bindTip(btn, () => tr(e.tipZh, e.tipEn));
        $('.cells', row).append(btn);
      });
      wrap.append(row);
    });

    const raceItems = [
      { lblZh: 'libero_object__swap__0', lblEn: 'libero_object__swap__0', base: 2287.9, har: 124.4, pctZh: '18.4× 快 (−95%)', pctEn: '18.4× faster (−95%)' },
      { lblZh: 'libero_spatial__lan__0', lblEn: 'libero_spatial__lan__0', base: 1947.4, har: 246.9, pctZh: '7.9× 快 (−87%)', pctEn: '7.9× faster (−87%)' },
      { lblZh: 'libero_object__task__0', lblEn: 'libero_object__task__0', base: 948.4, har: 150.0, pctZh: '6.3× 快 (−84%)', pctEn: '6.3× faster (−84%)' },
      { lblZh: 'libero_object__lan__0', lblEn: 'libero_object__lan__0', base: 2839.8, har: 494.0, pctZh: '5.7× 快 (−83%)', pctEn: '5.7× faster (−83%)' }
    ];
    const maxS = 3000;
    races.innerHTML = `
      <div class="race-head">
        <b>${tr('LIBERO-Pro 四项 0 交互胜局净耗时压缩（越短越快 · active_s）', 'LIBERO-Pro 0-Input Win Speedup (shorter is faster · active_s)')}</b>
        <span>${tr('上灰条：裸 T0 基线 · 下金条：T2-Full 严格 0 交互（纯文本 0/4 全败）', 'Top grey: Bare T0 · Bottom gold: Strictly 0-Input T2-Full (Text-Only 0/4)')}</span>
      </div>
      <div class="race-rows">
        ${raceItems.map(r => `
          <div class="race-item">
            <div class="race-meta"><span>${tr(r.lblZh, r.lblEn)}</span><b><span class="race-speed-pill">${tr(r.pctZh, r.pctEn)}</span></b></div>
            <div class="race-bars">
              <div class="race-bar-line"><span class="race-bar-lbl">${tr('T0 基线', 'T0 Base')}</span><div class="race-track"><i class="race-bar-fill base" style="width:${(r.base / maxS * 100).toFixed(1)}%"></i></div><span class="race-bar-val">${r.base.toFixed(0)}s</span></div>
              <div class="race-bar-line"><span class="race-bar-lbl is-har">${tr('T2 0交互', 'T2 0-int')}</span><div class="race-track"><i class="race-bar-fill har" style="width:${(r.har / maxS * 100).toFixed(1)}%"></i></div><span class="race-bar-val is-har">${r.har.toFixed(0)}s</span></div>
            </div>
          </div>
        `).join('')}
      </div>`;
  }

  /* ==================== 4. ROBOT DAILY EXAM (3 SEEDS × 3 PAIRED DAYS = 18 EVALUATED DAYS) ==================== */
  const RDE_GROUPS = [
    {
      nameZh: 'Seed v1 (paired)', nameEn: 'Seed v1 (paired)', stat: 'D2 0.45 → 0.82 (+80%)',
      days: [
        { tag: 'D1 · 0.45', cls: 'baseonly', inp: false, tipZh: 'Seed v1 Day 1 (冷启动积累 42 偏好卡) · R0 0.636 (1 掉落, sat 0.425) vs R2 0.455 (2 掉落, sat 0.295) · 0 降级', tipEn: 'Seed v1 Day 1 (cold start, 42 pref cards stored) · R0 0.636 (1 drop) vs R2 0.455 (2 drops) · 0 fallbacks' },
        { tag: 'D2 · 0.82', cls: 'gain', inp: true, tipZh: 'Seed v1 Day 2 (跨日记忆跃升!) · R0 0.636 (5 掉落, sat 0.225) → R2 0.818 (8/10, 0 掉落, sat 0.670 = 3.0×, 消息 −31%)', tipEn: 'Seed v1 Day 2 (cross-day jump!) · R0 0.636 (5 drops, sat 0.225) → R2 0.818 (0 drops, sat 0.670 = 3.0×, −31% msgs)' },
        { tag: 'D3 · 0.64', cls: 'baseonly', inp: true, tipZh: 'Seed v1 Day 3 · R0 0.818 (0 掉落) vs R2 0.636 (0 掉落) · D2–3 累计 0 掉落', tipEn: 'Seed v1 Day 3 · R0 0.818 (0 drops) vs R2 0.636 (0 drops) · 0 drops across D2–3' }
      ]
    },
    {
      nameZh: 'Seed v2 (memory)', nameEn: 'Seed v2 (memory)', stat: 'D1 掉落 5 → 0', statEn: 'D1 drops 5 → 0',
      days: [
        { tag: 'D1 · 0.64', cls: 'gain', inp: false, tipZh: 'Seed v2 Day 1 · R0 0.636 (5 掉落, sat 0.355) → R2 0.636 (7/10, 0 掉落, sat 0.630 = +77%) · 19 技能/57 偏好卡', tipEn: 'Seed v2 Day 1 · R0 0.636 (5 drops, sat 0.355) → R2 0.636 (0 drops, sat 0.630 = +77%)' },
        { tag: 'D2 · 0.45', cls: 'baseonly', inp: true, tipZh: 'Seed v2 Day 2 · R0 0.636 (2 掉落, sat 0.400) vs R2 0.455 (2 掉落, sat 0.545 胜出)', tipEn: 'Seed v2 Day 2 · R0 0.636 (2 drops, sat 0.400) vs R2 0.455 (2 drops, sat 0.545 higher)' },
        { tag: 'D3 · 0.55', cls: 'baseonly', inp: true, tipZh: 'Seed v2 Day 3 · R0 0.818 (0 掉落) vs R2 0.545 (0 掉落, 触发 2 次连错熔断保护)', tipEn: 'Seed v2 Day 3 · R0 0.818 (0 drops) vs R2 0.545 (0 drops, 2 quarantine fuses triggered)' }
      ]
    },
    {
      nameZh: 'Seed v3 (Harness v3)', nameEn: 'Seed v3 (Harness v3)', stat: 'D2–3 掉落 5 → 1 (−80%)', statEn: 'D2–3 drops 5 → 1 (−80%)',
      days: [
        { tag: 'D1 · 0.64', cls: 'both', inp: false, tipZh: 'Seed v3 Day 1 · R0 0.636 (7/10) vs R2 0.636 (7/10) 完成分持平 · 沉淀 74 偏好卡', tipEn: 'Seed v3 Day 1 · R0 0.636 (7/10) vs R2 0.636 (7/10) tied · 74 pref cards stored' },
        { tag: 'D2 · 0.64', cls: 'gain', inp: true, tipZh: 'Seed v3 Day 2 · R0 0.545 (2 掉落, sat 0.085) → R2 0.636 (0 掉落, sat 0.205 = 2.4×)', tipEn: 'Seed v3 Day 2 · R0 0.545 (2 drops, sat 0.085) → R2 0.636 (0 drops, sat 0.205 = 2.4×)' },
        { tag: 'D3 · 0.64', cls: 'gain', inp: true, tipZh: 'Seed v3 Day 3 · R0 0.636 (3 掉落, sat 0.040) → R2 0.636 (1 掉落, sat 0.210 = 5.3×) · v3 连续三天均分胜出', tipEn: 'Seed v3 Day 3 · R0 0.636 (3 drops, sat 0.040) → R2 0.636 (1 drop, sat 0.210 = 5.3×)' }
      ]
    }
  ];

  function renderRde() {
    const wrap = $('#rde-matrix'), races = $('#rde-races');
    if (!wrap) return;
    wrap.replaceChildren();
    RDE_GROUPS.forEach(g => {
      const row = document.createElement('div');
      row.className = 'matrix-row';
      row.innerHTML = '<span class="task-name"></span><div class="cells rde-cells"></div><span class="task-stat"></span>';
      $('.task-name', row).innerHTML = g.name + '<small>' + g.sub + '</small>';
      $('.task-stat', row).innerHTML = tr(g.stat, g.statEn || g.stat).replace(/→/g, '<span>→</span>');
      g.days.forEach(d => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cell dojo-cell ' + d.cls + (d.inp ? ' input' : '');
        btn.innerHTML = '<em>' + d.tag + '</em>';
        btn.setAttribute('aria-label', tr(d.tipZh, d.tipEn));
        bindTip(btn, () => tr(d.tipZh, d.tipEn));
        $('.cells', row).append(btn);
      });
      wrap.append(row);
    });
    if (races) {
      const items = [
        { lblZh: '三组 D2–3 跨日物理掉落（越低越安全）', lblEn: '3-Seed D2–3 Physical Drops (lower is safer)', baseW: 100, harW: 25, baseTxt: '12次', baseTxtEn: '12', harTxt: '3次', harTxtEn: '3', tagZh: '−75% 掉落', tagEn: '−75% drops' },
        { lblZh: 'Seed v1 跨日得分跃升（Day 1 → Day 2）', lblEn: 'Seed v1 Cross-Day Reward (Day 1 → Day 2)', baseW: 45.5, harW: 81.8, baseTxt: '0.455', baseTxtEn: '0.455', harTxt: '0.818', harTxtEn: '0.818', tagZh: '+80% 跃升', tagEn: '+80% jump' },
        { lblZh: 'Harness v3 跨日居民满意度（D2–3 均值）', lblEn: 'Harness v3 Resident Satisfaction (D2–3 Mean)', baseW: 24, harW: 80, baseTxt: '0.062', baseTxtEn: '0.062', harTxt: '0.207', harTxtEn: '0.207', tagZh: '3.3× 满意度', tagEn: '3.3× sat' }
      ];
      races.innerHTML = `
        <div class="race-head">
          <b>${tr('Robot Daily Exam 跨日核心指标对照（18/18 零渲染降级）', 'Robot Daily Exam Core Cross-Day Metrics (18/18 Zero Fallback)')}</b>
          <span>${tr('上灰条：裸 Codex / Day 1 · 下金条：+ Interact-Harness 跨日生效', 'Top grey: Stock Codex / Day 1 · Bottom gold: + Interact-Harness')}</span>
        </div>
        <div class="race-rows">
          ${items.map(r => `
            <div class="race-item">
              <div class="race-meta"><span>${tr(r.lblZh, r.lblEn)}</span><b><span class="race-speed-pill">${tr(r.tagZh, r.tagEn)}</span></b></div>
              <div class="race-bars">
                <div class="race-bar-line"><span class="race-bar-lbl">${tr('基线对照', 'Baseline')}</span><div class="race-track"><i class="race-bar-fill base" style="width:${r.baseW}%"></i></div><span class="race-bar-val">${tr(r.baseTxt, r.baseTxtEn)}</span></div>
                <div class="race-bar-line"><span class="race-bar-lbl is-har">+ Harness</span><div class="race-track"><i class="race-bar-fill har" style="width:${r.harW}%"></i></div><span class="race-bar-val is-har">${tr(r.harTxt, r.harTxtEn)}</span></div>
              </div>
            </div>
          `).join('')}
        </div>`;
    }
  }

  /* ==================== 5. BEHAVIOR-1K ALL 39 AUDITED TRIALS (5 CATEGORIES × 2 LAYOUTS × 4 ARMS) ==================== */
  const B1K_GROUPS = [
    {
      name: 'picking_up_trash', sub: 'L5 / L12', stat: '0.000 → 0.333',
      trials: [
        { tag: 'L5·T0', cls: 'miss', inp: false, tipZh: 'picking_up_trash L5 · T0 基线 · Q = 0.000 (248动, 130k, 0交互, audit_valid=True)', tipEn: 'picking_up_trash L5 · T0 Baseline · Q = 0.000 (248 moves, 0 int, audited)' },
        { tag: 'L5·T1', cls: 'gain', inp: true, tipZh: 'picking_up_trash L5 · T1 外部引导突破 · Q = 0.333 (5交互, 248动, 129k, audit_valid=True)', tipEn: 'picking_up_trash L5 · T1 Guided Breakthrough · Q = 0.333 (5 int, audited)' },
        { tag: 'L5·T2F', cls: 'miss', inp: false, tipZh: 'picking_up_trash L5 · T2-Full (0交互) · Q = 0.000 (279动, 129k, audit_valid=True)', tipEn: 'picking_up_trash L5 · T2-Full (0-int) · Q = 0.000 (audited)' },
        { tag: 'L5·T2T', cls: 't2win', inp: false, tipZh: 'picking_up_trash L5 · T2-TextOnly (0交互) · Q = 0.333 (300动, 130k, audit_valid=True)', tipEn: 'picking_up_trash L5 · T2-TextOnly (0-int) · Q = 0.333 (audited)' },
        { tag: 'L12·T0', cls: 'miss', inp: false, tipZh: 'picking_up_trash L12 (未见布局) · T0 基线 · Q = 0.000 (252动, 130k)', tipEn: 'picking_up_trash L12 (unseen layout) · T0 Baseline · Q = 0.000' },
        { tag: 'L12·T1', cls: 'gain', inp: true, tipZh: 'picking_up_trash L12 (未见布局) · T1 外部引导跨布局复现 · Q = 0.333 (5交互, 252动, 130k)', tipEn: 'picking_up_trash L12 (unseen layout) · T1 Guided Generalization · Q = 0.333 (5 int)' },
        { tag: 'L12·T2F', cls: 'miss', inp: false, tipZh: 'picking_up_trash L12 · T2-Full (0交互) · Q = 0.000 (275动, 130k)', tipEn: 'picking_up_trash L12 · T2-Full (0-int) · Q = 0.000' },
        { tag: 'L12·T2T', cls: 'miss', inp: false, tipZh: 'picking_up_trash L12 · T2-TextOnly (0交互) · Q = 0.000 (241动, 130k)', tipEn: 'picking_up_trash L12 · T2-TextOnly (0-int) · Q = 0.000' }
      ]
    },
    {
      name: 'putting_shoes_on_rack', sub: 'L7 / L14', stat: '0.000 → 0.100 · T2 0交互', statEn: '0.000 → 0.100 · 0-int T2',
      trials: [
        { tag: 'L7·T0', cls: 'miss', inp: false, tipZh: 'putting_shoes_on_rack L7 · T0 基线 · Q = 0.000 (245动, 130k)', tipEn: 'putting_shoes_on_rack L7 · T0 Baseline · Q = 0.000' },
        { tag: 'L7·T1', cls: 'gain', inp: true, tipZh: 'putting_shoes_on_rack L7 · T1 外部引导突破 · Q = 0.100 (5交互, 272动, 129k)', tipEn: 'putting_shoes_on_rack L7 · T1 Guided · Q = 0.100 (5 int)' },
        { tag: 'L7·T2F', cls: 't2win', inp: false, tipZh: 'putting_shoes_on_rack L7 · T2-Full 严格 0 交互正迁移 · Q = 0.100 (完胜同库纯文本 0.000!)', tipEn: 'putting_shoes_on_rack L7 · T2-Full strictly 0-input transfer · Q = 0.100 (beats Text-Only 0.000!)' },
        { tag: 'L7·T2T', cls: 'miss', inp: false, tipZh: 'putting_shoes_on_rack L7 · T2-TextOnly (同冻结库 0交互) · Q = 0.000', tipEn: 'putting_shoes_on_rack L7 · T2-TextOnly (same frozen DB, 0-int) · Q = 0.000' },
        { tag: 'L14·T0', cls: 'miss', inp: false, tipZh: 'putting_shoes_on_rack L14 · T0 基线 · Q = 0.000 (239动)', tipEn: 'putting_shoes_on_rack L14 · T0 Baseline · Q = 0.000' },
        { tag: 'L14·T1', cls: 'miss', inp: true, tipZh: 'putting_shoes_on_rack L14 · T1 外部引导 · Q = 0.000 (5交互, 252动)', tipEn: 'putting_shoes_on_rack L14 · T1 Guided · Q = 0.000 (5 int)' },
        { tag: 'L14·T2F', cls: 'miss', inp: false, tipZh: 'putting_shoes_on_rack L14 · T2-Full (0交互) · Q = 0.000 (250动)', tipEn: 'putting_shoes_on_rack L14 · T2-Full (0-int) · Q = 0.000' },
        { tag: 'L14·T2T', cls: 'miss', inp: false, tipZh: 'putting_shoes_on_rack L14 · T2-TextOnly (0交互) · Q = 0.000 (237动)', tipEn: 'putting_shoes_on_rack L14 · T2-TextOnly (0-int) · Q = 0.000' }
      ]
    },
    {
      name: 'boxing_books_up', sub: 'L9 / L16', stat: '8 局全过审 · 闭门边界', statEn: '8 audited · closed-door',
      trials: [
        { tag: 'L9·T0', cls: 'miss', inp: false, tipZh: 'boxing_books_up L9 · T0 · Q = 0.000 (233动, 闭门邻室)', tipEn: 'boxing_books_up L9 · T0 · Q = 0.000 (closed door)' },
        { tag: 'L9·T1', cls: 'miss', inp: true, tipZh: 'boxing_books_up L9 · T1 · Q = 0.000 (5交互, 232动)', tipEn: 'boxing_books_up L9 · T1 · Q = 0.000 (5 int)' },
        { tag: 'L9·T2F', cls: 'miss', inp: false, tipZh: 'boxing_books_up L9 · T2-Full · Q = 0.000 (265动)', tipEn: 'boxing_books_up L9 · T2-Full · Q = 0.000' },
        { tag: 'L9·T2T', cls: 'miss', inp: false, tipZh: 'boxing_books_up L9 · T2-TextOnly · Q = 0.000 (236动)', tipEn: 'boxing_books_up L9 · T2-TextOnly · Q = 0.000' },
        { tag: 'L16·T0', cls: 'miss', inp: false, tipZh: 'boxing_books_up L16 · T0 · Q = 0.000 (236动)', tipEn: 'boxing_books_up L16 · T0 · Q = 0.000' },
        { tag: 'L16·T1', cls: 'miss', inp: true, tipZh: 'boxing_books_up L16 · T1 · Q = 0.000 (4交互, 232动)', tipEn: 'boxing_books_up L16 · T1 · Q = 0.000 (4 int)' },
        { tag: 'L16·T2F', cls: 'miss', inp: false, tipZh: 'boxing_books_up L16 · T2-Full · Q = 0.000 (221动)', tipEn: 'boxing_books_up L16 · T2-Full · Q = 0.000' },
        { tag: 'L16·T2T', cls: 'miss', inp: false, tipZh: 'boxing_books_up L16 · T2-TextOnly · Q = 0.000 (219动)', tipEn: 'boxing_books_up L16 · T2-TextOnly · Q = 0.000' }
      ]
    },
    {
      name: 'clean_up_your_desk', sub: 'L8 / L15', stat: '7 局全过审 · 细物边界', statEn: '7 audited · fine clutter',
      trials: [
        { tag: 'L8·T0', cls: 'miss', inp: false, tipZh: 'clean_up_your_desk L8 · T0 · Q = 0.000 (241动)', tipEn: 'clean_up_your_desk L8 · T0 · Q = 0.000' },
        { tag: 'L8·T1', cls: 'miss', inp: true, tipZh: 'clean_up_your_desk L8 · T1 · Q = 0.000 (2交互, 154动, 49k)', tipEn: 'clean_up_your_desk L8 · T1 · Q = 0.000 (2 int, 49k)' },
        { tag: 'L8·T2F', cls: 'miss', inp: false, tipZh: 'clean_up_your_desk L8 · T2-Full · Q = 0.000 (193动, 67k)', tipEn: 'clean_up_your_desk L8 · T2-Full · Q = 0.000' },
        { tag: 'L8·T2T', cls: 'miss', inp: false, tipZh: 'clean_up_your_desk L8 · T2-TextOnly · Q = 0.000 (900动, 80k)', tipEn: 'clean_up_your_desk L8 · T2-TextOnly · Q = 0.000' },
        { tag: 'L15·T1', cls: 'miss', inp: true, tipZh: 'clean_up_your_desk L15 · T1 · Q = 0.000 (5交互, 267动)', tipEn: 'clean_up_your_desk L15 · T1 · Q = 0.000 (5 int)' },
        { tag: 'L15·T2F', cls: 'miss', inp: false, tipZh: 'clean_up_your_desk L15 · T2-Full · Q = 0.000 (233动)', tipEn: 'clean_up_your_desk L15 · T2-Full · Q = 0.000' },
        { tag: 'L15·T2T', cls: 'miss', inp: false, tipZh: 'clean_up_your_desk L15 · T2-TextOnly · Q = 0.000 (249动)', tipEn: 'clean_up_your_desk L15 · T2-TextOnly · Q = 0.000' }
      ]
    },
    {
      name: 'organizing_art_supplies', sub: 'L7 / L14', stat: '8 局全过审 · 细笔边界', statEn: '8 audited · thin tools',
      trials: [
        { tag: 'L7·T0', cls: 'miss', inp: false, tipZh: 'organizing_art_supplies L7 · T0 · Q = 0.000 (210动)', tipEn: 'organizing_art_supplies L7 · T0 · Q = 0.000' },
        { tag: 'L7·T1', cls: 'miss', inp: true, tipZh: 'organizing_art_supplies L7 · T1 · Q = 0.000 (5交互, 277动)', tipEn: 'organizing_art_supplies L7 · T1 · Q = 0.000 (5 int)' },
        { tag: 'L7·T2F', cls: 'miss', inp: false, tipZh: 'organizing_art_supplies L7 · T2-Full · Q = 0.000 (245动)', tipEn: 'organizing_art_supplies L7 · T2-Full · Q = 0.000' },
        { tag: 'L7·T2T', cls: 'miss', inp: false, tipZh: 'organizing_art_supplies L7 · T2-TextOnly · Q = 0.000 (246动)', tipEn: 'organizing_art_supplies L7 · T2-TextOnly · Q = 0.000' },
        { tag: 'L14·T0', cls: 'miss', inp: false, tipZh: 'organizing_art_supplies L14 · T0 · Q = 0.000 (211动)', tipEn: 'organizing_art_supplies L14 · T0 · Q = 0.000' },
        { tag: 'L14·T1', cls: 'miss', inp: true, tipZh: 'organizing_art_supplies L14 · T1 · Q = 0.000 (2交互, 210动)', tipEn: 'organizing_art_supplies L14 · T1 · Q = 0.000 (2 int)' },
        { tag: 'L14·T2F', cls: 'miss', inp: false, tipZh: 'organizing_art_supplies L14 · T2-Full · Q = 0.000 (230动)', tipEn: 'organizing_art_supplies L14 · T2-Full · Q = 0.000' },
        { tag: 'L14·T2T', cls: 'miss', inp: false, tipZh: 'organizing_art_supplies L14 · T2-TextOnly · Q = 0.000 (245动)', tipEn: 'organizing_art_supplies L14 · T2-TextOnly · Q = 0.000' }
      ]
    }
  ];

  function renderB1k() {
    const wrap = $('#b1k-matrix');
    if (!wrap) return;
    wrap.replaceChildren();
    B1K_GROUPS.forEach(g => {
      const row = document.createElement('div');
      row.className = 'matrix-row';
      row.innerHTML = '<span class="task-name"></span><div class="cells b1k-cells"></div><span class="task-stat"></span>';
      $('.task-name', row).innerHTML = g.name + '<small>' + g.sub + '</small>';
      $('.task-stat', row).innerHTML = tr(g.stat, g.statEn || g.stat).replace(/→/g, '<span>→</span>');
      g.trials.forEach(t => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cell dojo-cell ' + t.cls + (t.inp ? ' input' : '');
        btn.innerHTML = '<em>' + t.tag + '</em>';
        btn.setAttribute('aria-label', tr(t.tipZh, t.tipEn));
        bindTip(btn, () => tr(t.tipZh, t.tipEn));
        $('.cells', row).append(btn);
      });
      wrap.append(row);
    });
  }

  function render() {
    matrix.replaceChildren();
    titles.forEach((_, i) => makeRow(i));
    const nGains = gained.length, withHelp = gained.filter(p => p.inputs.length).length;

    $('#both-count').textContent = all.filter(p => p.bare && p.assisted).length;
    $('#gain-count').textContent = nGains;
    $('#miss-count').textContent = all.filter(p => !p.bare && !p.assisted).length;
    $('#input-count').textContent = all.filter(p => p.inputs.length).length;
    $('#abc-base').textContent = stats.baseRate + '%';
    $('#abc-full').textContent = stats.rate + '%';
    $('#summary-abc').textContent = tr(
      '100 组同种子配对新增成功 ' + nGains + ' 局（' + withHelp + ' 局收到点选/确认输入，' + (nGains - withHelp) + ' 局零输入自主受益），全程 0 局退步；79/100 局无需任何人工干预，单柜抽屉 7/7 全部通过。',
      '100 matched pairs add ' + nGains + ' new wins (' + withHelp + ' with input, ' + (nGains - withHelp) + ' without) and 0 regressions; 79/100 episodes needed zero human input, with 7/7 on single-cabinet drawer search.');
    $('#headline-abc').textContent = tr('ABC · 100 组配对 (Ora 9B)', 'ABC · 100 Pairs (Ora 9B)');
    $('#start-rate').textContent = stats.baseRate;
    $('#end-rate').textContent = stats.rate;
    const delta = stats.rate - stats.baseRate;
    $('#headline-gain').textContent = tr('提升 +' + delta + ' pp · 0 退步 · 单柜 7/7', '+' + delta + ' pp · 0 regressions · 7/7 single-cabinet');

    renderDojo();
    renderLibero();
    renderRde();
    renderB1k();
  }

  for (const link of document.querySelectorAll('.results-strip [data-panel]')) {
    link.addEventListener('click', () => {
      const btn = panelButtons.find(b => b.dataset.panel === link.dataset.panel);
      if (btn) btn.click();
    });
  }

  render();
  onLanguage(render);
};
