'use strict';
document.addEventListener('DOMContentLoaded',()=>{
  const language=()=>document.documentElement.lang==='en';
  const panels=[...document.querySelectorAll('.result-panel')];
  function setSelected(panel,button){
    if(!button)return;
    panel.querySelectorAll('.result-bar').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    panel.querySelector('.result-selection').textContent=language()?button.dataset.detailEn:button.dataset.detail;
  }
  panels.forEach(panel=>{
    const buttons=[...panel.querySelectorAll('.result-bar')];
    buttons.forEach(button=>button.addEventListener('click',()=>setSelected(panel,button)));
    setSelected(panel,buttons[0]);
  });
  new MutationObserver(records=>{
    if(records.some(record=>record.attributeName==='lang'))panels.forEach(panel=>setSelected(panel,panel.querySelector('.result-bar[aria-pressed=true]')));
  }).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
});

document.addEventListener('DOMContentLoaded',()=>{
  const arms=[
    {key:'t0',label:'T0 Baseline',color:'#687b83'},
    {key:'t1',label:'T1 Guided',color:'#b38336'},
    {key:'text',label:'T2 Text-Only',color:'#8b6a94'},
    {key:'full',label:'T2-Full',color:'#327e70'}
  ];
  const charts={"robodojo":{"scale":100,"metric":["整局成功率 · 0–100% · 5 套胜局四臂配对","Episode success · 0–100% · five paired winning cases"],"lead":["5 套胜局中，T1 与 T2-Full 均为 5/5；严格零交互的纯文本为 1/5。此图的分母是 5，不是全 33 类。","Among five winning cases, T1 and T2-Full each pass 5/5; zero-input Text-Only passes 1/5. The denominator here is five, not all 33 tasks."],"overall":{"t0":{"status":"measured","value":20,"display":"20% · 1/5","scope":["n=5 · 胜局子集","n=5 · winning subset"]},"t1":{"status":"measured","value":100,"display":"100% · 5/5","scope":["n=5 · ≤5 次交互","n=5 · ≤5 interactions"]},"text":{"status":"measured","value":20,"display":"20% · 1/5","scope":["n=5 · 0 新增交互","n=5 · zero new interactions"]},"full":{"status":"measured","value":100,"display":"100% · 5/5","scope":["n=5 · 0 新增交互","n=5 · zero new interactions"]}},"rows":[{"name":["stack_blocks_by_language","stack_blocks_by_language"],"data":{"t0":{"status":"measured","value":0,"display":"0/1 · 0%","scope":["L0 · 1 局","L0 · 1 episode"]},"t1":{"status":"measured","value":100,"display":"1/1 · 100%","scope":["L0 · 1 局","L0 · 1 episode"]},"text":{"status":"measured","value":0,"display":"0/1 · 0%","scope":["L0 · 1 局","L0 · 1 episode"]},"full":{"status":"measured","value":100,"display":"1/1 · 100%","scope":["L0 · 1 局","L0 · 1 episode"]}},"detail":["T1 4 次交互；README 报告 T2-Full 7.7k token、160.3 秒。","T1 used four interactions; README reports 7.7k tokens and 160.3 seconds for T2-Full."]},{"name":["stack_bowls","stack_bowls"],"data":{"t0":{"status":"measured","value":0,"display":"0/1 · 0%","scope":["L0 · 1 局","L0 · 1 episode"]},"t1":{"status":"measured","value":100,"display":"1/1 · 100%","scope":["L0 · 1 局","L0 · 1 episode"]},"text":{"status":"measured","value":0,"display":"0/1 · 0%","scope":["L0 · 1 局","L0 · 1 episode"]},"full":{"status":"measured","value":100,"display":"1/1 · 100%","scope":["L0 · 1 局","L0 · 1 episode"]}},"detail":["T1 5 次交互；README 报告 T2-Full 8.0k token、165.3 秒。","T1 used five interactions; README reports 8.0k tokens and 165.3 seconds for T2-Full."]},{"name":["stack_blocks","stack_blocks"],"data":{"t0":{"status":"measured","value":0,"display":"0/1 · 0%","scope":["L0 · 1 局","L0 · 1 episode"]},"t1":{"status":"measured","value":100,"display":"1/1 · 100%","scope":["L0 · 1 局","L0 · 1 episode"]},"text":{"status":"measured","value":0,"display":"0/1 · 0%","scope":["L0 · 1 局","L0 · 1 episode"]},"full":{"status":"measured","value":100,"display":"1/1 · 100%","scope":["L0 · 1 局","L0 · 1 episode"]}},"detail":["T1 5 次交互；README 报告 T2-Full 9.4k token、163.3 秒。","T1 used five interactions; README reports 9.4k tokens and 163.3 seconds for T2-Full."]},{"name":["solve_equation · 8÷2=4","solve_equation · 8÷2=4"],"data":{"t0":{"status":"measured","value":0,"display":"0/1 · 0%","scope":["L0 · 1 局","L0 · 1 episode"]},"t1":{"status":"measured","value":100,"display":"1/1 · 100%","scope":["L0 · 1 局","L0 · 1 episode"]},"text":{"status":"measured","value":0,"display":"0/1 · 0%","scope":["L0 · 1 局","L0 · 1 episode"]},"full":{"status":"measured","value":100,"display":"1/1 · 100%","scope":["L0 · 1 局","L0 · 1 episode"]}},"detail":["T1 4 次交互；README 报告 T2-Full 29.5k token、436.6 秒。","T1 used four interactions; README reports 29.5k tokens and 436.6 seconds for T2-Full."]},{"name":["general_pickup","general_pickup"],"data":{"t0":{"status":"measured","value":100,"display":"1/1 · 100%","scope":["L0 · 1 局","L0 · 1 episode"]},"t1":{"status":"measured","value":100,"display":"1/1 · 100%","scope":["L0 · 1 局","L0 · 1 episode"]},"text":{"status":"measured","value":100,"display":"1/1 · 100%","scope":["L0 · 1 局","L0 · 1 episode"]},"full":{"status":"measured","value":100,"display":"1/1 · 100%","scope":["L0 · 1 局","L0 · 1 episode"]}},"detail":["此任务四臂均通过；T1 该局使用 0 次交互。","All four arms passed this task; its T1 episode used zero interactions."]}],"foot":["Qwen 27B / FlashRobo-27B-NVFP4 · ARX X5 · 128k 预算 · L0 五套胜局，20/20 臂经 README 报告审计通过。来源：cbe33cf README「RoboDojo」五套四臂表。全 33 类只报告 T0 1/33、T1 5/33，不能推作 T2 5/33。","Qwen 27B / FlashRobo-27B-NVFP4 · ARX X5 · 128k budget · five L0 winning cases; README reports 20/20 arms audited. Source: cbe33cf README RoboDojo five-case table. The 33-task sweep reports only T0 1/33 and T1 5/33, not a 33-task T2 rate."]},"behavior":{"scale":1,"metric":["原生 BDDL Q · 0–1 · 六套指定任务布局","Native BDDL Q · 0–1 · six selected task-layout cases"],"lead":["六套指定案例的 T0 均值为 Q=0.000、T1 为 Q=0.128（3/6 正分）。T2 逐任务值见下方；README 未公布新版 T2 总均值。","Across six selected cases, T0 mean Q=0.000 and T1 mean Q=0.128 (3/6 positive). T2 task scores appear below; README publishes no new overall T2 means."],"overall":{"t0":{"status":"measured","value":0,"display":"Q 0.000","scope":["6 套均值","mean over 6 cases"]},"t1":{"status":"measured","value":0.128,"display":"Q 0.128","scope":["6 套均值 · 3/6 正分","mean over 6 cases · 3/6 positive"]},"text":{"status":"unpublished"},"full":{"status":"unpublished"}},"rows":[{"name":["putting_shoes_on_rack · L7","putting_shoes_on_rack · L7"],"data":{"t0":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"t1":{"status":"measured","value":0.1,"display":"Q 0.100","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"text":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"full":{"status":"measured","value":0.1,"display":"Q 0.100","scope":["public_test · 15,000 步","public_test · 15,000 steps"]}},"detail":["T2-Full 严格零交互保留 T1 的 Q=0.100；纯文本为实测 0.000。","Zero-input T2-Full retains T1 Q=0.100; Text-Only measured 0.000."]},{"name":["picking_up_trash · L5","picking_up_trash · L5"],"data":{"t0":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"t1":{"status":"measured","value":0.333,"display":"Q 0.333","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"text":{"status":"measured","value":0.333,"display":"Q 0.333","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"full":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]}},"detail":["T1 与纯文本均为 Q=0.333；T2-Full 为实测 0.000，未复现该正分。","T1 and Text-Only each score Q=0.333; T2-Full measured 0.000 and did not retain that score."]},{"name":["picking_up_trash · L12","picking_up_trash · L12"],"data":{"t0":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"t1":{"status":"measured","value":0.333,"display":"Q 0.333","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"text":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"full":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]}},"detail":["T1 在 L12 达 Q=0.333；两种 T2 均为实测 0.000。","T1 reaches Q=0.333 on L12; both T2 arms measured 0.000."]},{"name":["boxing_books_up_for_storage · L9","boxing_books_up_for_storage · L9"],"data":{"t0":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"t1":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"text":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"full":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]}},"detail":["多室闭门导航边界；四臂均实测 Q=0.000。","Multi-room closed-door navigation remains a boundary; all four arms measured Q=0.000."]},{"name":["clean_up_your_desk · L8","clean_up_your_desk · L8"],"data":{"t0":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"t1":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"text":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"full":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]}},"detail":["细小桌面杂物边界；四臂均实测 Q=0.000。","Small tabletop clutter remains a boundary; all four arms measured Q=0.000."]},{"name":["organizing_art_supplies · L7","organizing_art_supplies · L7"],"data":{"t0":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"t1":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"text":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"full":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]}},"detail":["细长画具抓取边界；四臂均实测 Q=0.000。","Grasping thin art supplies remains a boundary; all four arms measured Q=0.000."]}],"foot":["Qwen 27B / FlashRobo-27B-NVFP4 · R1 Pro · public_test · 每套 15,000 步／131k 预算 · 五大类六套指定任务，不代表 BEHAVIOR-1K 全基准。来源：cbe33cf README「BEHAVIOR-1K」六行表；24 局四臂配对另有 6 局 Repeat-2 审计，均值仅按 README 已公布的 T0/T1 展示。","Qwen 27B / FlashRobo-27B-NVFP4 · R1 Pro · public_test · 15,000 steps / 131k budget per case · six selected cases in five categories, not the full BEHAVIOR-1K benchmark. Source: cbe33cf README six-row table; 24 paired arm runs plus six Repeat-2 audit runs. Only README-published T0/T1 means are shown."]}};
  const zh=()=>document.documentElement.lang!=='en';
  const t=pair=>pair[zh()?0:1];
  const statusText={unpublished:['README 未公布总均值','README publishes no overall mean']};
  function figure(title,subtitle,data,max,top,mid){
    const columns=arms.map(arm=>{
      const item=data[arm.key];
      if(!item||item.status!=='measured')return '<div class="eval-column is-missing" style="--eval-color:'+arm.color+'"><div class="eval-bar-space"><span class="eval-missing">'+(zh()?'该范围未公布':'Not reported for this scope')+'</span></div><b>'+arm.label+'</b></div>';
      const height=Math.max(0,Math.min(100,item.value/max*100));
      const value=item.display+(item.n?' · '+item.n:'');
      return '<div class="eval-column" style="--eval-color:'+arm.color+';--eval-height:'+height.toFixed(2)+'%"><div class="eval-bar-space"><strong class="eval-value">'+value+'</strong><span class="eval-bar" aria-hidden="true"></span></div><b>'+arm.label+'</b></div>';
    }).join('');
    return '<figure class="eval-figure"><figcaption><strong>'+t(title)+'</strong><span>'+t(subtitle)+'</span></figcaption><div class="eval-plot"><div class="eval-axis"><span>'+top+'</span><span>'+mid+'</span><span>0</span></div><div class="eval-columns">'+columns+'</div></div></figure>';
  }
  const dojoNames={stack_blocks_by_language:['按语言指令堆积木','Stack blocks by language instruction'],stack_bowls:['叠碗','Stack bowls'],stack_blocks:['堆积木','Stack blocks'],solve_equation:['解方程','Solve an equation'],general_pickup:['通用抓取','General pickup']};
  function taskTable(chart,key){
    return '<div class="eval-table-wrap"><table class="eval-task-table"><caption>'+(zh()?'逐任务实测结果 · 横向查看四臂':'Measured task results · scroll to view all four arms')+'</caption><thead><tr><th scope="col">'+(zh()?'任务／布局':'Task / layout')+'</th>'+arms.map(arm=>'<th scope="col" style="--eval-color:'+arm.color+'">'+arm.label+'</th>').join('')+'</tr></thead><tbody>'+chart.rows.map(row=>{const id=row.name[0].split(' ·')[0];const name=key==='robodojo'?t(dojoNames[id]):t(row.name);const note=key==='robodojo'?id+' · '+t(row.detail):t(row.detail);return '<tr><th scope="row"><b>'+name+'</b><small>'+note+'</small></th>'+arms.map(arm=>'<td>'+row.data[arm.key].display+'</td>').join('')+'</tr>';}).join('')+'</tbody></table></div>';
  }
  function render(container){
    const key=container.dataset.benchmark;
    const chart=charts[key];
    if(!chart)return;
    let figures;
    if(key==='robodojo'){
      figures=figure(['T1 成功的 5 类任务 · 四臂配对','Five tasks passed by T1 · paired four arms'],['同一组 5 类任务；成功率从 0% 起算','Same five tasks; success-rate axis starts at 0%'],chart.overall,100,'100%','50%');
    }else{
      const overall={...chart.overall,t0:{...chart.overall.t0,n:'n=6'},t1:{...chart.overall.t1,n:'n=6'}};
      figures=figure(['六套指定任务 · 已公布均值','Six selected cases · published means'],['原生 BDDL Q；T2 总均值未由 README 公布','Native BDDL Q; README does not publish T2 means'],overall,.2,'Q 0.20','Q 0.10');
    }
    const lead=key==='robodojo'?t(['这 5 类任务均在 T1 成功；T2-Full 严格零新增交互完成 5/5，纯文本完成 1/5。','All five task types passed in T1. With zero new interactions, T2-Full passed 5/5 and Text-Only passed 1/5.']):t(chart.lead);
    const coverage=key==='robodojo'?'<aside class="dojo-coverage"><h4>'+(zh()?'全 33 类任务覆盖结果':'Coverage across all 33 task types')+'</h4><ul><li><b>T0 Baseline</b><span>1/33 '+(zh()?'（3.0%）':'(3.0%)')+'</span></li><li><b>T1 Guided</b><span>5/33 '+(zh()?'（15.2%）· 每局最多 5 次交互':'(15.2%) · at most 5 interactions per trial')+'</span></li><li><b>T2 Text-Only / T2-Full</b><span>'+(zh()?'该范围未报告全量结果':'No full-cohort result reported for this scope')+'</span></li></ul></aside>':'';
    const foot=key==='robodojo'?t(['来源：cbe33cf README「RoboDojo」五套四臂配对表及全 33 类覆盖摘要。模型 FlashRobo-27B-NVFP4，平台 ARX X5，预算 128k；五套均为 L0，20/20 臂经 README 报告审计通过。','Source: cbe33cf README RoboDojo five-case paired table and 33-task coverage summary. FlashRobo-27B-NVFP4 on ARX X5, 128k budget; five L0 cases, with 20/20 arms reported audited.']):t(chart.foot);
    container.innerHTML='<p class="eval-conclusion">'+lead+'</p><div class="eval-figures">'+figures+'</div>'+taskTable(chart,key)+coverage+'<p class="eval-source-note">'+foot+'</p>';
  }
  const containers=[...document.querySelectorAll('.qwen-comparison')];
  containers.forEach(render);
  new MutationObserver(records=>{
    if(records.some(record=>record.attributeName==='lang'))containers.forEach(render);
  }).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
});


