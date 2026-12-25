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
      nameZh:'物品拾取 (Clean)', nameEn:'General pickup (Clean)', stat:'1/3 → T2 3/3',
      eps:[
        {id:'PK-L2', cls:'both', ok:true, inputs:'T0 0/1 · T1 1/1 (1 int) · T2 Full 1/1 (0 int)', inputsEn:'T0 0/1 · T1 1/1 (1 int) · T2 Full 1/1 (0 int)',
         noteZh:'海螺（seed=0）：T2 0 交互 7 动 / 11.6k tok / 74.6s 稳拿，较 T0 (79.1k) 省 85.3% 词元、较 Text-Only (32.7k) 快 3.6×。',
         noteEn:'Conch (seed=0): T2 zero-input passed in 7 moves / 11.6k tok / 74.6s (-85.3% tok vs T0, 3.6× faster than Text-Only).'},
        {id:'PK-L4', cls:'both', ok:true, inputs:'T0 1/1 · T2 Full 1/1 (0 int, 带 L5 库)', inputsEn:'T0 1/1 · T2 Full 1/1 (0 int, L5 DB)',
         noteZh:'蓝赛车（seed=1）：挂 L5 记忆库 0 交互自主通关（visual_skill 误匹配 = 0），验证无退步。',
         noteEn:'Blue car (seed=1): passed autonomously carrying L5 DB with 0 false visual matches (zero regression).'},
        {id:'PK-L5', cls:'both', ok:true, inputs:'T0 0/1 · Text-Only 0/1 · T2 Full 1/1 (0 int)', inputsEn:'T0 0/1 · Text-Only 0/1 · T2 Full 1/1 (0 int)',
         noteZh:'直立闹钟（seed=2）：同版 T0 (121.8k) 与纯文本 T2 (97.9k) 均败，T2 Auto Full 仅 7 动 / 20.2k tok / 139.1s 一次打穿（省 79.4% tok）。',
         noteEn:'Alarm clock (seed=2): both T0 (121.8k) and Text-Only (97.9k) failed; T2 Auto Full succeeded in 7 moves / 20.2k tok / 139.1s.'}
      ]
    },
    {
      nameZh:'积木排列 (Clean)', nameEn:'Align blocks (Clean)', stat:'1/3 → T1 3/3 · T2 2/3',
      eps:[
        {id:'AL-L8', cls:'both', ok:true, inputs:'T0 1/1 · T2 Full 1/1 (0 int, 带 pickup 库)', inputsEn:'T0 1/1 · T2 Full 1/1 (0 int, pickup DB)',
         noteZh:'seed=1：携带 general_pickup L5 记忆库 0 交互通关，跨任务零视觉污染且词元较 T0 (61.3k → 44.5k) 再省 27.5%。',
         noteEn:'seed=1: passed with 0 inputs carrying pickup L5 DB (0 cross-task leak) while cutting tokens 27.5% vs T0 (61.3k → 44.5k).'},
        {id:'AL-L12', cls:'both', ok:true, inputs:'T0 0/1 · T1 1/1 (2 int) · T2 Full 1/1 (0 int)', inputsEn:'T0 0/1 · T1 1/1 (2 int) · T2 Full 1/1 (0 int)',
         noteZh:'seed=2：T1 仅 11 动 / 36.1k tok / 5.3 分钟通关（省 64.5%），T2 0 交互一次过关（62.3k tok, kinetic wins=6）。',
         noteEn:'seed=2: T1 passed in 11 moves / 36.1k tok / 5.3 min (-64.5% vs T0); T2 0-input succeeded on first try (62.3k tok).'},
        {id:'AL-L7', cls:'gain', ok:true, inputs:'T0 0/1 · T1 1/1 (2 int) · T2 Full 0/1', inputsEn:'T0 0/1 · T1 1/1 (2 int) · T2 Full 0/1',
         noteZh:'seed=1000：T1 23 动仅耗 50.4k tok 达成核心 6 局满贯（较 T0 113.7k 省 55.7%）；T2 0 交互推进 31 动触及 200 步上限。',
         noteEn:'seed=1000: T1 succeeded in 23 moves / 50.4k tok (-55.7% vs T0) completing the 6/6 T1 sweep; T2 hit 200-step limit.'}
      ]
    },
    {
      nameZh:'失准物理 (Dirty +3/−2 cm)', nameEn:'Dirty Physics (+3/−2 cm)', stat:'0/3 → T1 2/3 · T2 1/2',
      eps:[
        {id:'DP-L4', cls:'both', ok:true, inputs:'T0 0/1 · Text 0/1 · T1 1/1 · T2 Full 1/1 (0 int)', inputsEn:'T0 0/1 · Text 0/1 · T1 1/1 · T2 Full 1/1 (0 int)',
         noteZh:'四臂锁盘王牌：T0 (127.6k) 与纯文本 (126.7k / 1562s) 全败；T2 Auto Full 仅 7 动 / 27.8k tok / 211.7s 一次打穿（快 7.4×、省 78%）。',
         noteEn:'Flagship 4-way lock: T0 & Text-Only (126.7k / 1562s) both failed; T2 Auto Full passed in 7 moves / 27.8k tok / 211.7s (7.4× faster).'},
        {id:'DP-L2', cls:'gain', ok:true, inputs:'T0 0/1 · T1 1/1 (3 int) · Text 0/1 · T2 0/1', inputsEn:'T0 0/1 · T1 1/1 (3 int) · Text 0/1 · T2 0/1',
         noteZh:'T1 在 3cm/2cm 偏置下通过 60-D 锚点与 18/18 偏置校准通关；T2 0 交互在 v3 上提速 3.5× 但触及 200 步上限。',
         noteEn:'T1 solved under +3/-2 cm bias with 60-D anchor & 18/18 bias calibration; T2 ran 3.5× faster on v3 before 200-step limit.'},
        {id:'DP-L5', cls:'miss', ok:false, inputs:'T0 0/1 · T1 0/1 (budget)', inputsEn:'T0 0/1 · T1 0/1 (budget)',
         noteZh:'失准物理下直立闹钟倒平后圆柱直径逼近夹爪硬件上限，诚实记为失败边界。',
         noteEn:'Under bias noise, the tipped cylindrical alarm clock approached gripper jaw limits; recorded honestly as a failure.'}
      ]
    },
    {
      nameZh:'P3 安全与长程新类别', nameEn:'P3 Safety & Hard Categories', stat:'0 泄漏 · 2 错熔断 1/1', statEn:'0 leaks · 2-fail fuse 1/1',
      eps:[
        {id:'P3-QR', cls:'both', ok:true, inputs:'P3b 错偏置熔断 · 0 交互逆转 1/1', inputsEn:'P3b Stale-bias fuse · 0-int 1/1',
         noteZh:'将 Dirty L4 记忆库直接带入干净 Clean L4：第 2 步实机触发 ee_bias_x/y 双双自动停用，AutoDream 清理僵尸条目并 0 交互自主通关 (72.9k tok)！',
         noteEn:'Loaded Dirty L4 DB onto Clean L4: seq=2 auto-retired both stale ee_bias_x/y, AutoDream pruned them, and recovered to 1/1 at 0 input.'},
        {id:'P3-IS', cls:'miss', ok:false, inputs:'P3a 跨任务隔离 · 0 偏置/0 技能泄漏', inputsEn:'P3a Cross-scene · 0 bias / 0 skill leak',
         noteZh:'带 Dirty L4 库跑 Clean align_blocks L8：实查 cross_scene_ee_bias_leaks = 0、cross_scene_visual_skill_leaks = 0，隔离完全生效。',
         noteEn:'Ran Clean align L8 carrying Dirty L4 DB: verified 0 cross-scene ee_bias leaks and 0 visual_skill leaks.'},
        {id:'BT-L0', cls:'miss', ok:false, inputs:'put_bottles L0 · T0 0/1 · T1 0/1 (61 动)', inputsEn:'put_bottles L0 · T0 0/1 · T1 0/1 (61 mv)',
         noteZh:'3 瓶长程任务：seq=6 触发真实主动提问；v3 自适应思考在 128k 预算内承载 61 动 / 420 步 / 0 重试（此前仅 ~20 动）。',
         noteEn:'3-bottle long-horizon task: live active asking at seq=6; v3 sustained 61 moves / 420 steps / 0 retries in 128k budget.'},
        {id:'CV-L1', cls:'miss', ok:false, inputs:'cover_blocks L1 · T1 0/1 (54 动)', inputsEn:'cover_blocks L1 · T1 0/1 (54 mv)',
         noteZh:'三杯盖块长程任务：稳定推进 54 动 / 356 步 / 0 重试，完整盖好全部 3 块并进入揭盖阶段后触及 128k 上限。',
         noteEn:'3-cup cover task: sustained 54 moves / 356 steps / 0 retries, covered all 3 blocks cleanly before hitting 128k cap.'}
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
    $('#dojo-title').textContent=item.id+' · '+tr(g.nameZh,g.nameEn)+' · '+(item.cls==='both'?tr('0 交互通关','0-input Pass'):item.ok?tr('T1 交互通关','T1 Guided Pass'):tr('隔离 / 长程边界','Safety / Horizon'));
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
      {lblZh:'Dirty L4 · 纯文本 vs 0 交互全开', lblEn:'Dirty L4 · Text-Only vs Auto Full', base:1562.1, har:211.7, pct:'−86% (7.4×)'},
      {lblZh:'Clean L5 · T0 裸基线 vs 0 交互全开', lblEn:'Clean L5 · T0 Base vs Auto Full', base:1563.6, har:139.1, pct:'−91% (11.2×)'},
      {lblZh:'Clean L2 · T0 裸基线 vs 0 交互全开', lblEn:'Clean L2 · T0 Base vs Auto Full', base:711.0, har:74.6, pct:'−89% (9.5×)'},
      {lblZh:'Align L12 · T0 裸基线 vs T1 交互', lblEn:'Align L12 · T0 Base vs T1 Guided', base:1110.5, har:316.3, pct:'−72% (3.5×)'}
    ];
    const maxS=1620;
    races.innerHTML=`
      <div class="race-head">
        <b>${tr('实测净耗时压缩对照（active_s）','Measured Active Duration Speedup (active_s)')}</b>
        <span>${tr('灰条为 T0 / 纯文本对照 · 金条为 Harness 可执行记忆','Grey: T0 / Text-Only · Gold: Executable Harness')}</span>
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
      id:'b1k-trash5', nameZh:'picking_up_trash L5 · 0 交互全开', nameEn:'picking_up_trash L5 · T2 Auto Full',
      tagZh:'15k 消融 · 省 3.1× 词元', tagEn:'15k ablation · 3.1× fewer tok',
      done:1, total:3, kind:'both', score:'0 → 0.333', inputsZh:'T0 0.000 (262k) · Text 0.333 (187.3k) · Full 0.333 (84.9k)', inputsEn:'T0 0 (262k) · Text 0.333 (187.3k) · Full 0.333 (84.9k)',
      detailZh:'经起提/释放验收的 VisualSkillMemory 在次轮严格 0 交互下一次抓稳入桶，仅耗 84.9k 词元（比 T0 省 3.1×、比纯文本省 2.2×）。',
      detailEn:'Lift/release-verified VisualSkillMemory nailed zero-input pickup in just 84.9k tokens (3.1× cheaper than T0, 2.2× cheaper than Text-Only).'
    },
    {
      id:'b1k-shoes7', nameZh:'putting_shoes_on_rack L7 · 0 交互翻三倍', nameEn:'putting_shoes_on_rack L7 · 3× Q-score',
      tagZh:'15k 消融 · 3× 基线与纯文本', tagEn:'15k ablation · 3× Base & Text',
      done:3, total:10, kind:'both', score:'0.10 → 0.30', inputsZh:'T0 0.100 · Text-Only 0.100 · T2 Auto Full 0.300 (0 int)', inputsEn:'T0 0.100 · Text-Only 0.100 · T2 Auto Full 0.300 (0 int)',
      detailZh:'原生 T0 与 T2 纯文本均停在 Q = 0.100；T2 Auto Full 在严格 0 交互下将原生 BDDL 完成度直接拉升至 Q = 0.300（翻 3 倍）。',
      detailEn:'Both T0 Baseline and T2 Text-Only plateaued at Q = 0.100; T2 Auto Full tripled native BDDL progress to Q = 0.300 at 0 human inputs.'
    },
    {
      id:'b1k-books9', nameZh:'boxing_books L9 · 多室闭门瓶颈', nameEn:'boxing_books L9 · Multi-room boundary',
      tagZh:'15k 消融 · 诚实边界', tagEn:'15k ablation · honest limit',
      done:0, total:6, kind:'miss', score:'0.000', inputsZh:'T0 / Text / Full 均为 0.000 · Neon 3 交互带入客厅', inputsEn:'T0 / Text / Full = 0.000 · Neon visual 3 ints',
      detailZh:'全四臂在 L9 均未入箱（目标书本位于闭门邻室、受限于长距多室导航），实测验证 Open-RUA RGB-D 深度锚点准确将底盘引入客厅，诚实计入三任务均值分母。',
      detailEn:'All arms scored 0.000 on L9 (books sit behind closed adjacent-room doors); included honestly in the 3-task mean denominator.'
    },
    {
      id:'b1k-trash1', nameZh:'picking_up_trash L1 · 多布局扩样', nameEn:'picking_up_trash L1 · Multi-layout check',
      tagZh:'15k 扩样 · T1 交互', tagEn:'15k multi-layout · T1',
      done:1, total:3, kind:'gain', score:'Q = 0.333', inputsZh:'T1 Guided Q = 0.333 · 跨布局验证通用破环', inputsEn:'T1 Guided Q = 0.333 · Online deadlock breakers',
      detailZh:'结合在线物理脱困（微抖动脱锁、墙角逃逸与接触抖动解锁）在新布局 L1 上同样稳定拿到 Q = 0.333，零任务特化。',
      detailEn:'General online deadlock breakers (micro-dither, corner escape, settle unlock) generalized to unseen layout L1 at Q = 0.333.'
    },
    {
      id:'b1k-route310', nameZh:'route-310 / carry-310 · 多轮录像实录', nameEn:'route-310 / carry-310 · Recorded rollouts',
      tagZh:'早期多轮录屏 · 独立口径', tagEn:'Recorded demos · separate cohort',
      done:2, total:6, kind:'both', score:'2/6 · 3/6', inputsZh:'第 2 轮 0 输入 2/6 · 第 137 帧自动换抓 3/6', inputsEn:'Trial-2 0-input 2/6 · Frame-137 retry 3/6',
      detailZh:'上方 01 录像区展示的多轮 R1 Pro 录屏：route-310 第 2 轮 0 输入 2/6，carry-310 教学轮自动换抓 3/6（不与最新 15k 三任务均分混算）。',
      detailEn:'Recorded multi-trial R1 Pro clips shown in section 01 (route-310 zero-input 2/6, carry-310 auto-retry 3/6; reported separately from the new 3-task mean).'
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
