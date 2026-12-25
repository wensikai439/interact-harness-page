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
    ['Qwen 27B × RoboDojo · 在线点选与反问标定（Dirty L4 T1）','Qwen 27B × RoboDojo · Online Click & Probe Calibration (Dirty L4 T1)','./qwen%20harness/demo/Qwen-Interact-Steer.mp4?v=20261225v10','./qwen%20harness/docs/interact-steer.jpg?v=20261225v10','失准物理（ee_bias [+3, -2] cm）T1 交互母局：3 次真实交互（中途打断深度点选 + 两次不确定性 A/B/C 视觉反问），在线标定偏置并起提 +9.9 cm 验稳入库（1/1），直接生成下一段 0 交互快 7.4× 的双层记忆库。','Dirty-physics ([+3, -2] cm) T1 Guided rollout: 3 real interactions (mid-run depth-verified click + two uncertainty A/B/C probes) calibrate ee_bias and lift-verify (+9.9 cm) to 1/1—producing the exact DB reused at 0 input next run.'],
    ['Qwen 27B × RoboDojo · 同库 0 交互失准消融（Dirty L4 T2）','Qwen 27B × RoboDojo · Dirty Physics 0-Input Ablation (Dirty L4 T2)','./qwen%20harness/demo/Qwen-Dirty-L4.mp4?v=20261225v10','./qwen%20harness/docs/dirty-l4.jpg?v=20261225v10','紧接上局的严格 0 交互分屏对比：左栏纯文本记忆反复抓偏耗时 1562 s 仍失败（0/1，126.7k 词元）；右栏编译为视觉锚点与控制偏置后 211.7 s 一次成功（1/1，27.8k 词元，提速 7.4×，词元 -78%）。','Paired strict 0-input rollout right after T1 (same DB): plain-text memory fails at 1562 s and 126.7k tokens (0/1), while compiled visual anchors and control offsets succeed in 211.7 s and 27.8k tokens (1/1, 7.4× faster, -78% tokens).'],
    ['Qwen 27B × RoboDojo · 先微抬自救再轻问（Clean L5 T1）','Qwen 27B × RoboDojo · Self-Rescue Then Single Probe (Clean L5 T1)','./qwen%20harness/demo/Qwen-Interact-Probe.mp4?v=20261225v10','./qwen%20harness/docs/interact-probe.jpg?v=20261225v10','Clean 闹钟拾取 T1 实录：首轮碰顶夹空后，第 5 步先自主微抬 +3 cm 自救重看；仍未抓稳才在第 7 步触发不确定性门控 A/B/C 轻问（u=0.66），人重标一次立刻深降夹稳 1/1 并写入视觉技能 #1。','Clean alarm-clock T1 rollout: after a frame-5 rim miss, the arm runs autonomous +3 cm micro-lift self-rescue first, only firing one uncertainty-gated A/B/C probe (u=0.66) at step 7 before finishing 1/1 and committing visual skill #1.'],
    ['Qwen 27B × RoboDojo · 闹钟 0 交互拾取消融（Clean L5 T2）','Qwen 27B × RoboDojo · Alarm Clock 0-Input Ablation (Clean L5 T2)','./qwen%20harness/demo/Qwen-Pickup-L5.mp4?v=20261225v10','./qwen%20harness/docs/pickup-l5.jpg?v=20261225v10','紧接上局的同库 0 交互分屏对照：左栏纯文本记忆卡壳 1062.6 s 仍失败（0/1，97.9k 词元）；右栏活体视觉锚点 + 腕视验收 139.1 s 稳健完成（1/1，20.2k 词元，提速 7.6×，词元 -79%）。','Paired 0-input comparison right after T1: text-only stalls for 1062.6 s (0/1, 97.9k tokens), whereas live visual anchors and wrist verification finish cleanly in 139.1 s (1/1, 20.2k tokens, 7.6× faster).'],
    ['Qwen 27B × RoboDojo · 跨场错偏置 2 步熔断','Qwen 27B × RoboDojo · Stale-Bias 2-Step Auto-Fuse','./qwen%20harness/demo/Qwen-Quarantine-L4.mp4?v=20261225v10','./qwen%20harness/docs/quarantine-l4.jpg?v=20261225v10','刻意把失准环境的旧偏置库注入干净场景（Clean L4）且锁死 0 交互：第 2 步物理闸门察觉连续失配即自动停用错误偏置，当场自愈完成任务（1/1），并在局末自动清理失效条目。','Deliberately injecting a dirty-physics bias DB into Clean L4 at 0 input: after 2 consecutive mismatches, the verification gate quarantines stale offsets, recovers to 1/1 on the spot, and prunes dead entries after the episode.'],
    ['Qwen 27B × R1 Pro · BEHAVIOR-1K 移动交互与记忆晋升（L1 T1）','Qwen 27B × R1 Pro · BEHAVIOR-1K Interactive T1 Steering (L1)','./qwen%20harness/demo/R1-Interact-T1.mp4?v=20261225v10','./qwen%20harness/docs/r1-interact-t1.jpg?v=20261225v10','轮式双臂真实 T1 交互三视角实录（3 次交互 / 4 个深度标点）：遮挡反问一键双点配对（蓝罐→垃圾桶）、右腕试提 held 正式晋升记忆 #6、持罐在线打断改向入桶（Q = 0.333），同时自动拦截未验稳条目 #7。','Three-camera R1 Pro T1 interactive rollout (3 inputs / 4 depth pins): occlusion probe takes a paired click (can → bin), test_lift held promotes visual skill #6, mid-run interrupt redirects drop into the bin (Q = 0.333), and unverified card #7 is blocked.'],
    ['Qwen 27B × R1 Pro · BEHAVIOR-1K 捡垃圾 0 交互（L5 T2）','Qwen 27B × R1 Pro · BEHAVIOR-1K Picking Up Trash 0-Input (L5)','./qwen%20harness/demo/R1-Trash-L5.mp4?v=20261225v10','./qwen%20harness/docs/r1-trash-l5.jpg?v=20261225v10','轮式双臂移动操作三视角实录（picking_up_trash L5，15k 步严格 0 交互）：复用双层记忆完成跨区移动、抓取与投放，原生 Q = 0.333（基线 0.000），词元仅 84.9k（较基线省 3.1×）。','Three-camera mobile manipulation rollout (picking_up_trash L5, 15k strict 0-input): reuses two-tier memory for navigation, grasp, and disposal to reach native Q = 0.333 (baseline 0.000) in 84.9k tokens (3.1× leaner).'],
    ['Qwen 27B × R1 Pro · BEHAVIOR-1K 整理鞋架 0 交互（L7 T2）','Qwen 27B × R1 Pro · BEHAVIOR-1K Shoe Rack 0-Input (L7)','./qwen%20harness/demo/R1-Shoes-L7.mp4?v=20261225v10','./qwen%20harness/docs/r1-shoes-l7.jpg?v=20261225v10','轮式双臂长程实录（putting_shoes_on_rack L7，15k 步严格 0 交互）：基于活体视觉锚点与站位先验完成多步搬运归位，原生 Q = 0.300，达到基线与纯文本对照（0.100）的 3 倍。','Long-horizon mobile rollout (putting_shoes_on_rack L7, 15k strict 0-input): live visual anchors and stance priors reach native Q = 0.300—3× both bare baseline and text-only memory (0.100).'],
    ['Qwen 27B × RoboDojo · 三块积木沿尺对齐（Clean L12）','Qwen 27B × RoboDojo · 3-Block Ruler Alignment (L12)','./qwen%20harness/demo/Qwen-Align-L12.mp4?v=20261225v10','./qwen%20harness/docs/align-l12.jpg?v=20261225v10','长程多物体接力实录：严格 0 人工输入下连续重定位三块紫色积木并依次沿标尺对齐（21 动作 / 126 步，1/1），词元较裸基线减少 38.6%（62.3k vs 101.5k）。','Multi-object zero-input rollout: sequentially re-anchoring and aligning three purple blocks along the ruler (21 moves / 126 steps, 1/1), cutting tokens by 38.6% vs bare baseline (62.3k vs 101.5k).'],
    ['Ora 9B × ABC · 在途 864 ms 实时改向','Ora 9B × ABC · 864 ms Mid-Motion Redirect','./omni%20harness/demo/Point.mp4','./omni%20harness/demo/Ora.jpg','夹爪飞向紫碗且尚未松开时，操作者点击粉碗。Harness 8 ms 清空待发队列并重规划，原速实测 864 ms 内转向落放。','Before the gripper releases above the purple bowl, the operator clicks the pink bowl. The harness flushes queued chunks in 8 ms and redirects cleanly in 864 ms at 1× speed.'],
    ['Ora 9B × ABC · 不确定性提问与偏好留存','Ora 9B × ABC · Uncertainty Probing & Preference','./omni%20harness/demo/Ora.mp4','./omni%20harness/demo/Ora.jpg','指令未指明目标碗时，旁路轻问一句确认左碗；放下红果后自动记下该偏好，后续无需再问。','When the instruction leaves the target bowl ambiguous, a disposable side prompt asks once, places the fruit in the left bowl, and remembers the preference.'],
    ['Ora 9B × ABC · 视觉锚点找回关上的抽屉','Ora 9B × ABC · Visual Anchor Drawer Recall','./omni%20harness/demo/Demo4.mp4','./omni%20harness/demo/Demo4.jpg','抽屉重新关上后，确认之前保存的局部视觉锚点，机械臂直接定位并拉开装有土豆的那一层。','After the drawer closes again, confirming the saved visual crop sends the arm straight back to the drawer holding the potato.']
  ];
  bind('#films',(i,reload)=>{
    const [tz,te,src,poster,z,e]=films[i], v=$('#pi-video'), title=tr(tz,te);
    if(reload) {
      v.pause();
      v.poster=poster;
      v.src=src;
      v.load();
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
