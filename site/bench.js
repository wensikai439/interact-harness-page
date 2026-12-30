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

  /* ==================== 2. ROBODOJO ALL 33 CANONICAL CATEGORIES (33 REAL TILES) ==================== */
  const DOJO_GROUPS = [
    {
      nameZh: '四臂 0 交互胜局 (5 类)', nameEn: '4-Arm 0-Input Wins (5)', stat: 'T0 1/5 → T1 5/5 · T2 5/5',
      eps: [
        { tag: 'stack_blocks_by_language', cls: 'both', tipZh: 'stack_blocks_by_language · T0 0/1 (124.4k/3429s) → T1 1/1 (27.5k) → T2-Full 1/1 0交互 (7.7k/160s, 快21.4×) vs 纯文本 0/1', tipEn: 'stack_blocks_by_language · T0 0/1 → T1 1/1 → 0-input T2-Full 1/1 (7.7k/160s, 21.4× faster) vs Text-Only 0/1' },
        { tag: 'stack_bowls', cls: 'both', tipZh: 'stack_bowls · T0 0/1 (127.6k/3018s) → T1 1/1 (33.2k) → T2-Full 1/1 0交互 (8.0k/165s, 快18.3×) vs 纯文本 0/1', tipEn: 'stack_bowls · T0 0/1 → T1 1/1 → 0-input T2-Full 1/1 (8.0k/165s, 18.3× faster) vs Text-Only 0/1' },
        { tag: 'stack_blocks', cls: 'both', tipZh: 'stack_blocks · T0 0/1 (123.7k/3065s) → T1 1/1 (71.9k) → T2-Full 1/1 0交互 (9.4k/163s, 快18.8×) vs 纯文本 0/1', tipEn: 'stack_blocks · T0 0/1 → T1 1/1 → 0-input T2-Full 1/1 (9.4k/163s, 18.8× faster) vs Text-Only 0/1' },
        { tag: 'solve_equation', cls: 'both', tipZh: 'solve_equation (8÷2=4) · T0 0/1 (3477s) → T1 1/1 (31.6k) → T2-Full 1/1 0交互 (29.5k/437s, 快8.0×) vs 纯文本 0/1', tipEn: 'solve_equation · T0 0/1 → T1 1/1 → 0-input T2-Full 1/1 (29.5k/437s, 8.0× faster) vs Text-Only 0/1' },
        { tag: 'general_pickup', cls: 'both', tipZh: 'general_pickup · T0 1/1 (47.0k/1011s) → T1 1/1 (18.4k, 0交互) → T2-Full 1/1 (9.5k/131s, 快7.7×)', tipEn: 'general_pickup · T0 1/1 (47k) → T1 1/1 (18.4k, 0-int) → T2-Full 1/1 (9.5k/131s, 7.7× faster)' }
      ]
    },
    {
      nameZh: '高宏长程推进 (8 类 · ≥32 宏)', nameEn: 'High-Macro Progress (8 · ≥32 macros)', stat: '单局 32–60 宏 · 3–10 次起提', statEn: '32–60 macros · 3–10 lifts',
      eps: [
        { tag: 'play_stacking_toy', cls: 'gain', tipZh: 'play_stacking_toy · T0 228步 → T1 793步 / 60宏 / 10次物理起提', tipEn: 'play_stacking_toy · T0 228st → T1 793st / 60 macros / 10 verified lifts' },
        { tag: 'build_tower', cls: 'gain', tipZh: 'build_tower · T0 285步 → T1 705步 / 50宏 / 7次物理起提', tipEn: 'build_tower · T0 285st → T1 705st / 50 macros / 7 verified lifts' },
        { tag: 'arrange_largest_number', cls: 'gain', tipZh: 'arrange_largest_number · T0 117步 → T1 593步 / 50宏 / 7次物理起提', tipEn: 'arrange_largest_number · T0 117st → T1 593st / 50 macros / 7 verified lifts' },
        { tag: 'plug_in_charger', cls: 'gain', tipZh: 'plug_in_charger · T0 246步 → T1 400步 / 45宏 / 8次物理起提 (仅52.1k)', tipEn: 'plug_in_charger · T0 246st → T1 400st / 45 macros / 8 lifts (52.1k tok)' },
        { tag: 'store_tools_in_toolbox', cls: 'gain', tipZh: 'store_tools_in_toolbox · T0 224步 → T1 754步 / 44宏 / 5次物理起提', tipEn: 'store_tools_in_toolbox · T0 224st → T1 754st / 44 macros / 5 lifts' },
        { tag: 'hang_mugs', cls: 'gain', tipZh: 'hang_mugs · T0 182步 → T1 653步 / 41宏 / 3次物理起提', tipEn: 'hang_mugs · T0 182st → T1 653st / 41 macros / 3 lifts' },
        { tag: 'pack_objects_into_box', cls: 'gain', tipZh: 'pack_objects_into_box · T0 217步 → T1 708步 / 40宏 / 4次物理起提', tipEn: 'pack_objects_into_box · T0 217st → T1 708st / 40 macros / 4 lifts' },
        { tag: 'press_by_number', cls: 'gain', tipZh: 'press_by_number · T0 200步 → T1 294步 / 32宏 (81.8k)', tipEn: 'press_by_number · T0 200st → T1 294st / 32 macros (81.8k tok)' }
      ]
    },
    {
      nameZh: '其余规范类别全量实测 (20 类)', nameEn: 'Remaining Canonical Categories (20)', stat: '全 33 类无跳过 · 动作密度 3.53×', statEn: 'All 33 audited · 3.53× action density',
      eps: [
        { tag: 'sort_nesting_dolls_by_size', cls: 'miss', tipZh: 'sort_nesting_dolls_by_size · T0 144步 → T1 516步 / 30宏 / 3次起提', tipEn: 'sort_nesting_dolls_by_size · T1 516st / 30 macros / 3 lifts' },
        { tag: 'classify_objects', cls: 'miss', tipZh: 'classify_objects · T0 78步 → T1 624步 / 29宏 / 4次起提', tipEn: 'classify_objects · T1 624st / 29 macros / 4 lifts' },
        { tag: 'cover_blocks', cls: 'miss', tipZh: 'cover_blocks · T0 50步 → T1 515步 / 29宏 / 6次起提', tipEn: 'cover_blocks · T1 515st / 29 macros / 6 lifts' },
        { tag: 'fasten_screws', cls: 'miss', tipZh: 'fasten_screws · T0 110步 → T1 572步 / 26宏 / 3次起提', tipEn: 'fasten_screws · T1 572st / 26 macros / 3 lifts' },
        { tag: 'organize_table', cls: 'miss', tipZh: 'organize_table · T0 167步 → T1 612步 / 25宏 / 4次起提', tipEn: 'organize_table · T1 612st / 25 macros / 4 lifts' },
        { tag: 'put_bottles_into_dustbin', cls: 'miss', tipZh: 'put_bottles_into_dustbin · T0 186步 → T1 624步 / 24宏', tipEn: 'put_bottles_into_dustbin · T1 624st / 24 macros' },
        { tag: 'insert_tubes', cls: 'miss', tipZh: 'insert_tubes · T0 163步 → T1 500步 / 19宏 / 2次起提', tipEn: 'insert_tubes · T1 500st / 19 macros / 2 lifts' },
        { tag: 'swap_T', cls: 'miss', tipZh: 'swap_T · T0 185步 → T1 400步 / 19宏 / 2次起提', tipEn: 'swap_T · T1 400st / 19 macros / 2 lifts' },
        { tag: 'classify_objects_by_language', cls: 'miss', tipZh: 'classify_objects_by_language · T0 207步 → T1 588步 / 17宏 / 2次起提', tipEn: 'classify_objects_by_language · T1 588st / 17 macros / 2 lifts' },
        { tag: 'pick_from_conveyor_by_image', cls: 'miss', tipZh: 'pick_from_conveyor_by_image · T0 149步 → T1 643步 / 13宏', tipEn: 'pick_from_conveyor_by_image · T1 643st / 13 macros' },
        { tag: 'play_Xylophone', cls: 'miss', tipZh: 'play_Xylophone · T0 278步 → T1 500步 / 13宏 / 1次起提', tipEn: 'play_Xylophone · T1 500st / 13 macros / 1 lift' },
        { tag: 'pour_balls_into_vase', cls: 'miss', tipZh: 'pour_balls_into_vase · T0 177步 → T1 591步 / 12宏 / 2次起提', tipEn: 'pour_balls_into_vase · T1 591st / 12 macros / 2 lifts' },
        { tag: 'insert_key', cls: 'miss', tipZh: 'insert_key · T0 95步 → T1 300步 / 12宏 / 2次起提', tipEn: 'insert_key · T1 300st / 12 macros / 2 lifts' },
        { tag: 'match_and_pick_from_conveyor', cls: 'miss', tipZh: 'match_and_pick_from_conveyor · T0 130步 → T1 471步 / 10宏 / 1次起提', tipEn: 'match_and_pick_from_conveyor · T1 471st / 10 macros / 1 lift' },
        { tag: 'pour_by_language', cls: 'miss', tipZh: 'pour_by_language · T0 182步 → T1 538步 / 9宏', tipEn: 'pour_by_language · T1 538st / 9 macros' },
        { tag: 'pour_liquid_into_cup', cls: 'miss', tipZh: 'pour_liquid_into_cup · T0 209步 → T1 400步 / 8宏', tipEn: 'pour_liquid_into_cup · T1 400st / 8 macros' },
        { tag: 'sweep_blocks', cls: 'miss', tipZh: 'sweep_blocks · T0 234步 → T1 498步 / 7宏 / 2次起提', tipEn: 'sweep_blocks · T1 498st / 7 macros / 2 lifts' },
        { tag: 'fill_pen_holder', cls: 'miss', tipZh: 'fill_pen_holder · T0 193步 → T1 565步 / 4宏', tipEn: 'fill_pen_holder · T1 565st / 4 macros' },
        { tag: 'align_blocks', cls: 'miss', tipZh: 'align_blocks · T0 156步 → T1 200步 / 1宏', tipEn: 'align_blocks · T1 200st / 1 macro' },
        { tag: 'push_T', cls: 'miss', tipZh: 'push_T · T0 97步 → T1 458步 (128k)', tipEn: 'push_T · T0 97st → T1 458st' }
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
        btn.className = 'cell ' + e.cls + (e.cls === 'gain' ? ' input' : '');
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

  /* ==================== 3. LIBERO-PRO 16 PAIRED OOD TASKS (16 REAL TILES) ==================== */
  const LIBERO_GROUPS = [
    {
      nameZh: '语言改写扰动 (lan)', nameEn: 'Language Rewrite OOD (lan)', stat: 'T0 0/4 → T2-Full 2/4 (50%)',
      eps: [
        { tag: 'Spatial', cls: 'both', tipZh: 'libero_spatial__lan__0 · T0 0/1 (1947s) → T1 1/1 (1交互/684s) → T2-Full 1/1 0交互 (12k/247s, 快7.9×) vs 纯文本 0/1', tipEn: 'libero_spatial__lan__0 · T0 & Text-Only 0/1 → T1 1/1 → 0-input T2-Full 1/1 (12k/247s, 7.9× faster)' },
        { tag: 'Object', cls: 'both', tipZh: 'libero_object__lan__0 · T0 0/1 (2840s) → T2-Full 1/1 0交互 (28k/494s, 快5.7×) vs 纯文本 0/1', tipEn: 'libero_object__lan__0 · T0 & Text-Only 0/1 → 0-input T2-Full 1/1 (28k/494s, 5.7× faster)' },
        { tag: 'Goal', cls: 'miss', tipZh: 'libero_goal__lan__0 · 四臂 0/1 (全过审)', tipEn: 'libero_goal__lan__0 · 0/1 across arms (audited)' },
        { tag: 'Long-10', cls: 'miss', tipZh: 'libero_10__lan__0 · 四臂 0/1 (全过审)', tipEn: 'libero_10__lan__0 · 0/1 across arms (audited)' }
      ]
    },
    {
      nameZh: '位置换位扰动 (swap)', nameEn: 'Position Swap OOD (swap)', stat: 'object__swap 0交互提速 18.4×', statEn: 'object__swap 18.4× faster',
      eps: [
        { tag: 'Object', cls: 'both', tipZh: 'libero_object__swap__0 · T0 0/1 (2288s) & 纯文本 0/1 (1323s) → T2-Full 1/1 0交互 (7.6k/124s, 快18.4×)', tipEn: 'libero_object__swap__0 · T0 & Text-Only 0/1 → 0-input T2-Full 1/1 (7.6k/124s, 18.4× faster)' },
        { tag: 'Spatial', cls: 'miss', tipZh: 'libero_spatial__swap__1 · T0 1/1 (630s) · 纯文本 1/1 (613s) · T1/T2-Full 0/1', tipEn: 'libero_spatial__swap__1 · T0 & Text-Only 1/1 · T1/T2-Full 0/1' },
        { tag: 'Goal', cls: 'miss', tipZh: 'libero_goal__swap__0 · 四臂 0/1 (全过审)', tipEn: 'libero_goal__swap__0 · 0/1 across arms (audited)' },
        { tag: 'Long-10', cls: 'miss', tipZh: 'libero_10__swap__0 · 四臂 0/1 (全过审)', tipEn: 'libero_10__swap__0 · 0/1 across arms (audited)' }
      ]
    },
    {
      nameZh: '任务扰动 (task)', nameEn: 'Task OOD (task)', stat: 'object__task 0交互提速 6.3×', statEn: 'object__task 6.3× faster',
      eps: [
        { tag: 'Object', cls: 'both', tipZh: 'libero_object__task__0 · T0 1/1 (948s) · 纯文本退化 0/1 → T1 1/1 (297s) → T2-Full 1/1 0交互 (9k/150s, 快6.3×)', tipEn: 'libero_object__task__0 · T0 1/1 (948s), Text-Only 0/1 → 0-input T2-Full 1/1 (9k/150s, 6.3× faster)' },
        { tag: 'Spatial', cls: 'miss', tipZh: 'libero_spatial__task__0 · 四臂 0/1 (全过审)', tipEn: 'libero_spatial__task__0 · 0/1 across arms (audited)' },
        { tag: 'Goal', cls: 'miss', tipZh: 'libero_goal__task__0 · 四臂 0/1 (全过审)', tipEn: 'libero_goal__task__0 · 0/1 across arms (audited)' },
        { tag: 'Long-10', cls: 'miss', tipZh: 'libero_10__task__0 · 四臂 0/1 (全过审)', tipEn: 'libero_10__task__0 · 0/1 across arms (audited)' }
      ]
    },
    {
      nameZh: '物体外观扰动 (object)', nameEn: 'Object Appearance OOD (object)', stat: 'T1 引导省 37% 词元', statEn: 'T1 cuts 37% tokens',
      eps: [
        { tag: 'Spatial', cls: 'gain', tipZh: 'libero_spatial__object__0 · T0 1/1 (73k/1648s) → T1 1/1 (1交互, 46k/950s, 省37%词元)', tipEn: 'libero_spatial__object__0 · T0 1/1 (73k/1648s) → T1 1/1 (46k/950s, −37% tokens)' },
        { tag: 'Object', cls: 'miss', tipZh: 'libero_object__object__0 · 四臂 0/1 (全过审)', tipEn: 'libero_object__object__0 · 0/1 across arms (audited)' },
        { tag: 'Goal', cls: 'miss', tipZh: 'libero_goal__object__0 · 四臂 0/1 (全过审)', tipEn: 'libero_goal__object__0 · 0/1 across arms (audited)' },
        { tag: 'Long-10', cls: 'miss', tipZh: 'libero_10__object__0 · 四臂 0/1 (全过审)', tipEn: 'libero_10__object__0 · 0/1 across arms (audited)' }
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
      $('.task-name', row).textContent = tr(g.nameZh, g.nameEn);
      $('.task-stat', row).innerHTML = tr(g.stat, g.statEn || g.stat).replace(/→/g, '<span>→</span>');
      g.eps.forEach(e => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cell dojo-cell ' + e.cls + (e.cls === 'gain' ? ' input' : '');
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

  /* ==================== 4. ROBOT DAILY EXAM (RDE) ==================== */
  const RDE_RUNS = [
    {
      nameZh: 'Day 2 跨日记忆峰值（Seed v1 · 首日 0.45 → 次日 0.82）', nameEn: 'Peak Cross-Day Memory Jump (Day 1 0.45 → Day 2 0.82)',
      tagZh: '8/10 规则通过 · 0 掉落 · 居民满意度 3.0× · 消息 −31%', tagEn: '8/10 rules · 0 drops · 3.0× satisfaction · −31% resident msgs',
      done: 8, total: 10, kind: 'both', score: '0.45 → 0.82 (+80%)',
      tipZh: '首日沉淀居民偏好（咖啡杯型与书桌直立规则），Day 2 零掉落跃升至 0.8182（较首日 +80%、居民催促消息由 36 条降至 25 条）。',
      tipEn: 'Day 1 resident preferences reused on Day 2: 0.8182 reward (+80% vs Day 1), 0 drops, 31% fewer resident messages.'
    },
    {
      nameZh: 'Harness v3 · 连续三天全指标胜出', nameEn: 'Harness v3 · Full 3-Day Metric Sweep',
      tagZh: 'D1–3 均分 0.636 > 裸基线 0.606 · D2–3 掉落 −80% · 满意度 3.3×', tagEn: '3-day mean 0.636 > 0.606 · D2–3 drops −80% · 3.3× satisfaction',
      done: 7, total: 10, kind: 'both', score: '0.06 → 0.21 (3.3×)',
      tipZh: '三天稳定全胜：D2–3 完成率 +27.3%、物理掉落仅 1 次对比基线 5 次（−80%）、满意度 0.207 vs 0.062（3.3×）。',
      tipEn: 'Sweeps Days 1–3: D2–3 completion +27.3%, drops 1 vs 5 (−80%), satisfaction 0.207 vs 0.062 (3.3×).'
    },
    {
      nameZh: '三组 18 天全量配对（18/18 零渲染降级）', nameEn: '3-Seed 18-Day Pooled Audit (18/18 Zero Fallback)',
      tagZh: '后记忆 D2–3 物理掉落 3 vs 12 (−75%) · 173 偏好卡 · 42 技能 · 104 闸门', tagEn: 'D2–3 drops 3 vs 12 (−75%) · 173 pref cards · 42 skills · 104 gates',
      done: 8, total: 10, kind: 'gain', score: '12 → 3 (−75%)',
      tipZh: '18 个评测日 camera_fallbacks 全为 0；后记忆 D2–3 总掉落直降 75%，物理闸门提前拦下 5 次破损/过载风险。',
      tipEn: '18/18 days camera_fallbacks == 0; D2–3 drops fall 75% (3 vs 12) with 5 hazards caught pre-submit.'
    }
  ];

  function renderRde() {
    const wrap = $('#rde-matrix');
    if (!wrap) return;
    wrap.replaceChildren();
    RDE_RUNS.forEach(r => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'b1k-row';
      const segs = Array.from({ length: r.total }, (_, s) => `<i class="b1k-seg ${s < r.done ? 'filled ' + r.kind : 'empty'}"></i>`).join('');
      btn.innerHTML = `
        <div class="b1k-left">
          <b>${tr(r.nameZh, r.nameEn)}</b>
          <small>${tr(r.tagZh, r.tagEn)}</small>
        </div>
        <div class="b1k-segs" aria-hidden="true">${segs}</div>
        <span class="b1k-score">${r.score}</span>`;
      bindTip(btn, () => tr(r.tipZh, r.tipEn));
      wrap.append(btn);
    });
  }

  /* ==================== 5. BEHAVIOR-1K 5 CATEGORIES ==================== */
  const B1K_RUNS = [
    {
      nameZh: 'picking_up_trash L5 · 客厅移动捡垃圾突破', nameEn: 'picking_up_trash L5 · Living-Room Guided Breakthrough',
      tagZh: '15,000 步官方档 · T0 0.000 → T1 0.333', tagEn: '15k-step official split · T0 0.000 → T1 0.333',
      done: 1, total: 3, kind: 'gain', score: '0 → 0.333',
      tipZh: '裸 T0 全程 0.000；外部只读 MCP 点选引导抓罐投放垃圾桶达 Q = 0.333。',
      tipEn: 'Bare T0 scores 0.000; read-only MCP click guidance reaches Q = 0.333.'
    },
    {
      nameZh: 'picking_up_trash L12 · 未见布局跨场景复现', nameEn: 'picking_up_trash L12 · Unseen Layout Generalization',
      tagZh: '15,000 步官方档 · T0 0.000 → T1 0.333', tagEn: '15k-step official split · T0 0.000 → T1 0.333',
      done: 1, total: 3, kind: 'gain', score: '0 → 0.333',
      tipZh: '未见布局 L12 同步由 0.000 跃升至 0.333，验证移动引导与防卡死机制跨布局泛化。',
      tipEn: 'Unseen layout L12 also rises from 0.000 to 0.333, verifying cross-layout generalization.'
    },
    {
      nameZh: 'putting_shoes_on_rack L7 · 严格 0 交互正迁移', nameEn: 'putting_shoes_on_rack L7 · Strictly 0-Input Transfer',
      tagZh: '同冻结库 0 交互 · T2-Full 0.100 胜纯文本 0.000', tagEn: 'Frozen-DB 0-input · T2-Full 0.100 vs Text-Only 0.000',
      done: 1, total: 10, kind: 'both', score: '0.10 vs 0.00',
      tipZh: '严格 0 交互加载冻结库：T2-Full 完整保留 T1 进度 (0.100)，裸 T0 与纯文本 T2 均跌回 0.000。',
      tipEn: 'Zero-input T2-Full retains 100% of T1 progress (0.100) while T0 and Text-Only score 0.000.'
    },
    {
      nameZh: 'boxing_books_up_for_storage (L9 / L16)', nameEn: 'boxing_books_up_for_storage (L9 / L16)',
      tagZh: '多室闭门导航边界 · 全量过审计入 6 组均值', tagEn: 'Multi-room closed-door limit · included in 6-set mean',
      done: 0, total: 6, kind: 'miss', score: '0.000',
      tipZh: '书本位于闭门邻室，受限于多室开门与长距导航，完整计入 6 组均值。',
      tipEn: 'Books sit behind closed doors; included honestly in the 6-set mean.'
    },
    {
      nameZh: 'clean_up_your_desk L8 & organizing_art_supplies L7', nameEn: 'clean_up_your_desk L8 & organizing_art_supplies L7',
      tagZh: '细物夹取边界 · 8 局全过审计入 6 组均值 (0.000 → 0.128)', tagEn: 'Fine-object limit · 8 audited trials in 6-set mean',
      done: 0, total: 6, kind: 'miss', score: '0.000',
      tipZh: '细小文具受 R1 Pro 夹爪精度与 131k 预算约束，8 局全过审计入 5 类总评。',
      tipEn: 'Small stationery hits gripper precision & budget limits; 8 audited trials included in mean.'
    }
  ];

  function renderB1k() {
    const wrap = $('#b1k-matrix');
    if (!wrap) return;
    wrap.replaceChildren();
    B1K_RUNS.forEach(r => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'b1k-row';
      const segs = Array.from({ length: r.total }, (_, s) => `<i class="b1k-seg ${s < r.done ? 'filled ' + r.kind : 'empty'}"></i>`).join('');
      btn.innerHTML = `
        <div class="b1k-left">
          <b>${tr(r.nameZh, r.nameEn)}</b>
          <small>${tr(r.tagZh, r.tagEn)}</small>
        </div>
        <div class="b1k-segs" aria-hidden="true">${segs}</div>
        <span class="b1k-score">${r.score}</span>`;
      bindTip(btn, () => tr(r.tipZh, r.tipEn));
      wrap.append(btn);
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
