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
  [
    "R1 Pro 移动操作视觉问答与靠近（真实网页 UI）",
    "R1 Pro mobile visual Q&A & approach (Real Web UI)",
    "./omni%20harness/demo/R1-Keys.mp4?v=20261230v5",
    "./qwen%20harness/docs/R1-Keys.jpg?v=20261230v5",
    "观看重点：Galaxea R1 Pro 轮式双臂真实 Interact Omni 网页控制台录屏——用户提问“杯子是什么颜色？”，系统基于头部实时画面应答“杯子是蓝色的”，再响应“靠近蓝杯子，不要抓”驱动移动底盘精准靠台。",
    "Watch for: Real Interact Omni web UI capture on wheeled Galaxea R1 Pro—user asks cup color, robot answers from live head view, then steers its swerve base to approach the blue cup without grasping."
  ],
  [
    "R1 Pro 咖啡台底盘平移与随时改口（真实网页 UI）",
    "R1 Pro wheeled base & mid-run interrupt (Real Web UI)",
    "./omni%20harness/demo/R1-Live.mp4?v=20261230v5",
    "./qwen%20harness/docs/R1-Live.jpg?v=20261230v5",
    "观看重点：Galaxea R1 Pro 轮式移动操作真实网页 UI 录屏——第三视角 / 头部 / 左腕 / 右腕四路自由切换，底盘向右平移对准咖啡台，支持打字即暂停与中途无损改口。",
    "Watch for: Live Interact Omni web UI on wheeled Galaxea R1 Pro—seamless 4-camera switching, lateral base translation along the coffee counter, and instant type-to-pause mid-run redirection."
  ],
  [
    "R1 Pro 底盘停稳与双臂接手多视角（真实网页 UI）",
    "R1 Pro base docking to bimanual handoff (Real Web UI)",
    "./qwen%20harness/demo/R1-Base-Handoff.mp4?v=20261230v5",
    "./qwen%20harness/docs/R1-Base-Handoff.jpg?v=20261230v5",
    "观看重点：Galaxea R1 Pro 独立 MuJoCo 移动操作多视角同步回放——轮式底盘沿台面停稳后，头部与右腕双视口精准协同完成蓝杯抓取，全程按真实控制记录重放。",
    "Watch for: Synchronized third-person, head, and right-wrist replay of Galaxea R1 Pro docking its wheeled base along the counter and smoothly handing off to bimanual cup grasping."
  ],
  [
    "BEHAVIOR-1K 客厅捡垃圾标点引导（真实 Interact Qwen UI）",
    "BEHAVIOR-1K R1 Pro guided trash disposal (Real Interact Qwen UI)",
    "./qwen%20harness/demo/R1-Trash-L5-T1.mp4?v=20261230v5",
    "./qwen%20harness/docs/R1-Trash-L5-T1.jpg?v=20261230v5",
    "观看重点：OmniGibson 15,000 步官方档 R1 Pro 真实 Interact Qwen 网页 UI 回放——点击地面蓝罐生成红色准星与裁切缩略图，驱动底盘巡检抓取并切至左腕特写复核，最终投放达 Q = 0.333（裸 T0 为 0.000）并打开记忆抽屉验收写入。",
    "Watch for: Official 15k-step BEHAVIOR-1K R1 Pro rollout in real Interact Qwen UI—live click marker on the floor soda can, mobile navigation, left-wrist grasp check, and memory drawer verification reaching Q = 0.333 (vs bare T0 0.000)."
  ],
  [
    "BEHAVIOR-1K 玄关鞋架 0 交互正迁移（真实 Interact Qwen UI）",
    "BEHAVIOR-1K R1 Pro 0-input shoe rack (Real Interact Qwen UI)",
    "./qwen%20harness/demo/R1-Shoes-L7-T2.mp4?v=20261230v5",
    "./qwen%20harness/docs/R1-Shoes-L7-T2.jpg?v=20261230v5",
    "观看重点：严格 0 交互（交互上限 0/0）只读加载冻结技能库——真实网页 UI 呈现“已复用经验”提示，Galaxea R1 Pro 自主穿过玄关走廊抓取球鞋并放上鞋架，完整保留 Q = 0.100（同库纯文本与裸 T0 均跌回 0.000）。",
    "Watch for: Strictly 0-input T2-Full in real Interact Qwen UI—reuses frozen Stage 1 skills to navigate the entryway and place the sneaker on the rack, retaining Q = 0.100 while T0 and Text-Only drop to 0.000."
  ],
  [
    "LIBERO-Pro 单次点选引导与 0 交互复现（真实 Interact Qwen UI）",
    "LIBERO-Pro single-pin guidance & 0-input reuse (Real Interact Qwen UI)",
    "./qwen%20harness/demo/Libero-SpatialLan-3Arm.mp4?v=20261230v5",
    "./qwen%20harness/docs/Libero-SpatialLan-3Arm.jpg?v=20261230v5",
    "观看重点：100% 过审 LIBERO-Pro 语言扰动实录（真实 Interact Qwen 网页 UI）——Stage 1 暂停点选黑碗右沿与条纹盘落点后打开“记忆”抽屉查看入库的动作与动力学记忆；Stage 2 切至“双路”视口严格 0 交互仅 12.1k / 247s（快 7.9×）通关。",
    "Watch for: 100% audited LIBERO-Pro rollout in real Interact Qwen UI—Stage 1 single paired pin + live memory drawer showing verified skills, followed by Stage 2 strictly 0-input dual-view replay in 12.1k / 247s (7.9× faster)."
  ],
  [
    "RoboDojo 双臂叠块在线交互与核对（真实网页 UI）",
    "RoboDojo live web UI interaction & verification (Real Web UI)",
    "./qwen%20harness/demo/Dojo-Stack-UI.mp4?v=20261230v5",
    "./qwen%20harness/docs/Dojo-Stack-UI.jpg?v=20261230v5",
    "观看重点：FlashRobo 27B +Harness 在 ARX X5 双臂桌面叠块中的真实浏览器交互录屏——鼠标实时切换头部/左腕视口、触发预约合爪核对与空抓检查，并将实测位移误差反馈到对话栏。",
    "Watch for: Real browser capture of FlashRobo 27B +Harness on ARX X5 block stacking—live camera switching to left wrist, scheduled grasp-close checkpoints, empty-grasp check, and measured displacement feedback."
  ]
];
  bind('#films',(i,reload)=>{
    const [tz,te,src,poster,z,e]=films[i], v=$('#pi-video'), title=tr(tz,te);
    if(reload) {
      v.pause();
      v.poster=poster;
      v.src=src;
      v.load();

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
    const abc=[
      [tr('抽屉','Drawer'),tasks[0].baseRate,tasks[0].rate],
      [tr('分类','Sort'),tasks[3].baseRate,tasks[3].rate]
    ];
    const dojo=[
      [tr('全33类','33-Cat'),3.0,15.2],
      [tr('胜局T2','Wins T2'),20.0,100.0]
    ];
    const libero=[
      ['Pilot16',18.8,25.0],
      [tr('语言OOD','Lan OOD'),0.0,50.0]
    ];
    const rde=[
      [tr('v3均分','v3 Mean'),60.6,63.6],
      [tr('D2-3完','D2-3'),55.0,70.0]
    ];
    const r1=[
      [tr('捡垃圾','Trash'),0,33.3],
      [tr('鞋架T2','Shoes'),0,10.0]
    ];
    return [
      [
        tr('跨五大基准，成功率提升了多少？','How much did success improve across 5 benchmarks?'),
        tr('ABC 升至 82%；RoboDojo 全 33 类增至 15.2% (5×)；LIBERO-Pro 四类 OOD 扰动严格 0 交互 T2-Full 达 25.0%（语言扰动 0% → 50%，libero_object 25% → 75%）；RDE v3 跨日均分与 D2–3 全面领先。','ABC rose to 82%; RoboDojo all 33 categories scaled 5× to 15.2%; LIBERO-Pro 0-input T2-Full reached 25.0% (lan 0%→50%, object suite 25%→75%); RDE v3 swept multi-day reward & completion.'),
        tr('跨基准基线 → Harness 对比','Cross-benchmark Baseline → Harness'),
        [['ABC',baseRate,rate],[tr('Dojo 33类','Dojo 33'),3.0,15.2],[tr('LIBERO 0交互','LIBERO T2'),18.8,25.0],[tr('RDE D2-3','RDE D2-3'),55.0,70.0]]
      ],
      [
        tr('可执行记忆比纯文本强多少？','Executable vs text-only memory?'),
        tr('同冻结库严格 0 交互消融：RoboDojo 5 胜局 T2-Full 100% vs 纯文本 20% (+80 pp)；LIBERO-Pro Pilot 16 全量 T2-Full 25.0% (4/16) vs 纯文本 6.2% (1/16，4 项胜局纯文本 0/4)，耗时提速 5.7–18.4×。','Frozen-DB strictly 0-input ablation: RoboDojo 100% vs 20% (+80 pp); LIBERO-Pro Pilot 16 T2-Full 25.0% (4/16) vs Text-Only 6.2% (1/16; 0/4 on T2-Full wins), 5.7–18.4× faster.'),
        tr('同冻结库 0 交互消融（Full vs Text-Only）','Frozen-DB 0-input ablation (Full vs Text)'),
        [[tr('Dojo 纯文本','Dojo Text'),null,20.0,'1/5'],[tr('Dojo 全开','Dojo Full'),null,100.0,'5/5 (+80 pp)'],[tr('LIBERO 纯文本','LIB Text'),null,6.2,'1/16'],[tr('LIBERO 全开','LIB Full'),null,25.0,'4/16 (4.0×)']]
      ],
      [
        tr('跨日多任务记忆如何减少物理失误？','How does cross-day memory cut physical failures?'),
        tr('Robot Daily Exam 三组 18 天配对（18/18 fb=0）：进入跨日记忆的 Days 2–3，R2 物理掉落由 12 次降至 3 次（−75%），v3 满意度达裸 Codex 3.3×，v1 Day 2 冲上 0.8182 且居民消息降 31%。','Across 3 paired RDE seeds (18 days, 18/18 fb=0): post-memory Days 2–3 drops fell −75% (3 vs 12), v3 satisfaction hit 3.3× Stock, and v1 Day 2 jumped to 0.8182 with −31% resident messages.'),
        tr('跨日安全与提问门控表现','Cross-day safety & question gating'),
        [[tr('RDE 掉落降幅','RDE −Drops'),null,75.0,'3 vs 12 (−75%)'],[tr('LIBERO 过审','LIB Audit'),null,100,'96/96'],[tr('提问准确','Accuracy'),null,95,'19/20'],[tr('提问精确','Precision'),null,100,'9/9']]
      ],
      [
        tr('移动操作完成了多少子目标？','How far did the mobile robot get?'),
        tr('BEHAVIOR-1K 15k 步五大类 6 套完整四臂（30 局全过审）：裸 T0 全 0.000；T1 外部引导升至均值 0.128（3/6 正分），putting_shoes_on_rack L7 实证 0 交互 T2-Full 0.100 > 纯文本 0.000。','On 15k-step BEHAVIOR-1K across 5 categories (6 full 4-arm sets, 30 audited trials): bare T0 scored 0.000; T1 external guidance lifted mean Q to 0.128 (3/6 positive), and Shoes L7 proved 0-input T2-Full 0.100 > Text-Only 0.000.'),
        tr('BEHAVIOR-1K · 五大类 15k 原生 Q','BEHAVIOR-1K · 5-cat 15k native Q'),
        [[tr('T0 基线 (6组)','T0 Base'),null,0.0,'0.000'],[tr('T1 引导均值','T1 Mean'),null,12.8,'0.128 (3/6)'],[tr('鞋架 L7 0交互','Shoes T2'),null,10.0,'0.100 vs 0.00'],[tr('捡垃圾 L5/12','Trash L5/12'),null,33.3,'0.333']]
      ],
      ['ABC · YAM',abc,'#a5bc8d'],[tr('RoboDojo · 33 类','RoboDojo · 33-cat'),dojo,'#F2CB46'],['LIBERO-Pro · Franka',libero,'#7fb3c8'],['RDE · 18d Home',rde,'#92bfa0'],['BEHAVIOR-1K · R1',r1,'#e39582']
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
    const w=focus?480:stack?460:1020, h=focus?262:270;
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
      if(!focus)svg+=text(start+step*bars.length/2,19,title,14);
      if(!group||stack)for(const v of [0,25,50,75,100]){
        svg+=text(23,y(v)+4,v+'%',12)+'<path stroke="currentColor" opacity=".19" stroke-dasharray="3 4" d="M50 '+y(v)+' H'+(w-14)+'"/>';
      }
      bars.forEach(([name,base,value,tag])=>{
        const cx=start+step/2,dx=focus?26:17,bw=focus?37:22;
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
