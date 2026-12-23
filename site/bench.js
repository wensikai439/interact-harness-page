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
      nameZh:'积木排列', nameEn:'Align blocks', stat:'0 → 4 / 4', baseSec:281.3, harSec:128.5,
      eps:[
        {id:'AL-01', ok:true, inputs:'2 点选', inputsEn:'2 points', noteZh:'框出起始积木后顺畅排成一列，耗时大幅缩短。', noteEn:'Aligned cleanly into a straight line after two quick points.'},
        {id:'AL-02', ok:true, inputs:'2 点选', inputsEn:'2 points', noteZh:'纠正首块朝向，双臂协同推齐。', noteEn:'Corrected first block heading; both arms aligned the row.'},
        {id:'AL-03', ok:true, inputs:'2 点选 · 1 框选', inputsEn:'2 points · 1 box', noteZh:'框出角落离群积木后顺利并列。', noteEn:'Boxed an outlier block in the corner and finished aligned.'},
        {id:'AL-04', ok:true, inputs:'2 点选', inputsEn:'2 points', noteZh:'零返工一次排齐。', noteEn:'Completed in one clean pass.'}
      ]
    },
    {
      nameZh:'积木堆叠', nameEn:'Stack blocks', stat:'0 → 3 / 3', baseSec:737.4, harSec:280.3,
      eps:[
        {id:'ST-01', ok:true, inputs:'1 框选 · 1 文字', inputsEn:'1 box · 1 text', noteZh:'框出黄块并说明顺序，17 步稳稳叠完并复位（见演示录像）。', noteEn:'Boxed yellow block & gave order; stacked in 17 steps (see rollout).'},
        {id:'ST-02', ok:true, inputs:'2 点选 · 1 文字', inputsEn:'2 points · 1 text', noteZh:'中途修正落点，三层积木居中堆叠。', noteEn:'Mid-run placement nudge centered the 3-block tower.'},
        {id:'ST-03', ok:true, inputs:'1 框选 · 1 点选', inputsEn:'1 box · 1 point', noteZh:'耗时比基础模型缩短超 60%。', noteEn:'Finished over 60% faster than the stalled baseline.'}
      ]
    },
    {
      nameZh:'物品拾取（同版）', nameEn:'Pick up (cohort)', stat:'0 → 0 / 4', baseSec:273.3, harSec:345.9,
      eps:[
        {id:'PK-01', ok:false, inputs:'5 输入', inputsEn:'5 inputs', noteZh:'薄片目标抓取角度受限，未达到抬起高度。', noteEn:'Thin object grasp angle missed lift height.'},
        {id:'PK-02', ok:false, inputs:'5 输入', inputsEn:'5 inputs', noteZh:'夹爪贴边滑脱，启发后续收紧护栏。', noteEn:'Edge slip motivated the v2 grasp guardrail.'},
        {id:'PK-03', ok:false, inputs:'5 输入', inputsEn:'5 inputs', noteZh:'多次靠近后仍触发碰撞限制。', noteEn:'Repeated approach hit collision guard.'},
        {id:'PK-04', ok:false, inputs:'5 输入', inputsEn:'5 inputs', noteZh:'同版四局全未通过，单列复测验证新护栏。', noteEn:'All four cohort runs failed; fixed in separate v2 retest.'}
      ]
    },
    {
      nameZh:'拾取复测（新护栏）', nameEn:'Pick up (v2 retest)', stat:'0 → 2 / 3', baseSec:null, harSec:null,
      eps:[
        {id:'V2-01', ok:true, inputs:'3 输入', inputsEn:'3 inputs', noteZh:'启用新抓取护栏后首局稳稳抬起。', noteEn:'Clean lift after enabling revised grasp guardrails.'},
        {id:'V2-02', ok:true, inputs:'4 输入', inputsEn:'4 inputs', noteZh:'避开边缘滑脱，顺利完成拾取。', noteEn:'Avoided edge slip and completed pickup.'},
        {id:'V2-03', ok:false, inputs:'4 输入', inputsEn:'4 inputs', noteZh:'目标紧贴桌沿，单局未成功。', noteEn:'Object sat flush against table edge.'}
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
    $('#dojo-title').textContent=item.id+' · '+tr(g.nameZh,g.nameEn)+' · '+(item.ok?tr('0 → 1 成功','0 → 1 Gained'):tr('未成功','Failed'));
    const dur=g.baseSec?tr(`组均耗时 ${g.baseSec}s → ${g.harSec}s`,`Group mean ${g.baseSec}s → ${g.harSec}s`):tr('独立新护栏复测','Separate v2 guardrail retest');
    $('#dojo-detail').textContent=tr(item.inputs,item.inputsEn)+' · '+dur+'　/　'+tr(item.noteZh,item.noteEn);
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
      $('.task-stat',row).innerHTML=g.stat.replace('→','<span>→</span>');
      g.eps.forEach(e=>{
        const idx=flat++;
        const btn=document.createElement('button');
        btn.type='button';
        btn.className='cell dojo-cell '+(e.ok?'gain':'miss')+' input';
        btn.innerHTML='<em>'+e.id.split('-')[1]+'</em>';
        btn.title=e.id+' · '+tr(g.nameZh,g.nameEn)+' · '+(e.ok?tr('成功','Pass'):tr('失败','Fail'));
        btn.setAttribute('aria-pressed','false');
        btn.onclick=()=>selectDojo(idx);
        $('.cells',row).append(btn);
        dojoTiles.push(btn);
      });
      wrap.append(row);
    });

    const raceItems=[
      {lblZh:'积木排列（4 组）', lblEn:'Align (4 pairs)', base:281.3, har:128.5, pct:'−54%'},
      {lblZh:'积木堆叠（3 组）', lblEn:'Stack (3 pairs)', base:737.4, har:280.3, pct:'−62%'},
      {lblZh:'11 组同版总均值', lblEn:'11-pair overall mean', base:402.8, har:248.9, pct:'−38%'}
    ];
    const maxS=760;
    races.innerHTML=`
      <div class="race-head">
        <b>${tr('任务耗时压缩对照','Episode Duration Speedup')}</b>
        <span>${tr('灰条为冻结基线 · 金条为 +Harness','Grey: baseline · Gold: +Harness')}</span>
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
      id:'carry-310', nameZh:'310 图书装箱 · 教学 + 自动换抓', nameEn:'310 Box books · Guided + auto-retry',
      tagZh:'多轮记忆 · 15,000 步', tagEn:'Multi-trial · 15k steps',
      done:3, total:6, kind:'gain', score:'Q = 3/6', inputsZh:'教学轮 · 137 帧抓空自动换抓', inputsEn:'Guided · Frame-137 auto-retry',
      detailZh:'最高进度 Q = 3/6（基础策略为 0）。第 137 帧抓空后记下避坑偏置，无需人工再介入即自动换点抓稳（腕图随动 99.85%）并完成三本书入箱。',
      detailEn:'Peak progress Q = 3/6 (baseline 0). After frame-137 grasp miss saved an avoidance offset, the wrist servo auto-adjusted to 99.85% tracking and boxed 3 books.'
    },
    {
      id:'route-310', nameZh:'310 图书装箱 · 第 2 轮零输入复用', nameEn:'310 Box books · Trial 2 zero-input',
      tagZh:'零输入 · 零提问', tagEn:'Zero input · Zero ask',
      done:2, total:6, kind:'both', score:'Q = 2/6', inputsZh:'0 次输入 · 0 次提问', inputsEn:'0 inputs · 0 questions',
      detailZh:'直接继承首轮留下的站位与抓取偏置：全程 0 人工输入、0 次提问，自主完成两本书入箱（由首轮 1/6 翻倍至 2/6），直至触及 131K token 上限。',
      detailEn:'Reusing trial-1 pose & offset memory with 0 human inputs or questions to place 2 books autonomously (doubling trial-1 1/6 → 2/6) before hitting the 131K token cap.'
    },
    {
      id:'fresh-306', nameZh:'306 捡拾垃圾 · 空库全自主', nameEn:'306 Pick trash · Clean empty-DB auto',
      tagZh:'空库基线 · 0 串台', tagEn:'Clean DB · 0 leak',
      done:1, total:3, kind:'both', score:'Q = 1/3', inputsZh:'0 次输入 · 0 次提问', inputsEn:'0 inputs · 0 questions',
      detailZh:'在干净空库下无需任何干预自主完成 1/3 拾取入桶；把 310 记忆带入 306 时，书桌站位被严格隔离（0 串台），错配偏置连错 2 次自动停用并回退到该策略。',
      detailEn:'Completed 1/3 autonomously on an empty DB. Bringing 310 memory into 306 kept desk poses isolated (0 leak) and retired mismatched offsets after 2 fails.'
    },
    {
      id:'pair-310', nameZh:'310 图书装箱 · 正式同种子配对', nameEn:'310 Box books · Formal 1,800-step pair',
      tagZh:'正式配对 · 4×5090', tagEn:'Formal pair · 4×5090',
      done:1, total:6, kind:'gain', score:'0 → 1/6', inputsZh:'推理 52→25 · 7 次输入', inputsEn:'Calls 52→25 · 7 inputs',
      detailZh:'1,800 步正式配对中，基础策略 Q = 0，接入交互后完成首本入箱（Q = 1/6），同时把推理调用次数从 52 降至 25。',
      detailEn:'In the 1,800-step matched pair, baseline scored 0 while +Harness boxed the first book (1/6) while cutting model calls from 52 to 25.'
    },
    {
      id:'pair-308', nameZh:'308 鞋子上架 · 正式同种子配对', nameEn:'308 Shoes on rack · Formal 1,800-step pair',
      tagZh:'正式配对 · 4×5090', tagEn:'Formal pair · 4×5090',
      done:1, total:10, kind:'gain', score:'0 → 0.10', inputsZh:'推理 39→62 · 6 次输入', inputsEn:'Calls 39→62 · 6 inputs',
      detailZh:'基础策略 Q = 0，接入交互后推进子目标至 Q = 0.10；同批 309（整理书桌）与 306（1,800 步配对）双边均为 0，四任务正式均值 0 → 0.0667。',
      detailEn:'Baseline scored 0 while +Harness advanced subgoal progress to 0.10. Tasks 309 and 306 (1,800-step pair) were 0/0, giving formal 4-task mean 0 → 0.0667.'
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
      const scores=[...entry.target.querySelectorAll('strong b, strong[id]')].map(el=>({
        el,value:parseFloat(el.textContent),suffix:el.textContent.endsWith('%')?'%':''
      }));
      function countUp(now){
        const u=reduced.matches?1:Math.min(1,Math.max(0,(now-start)/800));
        for(const {el,value,suffix} of scores){
          const v=value*(1-(1-u)**3);
          el.textContent=v.toFixed(Number.isInteger(value)?0:2)+suffix;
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
