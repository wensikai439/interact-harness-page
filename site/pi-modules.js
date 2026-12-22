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
    ['Qwen 27B × R1 Pro','./qwen%20harness/demo/R1-Books.mp4','./qwen%20harness/docs/r1-books.jpg','BEHAVIOR-1K 图书装箱（布局 9，经验对照局）：指认、抓书、持物绕行并放入白色收纳箱，终局原生 Q = 1/6 (0.167)。','BEHAVIOR-1K book boxing (layout 9, experience ablation): point, grasp, carry around obstacles, and place one book into the box (native Q = 1/6, 0.167).'],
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
  bind('.architecture',i=>{
    $('.architecture').dataset.branch=i;
    $('#pi-arch-detail').textContent=tr(...[
      ['相机和帧号把点选绑定到操作者看到的那一帧。用户同时可以指定这次纠正是否适用于以后。','A point refers to the frame the operator saw. A separate scope field determines whether a correction applies to future episodes.'],
      ['连续抓取失败时，控制器检查还能否提问。得到纠正后，它只回退出错的分支。','After repeated failed grasps, the controller checks the question budget. A correction rolls back only the failed branch.'],
      ['Ora 以动作块连续输出离散动作码。收到点选后，控制器丢弃还没发出的旧动作。','Ora streams chunks of discrete action codes. A new point invalidates the commands still waiting in the queue.'],
      ['Qwen 结合近期图像与历史动作摘要逐步规划。每一步结束后，执行器把结果反馈给模型。','Qwen plans from recent views and a summary of earlier actions. The executor reports the outcome after each step.']
    ][i]);
  });
  const slider=$('#pi-kv-slider');
  bind('#policies',i=>{
    function budget() {
      const t=+slider.value, old=Math.max(t-3,0);
      $('#pi-kv-turn').textContent=tr('第 '+t+' 轮','Turn '+t);
      const blocks=$('#pi-kv-blocks');
      const previous=new Set([...blocks.children].map(el=>el.textContent));
      blocks.replaceChildren();
      function add(name,cls='') {
        const tag=document.createElement('span');
        tag.className=cls; tag.textContent=name;
        if(!previous.has(name))tag.classList.add('changed');
        blocks.append(tag);
      }
      add(tr('指令','Instruction'));
      if(i) {
        add(tr('首帧','Frame 0'));
        if(old)add('T1–'+old+tr(' · 压缩摘要',' · summary'),'fold');
        for(let n=old+1;n<=t;n++)add('T'+n+' · RGB + BEV');
      } else {
        add(tr('递归状态','Recurrent state'));
        if(t>1)add('T1–'+(t-1)+tr(' · 动作 KV 已释放',' · action KV evicted'),'past');
        if(t>=5)add(tr('对话','Dialogue')+' × '+Math.floor(t/5),'fold');
        add('T'+t+' · RGB + FSQ');
      }
      const raw=i?2100+t*2650:1150+t*980+Math.floor(t/5)*240;
      const kept=i?2100+Math.min(t,3)*1650+old*42:1150+980+Math.floor(t/5)*240;
      const meter=$('#kv-ratio');
      meter.style.setProperty('--retained',kept/raw);
      meter.setAttribute('aria-valuenow',Math.round(100*kept/raw));
      meter.title=Math.round(100*kept/raw)+tr('% 已保留','% retained');
      $('#pi-kv-note').textContent=tr('未压缩 '+raw+'，保留 '+kept+' 个词元。','Retained '+kept+' of '+raw+' tokens. ')+(i?
        tr('保留首帧和最近三帧，较早的动作压缩为 JSON 摘要。','Keep the first frame and three recent views. Fold older actions into a JSON summary.'):
        tr('每轮释放动作的注意力缓存，由递归状态延续运动历史。','Release the action attention cache each turn. The recurrent state carries motion history forward.'));
    }
    slider.oninput=budget;budget();
  });

  // Only show a comparison where both arms of the experiment were measured.
  function charts() {
    const {gains,regressions,rate,baseRate,noInput,count,tasks}=window.abcResults;
    const abc=['抽屉','计数','装盘','分类','抓取'].map((z,i)=>{
      return [tr(z,['Drawer','Count','Rack','Sort','Clutter'][i]),tasks[i].baseRate,tasks[i].rate];
    });
    const dojo=[[tr('排列','Align'),0,100],[tr('堆叠','Stack'),0,100],[tr('拾取','Pick up'),0,0]];
    const r1=[[tr('开发','Dev'),0,25],['303',0,100/6],[tr('310对照','310 Ab'),100/6,100/6],[tr('4任务','4-Task'),0,0]];
    return [
      [tr('交互后，成功率变了多少？','How much did success change?'),tr('ABC 新增 '+gains.length+' 局成功，退步 '+regressions+' 局。RoboDojo 有 7 局从失败变为成功。','ABC gained '+gains.length+' successes with '+regressions+' regressions. RoboDojo gained seven in 11 pairs.'),tr('整局成功率','Episode success'),[['ABC',baseRate,rate],['RoboDojo',0,700/11]]],
      [tr('哪些任务仍然失败？','Which tasks still failed?'),tr('排列 4/4，堆叠 3/3，拾取 0/4。单独的拾取复测不计入这 11 组。','Align 4/4, stack 3/3, pick up 0/4. The separate pickup retest is excluded.'),tr('RoboDojo · 成功率','RoboDojo · success'),dojo],
      [tr('有多少局需要干预？','How often did the operator intervene?'),tr('ABC 有 '+noInput+' 局没有外部输入。另测中文提问判断，准确率 19/20，精确率 9/9。',noInput+' ABC episodes had no input. On a separate Chinese test, 19/20 decisions were correct and all 9 questions were warranted.'),tr('无干预比例与提问判断','Autonomy and question selection'),[[tr('无干预','No input'),null,100*noInput/count,noInput+'/'+count],[tr('准确率','Accuracy'),null,95,'19/20'],[tr('精确率','Precision'),null,100,'9/9']]],
      [tr('移动操作完成了多少子目标？','How far did the mobile robot get?'),tr('开发 301/302 均值 0.25，回归 303 和 310 对照均达 1/6；但冻结版 4 任务正式复测两组均 0/4（推理 −29.3%）。','Dev 301/302 averaged 0.25 and 303/310 ablation reached 1/6, while the frozen 4-task formal run was 0/4 on both arms (−29.3% calls).'),tr('R1 Pro · 子目标进度','R1 Pro · subgoal progress'),r1],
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
  new ResizeObserver(render).observe($('#pi1-emb-svg').parentNode);
  render();onLanguage(render);
};
