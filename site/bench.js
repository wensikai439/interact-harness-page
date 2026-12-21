'use strict';
window.createBench = function createBench({$,tr,onLanguage}) {
  const all=ABC_PAIRS, titles=[
    ['抽屉找物','Drawer search'],['不透明盒计数','Counting'],['装盘入架','Dish rack'],
    ['积木分类','Block sorting'],['杂物中抓指定物','Clutter pickup']
  ];
  const gained=all.filter(p=>!p.bare&&p.assisted);
  const inputs=all.flatMap(p=>p.inputs);
  const points=inputs.filter(e=>e[0]==='point');
  const mean=field=>(points.reduce((a,e)=>a+e[field],0)/points.length).toFixed(1);
  const sum=(rows,k)=>rows.reduce((n,p)=>n+p[k],0);
  const panelButtons=[...document.querySelectorAll('.bench-selector button')];
  panelButtons.forEach(b=>b.addEventListener('click',()=>{
    for(const tab of panelButtons) {
      tab.setAttribute('aria-pressed',tab===b);
      $('#'+tab.dataset.panel).hidden=tab!==b;
    }
  }));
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
    const left=sum(group,'bare'),right=sum(group,'assisted');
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
  function render(){
    matrix.replaceChildren();tiles=[];
    titles.forEach((_,i)=>makeRow(i));
    choose(selected);
    const nGains=gained.length,withHelp=gained.filter(p=>p.inputs.length).length;
    const regress=all.filter(p=>p.bare&&!p.assisted).length;
    $('#both-count').textContent=all.filter(p=>p.bare&&p.assisted).length;
    $('#gain-count').textContent=nGains;
    $('#miss-count').textContent=all.filter(p=>!p.bare&&!p.assisted).length;
    $('#input-count').textContent=all.filter(p=>p.inputs.length).length;
    $('#abc-base').textContent=sum(all,'bare')/all.length*100+'%';
    $('#abc-full').textContent=sum(all,'assisted')/all.length*100+'%';
    $('#summary-abc').textContent=tr(
      '新增成功 '+nGains+' 局，其中 '+withHelp+' 局收到外部输入，另外 '+(nGains-withHelp)+' 局没有。'+(regress?'有 '+regress+' 局从成功变为失败。':'这批配对中没有从成功变为失败的情况。'),
      'Of '+nGains+' new successes, '+withHelp+' received external input and '+(nGains-withHelp)+' did not. '+(regress?regress+' pairs regressed.':'No baseline success turned into a failure in these pairs.'));
    $('#mean-times').textContent=tr('以控制器收到点选为起点，'+points.length+' 次点选中，生成新动作平均用时 '+mean(3)+' ms，仿真端收到第一条新指令平均用时 '+mean(4)+' ms。','Across '+points.length+' clicks, the mean time to proposal was '+mean(3)+' ms. The simulator received the first new command after '+mean(4)+' ms on average.');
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
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const scoreObserver=new IntersectionObserver(entries=>{
    if(!entries.some(e=>e.isIntersecting))return;
    scoreObserver.disconnect();
    if(reduced.matches)return;
    const start=performance.now(), targets=[$('#abc-base'),$('#abc-full')];
    const rates=targets.map(el=>parseFloat(el.textContent));
    function count(now){
      const u=reduced.matches?1:Math.min(1,Math.max(0,(now-start)/800));
      targets.forEach((el,i)=>el.textContent=Math.round(rates[i]*(1-(1-u)**3))+'%');
      if(u<1)requestAnimationFrame(count);
    }
    requestAnimationFrame(count);
  });
  render();onLanguage(render);
  scoreObserver.observe($('#abc .scoreline'));
};
