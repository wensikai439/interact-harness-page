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
    "LIBERO-Pro 语言扰动三臂闭环（libero_spatial__lan__0）",
    "LIBERO-Pro language OOD 3-arm loop (libero_spatial__lan__0)",
    "./qwen%20harness/demo/Libero-SpatialLan-3Arm.mp4?v=20261230v3",
    "./qwen%20harness/docs/Libero-SpatialLan-3Arm.jpg?v=20261230v3",
    "观看重点：Round 7 100% 过审实录——T0（85.3k / 1947s）与同库纯文本 T2（73k / 1563s）全败；Stage 1 外部只读 MCP 1 次双点配对即以 35.4k / 685s 翻盘，Stage 2 T2-Full 严格 0 交互仅 12.1k / 247s（快 7.9×）直接通关。",
    "Watch for: 100% audited Round 7 rollout—T0 (85.3k / 1947s) and frozen-DB Text-Only (73k / 1563s) fail; Stage 1 solves via 1 read-only MCP paired pin (35.4k / 685s), and Stage 2 0-input T2-Full repeats 1/1 in 12.1k / 247s (7.9× faster)."
  ],
  [
    "LIBERO-Pro 换位扰动 0 交互提速 18.4×（libero_object__swap__0）",
    "LIBERO-Pro swap OOD 18.4× 0-input speedup (libero_object__swap__0)",
    "./qwen%20harness/demo/Libero-ObjSwap-T0vsT2.mp4?v=20261230v3",
    "./qwen%20harness/docs/Libero-ObjSwap-T0vsT2.jpg?v=20261230v3",
    "观看重点：Franka 单臂跨形态 0 交互验证——T0（96.2k / 2288s）、T1 与同库纯文本 T2（62k / 1323s）全败；T2-Full 经 AutoDream 提炼验稳技能后严格 0 交互仅 7.6k 词元（生成压 19.3×）、124s（快 18.4×）一把入篮。",
    "Watch for: Cross-embodiment 0-input validation on Franka Panda—T0 (96.2k / 2288s), T1, and Text-Only (62k) all fail; 0-input T2-Full distills verified skills to solve in 7.6k tokens (19.3× fewer generated) and 124s (18.4× faster)."
  ],
  [
    "语言叠块四臂满贯（stack_blocks_by_language L0）",
    "Language block stacking 4-arm win (stack_blocks_by_language L0)",
    "./qwen%20harness/demo/Dojo-BlocksLang-4Arm.mp4?v=20261229v2",
    "./qwen%20harness/docs/Dojo-BlocksLang-4Arm.jpg?v=20261229v2",
    "观看重点：同种子四臂同框对比——T0（124.4k / 3429s）与纯文本 T2（127.6k / 2256s）均失败；T1 外部引导 4 次通关，次轮 T2-Full 严格 0 交互仅 7.7k 词元（生成压 44.1×）、160.3s（快 21.4×）一次过关。",
    "Watch for: Same-seed 4-arm comparison—T0 (124.4k / 3429s) and Text-Only T2 (127.6k / 2256s) fail; T1 solves with 4 guided inputs, and 0-input T2-Full finishes in 7.7k tokens (44.1× fewer generated) and 160.3s (21.4× faster)."
  ],
  [
    "算式双臂交接四臂满贯（solve_equation L0：8 ÷ 2 = 4）",
    "Bimanual handover equation 4-arm win (solve_equation L0)",
    "./qwen%20harness/demo/Dojo-Equation-4Arm.mp4?v=20261229v2",
    "./qwen%20harness/docs/Dojo-Equation-4Arm.jpg?v=20261229v2",
    "观看重点：跨左右工作区的双臂中转与落位——T0 与同冻结库纯文本 T2 全败；T1 外部引导 4 次通关（31.6k），次轮 T2-Full 严格 0 交互 29.5k（生成压 10.0×、提速 8.0×）一次复现 1/1。",
    "Watch for: Cross-workspace bimanual handover (8 ÷ 2 = 4)—T0 and frozen-DB Text-Only both fail; T1 solves with 4 read-only MCP cues (31.6k), and 0-input T2-Full repeats 1/1 in 29.5k tokens (10.0× fewer generated, 8.0× faster)."
  ],
  [
    "薄壁叠碗四臂满贯（stack_bowls L0）",
    "Thin-rim bowl stacking 4-arm win (stack_bowls L0)",
    "./qwen%20harness/demo/Dojo-Bowls-4Arm.mp4?v=20261229v2",
    "./qwen%20harness/docs/Dojo-Bowls-4Arm.jpg?v=20261229v2",
    "观看重点：三只薄壁圆碗连续套叠——T0（127.6k）与纯文本 T2（126.7k）均失败；T1 外部引导 32.6k 通关，次轮 T2-Full 严格 0 交互仅 8.0k（省 16.0×、生成压 39.8×）、165.3s（快 18.3×）稳稳叠完。",
    "Watch for: Three thin-rim bowls nested cleanly—T0 (127.6k) and Text-Only (126.7k) fail; T1 wins in 32.6k, and 0-input T2-Full completes in 8.0k tokens (16.0× fewer total, 39.8× fewer generated) and 165.3s (18.3× faster)."
  ],
  [
    "鞋架整理 0 交互正迁移（putting_shoes_on_rack L7）",
    "Shoe rack 0-input positive transfer (putting_shoes_on_rack L7)",
    "./qwen%20harness/demo/R1-Shoes-L7-T2.mp4?v=20261229v2",
    "./qwen%20harness/docs/R1-Shoes-L7-T2.jpg?v=20261229v2",
    "观看重点：OmniGibson 15,000 步官方档 R1 Pro 轮式双臂实录——同冻结库严格 0 交互下 T2-Full 完整保留 T1 得分（Q = 0.100），而裸 T0 与同库纯文本 T2-TextOnly 均跌回 0.000。",
    "Watch for: Official 15,000-step OmniGibson R1 Pro rollout—on the same frozen DB at strictly 0 input, T2-Full preserves 100% of T1 progress (Q = 0.100), whereas bare T0 and Text-Only T2 both drop to 0.000."
  ],
  [
    "捡垃圾外部只读引导突破（picking_up_trash L5）",
    "Guided trash disposal breakthrough (picking_up_trash L5)",
    "./qwen%20harness/demo/R1-Trash-L5-T1.mp4?v=20261229v2",
    "./qwen%20harness/docs/R1-Trash-L5-T1.jpg?v=20261229v2",
    "观看重点：OmniGibson 15,000 步官方档实录——裸 T0 全程 0.000；经隔离只读 MCP 外部引导（零 GT），R1 Pro 跨区定位、抓取并精准入桶达 Q = 0.333（未见布局 L12 亦复现 0.333）。",
    "Watch for: Official 15,000-step OmniGibson rollout—bare T0 scores 0.000; read-only MCP guidance (zero GT) leads R1 Pro to navigate, grasp, and dispose cleanly to reach Q = 0.333 (reproduced on unseen layout L12)."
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
