'use strict';
window.createLoop=function({$,tr,onLanguage,choices,motion,tooltip,playButton,clamp}){
  const root=$('#loop'),video=$('#scene-film'),seek=$('#loop-seek'),play=$('#loop-play');
  const trigger=$('#trigger'),pane=$('.film-pane'),reticle=$('#reticle'),crop=$('#crop');
  const rail=$('#tokens'),marks=$('#loop-marks'),speed=$('#speed');
  // Source-time landmarks, in seconds. The intervention is a what-if in the
  // twin. The clip actually shows a box on the fruit before it is picked up.
  const clips=[
    {dir:'omni%20harness/demo/',src:'Point',poster:'Ora',marks:[5.5,14.6,15.464,20.5],end:22.1,view:[.035,.108,.608,.73],pin:[6.55,.324,.556]},
    {dir:'omni%20harness/demo/',src:'Ora',poster:'Ora',marks:[2.25,4.1,5.55,19.95],end:20.8,view:[.035,.12,.615,.735],pin:[5.55,.238,.46]},
    {dir:'omni%20harness/demo/',src:'Demo4',poster:'Demo4',marks:[48,61.9,64,73],end:76,view:[.063,.109,.57,.76],pin:[62.2,.493,.49]}
  ];
  const qwenMemClip={dir:'qwen%20harness/demo/',src:'R1-Memory',posterDir:'qwen%20harness/docs/',poster:'r1-books',marks:[1.5,10.5,22.0,40.0],end:50.0,view:[0,0,1,1],pin:[999,0,0]};
  const activeClip=(i=mode)=>i===2&&qwen?qwenMemClip:clips[i];
  let mode=0,clip=clips[0],time=clip.marks[0],choice=0,habit=false,qwen=false;
  let visible=false,wantsPlay=!motion.matches,frame=0,phase=-1,rate=1,ready=false,failed=false;
  const set=(id,str)=>{const el=$('#'+id);if(el.textContent!==str)el.textContent=str};
  const show=(id,yes)=>{$('#'+id).hidden=!yes};
  const flow=$('#flow'),networks=[...flow.querySelectorAll('.topology')];
  const packetLayer=$('#packets'),cut=$('#cut-line'),queue=[...flow.querySelectorAll('.queued rect')];
  let routes=[],layout='';
  function circuit(){
    const fold=mode===2&&qwen;
    const key=mode+'/'+fold;
    // Only measure the displayed paths, after switching the SVG groups.
    if(layout!==key){
      layout=key;
      networks.forEach((g,i)=>g.style.display=i===mode?'':'none');
      $('#ora-state').style.display=fold?'none':'';
      $('#qwen-state').style.display=fold?'':'none';
      packetLayer.replaceChildren();
      routes=[...networks[mode].querySelectorAll('[data-at]')]
        .filter(path=>!path.closest(fold?'#ora-state':'#qwen-state'))
        .map(path=>{
          const token=document.createElementNS(flow.namespaceURI,'g');
          token.setAttribute('class',path.classList.contains('rollback')?'cut-pulse':
            path.matches('.side,.route')?'memory-pulse':'input-pulse');
          for(const radius of [7,4.5,3]){
            const dot=document.createElementNS(flow.namespaceURI,'circle');
            dot.setAttribute('r',radius);
            token.append(dot);
          }
          packetLayer.append(token);
          return {path,token,length:path.getTotalLength(),
            delay:Number(path.dataset.delay||0),once:path.hasAttribute('data-once')};
        });
    }
    flow.dataset.phase=phase;
    routes.forEach(r=>{
      r.active=r.path.dataset.at.includes(phase);
      r.token.style.display=r.active?'':'none';
      r.path.classList.toggle('active',r.active);
    });
    const qProbe=mode===1&&qwen;
    const labels=[
      tr('撤销待执行动作，点选坐标和帧号直接进入冻结基座。','Cancel queued actions and route the click and frame directly to the frozen policy.'),
      qProbe?tr('先自主脱困，确认物理僵局后再走独立中文提问沙盒。','Try autonomous recovery first; open the isolated Chinese probe only on confirmed deadlock.'):
        tr('独立探测。目标明确就丢弃旁路，否则只将回答送回主线。','Discard the probe if the target is clear. Otherwise only the answer returns to the policy.'),
      fold?tr('召回场景站位与正反偏置卡，经 2 败熔断门控改写腕视控制器并折叠历史窗口。','Recall scene pose and positive/negative biases with 2-fail quarantine into the wrist servo while folding history.'):
        tr('检索抽屉快照与跨局偏好，保留递归状态。','Recall drawer views and preferences while retaining recurrent state.')
    ];
    flow.setAttribute('aria-label',labels[mode]);
    set('state-name',fold?tr('2 败熔断 · 场景隔离','2-fail fuse · isolated'):qProbe?tr('提问准率 19/20 · 9/9','19/20 acc · 9/9 prec'):tr('递归状态 · GDN','GDN state'));
    set('cache-name',fold||qProbe?tr('折叠后的窗口','Folded window'):tr('全注意力缓存 · KV','Full attention KV'));
    if(mode===0){
      set('queue-status',phase?tr('✕ 撤销旧动作块','✕ Cancel queue'):tr('待执行动作块','Queued actions'));
      set('steer-target',phase?tr('粉碗','Pink bowl'):tr('紫碗','Purple bowl'));
      set('scope-name',habit?tr('写入长期偏好','Save preference'):tr('仅本次','Just once'));
      $('#scope-seal').classList.toggle('kept',habit);
    }else if(mode===1){
      set('probe-gate-label',qProbe?tr('先自主脱困 · 僵局?','Auto-retry · Stuck?'):tr('歧义 / 受阻判断','Unclear or stuck?'));
      set('probe-tape-label',qProbe?tr('独立中文提问沙盒','Isolated CN Probe'):tr('独立旁路 Tape()','Isolated Tape()'));
      set('probe-ask-label',qProbe?tr('二选一绕行提问','Ask detour choice'):tr('向人提问','Ask which bowl'));
      set('ask-left',qProbe?tr('1 左绕行','1 Left'):tr('1 左碗','1 Left'));
      set('ask-right',qProbe?tr('2 右绕行','2 Right'):tr('2 右碗','2 Right'));
      set('probe-zero-label',qProbe?tr('主窗口 +0','Window +0'):tr('主缓存 +0','Main KV +0'));
      set('probe-model',tr('冻结 · ','Frozen · ')+(qProbe?'Qwen 27B':'Ora 9B'));
      set('probe-target',phase<2?tr('等待目标','Await target'):qProbe?(choice?tr('右绕行后抓取','Right detour & grasp'):tr('左绕行后抓取','Left detour & grasp')):(choice?tr('放入右碗','Place in right bowl'):tr('放入左碗','Place in left bowl')));
      $('#ask-left').classList.toggle('chosen',phase>=2&&!choice);
      $('#ask-right').classList.toggle('chosen',phase>=2&&!!choice);
    }else{
      set('episode-store',fold?tr('Scene 站位 · 0 串台','Scene pose · 0 leak'):tr('本局空间快照','Scene snapshot'));
      set('pref-store',fold?tr('正反偏置 · 2 败熔断','Pos/Neg · 2-fail fuse'):tr('跨局偏好卡','Saved preference'));
      set('recall-op',fold?tr('编译腕视控制器偏置','Compile servo bias'):tr('召回抽屉局部图','Recall drawer crop'));
      set('transfer-model',tr('冻结基座 · ','Frozen backbone · ')+(fold?'Qwen 27B':'Ora 9B'));
    }
  }
  function animateCircuit(progress,gate){
    // All geometry is a function of video time, so rewind restores the queue.
    if(mode===0){
      const removal=motion.matches?Number(phase>0):gate;
      cut.style.strokeDashoffset=46*(1-clamp(removal*8));
      queue.forEach((block,i)=>block.classList.toggle('cancelled',removal>(2-i)*.25));
    }
    const elapsed=time-clip.marks[phase];
    for(const {active,path,token,length,delay,once} of routes){
      if(!active)continue;
      const travel=phase===1?gate:once?elapsed:(elapsed/Math.max(.85,length/165))%1;
      const p=motion.matches ? .5:(travel-delay)/(1-delay);
      token.style.display=p<0||p>1?'none':'';
      if(p<0||p>1)continue;
      const pos=path.getPointAtLength(4+(length-8)*p);
      token.setAttribute('transform','translate('+pos.x+' '+pos.y+')');
      token.style.opacity=Math.min(1,p*8,(1-p)*8);
    }
    $('#state-dot').setAttribute('cx',162+245*progress);
  }
  function slot(parent){
    const b=document.createElement('button');
    b.disabled=true;
    b.onpointermove=e=>tooltip(e,b.dataset.tip);
    b.onpointerleave=b.onblur=()=>tooltip(null,'');
    b.onfocus=b.onclick=()=>{
      const r=b.getBoundingClientRect();
      tooltip({clientX:r.x,clientY:r.y},b.dataset.tip);
    };
    parent.append(b);return b;
  }
  const cells=Array.from({length:26},()=>slot(rail));
  const isolated=Array.from({length:4},()=>slot($('#probe-tokens')));
  function tokens(gate,decode,verify){
    const transfer=mode===2,fold=transfer&&qwen;
    const kindNames={
      prompt:tr('任务指令','Task instruction'),obs:tr('相机观测','Camera observation'),
      memory:tr('上下文','Context'),action:fold?tr('技能调用','Skill call'):tr('FSQ 动作码','FSQ action code'),
      evict:fold?tr('早期观测已折叠到摘要','Older view folded into a summary'):tr('已从全注意力缓存释放，递归状态保留','Evicted from full attention. Recurrent state retained.'),
      prune:tr('错误分支已回滚，保留之前 75 轮','Stalled branch pruned. 75 prior turns kept.'),
      tape:tr('独立探测，不写入主缓存','Isolated probe, excluded from main KV')
    };
    const obs=fold?tr(['RGB','俯视图','状态'],['RGB','BEV','state']):tr(['头部','左腕','右腕'],['head','left wrist','right wrist']);
    let i=0;
    function emit(kind,detail){
      const b=cells[i++];
      b.className=kind;
      const tip=String(i).padStart(2,'0')+' · '+kindNames[kind]+(detail?' · '+detail:'');
      b.dataset.tip=tip;b.setAttribute('aria-label',tip);b.disabled=false;
    }
    emit('prompt');emit('prompt');
    obs.forEach(v=>emit(gate>.4?'evict':'obs','t−1 / '+v));
    for(let j=0;j<5;j++)emit(gate>.15?(mode===0?'prune':'evict'):'action','t−1 / '+(j+1));
    if(fold)emit('memory',tr('历史窗口摘要','Folded window'));
    obs.slice(0,1+Math.floor(2*clamp((time-clip.marks[0])/.65))).forEach(v=>emit('obs','t / '+v));
    // A probe runs on its own tape. Only the resolved answer enters the policy context.
    isolated.forEach((b,k)=>{
      b.disabled=mode!==1||gate===0||decode>0||k>Math.floor(gate*4);
      b.className='tape';
      b.dataset.tip='Tape() · '+(k+1)+' · '+kindNames.tape;
      b.setAttribute('aria-label',b.dataset.tip);
    });
    if(mode===1){
      if(decode>0)emit('memory',choice?tr('右碗','right bowl'):tr('左碗','left bowl'));
    }else if(gate>0){
      const context=mode===0?
        tr(['点选坐标','帧号','相机视角',habit?'长期偏好':'仅本次'],
           ['Click coordinates','Frame ID','Camera view',habit?'Persistent scope':'This episode']):
        [tr('当前任务','Current task'),fold?tr('三维锚点','3D anchor'):tr('抽屉快照','Drawer crop'),
          tr('跨局偏好卡','Saved preference'),fold?tr('重投影位置','Reprojected point'):tr('抽屉位置','Drawer location')];
      context.slice(0,1+Math.floor(gate*3)).forEach(detail=>emit('memory',detail));
    }
    if(decode>0){
      for(let j=0;j<Math.ceil(decode*(fold?2:5));j++)emit(verify>.42?'evict':'action',fold?tr(['规划','执行'],['plan','execute'])[j]:(j+1)+' / 5');
      if(mode===0&&habit)emit('memory',tr('长期规则 · 红果 → 粉碗','Persistent rule · fruit → pink'));
    }
    if(verify>0)obs.slice(0,Math.ceil(verify*3)).forEach(v=>emit('obs','t+1 / '+v));
    while(i<cells.length)cells[i++].disabled=true;
  }
  function narration(){
    const pro=mode===1,transfer=mode===2,fold=transfer&&qwen,qProbe=pro&&qwen;
    const endChoice=choice?tr(qProbe?'右绕行':'右碗',qProbe?'right detour':'right bowl'):tr(qProbe?'左绕行':'左碗',qProbe?'left detour':'left bowl');
    const lines=fold?[
      ['首轮完成抓空避坑与成功站位写入 SQLite。','Trial 1 writes verified poses and failure avoidance cards to SQLite.'],
      ['第 2 轮零输入召回 scene 站位，跨任务 0 串台。','Trial 2 recalls scene pose with zero human input and zero cross-task leak.'],
      ['将正反记忆直接编译为 6-DoF 腕视控制器偏置。','Compile positive/negative cards directly into 6-DoF wrist-servo bias.'],
      ['闭环验收持稳（Q = 2/6）；错配旧卡连败 2 次自动熔断。','Verified zero-input hold (Q = 2/6); mismatched cards auto-quarantine after 2 fails.']
    ]:qProbe?[
      ['底盘遇障或深度无效时，先由本地控制器自主尝试脱困。','On occlusion or invalid depth, the local controller retries autonomously first.'],
      ['确认物理僵局后，独立中文沙盒过滤遮罩并生成二选一问题。','On confirmed deadlock, the isolated Chinese probe filters masks and asks a 2-option question.'],
      ['收到回答后销毁沙盒，主窗口零污染继续推进。','Dispose of the probe immediately after the answer; zero tokens pollute the sliding window.'],
      ['中文提问判断实测准率 19/20，精确率 9/9。','Chinese probing benchmark: 19/20 accuracy and 9/9 precision.']
    ]:mode===0?[
      ['操作者框选红果，右臂开始抓取。','The operator marks the red fruit. The right arm picks it up.'],
      ['模拟改道，撤销未发出的动作。','Simulated redirect. Cancel the pending commands.'],
      ['解码新目标，右臂转向粉碗。','Decode the new target and move to the pink bowl.'],
      ['检查果实位置与夹爪开合。','Check the placement and gripper opening.']
    ]:pro?[
      ['已选中红果，尚未说明用哪个碗。','The fruit is known. The bowl is unspecified.'],
      ['在独立上下文中判断是否需要提问。','Test for ambiguity in an isolated context.'],
      ['收到回答，左臂开始抓取。','The answer grounds the next grasp.'],
      ['核对放置位置，保存偏好。','Check placement and retain the preference.']
    ]:[
      ['搜索时记下相邻抽屉里的物品。','Save an incidental view during search.'],
      ['新任务匹配到先前的抽屉快照。','The next request matches a saved drawer view.'],
      ['根据当前画面重新定位把手。','Locate the handle again in the current view.'],
      ['回到目标抽屉，检查抓取结果。','Return to the remembered drawer and check the grasp.']
    ];
    const trace=mode===0?[
      ['原录像中，操作者在抓取前框选红果，机械臂朝紫碗方向推进。','The recorded box selects the red fruit as the arm starts toward the purple bowl.'],
      ['点选粉碗触发 8 ms 中断围栏，撤销待执行动作块 82–84，实测 864 ms 完成改向。','Click on pink triggers the 8 ms cancel fence, pruning chunks 82–84 for an 864 ms redirect.'],
      ['新观测与点选一同输入冻结策略，5 个 FSQ 码解出下一段改向轨迹。','The frozen policy reads the view and point. Five FSQ codes specify the redirected chunk.'],
      ['红果稳妥落入粉碗。检查下一局是否仍应沿用这个目标偏好。','The fruit lands in the pink bowl. Check whether this target should persist across episodes.']
    ]:qProbe?[
      ['先过滤自遮挡与无效深度，避免误触发提问。','Filter self-occlusion and invalid depth first to avoid false questions.'],
      ['自主重试仍僵局时才挂起独立沙盒，与自然指令共享每局 2 次预算。','Only open the isolated probe after retries stall; shares the 2-question episode budget.'],
      ['操作者选定'+endChoice+'，沙盒立即销毁，方向约束直接注入控制器。','Operator selects '+endChoice+'. Sandbox is disposed and direction enters the controller.'],
      ['独立中文提问评测 19/20 准确、9/9 精确，主滑动窗口新增对话词元为 0。','19/20 accuracy and 9/9 precision on Chinese probing; 0 dialogue tokens added to main window.']
    ]:pro?[
      ['左碗和右碗都符合要求，仅靠相机画面无法判断用户偏好。','Both bowls are valid. Camera views alone cannot resolve the user preference.'],
      ['在独立 Tape() 旁路检查歧义，机器向操作者发问“放哪个碗？”','Isolated Tape() checks for missing preference and asks “Which bowl should I use?”'],
      ['操作者选择'+endChoice+'，独立探测上下文立即释放，主缓存 0 污染。','Selected '+endChoice+'. The probe context is immediately freed with 0 main-KV leakage.'],
      ['核对腕部画面和夹爪状态，下一局可零输入沿用这个偏好。','Check the wrist view and gripper. The saved preference guides future episodes with zero input.']
    ]:fold?[
      ['右侧为真实 route-310 第 2 轮录像（R1-Memory.mp4），全程 0 人工输入、0 提问。','Right: real route-310 trial 2 recording (R1-Memory.mp4) with 0 human inputs or questions.'],
      ['scene 站位卡严格按场景隔离（310 → 306 实测 0 串台），global 偏置卡跨轮复用。','Scene pose cards stay isolated (0 leakage 310 → 306); global bias cards transfer across trials.'],
      ['正反记忆直接编译为腕视近场偏移（±3.5 cm），打破纯文本 RAG 听而不做的断点。','Positive/negative cards compile directly into wrist-servo bias, closing the text-RAG gap.'],
      ['腕图随动与夹爪阻力闭环验收才写库；错配旧卡连败 2 次自动熔断隔离并回退默认。','Verified by wrist tracking & gripper resistance; mismatched cards auto-quarantine after 2 fails.']
    ]:[
      ['Ora 在搜索卷笔刀时看到了马克笔，保存局部快照。','Ora sees the marker while looking for a sharpener and saves a crop.'],
      ['任务变为寻找马克笔。记忆检索返回右边柜子的中层抽屉。','The marker is requested. Retrieval points to the middle drawer on the right.'],
      ['用当前观测核对抽屉和把手，再接近目标。','Verify the drawer and handle against the live view before reaching.'],
      ['复用的是物品位置。抓取动作由当前画面重新生成。','Reuse the location. Generate a fresh grasp from the current view.']
    ];
    set('step-note',tr(...lines[phase]));
    set('stage-id',String(phase+1).padStart(2,'0')+' / 04');
    set('explanation',tr(...trace[phase]));
    set('state-change',mode===0?
      (habit?tr('写入偏好 · 红果 → 粉碗','Commit rule · red fruit → pink bowl'):tr('仅本局有效 · 不写入偏好','Episode only · no preference write')):
      qProbe?(phase===1?tr('中文沙盒 · 准率 19/20','CN Probe · 19/20 acc'):tr('主滑动窗口新增词元 0','Main window · 0 probe tokens')):
      pro?(phase===1?'Tape() · 1/2':tr('主缓存新增探测词元 0','Main KV · 0 probe tokens')):
      fold?tr('零输入 Q = 2/6 · 2 败自动熔断','Zero-input Q = 2/6 · 2-fail quarantine'):tr('抽屉快照 · 右柜中层','Saved view · middle drawer on the right'));
    set('framing',fold?tr('R1 录像 ↗','R1 scene ↗'):tr('Ora 录像 ↗','Ora scene ↗'));
    circuit();
    [...marks.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===phase));
    show('probe-lane',pro);
    show('answers',pro&&phase===1);
    if(mode!==2||phase===0)crop.hidden=true;
  }
  function paint(){
    const [a,b,d,v]=clip.marks;
    const progress=clamp((time-a)/(clip.end-a));
    const gate=clamp((time-b)/(d-b)), decode=clamp((time-d)/Math.min(.9,v-d)), verify=clamp((time-v)/.58);
    const next=time<b?0:time<d?1:time<v?2:3;
    if(phase!==next){phase=next;narration()}
    seek.value=time;
    set('loop-time',time.toFixed(2)+' s');
    const simulated=mode===0&&phase===1;
    const [pin,x,y]=simulated?[b+.3,.236,.453]:clip.pin,[l,t,w,h]=clip.view;
    reticle.classList.toggle('simulated',simulated);
    reticle.hidden=Math.abs(time-pin)>.67||pane.classList.contains('full')||failed;
    if(!reticle.hidden){
      reticle.style.left=100*(x-l)/w+'%';reticle.style.top=100*(y-t)/h+'%';
      reticle.style.scale=motion.matches?'1':String(.9+Math.abs(time-pin)*.6);
    }
    animateCircuit(progress,gate);
    const stamp=[mode,phase,habit,qwen,choice,Math.floor((time-a)*3),Math.floor(gate*3),Math.ceil(decode*5),Math.ceil(verify*3)].join('/');
    if(stamp!==rail.dataset.stamp){tokens(gate,decode,verify);rail.dataset.stamp=stamp}
  }
  function jump(value){
    time=Math.max(clip.marks[0],Math.min(clip.end,value));
    if(ready)video.currentTime=time;
    paint();
  }
  function tick(){
    if(video.paused||!visible)return;
    if(!video.seeking)time=video.currentTime;
    if(time>=clip.end){wantsPlay=false;sync();jump(clip.end);return}
    paint();frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);
    if(wantsPlay&&visible&&ready&&!document.hidden){
      video.playbackRate=rate;
      video.play().catch(e=>{if(e.name!=='AbortError'){wantsPlay=false;sync()}});
      frame=requestAnimationFrame(tick);
    }else video.pause();
    playButton(play,wantsPlay);
  }
  function step(value){
    wantsPlay=false;sync();jump(value);
  }
  function refresh(){
    phase=-1;rail.dataset.stamp='';
    const names=tr(['输入','门控','解码','核验'],['Prefill','Gate trigger','Decode','Verified']);
    marks.replaceChildren(...names.map((name,i)=>{
      const b=document.createElement('button');b.textContent=name;
      b.onclick=()=>step(clip.marks[i]+(i===0?0:.12));return b;
    }));
    playButton(play,wantsPlay);paint();
  }
  function colorRail(){
    const [a,b,d,v]=clip.marks;
    const pct=t=>100*(t-a)/(clip.end-a)+'%';
    seek.style.setProperty('--rail','linear-gradient(90deg,#a3c1e0 '+pct(b)+',#f4cd5c '+pct(b)+' '+pct(d)+',#e6947a '+pct(d)+' '+pct(v)+',#a5c78e '+pct(v)+')');
  }
  // Fit the recorded workspace without stretching the camera image. Keep the
  // reticle in the same source coordinates even after a viewport change.
  function frameScene(){
    const base=activeClip();
    let [x,y,w,h]=base.view;
    if(ready&&video.videoWidth&&pane.clientHeight){
      const aspect=pane.clientWidth*video.videoHeight/(pane.clientHeight*video.videoWidth);
      const width=Math.min(w,h*aspect),height=width/aspect;
      x+=(w-width)/2;y+=(h-height)/2;w=width;h=height;
    }
    clip.view=[x,y,w,h];
    Object.assign(video.style,{width:100/w+'%',height:100/h+'%',left:-100*x/w+'%',top:-100*y/h+'%'});
  }
  let paneRaf=0;
  new ResizeObserver(()=>{cancelAnimationFrame(paneRaf);paneRaf=requestAnimationFrame(()=>{frameScene();paint()})}).observe(pane);
  function load(i){
    mode=i;const base=activeClip(i);clip={...base,marks:[...base.marks]};choice=0;ready=failed=false;crop.hidden=true;
    video.pause();time=clip.marks[0];seek.min=time;seek.max=clip.end;
    show('scope',mode===0);show('runtime-peek',mode===1||mode===2);
    document.querySelectorAll('#answers button').forEach(b=>b.setAttribute('aria-pressed','false'));
    frameScene();
    colorRail();
    video.poster='./'+(clip.posterDir||clip.dir)+clip.poster+'.jpg';
    video.src='./'+clip.dir+clip.src+'.mp4';
    video.preload=visible?'auto':'none';
    video.load();refresh();
  }
  video.onloadedmetadata=()=>{ready=true;frameScene();jump(time);sync()};
  video.onplaying=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(tick)};
  video.onerror=()=>{
    failed=true;wantsPlay=false;sync();
    set('step-note',tr('当前浏览器无法播放录像，可拖动查看机制。','Video unavailable. Scrub to inspect the model.'));
  };
  function capture(){
    if(mode!==2||qwen||time<62||time>76||video.readyState<2||video.seeking)return;
    // The recorded recall card stays in the sidebar during the marker search.
    const w=video.videoWidth,h=video.videoHeight;
    const expanded=time>=62.7&&time<63.5;
    const [x,y,size]=expanded?[.716,.49,.15]:[.68,.64,.056];
    crop.getContext('2d').drawImage(video,w*x,h*y,w*size,w*size,0,0,112,112);
    crop.hidden=false;
  }
  video.ontimeupdate=video.onseeked=capture;
  choices('#modes',i=>{wantsPlay=!motion.matches;load(i)});
  choices('#scope',i=>{habit=!!i;refresh()});
  choices('#runtime-peek',i=>{qwen=!!i;if(mode===2)load(2);else refresh()});
  function intervene(answer){
    choice=answer;phase=-1;
    if(mode===0){
      // During the lift a live click replaces the scheduled gate event.
      const cut=time>=12&&time<=16?time:14.6;
      clip.marks[1]=cut;clip.marks[2]=cut+.864;
      colorRail();
    }
    wantsPlay=!motion.matches;
    jump(clip.marks[mode===1?2:1]+(motion.matches ? .34:.035));sync();
  }
  choices('#answers',intervene);
  trigger.onclick=()=>{
    if(mode===1){
      phase=-1;
      step(clip.marks[1]+.83);
    }else intervene(0);
  };
  $('#framing').onclick=e=>{
    e.currentTarget.setAttribute('aria-pressed',pane.classList.toggle('full'));paint();
  };
  seek.oninput=()=>step(+seek.value);
  play.onclick=()=>{
    if(time>=clip.end-.01)jump(clip.marks[0]);
    wantsPlay=!wantsPlay;sync();
  };
  speed.onclick=()=>{
    rate=rate===1 ? .5:rate===.5 ? .125:1;
    speed.textContent=rate===.125?'1/8×':rate+'×';video.playbackRate=rate;
  };
  motion.addEventListener('change',()=>{if(motion.matches)step(time)});
  document.addEventListener('visibilitychange',sync);
  for(const v of [$('#pi-video'),$('#drawer-film')].filter(Boolean))v.addEventListener('play',()=>{wantsPlay=false;sync()});
  new IntersectionObserver(([e])=>{
    visible=e.isIntersecting;
    if(visible){
      if(!ready&&video.preload==='none'){video.preload='auto';video.load()}
      paint();
    }
    sync();
  },{rootMargin:'40px'}).observe(root);
  load(0);onLanguage(refresh);
};
