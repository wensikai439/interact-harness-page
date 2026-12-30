'use strict';
document.addEventListener('DOMContentLoaded',()=>{
  const arms=[
    {key:'t0',label:'T0 Baseline',color:'#687b83'},
    {key:'t1',label:'T1 Guided',color:'#b38336'},
    {key:'text',label:'T2 Text-Only',color:'#8b6a94'},
    {key:'full',label:'T2-Full',color:'#327e70'}
  ];
  const charts={"robodojo":{"scale":100,"metric":["整局成功率 · 0–100% · 5 套胜局四臂配对","Episode success · 0–100% · five paired winning cases"],"lead":["T1 成功的 5 类任务，四臂各 5 局；T1 与 T2-Full 均完成 5/5。","Five task types passed by T1, with five episodes per arm; T1 and T2-Full each pass 5/5."],"overall":{"t0":{"status":"measured","value":20,"display":"20% · 1/5","scope":["n=5 · 胜局子集","n=5 · winning subset"]},"t1":{"status":"measured","value":100,"display":"100% · 5/5","scope":["n=5 · ≤5 次交互","n=5 · ≤5 interactions"]},"text":{"status":"measured","value":20,"display":"20% · 1/5","scope":["n=5 · 0 新增交互","n=5 · zero new interactions"]},"full":{"status":"measured","value":100,"display":"100% · 5/5","scope":["n=5 · 0 新增交互","n=5 · zero new interactions"]}},"rows":[{"name":["stack_blocks_by_language","stack_blocks_by_language"],"data":{"t0":{"status":"measured","value":0,"display":"0/1 · 0%","scope":["L0 · 1 局","L0 · 1 episode"]},"t1":{"status":"measured","value":100,"display":"1/1 · 100%","scope":["L0 · 1 局","L0 · 1 episode"]},"text":{"status":"measured","value":0,"display":"0/1 · 0%","scope":["L0 · 1 局","L0 · 1 episode"]},"full":{"status":"measured","value":100,"display":"1/1 · 100%","scope":["L0 · 1 局","L0 · 1 episode"]}},"detail":["T1 4 次交互；README 报告 T2-Full 7.7k token、160.3 秒。","T1 used four interactions; README reports 7.7k tokens and 160.3 seconds for T2-Full."]},{"name":["stack_bowls","stack_bowls"],"data":{"t0":{"status":"measured","value":0,"display":"0/1 · 0%","scope":["L0 · 1 局","L0 · 1 episode"]},"t1":{"status":"measured","value":100,"display":"1/1 · 100%","scope":["L0 · 1 局","L0 · 1 episode"]},"text":{"status":"measured","value":0,"display":"0/1 · 0%","scope":["L0 · 1 局","L0 · 1 episode"]},"full":{"status":"measured","value":100,"display":"1/1 · 100%","scope":["L0 · 1 局","L0 · 1 episode"]}},"detail":["T1 5 次交互；README 报告 T2-Full 8.0k token、165.3 秒。","T1 used five interactions; README reports 8.0k tokens and 165.3 seconds for T2-Full."]},{"name":["stack_blocks","stack_blocks"],"data":{"t0":{"status":"measured","value":0,"display":"0/1 · 0%","scope":["L0 · 1 局","L0 · 1 episode"]},"t1":{"status":"measured","value":100,"display":"1/1 · 100%","scope":["L0 · 1 局","L0 · 1 episode"]},"text":{"status":"measured","value":0,"display":"0/1 · 0%","scope":["L0 · 1 局","L0 · 1 episode"]},"full":{"status":"measured","value":100,"display":"1/1 · 100%","scope":["L0 · 1 局","L0 · 1 episode"]}},"detail":["T1 5 次交互；README 报告 T2-Full 9.4k token、163.3 秒。","T1 used five interactions; README reports 9.4k tokens and 163.3 seconds for T2-Full."]},{"name":["solve_equation · 8÷2=4","solve_equation · 8÷2=4"],"data":{"t0":{"status":"measured","value":0,"display":"0/1 · 0%","scope":["L0 · 1 局","L0 · 1 episode"]},"t1":{"status":"measured","value":100,"display":"1/1 · 100%","scope":["L0 · 1 局","L0 · 1 episode"]},"text":{"status":"measured","value":0,"display":"0/1 · 0%","scope":["L0 · 1 局","L0 · 1 episode"]},"full":{"status":"measured","value":100,"display":"1/1 · 100%","scope":["L0 · 1 局","L0 · 1 episode"]}},"detail":["T1 4 次交互；README 报告 T2-Full 29.5k token、436.6 秒。","T1 used four interactions; README reports 29.5k tokens and 436.6 seconds for T2-Full."]},{"name":["general_pickup","general_pickup"],"data":{"t0":{"status":"measured","value":100,"display":"1/1 · 100%","scope":["L0 · 1 局","L0 · 1 episode"]},"t1":{"status":"measured","value":100,"display":"1/1 · 100%","scope":["L0 · 1 局","L0 · 1 episode"]},"text":{"status":"measured","value":100,"display":"1/1 · 100%","scope":["L0 · 1 局","L0 · 1 episode"]},"full":{"status":"measured","value":100,"display":"1/1 · 100%","scope":["L0 · 1 局","L0 · 1 episode"]}},"detail":["此任务四臂均通过；T1 该局使用 0 次交互。","All four arms passed this task; its T1 episode used zero interactions."]}],"foot":["来源：cbe33cf README「RoboDojo」五套完整四臂配对表。","Source: cbe33cf README RoboDojo five-case four-arm table."]},"behavior":{"scale":1,"metric":["原生 BDDL Q · 0–1 · 六套指定任务布局","Native BDDL Q · 0–1 · six selected task-layout cases"],"lead":["六套指定案例的 T0 均值为 Q=0.000、T1 为 Q=0.128（3/6 正分）。T2 逐任务值见下方；README 未公布新版 T2 总均值。","Across six selected cases, T0 mean Q=0.000 and T1 mean Q=0.128 (3/6 positive). T2 task scores appear below; README publishes no new overall T2 means."],"overall":{"t0":{"status":"measured","value":0,"display":"Q 0.000","scope":["6 套均值","mean over 6 cases"]},"t1":{"status":"measured","value":0.128,"display":"Q 0.128","scope":["6 套均值 · 3/6 正分","mean over 6 cases · 3/6 positive"]},"text":{"status":"unpublished"},"full":{"status":"unpublished"}},"rows":[{"name":["putting_shoes_on_rack · L7","putting_shoes_on_rack · L7"],"data":{"t0":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"t1":{"status":"measured","value":0.1,"display":"Q 0.100","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"text":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"full":{"status":"measured","value":0.1,"display":"Q 0.100","scope":["public_test · 15,000 步","public_test · 15,000 steps"]}},"detail":["T2-Full 严格零交互保留 T1 的 Q=0.100；纯文本为实测 0.000。","Zero-input T2-Full retains T1 Q=0.100; Text-Only measured 0.000."]},{"name":["picking_up_trash · L5","picking_up_trash · L5"],"data":{"t0":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"t1":{"status":"measured","value":0.333,"display":"Q 0.333","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"text":{"status":"measured","value":0.333,"display":"Q 0.333","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"full":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]}},"detail":["T1 与纯文本均为 Q=0.333；T2-Full 为实测 0.000，未复现该正分。","T1 and Text-Only each score Q=0.333; T2-Full measured 0.000 and did not retain that score."]},{"name":["picking_up_trash · L12","picking_up_trash · L12"],"data":{"t0":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"t1":{"status":"measured","value":0.333,"display":"Q 0.333","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"text":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"full":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]}},"detail":["T1 在 L12 达 Q=0.333；两种 T2 均为实测 0.000。","T1 reaches Q=0.333 on L12; both T2 arms measured 0.000."]},{"name":["boxing_books_up_for_storage · L9","boxing_books_up_for_storage · L9"],"data":{"t0":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"t1":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"text":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"full":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]}},"detail":["多室闭门导航边界；四臂均实测 Q=0.000。","Multi-room closed-door navigation remains a boundary; all four arms measured Q=0.000."]},{"name":["clean_up_your_desk · L8","clean_up_your_desk · L8"],"data":{"t0":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"t1":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"text":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"full":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]}},"detail":["细小桌面杂物边界；四臂均实测 Q=0.000。","Small tabletop clutter remains a boundary; all four arms measured Q=0.000."]},{"name":["organizing_art_supplies · L7","organizing_art_supplies · L7"],"data":{"t0":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"t1":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"text":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]},"full":{"status":"measured","value":0,"display":"Q 0.000","scope":["public_test · 15,000 步","public_test · 15,000 steps"]}},"detail":["细长画具抓取边界；四臂均实测 Q=0.000。","Grasping thin art supplies remains a boundary; all four arms measured Q=0.000."]}],"foot":["Qwen 27B / FlashRobo-27B-NVFP4 · R1 Pro · public_test · 每套 15,000 步／131k 预算 · 五大类六套指定任务，不代表 BEHAVIOR-1K 全基准。来源：cbe33cf README「BEHAVIOR-1K」六行表；24 局四臂配对另有 6 局 Repeat-2 审计，均值仅按 README 已公布的 T0/T1 展示。","Qwen 27B / FlashRobo-27B-NVFP4 · R1 Pro · public_test · 15,000 steps / 131k budget per case · six selected cases in five categories, not the full BEHAVIOR-1K benchmark. Source: cbe33cf README six-row table; 24 paired arm runs plus six Repeat-2 audit runs. Only README-published T0/T1 means are shown."]}};
  const zh=()=>document.documentElement.lang!=='en';
  const t=pair=>pair[zh()?0:1];
  const dojoNames={stack_blocks_by_language:['按语言指令堆积木','Stack blocks by language instruction'],stack_bowls:['叠碗','Stack bowls'],stack_blocks:['堆积木','Stack blocks'],solve_equation:['解方程','Solve an equation'],general_pickup:['通用抓取','General pickup']};
  function taskTable(chart,key){
    const caption=key==='robodojo'?t(['RoboDojo · T1 成功的 5 类任务 · 四臂配对 · 整局成功率','RoboDojo · five task types passed by T1 · paired four arms · episode success']):t(['BEHAVIOR-1K · 六套指定任务 · 四臂配对 · 原生 BDDL Q','BEHAVIOR-1K · six selected cases · paired four arms · native BDDL Q']);
    return '<div class="eval-table-wrap"><table class="eval-task-table"><caption>'+caption+'</caption><thead><tr><th scope="col">'+(zh()?'任务／布局':'Task / layout')+'</th>'+arms.map(arm=>'<th scope="col" style="--eval-color:'+arm.color+'">'+arm.label+'</th>').join('')+'</tr></thead><tbody>'+chart.rows.map(row=>{const id=row.name[0].split(' ·')[0];const name=key==='robodojo'?t(dojoNames[id]):t(row.name);const note=key==='robodojo'?id+' · '+t(row.detail):t(row.detail);return '<tr><th scope="row"><b>'+name+'</b><small>'+note+'</small></th>'+arms.map(arm=>'<td>'+row.data[arm.key].display+'</td>').join('')+'</tr>';}).join('')+'</tbody></table></div>';
  }
  function render(container){
    const key=container.dataset.benchmark;
    const chart=charts[key];
    if(chart)container.innerHTML=taskTable(chart,key);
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
    const chosen=tabs[index].getBoundingClientRect();
    const rail=tablist.getBoundingClientRect();
    if(chosen.left<rail.left)tablist.scrollLeft-=rail.left-chosen.left+8;
    else if(chosen.right>rail.right)tablist.scrollLeft+=chosen.right-rail.right+8;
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
