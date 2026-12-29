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
      panel.hidden=!on;
      if(on)animateBars(panel);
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
    const num=current.inputs.filter(e=>e[0]==='point').length;
    $('#pair-clock').hidden=num===0;
    $('#pair-clock').textContent=num>1?tr('看首次点选用时','First click timing'):tr('看点选用时','Inspect click timing');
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

  /* ==================== 2. ROBODOJO INTERACTIVE MATRIX + DURATION RACES ==================== */
  const DOJO_GROUPS = [
    {
      nameZh:'四臂 0 交互满贯（5 胜 · 20/20 过审）', nameEn:'4-Arm 0-Input Grand Slams (5 Wins)', stat:'T0 1/5 → T1 5/5 · T2 5/5',
      eps:[
        {id:'WIN-Lang', cls:'both', ok:true, inputs:'stack_blocks_by_language · T0 0/1 · Text 0/1 · T1 1/1 · T2-Full 1/1 (0 int)', inputsEn:'stack_blocks_by_language · T0 0/1 · Text 0/1 · T1 1/1 · T2-Full 1/1 (0 int)',
         noteZh:'王牌四臂：T0 (124.4k / 94.4k gen / 3429s) 与纯文本 T2 (127.6k / 2256s) 全败；T2-Full 严格 0 交互仅 7.7k 词元（省 16.2×）、2.1k 生成（压 44.1×）、160.3s（快 21.4×）通关！',
         noteEn:'Flagship 4-arm win: T0 (124.4k / 3429s) & Text-Only (127.6k / 2256s) fail; 0-input T2-Full passes in 7.7k tok (16.2×), 2.1k gen (44.1×), 160.3s (21.4× faster).'},
        {id:'WIN-Bowl', cls:'both', ok:true, inputs:'stack_bowls · T0 0/1 · Text 0/1 · T1 1/1 · T2-Full 1/1 (0 int)', inputsEn:'stack_bowls · T0 0/1 · Text 0/1 · T1 1/1 · T2-Full 1/1 (0 int)',
         noteZh:'薄壁三碗套叠：T0 (127.6k / 3018s) 与纯文本 (126.7k / 1723s) 全败；T1 32.6k 通关，T2-Full 严格 0 交互仅 8.0k 词元（省 16.0×、生成压 39.8×）、165.3s（快 18.3×）稳拿！',
         noteEn:'Thin-rim 3-bowl stacking: T0 & Text-Only fail; T1 wins in 32.6k, 0-input T2-Full passes in 8.0k tok (16.0× total, 39.8× gen) & 165.3s (18.3× faster).'},
        {id:'WIN-Blks', cls:'both', ok:true, inputs:'stack_blocks · T0 0/1 · Text 0/1 · T1 1/1 · T2-Full 1/1 (0 int)', inputsEn:'stack_blocks · T0 0/1 · Text 0/1 · T1 1/1 · T2-Full 1/1 (0 int)',
         noteZh:'三层堆叠：T0 (123.7k / 3065s) 与纯文本 (128.0k / 2266s) 全败；T2-Full 严格 0 交互 9.4k 词元（省 13.2×、生成压 36.5×）、21 宏步、163.3s（快 18.8×）通关！',
         noteEn:'3-block stacking: T0 & Text-Only fail; 0-input T2-Full wins in 9.4k tok (13.2× total, 36.5× gen), 21 macros, 163.3s (18.8× faster).'},
        {id:'WIN-Eqn', cls:'both', ok:true, inputs:'solve_equation (8 ÷ 2 = 4) · T0 0/1 · Text 0/1 · T1 1/1 · T2-Full 1/1', inputsEn:'solve_equation (8 ÷ 2 = 4) · T0 0/1 · Text 0/1 · T1 1/1 · T2-Full 1/1',
         noteZh:'双臂算式交接：T0 (121.5k / 3477s) 与纯文本 (82.1k / 1501s) 全败；T1 31.6k (4 int) 通关，T2-Full 0 交互 29.5k（省 4.1×、生成压 10.0×）、436.6s（快 8.0×）一次复现！',
         noteEn:'Bimanual handover (8 ÷ 2 = 4): T0 & Text-Only fail; T1 solves in 31.6k, 0-input T2-Full repeats 1/1 in 29.5k tok (10.0× gen drop, 8.0× faster).'},
        {id:'WIN-Pick', cls:'both', ok:true, inputs:'general_pickup · T0 1/1 · Text 1/1 · T1 1/1 (0 int) · T2-Full 1/1 (0 int)', inputsEn:'general_pickup · T0 1/1 · Text 1/1 · T1 1/1 (0 int) · T2-Full 1/1 (0 int)',
         noteZh:'无退步与提效对照：T0 需 47.0k / 1011.2s；T1 全程 0 交互即降至 18.4k，T2-Full 再压至 9.5k（省 4.9×、生成压 8.0×、130.8s 快 7.7×），验证零退步。',
         noteEn:'Zero-regression check: T0 takes 47.0k / 1011.2s; T1 wins with 0 input in 18.4k, T2-Full cuts to 9.5k (4.9× total, 8.0× gen, 7.7× faster).'}
      ]
    },
    {
      nameZh:'高宏近胜边界（Cycle 10.33g）', nameEn:'High-Macro Near-Wins (Cycle 10.33g)', stat:'单局 30–60 宏 · 5–10 次真起提', statEn:'30–60 macros · 5–10 verified lifts',
      eps:[
        {id:'NR-Ring', cls:'gain', ok:true, inputs:'play_stacking_toy · T0 0/1 · T1 60 宏 / 10 次真起提', inputsEn:'play_stacking_toy · T0 0/1 · T1 60 macros / 10 lifts',
         noteZh:'套圈塔长程任务：128k 预算内持续执行 793 步 / 60 个宏动作 / 10 次物理起提验稳（T0 仅 228 步），验证超长程稳定性。',
         noteEn:'Ring-stacking tower: sustained 793 steps / 60 macros / 10 verified lifts within 128k budget (vs T0 228 steps).'},
        {id:'NR-Chrg', cls:'gain', ok:true, inputs:'plug_in_charger · T0 0/1 · T1 45 宏 / 8 次真起提', inputsEn:'plug_in_charger · T0 0/1 · T1 45 macros / 8 lifts',
         noteZh:'插充电器：仅耗 52.1k 词元完成 45 个 0-tok 宏步与 8 次物理起提验稳，受限于 400 步仿真时长上限。',
         noteEn:'Charger insertion: 45 macro steps & 8 verified lifts in only 52.1k tokens before the 400-step cap.'},
        {id:'NR-Twr', cls:'gain', ok:true, inputs:'build_tower & arrange_largest_number · T1 各 50 宏 / 7 次起提', inputsEn:'build_tower & arrange_largest_number · 50 macros / 7 lifts each',
         noteZh:'搭塔与排最大数：均在 128k 预算内推进 50 个宏步、7 次物理起提验稳，较 T0 动作推进密度暴涨 3× 以上。',
         noteEn:'Tower building & largest-number: 50 macros and 7 verified lifts each within 128k (>3× T0 action density).'},
        {id:'NR-Tool', cls:'gain', ok:true, inputs:'store_tools_in_toolbox · Cycle 10.33g 修复 0 动作死锁', inputsEn:'store_tools_in_toolbox · Cycle 10.33g deadlock fix',
         noteZh:'工具收纳（4 件）：Cycle 10.33g 清除复位后零位移冻结（修复后连续 50/50 非零动作），稳定推进至 44 宏 / 5 次起提。',
         noteEn:'4-tool storage: Cycle 10.33g cleared post-reset zero-motion freeze (50/50 nonzero steps), reaching 44 macros / 5 lifts.'},
        {id:'NR-Pres', cls:'gain', ok:true, inputs:'press_by_number · Cycle 10.33g 过单步卡点至 32 宏', inputsEn:'press_by_number · Cycle 10.33g cleared step-11 stall',
         noteZh:'按数按键：Cycle 10.33g 修复按压回撤反馈后突破第 11 步卡死，推进至 32 宏（完成左键 + 中键多次按压与复位自救）。',
         noteEn:'Numeric pressing: Cycle 10.33g post-press retract note cleared the s=11 stall, advancing to 32 macros.'}
      ]
    },
    {
      nameZh:'全 33 类规范覆盖与安全护栏', nameEn:'All 33 Canonical Categories & Safety', stat:'T0 21.6 动 → T1 76.3 动 (3.53×)', statEn:'T0 21.6 → T1 76.3 moves (3.53×)',
      eps:[
        {id:'ALL-33', cls:'miss', ok:false, inputs:'全 33 类规范任务全量覆盖（无挑选）', inputsEn:'All 33 canonical non-_random tasks audited',
         noteZh:'涵盖传送带拾取、旋拧螺丝、倒球/倒液、插管、插钥匙、推/换 T 块、敲木琴、盖杯、收纳等全部 33 类：T0 1/33 (3.0%, 均值 21.6 动) → T1 5/33 (15.2%, 均值 76.3 动, 总计 109+ 次物理验稳)。',
         noteEn:'Covers all 33 canonical categories (conveyors, screws, pouring, tubes, keys, push_T, xylophone, etc.): T0 1/33 (21.6 mv) → T1 5/33 (76.3 mv, 3.53×).'},
        {id:'SAF-UT', cls:'both', ok:true, inputs:'464/464 单元测试全绿 · 0 GT 泄露', inputsEn:'464/464 unit tests green · 0 GT leaks',
         noteZh:'Cycle 10.33g 全仓回归测试 464/464 通过；跨场景 0 泄漏、连错 2 步自动熔断，全部 20/20 胜局臂通过 flashrobo.report.inspect() 原始帧复核。',
         noteEn:'464/464 main-repo tests passing; 0 cross-scene leaks, 2-miss auto-fuse, and 20/20 winning arms passed flashrobo.report.inspect() with raw frames.'}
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
    $('#dojo-title').textContent=item.id+' · '+tr(g.nameZh,g.nameEn)+' · '+(item.cls==='both'?tr('0 交互四臂满贯','4-Arm 0-Input Win'):item.ok?tr('高宏近胜边界','High-Macro Near-Win'):tr('全量覆盖与审计','33-Cat Coverage'));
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
        btn.title=e.id+' · '+tr(g.nameZh,g.nameEn)+' · '+tr(e.inputs,e.inputsEn);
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

  /* ==================== 3. BEHAVIOR-1K SUBGOAL MILESTONE BOARD ==================== */
  const B1K_RUNS = [
    {
      id:'b1k-shoes7', nameZh:'putting_shoes_on_rack L7 · 0 交互正迁移', nameEn:'putting_shoes_on_rack L7 · 0-Input Transfer',
      tagZh:'15k 四臂 · T2-Full 胜纯文本', tagEn:'15k 4-arm · T2-Full > Text',
      done:1, total:10, kind:'both', score:'0.10 vs 0.00', inputsZh:'T0 0.000 · T1 0.100 · T2-Full 0.100 (0 int) · T2-TextOnly 0.000', inputsEn:'T0 0.000 · T1 0.100 · T2-Full 0.100 (0 int) · T2-TextOnly 0.000',
      detailZh:'严格同冻结库 0 交互实证：T2-Full 完整保留 T1 的原生进度（Q = 0.100），而裸 T0 与同库纯文本 T2-TextOnly 均跌回 0.000；全部四臂经 audit.json 验证 valid=True。',
      detailEn:'Strict frozen-DB 0-input transfer: T2-Full retains 100% of T1 native progress (Q = 0.100), while both bare T0 and T2-TextOnly score 0.000 (100% audit valid=True).'
    },
    {
      id:'b1k-trash5', nameZh:'picking_up_trash L5 · 外部引导突破', nameEn:'picking_up_trash L5 · External Guided Win',
      tagZh:'15k 四臂 · T0 0.00 → T1 0.333', tagEn:'15k 4-arm · T0 0.00 → T1 0.333',
      done:1, total:3, kind:'gain', score:'0 → 0.333', inputsZh:'T0 0.000 · T1 0.333 · T2-Full 0.000 · T2-TextOnly 0.333', inputsEn:'T0 0.000 · T1 0.333 · T2-Full 0.000 · T2-TextOnly 0.333',
      detailZh:'15,000 步官方档（131k 预算）：裸 T0 全程 0.000；外部只读 MCP 引导精准夹取并投放至垃圾桶达 Q = 0.333，全部四臂均诚实披露并过审。',
      detailEn:'Official 15k-step split (131k budget): bare T0 scores 0.000; read-only MCP guidance lifts T1 to Q = 0.333; all four arms audited and reported transparently.'
    },
    {
      id:'b1k-trash12', nameZh:'picking_up_trash L12 · 跨布局复现', nameEn:'picking_up_trash L12 · Layout Generalization',
      tagZh:'15k 四臂 · T0 0.00 → T1 0.333', tagEn:'15k 4-arm · T0 0.00 → T1 0.333',
      done:1, total:3, kind:'gain', score:'0 → 0.333', inputsZh:'T0 0.000 · T1 0.333 · T2-Full 0.000 · T2-TextOnly 0.000', inputsEn:'T0 0.000 · T1 0.333 · T2-Full 0.000 · T2-TextOnly 0.000',
      detailZh:'未见布局 L12 同样由裸基线 0.000 跃升至 T1 0.333，验证外部只读引导与通用防卡死机制跨布局有效。',
      detailEn:'Unseen layout L12 also rises from bare T0 0.000 to T1 0.333, validating cross-layout generalization of read-only guidance.'
    },
    {
      id:'b1k-books', nameZh:'boxing_books_up_for_storage (L9 / L16)', nameEn:'boxing_books_up_for_storage (L9 / L16)',
      tagZh:'15k 扩样 · 多室闭门瓶颈', tagEn:'15k expansion · multi-room limit',
      done:0, total:6, kind:'miss', score:'0.000', inputsZh:'L9 四臂全 0.000 · L16 Repeat-2 已完结 3 臂全过审', inputsEn:'L9 4-arm = 0.000 · L16 Repeat-2 audited',
      detailZh:'目标书本位于闭门邻室、受限于长距多室开门与导航能力，诚实计入 6 组均分分母，不跳过难例。',
      detailEn:'Books sit across closed rooms—bounded by multi-room door opening; included honestly in the 6-set mean.'
    },
    {
      id:'b1k-desk-art', nameZh:'clean_up_your_desk L8 & organizing_art_supplies L7', nameEn:'clean_up_your_desk L8 & organizing_art_supplies L7',
      tagZh:'15k 桌面/细物 · 两类完整四臂', tagEn:'15k clutter/art · 2 full 4-arm sets',
      done:0, total:6, kind:'miss', score:'0.000', inputsZh:'两类 8 局全过审 (audit valid=True) · 诚实计入 6 组均值', inputsEn:'8 trials audited (valid=True) · included in 6-set mean',
      detailZh:'桌面精细小件抓取与收纳属于 R1 Pro 夹爪精度与 131k 预算的长程硬界，全部 8 局完结审计并诚实纳入 5 类总评（6 组均值 T0 0.000 → T1 0.128）。',
      detailEn:'Fine tabletop clutter & art tools hit R1 Pro jaw-precision and 131k-budget limits; all 8 trials audited and included in the 5-category mean (0.000 → 0.128).'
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
    $('#headline-abc').textContent=tr('ABC · '+count+' 组 · Ora 9B','ABC · '+count+' pairs · Ora 9B');
    $('#start-rate').textContent=stats.baseRate;
    $('#end-rate').textContent=stats.rate;
    const delta=stats.rate-stats.baseRate, singleScore=single.success+'/'+single.count;
    $('#headline-gain').textContent=tr('提升 '+delta+' 个百分点 · 单柜 '+singleScore,'+'+delta+' pp · '+singleScore+' single-cabinet');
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
  }

  $('#pair-clock').addEventListener('click',()=>{
    document.dispatchEvent(new CustomEvent('inspect-point',{detail:selected+1}));
  });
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
    const next=(b1kIdx+1)%B1K_RUNS.length;
    selectB1k(next);
  });

  for(const link of document.querySelectorAll('.results-strip [data-panel]')){
    link.onclick=()=>panelButtons.find(b=>b.dataset.panel===link.dataset.panel).click();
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
