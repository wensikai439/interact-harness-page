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
    ['Qwen 27B × R1 Pro','./qwen%20harness/demo/R1-Memory.mp4','./qwen%20harness/docs/r1-books.jpg','BEHAVIOR-1K 图书装箱（route-310 第 2 轮）：继承首轮正负长期记忆后，零人工输入、零提问自主完成两件入箱，原生 Q = 2/6（0.333）。','BEHAVIOR-1K book boxing (route-310 trial 2): reusing prior positive/negative memory with zero human input or questions to place two books (native Q = 2/6, 0.333).'],
    ['Qwen 27B × R1 Pro','./qwen%20harness/demo/R1-Retry.mp4','./qwen%20harness/docs/r1-books.jpg','BEHAVIOR-1K 图书装箱（carry-310 教学轮，Q = 3/6）：第 137 帧抓空自动写入避坑卡后，零人工介入自动换抓并以 99.85% 随动持稳入箱。','BEHAVIOR-1K book boxing (carry-310 guided, Q = 3/6): after a failed grasp writes a negative avoidance card at frame 137, the wrist controller automatically adjusts and holds the book without human input.'],
    ['Ora 9B × ABC','./omni%20harness/demo/Ora.mp4','./omni%20harness/demo/Ora.jpg','指令没有说用哪个碗。Ora 询问后把红果放到左碗，并记住了这个选择。','The instruction leaves the bowl unspecified. Ora asks, puts the fruit in the left bowl and saves that choice.'],
    ['Ora 9B × ABC','./omni%20harness/demo/Point.mp4','./omni%20harness/demo/Ora.jpg','夹爪还没松开，操作者点了粉碗。原速录像中，这次改向用时 864 ms。','Before the gripper opens above the purple bowl, the operator selects the pink bowl. This redirect took 864 ms at 1× speed.'],
    ['Ora 9B × ABC','./omni%20harness/demo/Demo4.mp4','./omni%20harness/demo/Demo4.jpg','抽屉已经关上。操作者确认之前保存的局部图像后，机械臂直接回到土豆所在的抽屉。','The drawer is closed again. After the operator confirms the saved view, the arm returns to the drawer containing the potato.']
  ];
  bind('#films',(i,reload)=>{
    const [title,src,poster,z,e]=films[i], v=$('#pi-video');
    if(reload) {
      v.pause();
      v.poster=poster;
      v.src=src;
      v.play().catch(()=>{ /* Keep native controls if playback is blocked. */ });
    }
    $('#film-name').textContent=title;
    v.setAttribute('aria-label',title);
    $('#film-note').textContent=tr(z,e);
  });
  if($('.architecture')) bind('.architecture',i=>{
    $('.architecture').dataset.branch=i;
    $('#pi-arch-detail').textContent=tr(...[
      ['相机和帧号把点选绑定到操作者看到的那一帧。用户同时可以指定这次纠正是否适用于以后。','A point refers to the frame the operator saw. A separate scope field determines whether a correction applies to future episodes.'],
      ['连续抓取失败时，先触发自主换抓脱困并检查提问预算；得到纠正后只回退出错分支，旧卡若连败 2 次则自动熔断隔离。','After repeated failed grasps, the controller tries autonomous recovery before spending question budget, rolls back only the failed branch, and auto-quarantines any reused card after 2 consecutive failures.'],
      ['Ora 以动作块连续输出离散动作码。收到点选后，控制器在 8 ms 围栏内丢弃还没发出的旧动作，保留 GDN 连续状态。','Ora streams chunks of discrete action codes. A new point invalidates pending commands within an 8 ms fence while preserving GDN state.'],
      ['Qwen 结合近期图像、历史折叠摘要与 SQLite 正反可执行记忆逐步规划：scene 站位 0 串台，global 偏置直接改写近场腕视控制器。','Qwen plans from recent views, folded history, and dual-tier SQLite executable memory: scene poses stay isolated while global biases directly parameterize the wrist-servo controller.']
    ][i]);
  });
  let chartRaf=0;
  // Optional KV budget chart (kept guarded if removed from page).
  const slider=$('#pi-kv-slider'), chart=$('#kv-chart'), slots=$('#kv-slots');
  if(slider && chart && slots) {
    const count=Number(slider.max), format=n=>n.toLocaleString('en-US');
    const rawCost=t=>2100+t*2650;
    const series=[0,1].map(fold=>Array.from({length:count},(_,i)=>{
      const t=i+1;
      const kept=fold ? 2100+Math.min(t,3)*1650+Math.max(0,t-3)*42 : 1150+980+240;
      return {t,raw:rawCost(t),kept};
    }));
    let policy=0,plotWidth=0,left,right,top,bottom;
    const x=t=>left+(right-left)*(t-1)/(count-1);
    const y=n=>bottom-(bottom-top)*n/85000;
    function drawBudget(){
      plotWidth=chart.clientWidth;
      if(!plotWidth)return;
      const narrow=plotWidth<550, height=narrow?235:274;
      left=narrow?37:54;right=plotWidth-(narrow?14:24);top=31;bottom=height-30;
      chart.setAttribute('viewBox','0 0 '+plotWidth+' '+height);
      const rows=series[policy];
      const points=key=>rows.map(r=>x(r.t)+','+y(r[key]));
      const raw=points('raw'),kept=points('kept');
      const saved='M'+raw.join(' L')+' L'+kept.slice().reverse().join(' L')+' Z';
      let svg='<text x="2" y="13">'+tr('上下文词元','Context · tokens')+'</text>';
      for(const n of [0,16000,32000,48000,64000,85000]){
        const ref=n===32000||n===64000;
        svg+='<path class="kv-grid '+(ref?'reference':'')+'" d="M'+left+' '+y(n)+'H'+right+'"/>';
        if(ref||n===0||n===85000)svg+='<text x="'+(left-10)+'" y="'+(y(n)+4)+'" text-anchor="end">'+(n?n/1000+'k':'0')+'</text>';
      }
      for(const {t} of rows){
        const major=t===1||t%5===0;
        svg+='<path class="kv-grid" d="M'+x(t)+' '+bottom+'v'+(major?6:3)+'"/>';
        if(major)svg+='<text x="'+x(t)+'" y="'+(bottom+22)+'" text-anchor="middle">'+t+'</text>';
      }
      svg+='<path d="'+saved+'" fill="url(#kv-wash)"/><path d="'+saved+'" fill="url(#kv-saved)"/>'+
        '<path d="M'+kept.join(' L')+'V'+bottom+'H'+left+'Z" fill="var(--leaf)" opacity=".19"/>'+
        '<polyline class="kv-raw-line" points="'+raw.join(' ')+'"/>'+
        '<polyline class="kv-kept-line" points="'+kept.join(' ')+'"/>';
      $('#kv-plot').innerHTML=svg;
      slider.style.paddingInline=(left-7)+'px '+(plotWidth-right-7)+'px';
      updateBudget();
    }
    function point(selector,amount,dx,dy,label){
      const group=$(selector),box=group.querySelector('g');
      const width=96;
      group.setAttribute('transform','translate('+dx+' '+y(amount)+')');
      box.setAttribute('transform','translate('+(dx+width+14>right?-width-10:10)+' '+(dy-y(amount)-12)+')');
      box.querySelector('rect').setAttribute('width',width);
      const value=box.querySelector('text');
      value.setAttribute('x',width/2);
      value.textContent=label;
    }
    const cells=Array.from({length:count+2},(_,i)=>{
      const cell=document.createElement('i');
      cell.setAttribute('role','img');
      if(i>1)cell.dataset.turn=i-1;
      slots.append(cell);
      return cell;
    });
    function slotMap(t){
      const categories=[
        ['pin',tr('指令','Prompt')],
        ['base',policy?tr('首帧','First frame'):tr('递归状态','GDN state')],
        ['past',policy?tr('已折叠','Folded'):tr('已回收','Evicted')],
        ['recent',tr('近期帧','Recent')],
        ['live',tr('当前帧','Current')],
        ['empty',tr('未使用','Unused')]
      ];
      cells.forEach((cell,i)=>{
        const turn=i-1;
        const kind=i<2?i:turn>t?5:turn===t?4:policy&&turn>t-3?3:2;
        const [cls,name]=categories[kind];
        cell.className=cls;
        cell.title=(i<2?'':'T'+turn+' · ')+name;
        cell.setAttribute('aria-label',cell.title);
      });
      $('#kv-legend').innerHTML=categories.slice(0,5).map(([cls,name])=>
        !policy&&cls==='recent'?'':'<span><i class="'+cls+'"></i>'+name+'</span>').join('');
    }
    function updateBudget(){
      if(!plotWidth)return;
      const {t,raw,kept}=series[policy][Number(slider.value)-1];
      const turn=tr('第 '+t+' 轮','Turn '+t);
      const saving='−'+(100*(1-kept/raw)).toFixed(1)+'% KV';
      const usage=tr('保留 ','Retained ')+format(kept)+' / '+format(raw)+' tok';
      $('#pi-kv-turn').textContent=turn;
      $('#kv-saving').textContent=saving;
      $('#kv-count').textContent=usage;
      $('#kv-desc').textContent=turn+' · '+usage;
      slider.setAttribute('aria-valuetext',turn+' · '+usage);
      slider.style.setProperty('--turn',100*(t-1)/(count-1)+'%');
      const dx=x(t),hair=$('#kv-hair');
      hair.setAttribute('x1',dx);hair.setAttribute('x2',dx);
      hair.setAttribute('y1',top-6);hair.setAttribute('y2',bottom);
      const gap=y(kept)-y(raw);
      const inset=Math.max(0,4.5-gap/2);
      $('#kv-raw circle').style.clipPath=inset?'inset(-2px -2px '+inset+'px) fill-box':'none';
      $('#kv-kept circle').style.clipPath=inset?'inset('+inset+'px -2px -2px) fill-box':'none';
      const lower=Math.min(bottom-13,y(kept));
      point('#kv-raw',raw,dx,Math.min(y(raw),lower-29),tr('原始 ','Raw ')+format(raw));
      point('#kv-kept',kept,dx,lower,tr('保留 ','Kept ')+format(kept));
      slotMap(t);
    }
    function inspectTurn(e){
      if(!plotWidth)return;
      const bounds=chart.getBoundingClientRect();
      const local=(e.clientX-bounds.left)*plotWidth/bounds.width;
      const turn=1+Math.round((count-1)*Math.min(1,Math.max(0,(local-left)/(right-left))));
      if(turn!==Number(slider.value)){slider.value=turn;updateBudget()}
    }
    chart.onpointerdown=e=>{if(e.isPrimary&&e.button===0){chart.setPointerCapture(e.pointerId);inspectTurn(e)}};
    chart.onpointermove=e=>{if(e.isPrimary)inspectTurn(e)};
    slider.oninput=updateBudget;
    bind('#policies',i=>{
      policy=i;
      $('#pi-kv-note').textContent=tr('模拟基线为 2,100 + 每轮 2,650 个词元。','Modelled input · 2,100 tokens plus 2,650 per turn. ')+(i?
        tr('保留首帧和最近三轮，每个更早的回合折叠为 42 个词元。','Keep the first frame and three recent turns. Fold each older turn into 42 tokens.'):
        tr('Ora 保留指令和当前轮，另为对话预留 240 个词元。GDN 递归状态的大小不随轮次增长。','Ora keeps the prompt and current turn, plus 240 tokens for dialogue. The GDN state uses constant space.'));
      drawBudget();
    });
    let budgetRaf=0;
    new ResizeObserver(()=>{cancelAnimationFrame(budgetRaf);budgetRaf=requestAnimationFrame(drawBudget)}).observe(chart);
  }

  // Only show a comparison where both arms of the experiment were measured.
  function charts() {
    const {gains,regressions,rate,baseRate,noInput,count,tasks}=window.abcResults;
    const abc=['抽屉','计数','装盘','分类','抓取'].map((z,i)=>{
      return [tr(z,['Drawer','Count','Rack','Sort','Clutter'][i]),tasks[i].baseRate,tasks[i].rate];
    });
    const dojo=[[tr('排列','Align'),0,100],[tr('堆叠','Stack'),0,100],[tr('拾取','Pick up'),0,0]];
    const r1=[[tr('310教学','310 Guide'),0,50],[tr('310自主','310 Auto'),0,100/3],[tr('306自主','306 Auto'),0,100/3],[tr('4任务','4-Task'),0,6.67]];
    return [
      [tr('交互后，成功率变了多少？','How much did success change?'),tr('ABC 新增 '+gains.length+' 局成功，退步 '+regressions+' 局。RoboDojo 有 7 局从失败变为成功。','ABC gained '+gains.length+' successes with '+regressions+' regressions. RoboDojo gained seven in 11 pairs.'),tr('整局成功率','Episode success'),[['ABC',baseRate,rate],['RoboDojo',0,700/11]]],
      [tr('哪些任务仍然失败？','Which tasks still failed?'),tr('排列 4/4，堆叠 3/3，拾取 0/4。单独的拾取复测不计入这 11 组。','Align 4/4, stack 3/3, pick up 0/4. The separate pickup retest is excluded.'),tr('RoboDojo · 成功率','RoboDojo · success'),dojo],
      [tr('有多少局需要干预？','How often did the operator intervene?'),tr('ABC 有 '+noInput+' 局没有外部输入。另测中文提问判断，准确率 19/20，精确率 9/9。',noInput+' ABC episodes had no input. On a separate Chinese test, 19/20 decisions were correct and all 9 questions were warranted.'),tr('无干预比例与提问判断','Autonomy and question selection'),[[tr('无干预','No input'),null,100*noInput/count,noInput+'/'+count],[tr('准确率','Accuracy'),null,95,'19/20'],[tr('精确率','Precision'),null,100,'9/9']]],
      [tr('移动操作完成了多少子目标？','How far did the mobile robot get?'),tr('310 教学轮最高 Q = 3/6，第 2 轮零输入自主达 2/6；306 空库自主 1/3；1,800 步四任务正式配对均值 0 → 0.0667。','310 reached Q = 3/6 guided and 2/6 zero-input on trial 2; 306 reached 1/3 autonomously; 1,800-step 4-task pairing rose 0 → 0.0667.'),tr('R1 Pro · 子目标进度','R1 Pro · subgoal progress'),r1],
      ['ABC · YAM',abc,'#a5bc8d'],['RoboDojo',dojo,'#F2CB46'],['R1 Pro · Q',r1,'#e39582']
    ];
  }
  const list=$('#pi1-q-list');
  let question=0;
  const fmt=v=>Number(v.toFixed(1))+'%';
  const plots=new WeakMap();
  function plot(el,sets,focus) {
    const stack=!focus && el.clientWidth<660;
    const w=focus?480:stack?460:940, h=focus?262:270;
    const y=v=>h-40-(h-91)*v/100;
    let svg='',start=50,labels=[];
    const text=(x,y,s,size=13,color='currentColor')=>'<text x="'+x+'" y="'+y+'" fill="'+color+'" font-size="'+size+'" text-anchor="middle">'+s+'</text>';
    const rect=(x,y,w,h,fill,stroke='none')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="2" fill="'+fill+'" stroke="'+stroke+'"/>';
    const count=sets.reduce((n,s)=>n+s[1].length,0);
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
        function bar(x,v,paint,shadow) {
          const top=y(v),height=y(0)-top;
          svg+='<g class="bar-group" tabindex="0" aria-label="'+name+' '+fmt(v)+'" style="--delay:'+Math.round(start/w*280+(shadow?65:0))+'ms"><g class="column">';
          if(shadow&&v)svg+=rect(x-bw/2+3,top+3,bw,height,'#24231f');
          if(v)svg+=rect(x-bw/2,top,bw,height,paint,'#24231f');
          svg+='</g>'+text(x,top-6,fmt(v),focus?13:11)+'</g>';
        }
        if(base!==null)bar(x1,base,'#c7cbd1',false);
        bar(x2,value,fill,true);
        labels.push(name+' '+(base===null?'':fmt(base)+' → ')+fmt(value));
        if(focus && (tag||value>base)) {
          const level=y(value)-25;
          svg+='<g class="delta">';
          if(!tag)svg+='<path d="M'+x1+' '+(y(base)-20)+' V'+level+' H'+x2+' m-5 -4 l5 4 -5 4" stroke="currentColor" stroke-dasharray="3 2" fill="none"/>';
          svg+=rect(cx-50,level-20,100,18,'#262621')+text(cx,level-7,tag||'+'+parseFloat((value-base).toFixed(1))+tr(' 个百分点',' pp'),11,'#F2CB46')+'</g>';
        }
        svg+=text(cx,h-12,name,focus?14:13);
        start+=step;
      });
      svg+='</g>';
    });
    el.setAttribute('viewBox','0 0 '+w+' '+(h*(stack?sets.length:1)));
    el.setAttribute('aria-label',labels.join(', '));
    if(plots.get(el)!==svg){
      plots.set(el,svg);
      el.innerHTML=svg;
    }
  }
  function render() {
    const data=charts();
    data.slice(0,4).forEach(([q,note],i)=>{
      const btn=list.children[i]||list.appendChild(document.createElement('button'));
      btn.innerHTML='<strong>'+q+'</strong>'+note;
      btn.setAttribute('aria-pressed',i===question);
      btn.onclick=()=>{question=i;render();};
    });
    const [,,title,bars]=data[question];
    $('#pi1-ablation-title').textContent=title;
    plot($('#pi1-ablation-svg'),[[title,bars,'#F2CB46']],true);
    plot($('#pi1-emb-svg'),data.slice(4),false);
  }
  const chartObserver=new IntersectionObserver(entries=>{
    for(const e of entries)if(e.isIntersecting){
      e.target.classList.add('plotted');
      chartObserver.unobserve(e.target);
    }
  });
  for(const id of ['#pi1-emb-svg','#pi1-ablation-svg'])chartObserver.observe($(id));
  new ResizeObserver(()=>{cancelAnimationFrame(chartRaf);chartRaf=requestAnimationFrame(render)}).observe($('#pi1-emb-svg').parentNode);
  render();onLanguage(render);
};
