'use strict';
window.createBench = function createBench({$,tr,onLanguage}) {
  const all=ABC_PAIRS, titles=[
    ['抽屉找物','Drawer search'],['不透明盒计数','Counting'],['装盘入架','Dish rack'],
    ['积木分类','Block sorting'],['杂物中抓指定物','Clutter pickup']
  ];
  const stats=window.abcResults;
  const {gains:gained,regressions:regress,noInput,inputs,events,single,count}=stats;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const panelButtons=[...document.querySelectorAll('.bench-selector button')];

  function animateBars(panel){
    if(reduced.matches)return;
    panel.querySelectorAll('.race-bar-fill, .b1k-seg.filled').forEach((el,i)=>{
      el.animate([{transform:'scaleX(0)',opacity:.4},{transform:'scaleX(1)',opacity:1}],
        {duration:520,delay:Math.min(i*35,280),easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'});
    });
  }

  panelButtons.forEach(b=>b.addEventListener('click',()=>{
    for(const tab of panelButtons) {
      const on=tab===b;
      tab.setAttribute('aria-pressed',on);
      const panel=$('#'+tab.dataset.panel);
      if(panel){
        panel.hidden=!on;
        if(on)animateBars(panel);
      }
    }
  }));

  /* ==================== 1. ABC 100-PAIR MATRIX ==================== */
  const matrix=$('#matrix');
  let selected=90,tiles=[];
  function name(p){return tr(...titles[p.task])}
  function label(p){
    return p.bare&&p.assisted?tr('均成功','Both succeeded'):
      p.assisted?tr('失败 → 成功','Failure → Success'):tr('均失败','Both failed');
  }
  function detail(p) {
    const inputCount=p.inputs.length;
    const pointCount=p.inputs.filter(e=>e[0]==='point').length;
    const confirmCount=inputCount-pointCount;
    const feedback=[
      pointCount?tr(pointCount+' 次点选',pointCount+(pointCount>1?' points':' point')):'',
      confirmCount?tr(confirmCount+' 次确认',confirmCount+(confirmCount>1?' confirmations':' confirmation')):'',
      !inputCount?tr('无外部输入','No external input'):'',
      p.unanswered?tr('1 次未答','1 unanswered'):''
    ].filter(Boolean).join(' · ');
    return label(p)+'　/　'+feedback;
  }
  function choose(index,focus=false) {
    tiles[selected].setAttribute('aria-pressed','false');
    tiles[selected].tabIndex=-1;
    selected=index;
    const current=all[index], tile=tiles[index];
    tile.setAttribute('aria-pressed','true');
    tile.tabIndex=0;
    if(focus)tile.focus();
    $('#pair-title').textContent='#'+current.row+' · '+name(current)+tr(' · 种子 ',' · Seed ')+current.seed;
    $('#pair-detail').textContent=detail(current);
  }
  function makeRow(i){
    const group=all.filter(p=>p.task===i);
    const line=document.createElement('div');
    line.className='matrix-row';
    line.innerHTML='<span class="task-name"></span><div class="cells"></div><span class="task-stat"></span>';
    $('.task-name',line).textContent=name(group[0]);
    const {bare:left,assisted:right}=stats.tasks[i];
    $('.task-stat',line).innerHTML=left+' <span>→</span> <b>'+right+'</b> <small>/ '+group.length+'</small>';
    for(const p of group){
      const btn=document.createElement('button'),j=p.row-1;
      btn.className='cell '+(p.assisted?(p.bare?'both':'gain'):'miss')+(p.inputs.length?' input':'');
      btn.setAttribute('aria-label','#'+p.row+' · '+name(p)+' · '+p.seed+' · '+detail(p));
      btn.title=btn.getAttribute('aria-label');
      btn.setAttribute('aria-pressed','false');btn.tabIndex=-1;
      $('.cells',line).append(btn);
      btn.addEventListener('click',()=>choose(j));
      btn.addEventListener('keydown',e=>{
        const perLine=window.getComputedStyle(btn.parentNode).gridTemplateColumns.split(' ').length;
        const delta={ArrowUp:-perLine,ArrowDown:perLine,ArrowRight:1,ArrowLeft:-1,Home:-j,End:all.length-1-j};
        if(Object.hasOwn(delta,e.key)){
          e.preventDefault();choose(Math.max(0,Math.min(all.length-1,j+delta[e.key])),true);
        }
      });
      tiles.push(btn);
    }
    matrix.append(line);
  }

  /* ==================== 2. ROBODOJO ALL-33 CANONICAL ROUND ==================== */
  const DOJO_GROUPS = [
    {
      nameZh:'四臂 0 交互胜局（5/5 转化 · 20/20 过审）', nameEn:'4-Arm 0-Input Wins (5/5 · 20/20 Audited)', stat:'T0 1/5 → T1 5/5 · T2 5/5',
      eps:[
        {id:'WIN-Lang', cls:'both', ok:true, inputs:'stack_blocks_by_language · T0 0/1 · Text 0/1 · T1 1/1 · T2-Full 1/1 (0 int)', inputsEn:'stack_blocks_by_language · T0 0/1 · Text 0/1 · T1 1/1 · T2-Full 1/1 (0 int)',
         noteZh:'T0 (124.4k / 3429s) 与同库纯文本 (127.6k / 2256s) 均失败；T2-Full 严格 0 交互仅 7.7k 词元（省 16.2×）、160.3s（快 21.4×）通关。',
         noteEn:'T0 (124.4k / 3429s) & Text-Only (127.6k / 2256s) fail; 0-input T2-Full passes in 7.7k tok (16.2×) and 160.3s (21.4× faster).'},
        {id:'WIN-Bowl', cls:'both', ok:true, inputs:'stack_bowls · T0 0/1 · Text 0/1 · T1 1/1 · T2-Full 1/1 (0 int)', inputsEn:'stack_bowls · T0 0/1 · Text 0/1 · T1 1/1 · T2-Full 1/1 (0 int)',
         noteZh:'三碗套叠：T0 (3018s) 与纯文本 (1723s) 均失败；T2-Full 严格 0 交互仅 8.0k 词元（生成压 39.8×）、165.3s（快 18.3×）通关。',
         noteEn:'3-bowl stacking: T0 & Text-Only fail; 0-input T2-Full passes in 8.0k tok (39.8× fewer gen) & 165.3s (18.3× faster).'},
        {id:'WIN-Blks', cls:'both', ok:true, inputs:'stack_blocks · T0 0/1 · Text 0/1 · T1 1/1 · T2-Full 1/1 (0 int)', inputsEn:'stack_blocks · T0 0/1 · Text 0/1 · T1 1/1 · T2-Full 1/1 (0 int)',
         noteZh:'三层堆叠：T0 (3065s) 与纯文本 (2266s) 均失败；T2-Full 严格 0 交互 9.4k 词元、21 宏步、163.3s（快 18.8×）通关。',
         noteEn:'3-block stacking: T0 & Text-Only fail; 0-input T2-Full wins in 9.4k tok, 21 macros, and 163.3s (18.8× faster).'},
        {id:'WIN-Eqn', cls:'both', ok:true, inputs:'solve_equation (8 ÷ 2 = 4) · T0 0/1 · Text 0/1 · T1 1/1 · T2-Full 1/1', inputsEn:'solve_equation (8 ÷ 2 = 4) · T0 0/1 · Text 0/1 · T1 1/1 · T2-Full 1/1',
         noteZh:'双臂算式交接：T0 (3477s) 与纯文本 (1501s) 均失败；T1 4 次交互通关，T2-Full 0 交互 29.5k / 436.6s（快 8.0×）一次复现。',
         noteEn:'Bimanual handover (8 ÷ 2 = 4): T0 & Text-Only fail; T1 solves in 4 cues, 0-input T2-Full repeats 1/1 in 29.5k / 436.6s (8.0× faster).'},
        {id:'WIN-Pick', cls:'both', ok:true, inputs:'general_pickup · T0 1/1 · Text 1/1 · T1 1/1 (0 int) · T2-Full 1/1 (0 int)', inputsEn:'general_pickup · T0 1/1 · Text 1/1 · T1 1/1 (0 int) · T2-Full 1/1 (0 int)',
         noteZh:'无退步对照：T0 耗 47.0k / 1011.2s；T1 全程 0 交互降至 18.4k，T2-Full 压至 9.5k / 130.8s（快 7.7×）。',
         noteEn:'Zero-regression check: T0 takes 47.0k / 1011.2s; 0-input T2-Full cuts to 9.5k / 130.8s (7.7× faster).'}
      ]
    },
    {
      nameZh:'高推进长程任务（30–60 宏 · 5–10 次物理起提）', nameEn:'High-Progress Long-Horizon Tasks (30–60 Macros)', stat:'单局 30–60 宏 · 5–10 次起提', statEn:'30–60 macros · 5–10 lifts',
      eps:[
        {id:'NR-Ring', cls:'gain', ok:true, inputs:'play_stacking_toy · T1 60 宏 / 10 次起提', inputsEn:'play_stacking_toy · T1 60 macros / 10 lifts',
         noteZh:'套圈塔：128k 预算内持续执行 793 步 / 60 个宏动作 / 10 次物理起提验稳（T0 仅 228 步）。',
         noteEn:'Ring-stacking tower: 793 steps / 60 macros / 10 verified lifts within 128k (vs T0 228 steps).'},
        {id:'NR-Chrg', cls:'gain', ok:true, inputs:'plug_in_charger · T1 45 宏 / 8 次起提', inputsEn:'plug_in_charger · T1 45 macros / 8 lifts',
         noteZh:'插充电器：52.1k 词元完成 45 个 0-tok 宏步与 8 次物理起提验稳。',
         noteEn:'Charger insertion: 45 macro steps & 8 verified lifts in 52.1k tokens.'},
        {id:'NR-Twr', cls:'gain', ok:true, inputs:'build_tower & arrange_largest_number · 各 50 宏 / 7 次起提', inputsEn:'build_tower & arrange_largest_number · 50 macros / 7 lifts each',
         noteZh:'搭塔与排最大数：均在 128k 预算内推进 50 宏步、7 次物理起提，动作推进密度超 T0 三倍。',
         noteEn:'Tower & largest-number: 50 macros and 7 lifts each (>3× T0 action density).'},
        {id:'NR-Tool', cls:'gain', ok:true, inputs:'store_tools_in_toolbox · 44 宏 / 5 次起提', inputsEn:'store_tools_in_toolbox · 44 macros / 5 lifts',
         noteZh:'四件工具收纳：清除复位零位移后连续 50/50 非零动作，稳定推进至 44 宏 / 5 次起提。',
         noteEn:'4-tool storage: 50/50 nonzero steps reaching 44 macros / 5 verified lifts.'},
        {id:'NR-Pres', cls:'gain', ok:true, inputs:'press_by_number · 32 宏', inputsEn:'press_by_number · 32 macros',
         noteZh:'按数按键：突破按压卡点推进至 32 宏，完成多键连续按压与复位自救。',
         noteEn:'Numeric pressing: cleared stall and advanced to 32 macros across keys.'}
      ]
    },
    {
      nameZh:'全 33 类规范覆盖与零特权审计', nameEn:'All 33 Canonical Categories & Audit', stat:'T0 21.6 动 → T1 76.3 动 (3.53×)', statEn:'T0 21.6 → T1 76.3 moves (3.53×)',
      eps:[
        {id:'ALL-33', cls:'miss', ok:false, inputs:'全 33 类规范任务全量实测（无跳过）', inputsEn:'All 33 canonical tasks evaluated',
         noteZh:'覆盖传送带、旋拧螺丝、倒液、插管、钥匙、木琴等全部 33 类：T0 1/33 (3.0%, 均值 21.6 动) → T1 5/33 (15.2%, 均值 76.3 动)。',
         noteEn:'All 33 canonical categories evaluated: T0 1/33 (21.6 moves) → T1 5/33 (76.3 moves, 3.53×).'},
        {id:'SAF-UT', cls:'both', ok:true, inputs:'20/20 胜局臂 report.inspect() 零问题 · 0 GT 泄露', inputsEn:'20/20 winning arms report.inspect() 0 issues',
         noteZh:'跨场景 0 泄漏、连错 2 步自动熔断，全部 20/20 胜局臂通过 flashrobo.report.inspect() 原始帧复核。',
         noteEn:'Zero cross-scene leakage, 2-miss auto-fuse, and 20/20 winning arms passed flashrobo.report.inspect().'}
      ]
    }
  ];
  const DOJO_FLAT = DOJO_GROUPS.flatMap((g,gi)=>g.eps.map(e=>({...e, group:g, gi})));
  let dojoIdx = 0, dojoTiles = [];

  function selectDojo(idx){
    if(dojoTiles[dojoIdx])dojoTiles[dojoIdx].setAttribute('aria-pressed','false');
    dojoIdx=idx;
    const item=DOJO_FLAT[idx], tile=dojoTiles[idx];
    if(tile)tile.setAttribute('aria-pressed','true');
    const g=item.group;
    $('#dojo-title').textContent=item.id+' · '+tr(g.nameZh,g.nameEn);
    $('#dojo-detail').textContent=tr(item.inputs,item.inputsEn)+'　/　'+tr(item.noteZh,item.noteEn);
  }

  function renderDojo(){
    const wrap=$('#dojo-matrix'), races=$('#dojo-races');
    if(!wrap||!races)return;
    wrap.replaceChildren(); dojoTiles=[];
    let flat=0;
    DOJO_GROUPS.forEach(g=>{
      const row=document.createElement('div');
      row.className='matrix-row dojo-row';
      row.innerHTML='<span class="task-name"></span><div class="cells dojo-cells"></div><span class="task-stat"></span>';
      $('.task-name',row).textContent=tr(g.nameZh,g.nameEn);
      $('.task-stat',row).innerHTML=tr(g.stat,g.statEn||g.stat).replace('→','<span>→</span>');
      g.eps.forEach(e=>{
        const idx=flat++;
        const btn=document.createElement('button');
        btn.type='button';
        btn.className='cell dojo-cell '+e.cls+(e.cls==='gain'?' input':'');
        btn.innerHTML='<em>'+e.id.split('-')[1]+'</em>';
        btn.title=e.id+' · '+tr(e.inputs,e.inputsEn);
        btn.setAttribute('aria-pressed','false');
        btn.onclick=()=>selectDojo(idx);
        $('.cells',row).append(btn);
        dojoTiles.push(btn);
      });
      wrap.append(row);
    });

    const raceItems=[
      {lblZh:'stack_blocks_by_language · T0 vs T2-Full (0 交互)', lblEn:'stack_blocks_by_language · T0 vs T2-Full (0-int)', base:3429.3, har:160.3, pct:'−95% (21.4×)'},
      {lblZh:'stack_blocks · T0 vs T2-Full (0 交互)', lblEn:'stack_blocks · T0 vs T2-Full (0-int)', base:3064.9, har:163.3, pct:'−95% (18.8×)'},
      {lblZh:'stack_bowls · T0 vs T2-Full (0 交互)', lblEn:'stack_bowls · T0 vs T2-Full (0-int)', base:3018.2, har:165.3, pct:'−95% (18.3×)'},
      {lblZh:'solve_equation · T0 vs T2-Full (0 交互)', lblEn:'solve_equation · T0 vs T2-Full (0-int)', base:3477.3, har:436.6, pct:'−87% (8.0×)'}
    ];
    const maxS=3600;
    races.innerHTML=`
      <div class="race-head">
        <b>${tr('实测净耗时压缩对照（active_s）','Measured Active Duration Speedup (active_s)')}</b>
        <span>${tr('灰条为 T0 裸基线 · 金条为 T2-Full 严格 0 交互可执行记忆','Grey: Bare T0 · Gold: Strictly 0-Input T2-Full')}</span>
      </div>
      <div class="race-rows">
        ${raceItems.map(r=>`
          <div class="race-item">
            <div class="race-meta"><span>${tr(r.lblZh,r.lblEn)}</span><b>${r.base}s → ${r.har}s <em>${r.pct}</em></b></div>
            <div class="race-bars">
              <div class="race-track"><i class="race-bar-fill base" style="width:${(r.base/maxS*100).toFixed(1)}%"></i></div>
              <div class="race-track"><i class="race-bar-fill har" style="width:${(r.har/maxS*100).toFixed(1)}%"></i></div>
            </div>
          </div>
        `).join('')}
      </div>`;
    selectDojo(dojoIdx);
  }

  /* ==================== 3. BEHAVIOR-1K 5-CATEGORY COMPLETE ROUND ==================== */
  const B1K_RUNS = [
    {
      id:'b1k-shoes7', nameZh:'putting_shoes_on_rack L7 · 0 交互正迁移', nameEn:'putting_shoes_on_rack L7 · 0-Input Transfer',
      tagZh:'15k 四臂 · T2-Full 胜纯文本', tagEn:'15k 4-arm · T2-Full > Text',
      done:1, total:10, kind:'both', score:'0.10 vs 0.00', inputsZh:'T0 0.000 · T1 0.100 · T2-Full 0.100 (0 int) · T2-TextOnly 0.000', inputsEn:'T0 0.000 · T1 0.100 · T2-Full 0.100 (0 int) · T2-TextOnly 0.000',
      detailZh:'同冻结库严格 0 交互：T2-Full 完整保留 T1 进度（Q = 0.100），裸 T0 与纯文本 T2 均跌回 0.000；四臂全部过审。',
      detailEn:'Strict frozen-DB 0-input transfer: T2-Full retains T1 native progress (Q = 0.100), while T0 and Text-Only drop to 0.000.'
    },
    {
      id:'b1k-trash5', nameZh:'picking_up_trash L5 · 外部引导突破', nameEn:'picking_up_trash L5 · External Guided Win',
      tagZh:'15k 四臂 · T0 0.00 → T1 0.333', tagEn:'15k 4-arm · T0 0.00 → T1 0.333',
      done:1, total:3, kind:'gain', score:'0 → 0.333', inputsZh:'T0 0.000 · T1 0.333 · T2-Full 0.000 · T2-TextOnly 0.333', inputsEn:'T0 0.000 · T1 0.333 · T2-Full 0.000 · T2-TextOnly 0.333',
      detailZh:'官方 15,000 步档（131k 预算）：裸 T0 为 0.000；外部只读 MCP 引导精准抓罐入桶达 Q = 0.333。',
      detailEn:'Official 15k-step split (131k budget): bare T0 scores 0.000; read-only MCP guidance lifts T1 to Q = 0.333.'
    },
    {
      id:'b1k-trash12', nameZh:'picking_up_trash L12 · 跨布局复现', nameEn:'picking_up_trash L12 · Layout Generalization',
      tagZh:'15k 四臂 · T0 0.00 → T1 0.333', tagEn:'15k 4-arm · T0 0.00 → T1 0.333',
      done:1, total:3, kind:'gain', score:'0 → 0.333', inputsZh:'T0 0.000 · T1 0.333 · T2-Full 0.000 · T2-TextOnly 0.000', inputsEn:'T0 0.000 · T1 0.333 · T2-Full 0.000 · T2-TextOnly 0.000',
      detailZh:'未见布局 L12 同样由 0.000 跃升至 T1 0.333，验证外部只读引导与防卡死机制跨布局有效。',
      detailEn:'Unseen layout L12 rises from T0 0.000 to T1 0.333, validating cross-layout generalization.'
    },
    {
      id:'b1k-books', nameZh:'boxing_books_up_for_storage (L9 / L16)', nameEn:'boxing_books_up_for_storage (L9 / L16)',
      tagZh:'15k 完整四臂 · 多室闭门边界', tagEn:'15k 4-arm · multi-room limit',
      done:0, total:6, kind:'miss', score:'0.000', inputsZh:'L9 四臂全 0.000 · 全量过审计入 6 组均值', inputsEn:'L9 4-arm = 0.000 · audited in 6-set mean',
      detailZh:'目标书本位于闭门邻室，受限于多室开门与长距导航边界，完整计入 6 组均分分母。',
      detailEn:'Books lie behind closed doors—bounded by multi-room door opening; included in the 6-set mean.'
    },
    {
      id:'b1k-desk-art', nameZh:'clean_up_your_desk L8 & organizing_art_supplies L7', nameEn:'clean_up_your_desk L8 & organizing_art_supplies L7',
      tagZh:'15k 桌面/细物 · 两类完整四臂', tagEn:'15k clutter/art · 2 full 4-arm sets',
      done:0, total:6, kind:'miss', score:'0.000', inputsZh:'两类 8 局全过审 · 计入 5 类均值 (0.000 → 0.128)', inputsEn:'8 trials audited · included in 5-category mean',
      detailZh:'桌面细物收纳受 R1 Pro 夹爪精度与步数上限约束，8 局全部完结过审并计入 6 组均值。',
      detailEn:'Fine tabletop clutter hits jaw-precision and horizon bounds; all 8 trials audited and included in the 6-set mean.'
    }
  ];
  let b1kIdx = 0, b1kRows = [];

  function selectB1k(idx){
    if(b1kRows[b1kIdx])b1kRows[b1kIdx].setAttribute('aria-pressed','false');
    b1kIdx=idx;
    const r=B1K_RUNS[idx], row=b1kRows[idx];
    if(row)row.setAttribute('aria-pressed','true');
    $('#b1k-title').textContent=tr(r.nameZh,r.nameEn)+' · '+r.score;
    $('#b1k-detail').textContent=tr(r.inputsZh,r.inputsEn)+'　/　'+tr(r.detailZh,r.detailEn);
  }

  function renderB1k(){
    const wrap=$('#b1k-matrix');
    if(!wrap)return;
    wrap.replaceChildren(); b1kRows=[];
    B1K_RUNS.forEach((r,idx)=>{
      const btn=document.createElement('button');
      btn.type='button';
      btn.className='b1k-row';
      btn.setAttribute('aria-pressed','false');
      const segs=Array.from({length:r.total},(_,s)=>`<i class="b1k-seg ${s<r.done?'filled '+r.kind:'empty'}"></i>`).join('');
      btn.innerHTML=`
        <div class="b1k-left">
          <b>${tr(r.nameZh,r.nameEn)}</b>
          <small>${tr(r.tagZh,r.tagEn)}</small>
        </div>
        <div class="b1k-segs" aria-hidden="true">${segs}</div>
        <span class="b1k-score">${r.score}</span>`;
      btn.onclick=()=>selectB1k(idx);
      wrap.append(btn);
      b1kRows.push(btn);
    });
    selectB1k(b1kIdx);
  }

  /* ==================== 4. LIBERO-PRO COMPLETE 4-ARM OOD ROUND ==================== */
  const LIBERO_GROUPS = [
    {
      nameZh:'语言改写扰动 (lan · 4 套件)', nameEn:'Language Rewrite OOD (lan · 4 suites)', stat:'T0 0/4 → T1 1/4 → T2-Full 2/4 (50%)', statEn:'T0 0/4 → T1 1/4 → T2-Full 2/4 (50%)',
      eps:[
        {id:'LAN-Spa', cls:'both', ok:true, inputs:'libero_spatial__lan__0 · T0 0/1 · T1 1/1 (1 int) · T2-Full 1/1 (0 int) · Text 0/1', inputsEn:'libero_spatial__lan__0 · T0 0/1 · T1 1/1 (1 int) · T2-Full 1/1 (0 int) · Text 0/1',
         noteZh:'完整三臂闭环：T0 (1947s) 与纯文本 (1563s) 均败；T1 1 次双点配对翻盘，T2-Full 严格 0 交互 12.1k / 247s（快 7.9×）通关。',
         noteEn:'Full Stage 1→2 loop: T0 & Text-Only fail; 1 paired pin wins T1, and 0-input T2-Full repeats in 12.1k / 247s (7.9× faster).'},
        {id:'LAN-Obj', cls:'both', ok:true, inputs:'libero_object__lan__0 · T0 0/1 · T1 0/1 · T2-Full 1/1 (0 int) · Text 0/1', inputsEn:'libero_object__lan__0 · T0 0/1 · T1 0/1 · T2-Full 1/1 (0 int) · Text 0/1',
         noteZh:'T0 (2840s) 与纯文本 (1136s) 均败；T2-Full 严格 0 交互 28k / 494s（快 5.7×）抓取入篮。',
         noteEn:'T0 (2840s) & Text-Only fail; 0-input T2-Full succeeds in 28k / 494s (5.7× faster).'},
        {id:'LAN-Gol', cls:'miss', ok:false, inputs:'libero_goal__lan__0 · 四臂 0/1 · 100% 过审', inputsEn:'libero_goal__lan__0 · 0/1 across arms · audited',
         noteZh:'目标套件语言改写：全四臂零问题过审，计入配对均值。',
         noteEn:'Goal-suite language rewrite: all four arms zero-issue audited.'},
        {id:'LAN-L10', cls:'miss', ok:false, inputs:'libero_10__lan__0 · 四臂 0/1 · 100% 过审', inputsEn:'libero_10__lan__0 · 0/1 across arms · audited',
         noteZh:'长程双物语言改写：全四臂完结过审。',
         noteEn:'Long-horizon language rewrite: full 4-arm audit complete.'}
      ]
    },
    {
      nameZh:'换位扰动 (swap · 4 套件)', nameEn:'Position Swap OOD (swap · 4 suites)', stat:'T0 1/4 · T2-Full 1/4 (7.6k / 18.4×)', statEn:'T0 1/4 · T2-Full 1/4 (7.6k / 18.4×)',
      eps:[
        {id:'SWP-Obj', cls:'both', ok:true, inputs:'libero_object__swap__0 · T0 0/1 · T1 0/1 · T2-Full 1/1 (0 int) · Text 0/1', inputsEn:'libero_object__swap__0 · T0 0/1 · T1 0/1 · T2-Full 1/1 (0 int) · Text 0/1',
         noteZh:'T0 (96.2k / 2288s) 与同库纯文本 (62k / 1323s) 均败；T2-Full 严格 0 交互仅 7.6k 词元（生成压 19.3×）、124s（快 18.4×）通关。',
         noteEn:'T0 (2288s) & frozen-DB Text-Only (1323s) fail; 0-input T2-Full passes in 7.6k tok (19.3× fewer gen) & 124s (18.4× faster).'},
        {id:'SWP-Spa', cls:'miss', ok:false, inputs:'libero_spatial__swap__1 · T0 1/1 · T1 0/1 · T2-Full 0/1 · Text 1/1', inputsEn:'libero_spatial__swap__1 · T0 1/1 · T1 0/1 · T2-Full 0/1 · Text 1/1',
         noteZh:'空间换位：T0 与纯文本通过，T1/T2-Full 触及步数上限，完整计入配对均值。',
         noteEn:'Spatial swap: T0 and Text-Only pass; T1/T2-Full hit step cap, included honestly.'},
        {id:'SWP-Gol', cls:'miss', ok:false, inputs:'libero_goal__swap__0 · 四臂 0/1 · 过审', inputsEn:'libero_goal__swap__0 · 0/1 across arms · audited',
         noteZh:'目标套件换位：受限于 300 步与侧向机构边界，四臂零问题过审。',
         noteEn:'Goal-suite swap: bounded by 300-step cap & lateral fixture manipulation.'},
        {id:'SWP-L10', cls:'miss', ok:false, inputs:'libero_10__swap__0 · 四臂 0/1 · 过审', inputsEn:'libero_10__swap__0 · 0/1 across arms · audited',
         noteZh:'长程双物换位（520 步）：四臂零问题过审。',
         noteEn:'Long-horizon 2-object swap (520 steps): all four arms audited.'}
      ]
    },
    {
      nameZh:'任务与物体扰动 (task / object · 8 局)', nameEn:'Task & Object OOD (task / object · 8 eps)', stat:'object__task 9k / 150s (6.3×)', statEn:'object__task 9k / 150s (6.3×)',
      eps:[
        {id:'TSK-Obj', cls:'both', ok:true, inputs:'libero_object__task__0 · T0 1/1 · T1 1/1 · T2-Full 1/1 (0 int) · Text 0/1', inputsEn:'libero_object__task__0 · T0 1/1 · T1 1/1 · T2-Full 1/1 (0 int) · Text 0/1',
         noteZh:'T0 耗 46k / 948s，纯文本 T2 退化失败 (2195s)；T2-Full 严格 0 交互压至 9k / 150s（快 6.3×）。',
         noteEn:'T0 takes 46k / 948s, Text-Only regresses (2195s); 0-input T2-Full finishes in 9k / 150s (6.3× faster).'},
        {id:'OBJ-Spa', cls:'gain', ok:true, inputs:'libero_spatial__object__0 · T0 1/1 (73k) · T1 1/1 (46k, 1 int)', inputsEn:'libero_spatial__object__0 · T0 1/1 (73k) · T1 1/1 (46k, 1 int)',
         noteZh:'外观材质扰动：T1 1 次交互将耗时从 1648s 压至 950s（省 37% 词元）。',
         noteEn:'Texture OOD: 1 interaction cuts runtime from 1648s to 950s (−37% tokens).'},
        {id:'AUD-ALL', cls:'both', ok:true, inputs:'全四臂 64/64 配对局 report.inspect() 零问题 · T2 锁死 0 交互', inputsEn:'All 64/64 paired runs report.inspect() 0 issues · strictly 0-int T2',
         noteZh:'全部四臂严格同种子配对、100% 通过 flashrobo.report.inspect() 复核，且 T2-Full 与 T2-TextOnly 锁死 interactions == 0。',
         noteEn:'All four arms strictly seed-paired, 100% flashrobo.report.inspect() verified, with interactions == 0 enforced on T2.'}
      ]
    }
  ];
  const LIBERO_FLAT = LIBERO_GROUPS.flatMap((g,gi)=>g.eps.map(e=>({...e, group:g, gi})));
  let liberoIdx = 0, liberoTiles = [];

  function selectLibero(idx){
    if(liberoTiles[liberoIdx])liberoTiles[liberoIdx].setAttribute('aria-pressed','false');
    liberoIdx=idx;
    const item=LIBERO_FLAT[idx], tile=liberoTiles[idx];
    if(tile)tile.setAttribute('aria-pressed','true');
    const g=item.group;
    $('#libero-title').textContent=item.id+' · '+tr(g.nameZh,g.nameEn);
    $('#libero-detail').textContent=tr(item.inputs,item.inputsEn)+'　/　'+tr(item.noteZh,item.noteEn);
  }

  function renderLibero(){
    const wrap=$('#libero-matrix'), races=$('#libero-races');
    if(!wrap||!races)return;
    wrap.replaceChildren(); liberoTiles=[];
    let flat=0;
    LIBERO_GROUPS.forEach(g=>{
      const row=document.createElement('div');
      row.className='matrix-row dojo-row';
      row.innerHTML='<span class="task-name"></span><div class="cells dojo-cells"></div><span class="task-stat"></span>';
      $('.task-name',row).textContent=tr(g.nameZh,g.nameEn);
      $('.task-stat',row).innerHTML=tr(g.stat,g.statEn||g.stat).replace(/→/g,'<span>→</span>');
      g.eps.forEach(e=>{
        const idx=flat++;
        const btn=document.createElement('button');
        btn.type='button';
        btn.className='cell dojo-cell '+e.cls+(e.cls==='gain'?' input':'');
        btn.innerHTML='<em>'+e.id.split('-')[1]+'</em>';
        btn.title=e.id+' · '+tr(e.inputs,e.inputsEn);
        btn.setAttribute('aria-pressed','false');
        btn.onclick=()=>selectLibero(idx);
        $('.cells',row).append(btn);
        liberoTiles.push(btn);
      });
      wrap.append(row);
    });

    const raceItems=[
      {lblZh:'libero_object__swap__0 · T0 vs T2-Full (0 交互)', lblEn:'libero_object__swap__0 · T0 vs T2-Full (0-int)', base:2287.9, har:124.4, pct:'−95% (18.4×)'},
      {lblZh:'libero_spatial__lan__0 · T0 vs T2-Full (0 交互)', lblEn:'libero_spatial__lan__0 · T0 vs T2-Full (0-int)', base:1947.4, har:246.9, pct:'−87% (7.9×)'},
      {lblZh:'libero_object__task__0 · T0 vs T2-Full (0 交互)', lblEn:'libero_object__task__0 · T0 vs T2-Full (0-int)', base:948.4, har:150.0, pct:'−84% (6.3×)'},
      {lblZh:'libero_object__lan__0 · T0 vs T2-Full (0 交互)', lblEn:'libero_object__lan__0 · T0 vs T2-Full (0-int)', base:2839.8, har:494.0, pct:'−83% (5.7×)'}
    ];
    const maxS=3000;
    races.innerHTML=`
      <div class="race-head">
        <b>${tr('LIBERO-Pro 四项 0 交互胜局净耗时压缩（active_s）','LIBERO-Pro 0-Input Win Speedup (active_s)')}</b>
        <span>${tr('灰条为 T0 裸基线 · 金条为 T2-Full 严格 0 交互可执行记忆（4/4 全胜纯文本 0/4）','Grey: Bare T0 · Gold: Strictly 0-Input T2-Full (4/4 vs Text-Only 0/4)')}</span>
      </div>
      <div class="race-rows">
        ${raceItems.map(r=>`
          <div class="race-item">
            <div class="race-meta"><span>${tr(r.lblZh,r.lblEn)}</span><b>${r.base}s → ${r.har}s <em>${r.pct}</em></b></div>
            <div class="race-bars">
              <div class="race-track"><i class="race-bar-fill base" style="width:${(r.base/maxS*100).toFixed(1)}%"></i></div>
              <div class="race-track"><i class="race-bar-fill har" style="width:${(r.har/maxS*100).toFixed(1)}%"></i></div>
            </div>
          </div>
        `).join('')}
      </div>`;
    selectLibero(liberoIdx);
  }

  /* ==================== 5. ROBOT DAILY EXAM (RDE) COMPLETE 18-DAY ROUND ==================== */
  const RDE_RUNS = [
    {
      id:'rde-pooled', nameZh:'三组 18 天全量配对（9 天 R0 vs 9 天 R2 · 18/18 fb=0）', nameEn:'3-Seed Pooled (18 Evaluated Days · 18/18 fb=0)',
      tagZh:'后记忆 D2–3 物理掉落 3 vs 12 (−75.0%) · 173 偏好卡', tagEn:'Post-memory D2–3 drops 3 vs 12 (−75.0%) · 173 pref cards',
      done:8, total:10, kind:'both', score:'−75% drops',
      inputsZh:'18/18 天 camera_fallbacks == 0 · 173 偏好卡 · 42 验稳技能 · 104 物理闸门 (拦下 5 次风险)',
      inputsEn:'18/18 days camera_fallbacks == 0 · 173 pref cards · 42 skills · 104 physical gates (5 caught)',
      detailZh:'三组独立多日配对汇总：跨日记忆生效后的 Days 2–3，R2 总掉落仅 3 次对比裸 Codex 12 次（直降 75.0%，全 9 天 11 vs 20 降 45%），居民满意度同步高于基线（0.368 vs 0.349）。',
      detailEn:'Across 3 paired seeds (18 days): post-memory Days 2–3 physical drops fall 75.0% (3 vs 12; all days 11 vs 20 = −45%) with higher mean satisfaction (0.368 vs 0.349).'
    },
    {
      id:'rde-v3', nameZh:'Harness v3 配对组 · 连续三天全指标胜出', nameEn:'Harness v3 Paired Group · Full 3-Day Sweep',
      tagZh:'D1–D3 均分 0.6364 > Stock 0.6061 · D2–3 掉落 −80%', tagEn:'3-day mean 0.6364 > Stock 0.6061 · Days 2–3 drops −80%',
      done:7, total:10, kind:'both', score:'0.636 · 3.3× sat',
      inputsZh:'R2 D1–3: 0.636 / 0.636 / 0.636 (D2–3 sat 0.207, drops 1) vs R0: 0.636 / 0.545 / 0.636 (sat 0.062, drops 5)',
      inputsEn:'R2 D1–3: 0.636 / 0.636 / 0.636 (D2–3 sat 0.207, drops 1) vs R0: 0.636 / 0.545 / 0.636 (sat 0.062, drops 5)',
      detailZh:'三天全指标领先：后记忆 D2–3 完成率 +27.3%、居民满意度 3.3×、物理掉落直降 80%，沉淀 74 张偏好卡与 10 项验稳技能。',
      detailEn:'Sweeps all metrics across Days 1–3: post-memory completion +27.3%, satisfaction 3.3×, physical drops −80%.'
    },
    {
      id:'rde-paired', nameZh:'跨日记忆跃升峰值（Day 2）', nameEn:'Peak Cross-Day Memory Jump (Day 2)',
      tagZh:'Day 2 达 0.8182 (+80% vs D1) · 0 掉落 · 消息 −31%', tagEn:'Day 2 hits 0.8182 (+80% vs D1) · 0 drops · msgs −31%',
      done:8, total:10, kind:'gain', score:'0.818 · 0 drops',
      inputsZh:'R2 Day 2: reward 0.8182, done 8/10, sat 0.670 (3.0× Stock), 0 drops, −31% 居民消息',
      inputsEn:'R2 Day 2: reward 0.8182, done 8/10, sat 0.670 (3.0× Stock), 0 drops, −31% resident msgs',
      detailZh:'首日记录居民偏好并在次日自动复用：Day 2 达成 8/10 规则通过、0 掉落 0 破损，居民催促消息减少 31%。',
      detailEn:'Day 1 resident rules reused cleanly on Day 2: 8/10 rule pass, 0 drops/breaks, and 31% fewer resident messages.'
    }
  ];
  let rdeIdx = 0, rdeRows = [];

  function selectRde(idx){
    if(rdeRows[rdeIdx])rdeRows[rdeIdx].setAttribute('aria-pressed','false');
    rdeIdx=idx;
    const r=RDE_RUNS[idx], row=rdeRows[idx];
    if(row)row.setAttribute('aria-pressed','true');
    $('#rde-title').textContent=tr(r.nameZh,r.nameEn)+' · '+r.score;
    $('#rde-detail').textContent=tr(r.inputsZh,r.inputsEn)+'　/　'+tr(r.detailZh,r.detailEn);
  }

  function renderRde(){
    const wrap=$('#rde-matrix');
    if(!wrap)return;
    wrap.replaceChildren(); rdeRows=[];
    RDE_RUNS.forEach((r,idx)=>{
      const btn=document.createElement('button');
      btn.type='button';
      btn.className='b1k-row';
      btn.setAttribute('aria-pressed','false');
      const segs=Array.from({length:r.total},(_,s)=>`<i class="b1k-seg ${s<r.done?'filled '+r.kind:'empty'}"></i>`).join('');
      btn.innerHTML=`
        <div class="b1k-left">
          <b>${tr(r.nameZh,r.nameEn)}</b>
          <small>${tr(r.tagZh,r.tagEn)}</small>
        </div>
        <div class="b1k-segs" aria-hidden="true">${segs}</div>
        <span class="b1k-score">${r.score}</span>`;
      btn.onclick=()=>selectRde(idx);
      wrap.append(btn);
      rdeRows.push(btn);
    });
    selectRde(rdeIdx);
  }

  function render(){
    matrix.replaceChildren();tiles=[];
    titles.forEach((_,i)=>makeRow(i));
    choose(selected);
    const nGains=gained.length,withHelp=gained.filter(p=>p.inputs.length).length;

    $('#both-count').textContent=all.filter(p=>p.bare&&p.assisted).length;
    $('#gain-count').textContent=nGains;
    $('#miss-count').textContent=all.filter(p=>!p.bare&&!p.assisted).length;
    $('#input-count').textContent=all.filter(p=>p.inputs.length).length;
    $('#abc-base').textContent=stats.baseRate+'%';
    $('#abc-full').textContent=stats.rate+'%';
    $('#summary-abc').textContent=tr(
      '新增成功 '+nGains+' 局，其中 '+withHelp+' 局收到外部输入，另外 '+(nGains-withHelp)+' 局没有。'+(regress?'有 '+regress+' 局从成功变为失败。':'这批配对中没有从成功变为失败的情况。'),
      'Of '+nGains+' new successes, '+withHelp+' received external input and '+(nGains-withHelp)+' did not. '+(regress?regress+' pairs regressed.':'No baseline success turned into a failure in these pairs.'));
    $('#headline-abc').textContent=tr('ABC · '+count+' 组配对 (Ora 9B)','ABC · '+count+' Pairs (Ora 9B)');
    $('#start-rate').textContent=stats.baseRate;
    $('#end-rate').textContent=stats.rate;
    const delta=stats.rate-stats.baseRate, singleScore=single.success+'/'+single.count;
    $('#headline-gain').textContent=tr('提升 '+delta+' pp · 单柜 '+singleScore,'+'+delta+' pp · '+singleScore+' single-cabinet');
    const avg=(inputs/count).toFixed(2), n=events.length, confirms=inputs-n;
    $('#input-summary').textContent=tr(
      count+' 局中有 '+noInput+' 局无需干预。平均每局 '+avg+' 次输入，共 '+n+' 次点选、'+confirms+' 次确认。系统提问 '+stats.questions+' 次，其中 '+stats.timeouts+' 次超时。',
      noInput+' of '+count+' episodes had no input. The operator averaged '+avg+' inputs per episode ('+n+' points and '+confirms+' confirmation). '+stats.timeouts+' of '+stats.questions+' questions timed out.');
    const d=stats.tasks[0], multi=(d.assisted-single.success)+'/'+(d.count-single.count);
    $('#drawer-summary').textContent=tr(
      '抽屉找物成功局数从 '+d.bare+' 增至 '+d.assisted+'。单柜 '+singleScore+'，多柜 '+multi+'。',
      'Drawer search improved from '+d.bare+' to '+d.assisted+' successes in '+d.count+' pairs. The harness solved '+singleScore+' single-cabinet and '+multi+' multi-cabinet episodes.');
    renderDojo();
    renderB1k();
    renderLibero();
    renderRde();
  }

  document.addEventListener('inspect-pair',event=>{
    panelButtons[0].click();
    choose(event.detail-1);
    tiles[selected].focus({preventScroll:true});
    const target=innerWidth<=560?$('.inspect-pair'):$('#matrix');
    target.scrollIntoView({block:'center'});
  });
  $('#next-gain').addEventListener('click',()=>{
    const next=gained.find(p=>p.row-1>selected)||gained[0];
    choose(next.row-1);
    const tile=tiles[selected];
    if(!reduced.matches)tile.animate([
      {boxShadow:'0 0 0 0 #f2cb46c9'},{boxShadow:'0 0 0 14px #f2cb4600'}
    ],{duration:690,easing:'ease-out'});
  });
  const dojoNext=$('#dojo-next');
  if(dojoNext)dojoNext.addEventListener('click',()=>{
    const gains=DOJO_FLAT.map((e,i)=>e.ok?i:-1).filter(i=>i>=0);
    const next=gains.find(i=>i>dojoIdx)??gains[0];
    selectDojo(next);
    const tile=dojoTiles[next];
    if(tile&&!reduced.matches)tile.animate([
      {boxShadow:'0 0 0 0 #f2cb46c9'},{boxShadow:'0 0 0 14px #f2cb4600'}
    ],{duration:650,easing:'ease-out'});
  });
  const b1kNext=$('#b1k-next');
  if(b1kNext)b1kNext.addEventListener('click',()=>{
    selectB1k((b1kIdx+1)%B1K_RUNS.length);
  });
  const liberoNext=$('#libero-next');
  if(liberoNext)liberoNext.addEventListener('click',()=>{
    const gains=LIBERO_FLAT.map((e,i)=>e.ok?i:-1).filter(i=>i>=0);
    const next=gains.find(i=>i>liberoIdx)??gains[0];
    selectLibero(next);
    const tile=liberoTiles[next];
    if(tile&&!reduced.matches)tile.animate([
      {boxShadow:'0 0 0 0 #f2cb46c9'},{boxShadow:'0 0 0 14px #f2cb4600'}
    ],{duration:650,easing:'ease-out'});
  });
  const rdeNext=$('#rde-next');
  if(rdeNext)rdeNext.addEventListener('click',()=>{
    selectRde((rdeIdx+1)%RDE_RUNS.length);
  });

  for(const link of document.querySelectorAll('.results-strip [data-panel]')){
    link.addEventListener('click',()=>{
      const btn=panelButtons.find(b=>b.dataset.panel===link.dataset.panel);
      if(btn)btn.click();
    });
  }
  const scoreObserver=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      scoreObserver.unobserve(entry.target);
      if(reduced.matches)continue;
      const start=performance.now();
      const scores=[...entry.target.querySelectorAll('strong b, strong[id]')].map(el=>{
        const raw=el.textContent.trim();
        const dec=(raw.split('.')[1]||'').replace(/[^0-9]/g,'').length;
        return {el,value:parseFloat(raw),suffix:raw.endsWith('%')?'%':'',dec};
      });
      function countUp(now){
        const u=reduced.matches?1:Math.min(1,Math.max(0,(now-start)/800));
        for(const {el,value,suffix,dec} of scores){
          if(!Number.isFinite(value))continue;
          const v=value*(1-(1-u)**3);
          el.textContent=v.toFixed(dec)+suffix;
        }
        if(u<1)requestAnimationFrame(countUp);
      }
      requestAnimationFrame(countUp);
    }
  });
  render();onLanguage(render);
  scoreObserver.observe($('.results-strip'));
  scoreObserver.observe($('#abc .scoreline'));
};
