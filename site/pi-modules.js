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
    const abc=['抽屉','计数','装盘','分类','抓取'].map((z,i)=>{
      return [tr(z,['Drawer','Count','Rack','Sort','Clutter'][i]),tasks[i].baseRate,tasks[i].rate];
    });
    const dojo=[
      [tr('全 33 类','All 33'),3.0,15.2],
      [tr('胜局 0 交互','Wins T2'),20.0,100.0],
      [tr('复杂 4 胜','Complex 4'),0.0,100.0]
    ];
    const r1=[
      [tr('捡垃圾 L5','Trash L5'),0,33.3],
      [tr('捡垃圾 L12','Trash L12'),0,33.3],
      [tr('鞋架 L7 T2','Shoes T2'),0,10.0],
      [tr('6 组均值','6-Set Q'),0,12.8]
    ];
    return [
      [
        tr('交互后，成功率变了多少？','How much did success change?'),
        tr('ABC 增至 82%（0 退步）；RoboDojo 全 33 类规范任务由 3.0% (1/33) 升至 15.2% (5/33，5× 基线)，全部 5 胜局 100% 转化为 0 交互 T2-Full。','ABC rose to 82% (0 regressions); all 33 canonical RoboDojo categories scaled 5× from 3.0% (1/33) to 15.2% (5/33), with 5/5 (100%) zero-input T2-Full conversion.'),
        tr('整局成功率（基线 → Harness）','Episode success (Baseline → Harness)'),
        [['ABC',baseRate,rate],[tr('Dojo 33类','Dojo 33-cat'),3.0,15.2],[tr('胜局 0 交互','Wins 0-int'),20.0,100.0]]
      ],
      [
        tr('可执行记忆比纯文本强多少？','Executable vs text-only memory?'),
        tr('同套 Harness、同读一份冻结 T1 库、代码锁死 0 交互：5 套胜局中纯文本 T2 仅 20%（1/5，四项复杂任务全 0/4），可执行 T2-Full 达 100%（5/5），净胜 +80 个百分点。','Same Harness, identical frozen T1 DB, strictly 0 input: text-only T2 scored 20% (1/5; 0/4 on complex tasks) while executable T2-Full hit 100% (5/5, +80 pp).'),
        tr('RoboDojo · 同冻结库 0 交互消融','RoboDojo · Frozen-DB 0-input ablation'),
        [[tr('T0 裸基线','T0 Bare'),null,20.0,'1/5'],[tr('T2 纯文本','T2 Text'),null,20.0,'1/5 (0/4 复杂)'],[tr('T2 0交互全开','T2 Full'),null,100.0,'5/5 (+80 pp)'],[tr('T1 外部引导','T1 Guided'),null,100.0,'5/5']]
      ],
      [
        tr('有多少局需要干预？','How often did the operator intervene?'),
        tr('ABC 有 '+noInput+' 局零输入；RoboDojo 5 项胜局次轮 0 交互转化 5/5 (100%)；独立中文提问评测准确率 19/20、精确率 9/9。',noInput+' ABC episodes needed zero input; RoboDojo converted 5/5 (100%) wins to zero-input T2; CN probing scored 19/20 accuracy and 9/9 precision.'),
        tr('无干预转化与提问判断','Autonomy conversion & question gating'),
        [[tr('ABC 零输入','ABC 0-int'),null,100*noInput/count,noInput+'/'+count],[tr('Dojo 0交互转化','Dojo T2'),null,100,'5/5'],[tr('提问准确','Accuracy'),null,95,'19/20'],[tr('提问精确','Precision'),null,100,'9/9']]
      ],
      [
        tr('移动操作完成了多少子目标？','How far did the mobile robot get?'),
        tr('BEHAVIOR-1K 15k 步五大类 6 套完整四臂（30 局全过审）：裸 T0 全 0.000；T1 外部引导升至均值 0.128（3/6 正分），putting_shoes_on_rack L7 实证 0 交互 T2-Full 0.100 > 纯文本 0.000。','On 15k-step BEHAVIOR-1K across 5 categories (6 full 4-arm sets, 30 audited trials): bare T0 scored 0.000; T1 external guidance lifted mean Q to 0.128 (3/6 positive), and Shoes L7 proved 0-input T2-Full 0.100 > Text-Only 0.000.'),
        tr('BEHAVIOR-1K · 五大类 15k 原生 Q','BEHAVIOR-1K · 5-cat 15k native Q'),
        [[tr('T0 基线 (6组)','T0 Base'),null,0.0,'0.000'],[tr('T1 引导均值','T1 Mean'),null,12.8,'0.128 (3/6)'],[tr('鞋架 L7 0交互','Shoes T2'),null,10.0,'0.100 vs 0.00'],[tr('捡垃圾 L5/12','Trash L5/12'),null,33.3,'0.333']]
      ],
      ['ABC · YAM',abc,'#a5bc8d'],[tr('RoboDojo · 33 类','RoboDojo · 33-cat'),dojo,'#F2CB46'],['BEHAVIOR-1K · 5 类',r1,'#e39582']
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