document.addEventListener('DOMContentLoaded',()=>{
  const tablist=document.querySelector('.benchmark-tabs');
  if(!tablist)return;
  const tabs=[...tablist.querySelectorAll('[role="tab"]')];
  const panels=tabs.map(tab=>document.getElementById(tab.getAttribute('aria-controls')));
  const previews=[...document.querySelectorAll('[data-benchmark-preview]')];
  const ids=panels.map(panel=>panel.id);
  function activate(id,{focus=false,updateHash=false,scroll=false}={}){
    const index=ids.indexOf(id);
    if(index<0)return;
    tabs.forEach((tab,i)=>{
      const selected=i===index;
      tab.setAttribute('aria-selected',String(selected));
      tab.tabIndex=selected?0:-1;
      panels[i].hidden=!selected;
    });
    previews.forEach(preview=>{preview.hidden=preview.dataset.benchmarkPreview!==id;});
    if(updateHash){const url=new URL(location.href);url.hash=id;history.replaceState(null,'',url.href);}
    if(focus)tabs[index].focus();
    if(scroll)requestAnimationFrame(()=>panels[index].scrollIntoView({block:'start',behavior:'instant'}));
  }
  tabs.forEach((tab,index)=>{
    tab.addEventListener('click',()=>activate(ids[index],{updateHash:true}));
    tab.addEventListener('keydown',event=>{
      let next;
      if(event.key==='ArrowRight')next=(index+1)%tabs.length;
      else if(event.key==='ArrowLeft')next=(index-1+tabs.length)%tabs.length;
      else if(event.key==='Home')next=0;
      else if(event.key==='End')next=tabs.length-1;
      else return;
      event.preventDefault();
      activate(ids[next],{focus:true,updateHash:true});
    });
  });
  function syncHash(){
    const id=decodeURIComponent(location.hash.slice(1));
    if(ids.includes(id))activate(id,{scroll:true});
  }
  window.addEventListener('hashchange',syncHash);
  if(ids.includes(decodeURIComponent(location.hash.slice(1))))syncHash();
  else activate(ids[0]);
});
// Keep benchmark pages the same height after content and language changes.
document.addEventListener('DOMContentLoaded',()=>{
  const container=document.querySelector('.flashrobo-benchmarks');
  if(!container)return;
  const panels=[...container.querySelectorAll(':scope > [role="tabpanel"]')];
  if(panels.length<2)return;
  let frame=0;
  function measure(){
    frame=0;
    container.style.removeProperty('--benchmark-panel-height');
    container.style.removeProperty('--benchmark-figure-height');
    panels.forEach(panel=>panel.style.removeProperty('--benchmark-chart-shift'));
    const hidden=panels.map(panel=>panel.hidden);
    container.style.visibility='hidden';
    panels.forEach(panel=>panel.hidden=false);
    const sizes=panels.map(p=>{
      const figure=p.querySelector('.eval-figure');
      return figure ? {top:figure.getBoundingClientRect().top-p.getBoundingClientRect().top,height:figure.getBoundingClientRect().height} : {top:0,height:0};
    });
    const top=Math.max(...sizes.map(size=>size.top));
    const figureHeight=Math.max(...sizes.map(size=>size.height));
    container.style.setProperty('--benchmark-figure-height',Math.ceil(figureHeight)+'px');
    panels.forEach((panel,index)=>panel.style.setProperty('--benchmark-chart-shift',Math.max(0,Math.ceil(top-sizes[index].top))+'px'));
    const tallest=Math.max(...panels.map(panel=>panel.getBoundingClientRect().height));
    panels.forEach((panel,index)=>panel.hidden=hidden[index]);
    container.style.removeProperty('visibility');
    if(tallest)container.style.setProperty('--benchmark-panel-height',Math.ceil(tallest+2)+'px');
  }
  function schedule(){if(frame)cancelAnimationFrame(frame);frame=requestAnimationFrame(measure);}
  schedule();
  window.addEventListener('resize',schedule,{passive:true});
  new MutationObserver(schedule).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  if(document.fonts)document.fonts.ready.then(schedule);
});
