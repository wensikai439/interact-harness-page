'use strict';
window.createPiModules = function ({ $, tr, onLanguage }) {
  function bind(root,render) {
    const buttons=[...document.querySelectorAll(root+' button')];
    let index=0;
    buttons.forEach((b,i)=>b.onclick=()=>{
      buttons.forEach(x=>x.setAttribute('aria-pressed',x===b));
      render(index=i,true);
    });
    render(index,false);
    onLanguage(()=>render(index,false));
  }
  const films=[
    ['Qwen 27B × RoboDojo','./qwen%20harness/demo/Qwen-Stack.mp4','./qwen%20harness/docs/stack.jpg','操作者框出黄块并说明顺序，双臂随后用 17 步完成堆叠并复位。','The operator marks the yellow block and specifies the order. The arms stack the blocks and reset in 17 actions.'],
    ['Qwen 27B × R1 Pro','./qwen%20harness/demo/R1-Memory.mp4','./qwen%20harness/docs/r1-books.jpg','BEHAVIOR-1K 图书装箱（route-310 第 2 轮）：继承首轮站位与控制偏置后，零人工输入、零提问自主完成两件入箱，原生 Q = 2/6（0.333）。','BEHAVIOR-1K book boxing (route-310 trial 2): reusing prior pose and offset memory with zero human input or questions to place two books (native Q = 2/6, 0.333).'],
    ['Qwen 27B × R1 Pro','./qwen%20harness/demo/R1-Retry.mp4','./qwen%20harness/docs/r1-books.jpg','BEHAVIOR-1K 图书装箱（carry-310 教学轮，Q = 3/6）：第 137 帧抓空记下避坑偏置后，机械臂无需人工介入自动换点抓稳并入箱（腕图随动 99.85%）。','BEHAVIOR-1K book boxing (carry-310 guided, Q = 3/6): after a failed grasp writes an avoidance offset at frame 137, the wrist controller automatically adjusts and holds the book without human input.'],
    ['Ora 9B × ABC','./omni%20harness/demo/Ora.mp4','./omni%20harness/demo/Ora.jpg','指令没有说用哪个碗。Ora 询问后把红果放到左碗，并记住了这个选择。','The instruction leaves the bowl unspecified. Ora asks, puts the fruit in the left bowl and saves that choice.'],
    ['Ora 9B × ABC','./omni%20harness/demo/Point.mp4','./omni%20harness/demo/Ora.jpg','夹爪还没松开，操作者点了粉碗。原速录像中，这次改向用时 864 ms。','Before the gripper opens above the purple bowl, the operator selects the pink bowl. This redirect took 864 ms at 1× speed.'],
    ['Ora 9B × ABC','./omni%20harness/demo/Demo4.jpg'?'./omni%20harness/demo/Demo4.mp4':'','./omni%20harness/demo/Demo4.jpg','抽屉已经关上。操作者确认之前保存的局部图像后，机械臂直接回到土豆所在的抽屉。','The drawer is closed again. After the operator confirms the saved view, the arm returns to the drawer containing the potato.']
  ];
  bind('#films',(i,reload)=>{
    const [title,src,poster,z,e]=films[i], v=$('#pi-video');
    if(reload) {
      v.pause();
      v.poster=poster;
      v.src=src;
      v.play().catch(()=>{});
    }
    $('#film-name').textContent=title;
    v.setAttribute('aria-label',title);
    $('#film-note').textContent=tr(z,e);
  });

  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const tip=$('#fig-tip');
  let chartRaf=0, embMode='compare';

  function showChartTip(e, txt){
    if(!tip)return;
    tip.hidden=!txt;
    if(!txt)return;
    tip.textContent=txt;
    const x=e.clientX,y=e.clientY;
    tip.style.left=Math.max(8,Math.min(x+12,innerWidth-tip.offsetWidth-10))+'px';
    tip.style.top=(y>tip.offsetHeight+18?y-tip.offsetHeight-10:y+14)+'px';
  }

  function charts() {
    const {gains,regressions,rate,baseRate,noInput,count,tasks}=window.abcResults;
    const abc=['抽屉','计数','装盘','分类','抓取'].map((z,i)=>{
      return [tr(z,['Drawer','Count','Rack','Sort','Clutter'][i]),tasks[i].baseRate,tasks[i].rate];
    });
    const dojo=[
      [tr('拾取 Clean','Pickup'),33.3,100],
      [tr('排列 Clean','Align'),33.3,66.7],
      [tr('失准 Dirty','Dirty'),0,50]
    ];
    const r1=[
      [tr('捡垃圾 L5','Trash L5'),0,33.3],
      [tr('摆鞋子 L7','Shoes L7'),10,30],
      [tr('三任务均值','3-Task Q'),3.3,21.1]
    ];
    return [
      [
        tr('交互后，成功率变了多少？','How much did success change?'),
        tr('ABC 增至 82%（0 退步）；RoboDojo 经 ≤3 次交互从 20% 提至 80%，次轮严格 0 交互仍保持 75%（核心 6 局 83.3%）。','ABC rose to 82% (0 regressions); RoboDojo jumped from 20% to 80% guided and stayed at 75% zero-input (83.3% on core 6).'),
        tr('整局成功率（T0 基线 → Harness）','Episode success (Baseline → Harness)'),
        [['ABC',baseRate,rate],[tr('RoboDojo T1','Dojo T1'),20,80],[tr('Dojo T2 0交互','Dojo T2 0-int'),20,75]]
      ],
      [
        tr('可执行记忆比纯文本强多少？','Executable vs text-only memory?'),
        tr('同套 Harness、同读 T1 库、同锁 0 交互：纯文本提示仅 25%（1/4），编译为视觉锚点与控制偏置的 T2 Full 达 75%（6/8），净胜 +50 个百分点。','Same Harness, same T1 DB, 0 input: text-only reached 25% (1/4) while executable visual+kinetic memory hit 75% (6/8, +50 pp).'),
        tr('RoboDojo · 同库 0 交互消融','RoboDojo · 0-input ablation'),
        [[tr('T0 裸基线','T0 Bare'),null,20,'2/10'],[tr('T2 纯文本','T2 Text'),null,25,'1/4'],[tr('T2 0交互全开','T2 Full'),null,75,'6/8'],[tr('T1 交互','T1 Guided'),null,80,'8/10']]
      ],
      [
        tr('有多少局需要干预？','How often did the operator intervene?'),
        tr('ABC 有 '+noInput+' 局零输入；RoboDojo 次轮 0 交互成功率 75%；独立中文提问评测准确率 19/20、精确率 9/9。',noInput+' ABC episodes needed zero input; RoboDojo T2 hit 75% at zero input; CN probing scored 19/20 accuracy and 9/9 precision.'),
        tr('无干预比例与提问判断','Autonomy and question selection'),
        [[tr('ABC 零输入','ABC 0-int'),null,100*noInput/count,noInput+'/'+count],[tr('Dojo 零输入','Dojo T2'),null,75,'6/8'],[tr('提问准确','Accuracy'),null,95,'19/20'],[tr('提问精确','Precision'),null,100,'9/9']]
      ],
      [
        tr('移动操作完成了多少子目标？','How far did the mobile robot get?'),
        tr('BEHAVIOR-1K 15k 步三核心任务 0 交互均值由 Q = 0.033 升至 0.211（+6.3× 基线、较纯文本 0.144 再增 +46%），捡垃圾仅耗 84.9k 词元（省 3.1×）。','On 15k-step BEHAVIOR-1K (3 tasks), zero-input mean Q rose 0.033 → 0.211 (6.3× baseline, +46% vs text-only 0.144), cutting trash tokens 3.1×.'),
        tr('BEHAVIOR-1K · 15k 步 0 交互 Q-score','BEHAVIOR-1K · 15k zero-input Q'),
        [[tr('T0 基线','T0 Base'),null,3.3,'0.033'],[tr('T2 纯文本','T2 Text'),null,14.4,'0.144'],[tr('T2 全开','T2 Full'),null,21.1,'0.211 (6.3×)']]
      ],
      ['ABC · YAM',abc,'#a5bc8d'],[tr('RoboDojo · T2 0交互','RoboDojo · T2 0-int'),dojo,'#F2CB46'],['BEHAVIOR-1K · 15k Q',r1,'#e39582']
    ];
  }

  const list=$('#pi1-q-list');
  let question=0;
  const fmt=v=>Number(v.toFixed(1))+'%';
  const plots=new WeakMap();
  const animHandles=new WeakMap();

  function animateSvgNumbers(el){
    if(reduced.matches)return;
    const prev=animHandles.get(el);
    if(prev)cancelAnimationFrame(prev);
    const nums=[...el.querySelectorAll('text[data-val]')].map(node=>({
      node, target:parseFloat(node.dataset.val), delay:parseFloat(node.dataset.delay||'0')
    }));
    if(!nums.length)return;
    const t0=performance.now();
    function step(now){
      let alive=false;
      for(const {node,target,delay} of nums){
        const u=Math.min(1,Math.max(0,(now-t0-delay)/680));
        if(u<1)alive=true;
        const eased=1-(1-u)**3;
        node.textContent=fmt(target*eased);
      }
      if(alive)animHandles.set(el,requestAnimationFrame(step));
    }
    animHandles.set(el,requestAnimationFrame(step));
  }

  function replaySvg(el){
    el.classList.remove('plotted');
    void el.getBoundingClientRect();
    el.classList.add('plotted');
    animateSvgNumbers(el);
  }

  function plot(el,sets,focus,forceReplay=false) {
    const stack=!focus && el.clientWidth<660;
    const w=focus?480:stack?460:940, h=focus?262:270;
    const y=v=>h-40-(h-91)*v/100;
    let svg='',start=50,labels=[];
    const text=(x,y,s,size=13,color='currentColor',extra='')=>'<text x="'+x+'" y="'+y+'" fill="'+color+'" font-size="'+size+'" text-anchor="middle"'+extra+'>'+s+'</text>';
    const rect=(x,y,w,h,fill,stroke='none')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="2.5" fill="'+fill+'" stroke="'+stroke+'"/>';
    const count=sets.reduce((n,s)=>n+s[1].length,0);
    const baseOnly=!focus && embMode==='base';

    sets.forEach(([title,bars,fill],group)=>{
      if(stack)start=50;
      const step=(w-64)/(stack?bars.length:count);
      svg+='<g transform="translate(0 '+(stack?h*group:0)+')">';
      if(!focus)svg+=text(start+step*bars.length/2,19,title,15);
      if(!group||stack)for(const v of [0,25,50,75,100]){
        svg+=text(23,y(v)+4,v+'%',12)+'<path stroke="currentColor" opacity=".19" stroke-dasharray="3 4" d="M50 '+y(v)+' H'+(w-14)+'"/>';
      }
      bars.forEach(([name,base,value,tag])=>{
        const cx=start+step/2,dx=focus?26:18,bw=focus?37:25;
        const x1=cx-dx,x2=base===null?cx:cx+dx;
        const shownVal=baseOnly?0:value;
        const tipMsg=name+(base===null?': '+fmt(value):': '+tr('基线 ','Base ')+fmt(base)+' → +Harness '+fmt(value)+(value>base?' (+'+parseFloat((value-base).toFixed(1))+' pp)':''));
        function bar(x,v,paint,shadow,isHar) {
          const top=y(v),height=y(0)-top;
          const delay=Math.round(start/w*340+(shadow?95:0));
          svg+='<g class="bar-group'+(isHar&&baseOnly?' dimmed':'')+'" tabindex="0" data-tip="'+tipMsg.replace(/"/g,'&quot;')+'" aria-label="'+tipMsg.replace(/"/g,'&quot;')+'" style="--delay:'+delay+'ms"><g class="column">';
          if(shadow&&v)svg+=rect(x-bw/2+3,top+3,bw,height,'#24231f');
          if(v)svg+=rect(x-bw/2,top,bw,height,paint,'#24231f');
          svg+='</g>'+text(x,top-6,fmt(v),focus?13:11,'currentColor',' data-val="'+v+'" data-delay="'+delay+'"')+'</g>';
        }
        if(base!==null)bar(x1,base,'#c7cbd1',false,false);
        bar(x2,shownVal,fill,true,true);
        labels.push(tipMsg);
        if(focus && (tag||value>base)) {
          const level=y(value)-25;
          svg+='<g class="delta">';
          if(!tag)svg+='<path d="M'+x1+' '+(y(base)-20)+' V'+level+' H'+x2+' m-5 -4 l5 4 -5 4" stroke="currentColor" stroke-dasharray="3 2" fill="none"/>';
          svg+=rect(cx-52,level-20,104,18,'#262621')+text(cx,level-7,tag||'+'+parseFloat((value-base).toFixed(1))+tr(' 个百分点',' pp'),11,'#F2CB46')+'</g>';
        }
        svg+=text(cx,h-12,name,focus?14:13);
        start+=step;
      });
      svg+='</g>';
    });
    el.setAttribute('viewBox','0 0 '+w+' '+(h*(stack?sets.length:1)));
    el.setAttribute('aria-label',labels.join(', '));
    const changed=plots.get(el)!==svg;
    if(changed || forceReplay){
      plots.set(el,svg);
      el.innerHTML=svg;
      el.querySelectorAll('.bar-group').forEach(g=>{
        g.addEventListener('pointermove',e=>showChartTip(e,g.dataset.tip));
        g.addEventListener('pointerleave',()=>showChartTip(null,''));
      });
      if(el.classList.contains('plotted') || forceReplay)replaySvg(el);
    }
  }

  function render(forceReplay=false) {
    const data=charts();
    data.slice(0,4).forEach(([q,note],i)=>{
      const btn=list.children[i]||list.appendChild(document.createElement('button'));
      btn.innerHTML='<strong>'+q+'</strong>'+note;
      btn.setAttribute('aria-pressed',i===question);
      btn.onclick=()=>{question=i;render(true);};
    });
    const [,,title,bars]=data[question];
    $('#pi1-ablation-title').textContent=title;
    plot($('#pi1-ablation-svg'),[[title,bars,'#F2CB46']],true,forceReplay);
    plot($('#pi1-emb-svg'),data.slice(4),false,forceReplay);
  }

  const embControls=$('#emb-controls');
  if(embControls){
    embControls.querySelectorAll('button[data-mode]').forEach(btn=>{
      btn.onclick=()=>{
        embMode=btn.dataset.mode;
        embControls.querySelectorAll('button[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
        plot($('#pi1-emb-svg'),charts().slice(4),false,true);
      };
    });
    const replayBtn=$('#emb-replay');
    if(replayBtn)replayBtn.onclick=()=>{
      embMode='compare';
      embControls.querySelectorAll('button[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode==='compare')));
      plot($('#pi1-emb-svg'),charts().slice(4),false,true);
    };
  }

  const chartObserver=new IntersectionObserver(entries=>{
    for(const e of entries)if(e.isIntersecting){
      replaySvg(e.target);
      chartObserver.unobserve(e.target);
    }
  },{threshold:0.2});
  for(const id of ['#pi1-emb-svg','#pi1-ablation-svg'])chartObserver.observe($(id));
  new ResizeObserver(()=>{cancelAnimationFrame(chartRaf);chartRaf=requestAnimationFrame(()=>render(false))}).observe($('#pi1-emb-svg').parentNode);
  render(false);onLanguage(()=>render(false));
};
