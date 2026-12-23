'use strict';
window.createLoop=function({$,tr,onLanguage,choices,motion,tooltip,playButton,clamp}){
  const root=$('#loop'),video=$('#scene-film'),seek=$('#loop-seek'),play=$('#loop-play');
  const trigger=$('#trigger'),pane=$('.film-pane'),reticle=$('#reticle'),crop=$('#crop');
  const rail=$('#tokens'),marks=$('#loop-marks'),speed=$('#speed'),board=$('#arch-board');
  const clips=[
    {dir:'omni%20harness/demo/',src:'Point',poster:'Ora',marks:[5.5,14.6,15.464,20.5],end:22.1,view:[.035,.108,.608,.73],pin:[6.55,.324,.556]},
    {dir:'omni%20harness/demo/',src:'Ora',poster:'Ora',marks:[2.25,4.1,5.55,19.95],end:20.8,view:[.035,.12,.615,.735],pin:[5.55,.238,.46]},
    {dir:'omni%20harness/demo/',src:'Demo4',poster:'Demo4',marks:[48,61.9,64,73],end:76,view:[.063,.109,.57,.76],pin:[62.2,.493,.49]}
  ];
  const qwenMemClip={dir:'qwen%20harness/demo/',src:'R1-Memory',posterDir:'qwen%20harness/docs/',poster:'r1-books',marks:[1.5,10.5,22.0,40.0],end:50.0,view:[0,0,1,1],pin:[999,0,0]};
  const activeClip=(i=mode)=>i===2&&qwen?qwenMemClip:clips[i];
  let mode=0,clip=clips[0],time=clip.marks[0],choice=0,habit=false,qwen=false;
  let visible=false,wantsPlay=!motion.matches,frame=0,phase=-1,rate=1,ready=false,failed=false;
  const set=(id,str)=>{const el=$('#'+id);if(el&&el.textContent!==str)el.textContent=str};
  const show=(id,yes)=>{const el=$('#'+id);if(el)el.hidden=!yes};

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
  function tip(kind,index){
    const names={
      prompt:tr('任务指令 · 固定在缓存开头','Task prompt · pinned at the front of the cache'),
      obs:tr('相机观测 · 只保留最近几帧','Camera observation · recent frames only'),
      memory:mode===1?tr('操作者回答 · 仅此项回到主缓存','Operator answer · the only probe token kept'):
        tr('记忆条目 · 来自早期画面或偏好卡','Memory item · earlier view or saved rule'),
      action:tr('已解码动作块 · 发往机械臂','Decoded action chunk · sent to the arm'),
      evict:tr('已释放的旧观测 · 防止缓存无限增长','Evicted old frame · keeps context bounded'),
      prune:tr('已回滚的旧分支 · 点选后从主缓存移除','Rolled-back branch · removed after redirect'),
      tape:tr('独立旁路 Tape() · 仅用于提问检查，用完即清空','Isolated Tape() · used for probe checks, then freed')
    };
    return (index?index+' · ':'')+names[kind];
  }
  function paintLane(buttons,list){
    buttons.forEach((b,i)=>{
      const kind=list[i];b.disabled=!kind;
      if(!kind){b.className='';b.dataset.tip='';b.removeAttribute('aria-label');return}
      b.className=kind;b.dataset.tip=tip(kind,i+1);b.setAttribute('aria-label',b.dataset.tip);
    });
  }
  function tokens(gate,decode,verify){
    const out=['prompt','prompt'];
    if(mode===0){
      const cut=phase>0,done=phase>1,steps=Math.min(5,1+Math.floor((time-clip.marks[0])/2.2));
      for(let i=0;i<steps;i++)out.push(i<steps-1?'evict':'obs');
      for(let i=0;i<4;i++)out.push(cut?'prune':'action');
      if(cut)out.push('obs','memory');
      if(done)for(let i=0;i<Math.ceil(decode*5);i++)out.push('action');
      if(phase===3)for(let i=0;i<Math.ceil(verify*2);i++)out.push('obs');
      paintLane(isolated,[]);
    }else if(mode===1){
      out.push('obs','obs');
      if(phase===1)paintLane(isolated,['obs','tape','tape',gate>.55?'tape':''].filter(Boolean));
      else paintLane(isolated,[]);
      if(phase>=2){
        out.push('memory');
        for(let i=0;i<Math.ceil(decode*4);i++)out.push('action');
      }
      if(phase===3)out.push('obs');
    }else{
      if(qwen){
        out.push('evict','evict','memory','memory','obs');
        if(phase>=1)out.push('memory');
        if(phase>=2)for(let i=0;i<Math.ceil(decode*4);i++)out.push('action');
        if(phase===3)out.push('obs');
      }else{
        out.push('evict','evict','evict','memory','obs');
        if(phase>=1)out.push('memory');
        if(phase>=2)for(let i=0;i<Math.ceil(decode*5);i++)out.push('action');
        if(phase===3)out.push('obs');
      }
      paintLane(isolated,[]);
    }
    paintLane(cells,out);
  }

  /* Pure Component-Driven Runtime Inspector (ZERO hand-drawn SVG flowcharts!) */
  function renderBoard(progress,gate){
    if(!board)return;
    const fold=mode===2&&qwen, qProbe=mode===1&&qwen;
    const fill=$('#state-fill');
    if(fill)fill.style.width=(clamp(progress)*100).toFixed(1)+'%';

    set('state-name',fold?tr('场景隔离 · 连错停用','Isolated · auto-retire'):qProbe?tr('提问准率 19/20 · 9/9','19/20 acc · 9/9 prec'):tr('递归状态 · GDN','GDN state'));
    set('cache-name',fold||qProbe?tr('折叠窗口 · Token 轨道','Folded window · tokens'):tr('注意力缓存 · KV 轨道','Attention KV · tokens'));

    const key=[mode,phase,habit,qwen,choice,document.documentElement.lang].join('|');
    if(board.dataset.key===key){
      if(mode===0){
        const removal=motion.matches?Number(phase>0):gate;
        board.querySelectorAll('.ab-chunk.queued').forEach((el,i)=>{
          el.classList.toggle('cancelled',removal>(2-i)*.25);
        });
      }
      return;
    }
    board.dataset.key=key;

    if(mode===0){
      const cut=phase>0;
      const decoded=phase>=2;
      const targetTxt=cut?tr('粉碗（新目标）','Pink bowl (new)'):tr('紫碗（旧轨迹）','Purple bowl (old)');
      const scopeTxt=habit?tr('写入长期偏好 · 以后都这样','Save preference · always'):tr('仅本局有效 · 不写长期记忆','Episode only · no write');
      board.innerHTML=`
        <div class="ab-card ${cut?'ab-warn':''}">
          <div class="ab-head">
            <span class="ab-kicker">01 · ${tr('动作队列与 8 ms 围栏','Action Queue & 8 ms Fence')}</span>
            <span class="v-pill ${cut?'quarantined':'active'}">${cut?tr('已撤销 #82–84 · 864 ms 改向','CANCELLED #82–84 · 864 ms'):tr('30 Hz 连续输出中','30 Hz STREAMING')}</span>
          </div>
          <div class="ab-chunks">
            <span class="ab-chunk kept"><b>#81</b><small>${tr('保留执行','KEEP')}</small></span>
            <span class="ab-fence ${cut?'live':''}">${cut?tr('8 ms 围栏','8 ms FENCE'):'→'}</span>
            <span class="ab-chunk queued ${cut?'cancelled':''}"><b>#82</b><small>${cut?tr('撤销','DROP'):tr('排队','QUEUE')}</small></span>
            <span class="ab-chunk queued ${cut?'cancelled':''}"><b>#83</b><small>${cut?tr('撤销','DROP'):tr('排队','QUEUE')}</small></span>
            <span class="ab-chunk queued ${cut?'cancelled':''}"><b>#84</b><small>${cut?tr('撤销','DROP'):tr('排队','QUEUE')}</small></span>
          </div>
        </div>
        <div class="ab-split">
          <div class="ab-card ${phase===1?'ab-focus':''}">
            <div class="ab-head"><span class="ab-kicker">02 · ${tr('输入与作用域绑定','Input & Scope Binding')}</span></div>
            <dl class="ab-kv">
              <div><dt>${tr('绑定帧','Frame')}</dt><dd><code>cam_head · #146</code></dd></div>
              <div><dt>${tr('点选坐标','Click')}</dt><dd><code>${cut?'(u: 0.24, v: 0.45)':'—'}</code></dd></div>
              <div class="${habit?'hi':''}"><dt>${tr('生效范围','Scope')}</dt><dd>${scopeTxt}</dd></div>
            </dl>
          </div>
          <div class="ab-card ${decoded?'ab-ok':''}">
            <div class="ab-head">
              <span class="ab-kicker">03 · ${tr('冻结基座解码','Frozen Policy Decode')}</span>
              <span class="v-pill ${decoded?'active':'standby'}">Ora 9B · Frozen</span>
            </div>
            <div class="ab-fsq">
              <span>FSQ</span>
              ${[62,88,45,94,76].map((h,i)=>`<i class="${decoded?'live':''}" style="--h:${decoded?h:26}%;--d:${i*60}ms"></i>`).join('')}
            </div>
            <div class="ab-target ${decoded?'ok':''}">
              <span>${tr('执行目标','Target')}</span>
              <b>${targetTxt}</b>
            </div>
          </div>
        </div>`;
    }else if(mode===1){
      const asked=phase===1, resolved=phase>=2;
      const optA=qProbe?tr('1 左绕行','1 Left detour'):tr('1 左碗（粉）','1 Left bowl');
      const optB=qProbe?tr('2 右绕行','2 Right detour'):tr('2 右碗（紫）','2 Right bowl');
      const targetOut=phase<2?tr('等待操作者确认…','Awaiting operator…'):
        qProbe?(choice?tr('右绕行后抓取','Right detour & grasp'):tr('左绕行后抓取','Left detour & grasp')):
        (choice?tr('放入右碗（紫）','Place in right bowl'):tr('放入左碗（粉）','Place in left bowl'));
      board.innerHTML=`
        <div class="ab-card ${asked?'ab-focus':''}">
          <div class="ab-head">
            <span class="ab-kicker">01 · ${tr('三级触发门控','Three-Tier Ask Gate')}</span>
            <span class="v-pill ${asked?'warn':resolved?'active':'standby'}">${asked?tr('命中真歧义 / 僵局','TRIGGERED'):resolved?tr('已放行','CLEARED'):tr('监测中','WATCHING')}</span>
          </div>
          <div class="ab-steps">
            <span class="ab-step ${phase===0?'on':'done'}"><b>01</b> ${tr('清晰直通','Direct')}</span>
            <span class="ab-step ${phase===0?'':'done'}"><b>02</b> ${tr('本地先重试','Retry')}</span>
            <span class="ab-step ${asked?'warn':resolved?'done':''}"><b>03</b> ${tr('临时问一句','Ask once')}</span>
          </div>
        </div>
        <div class="ab-card ab-drawer ${asked?'open':resolved?'freed':''}">
          <div class="ab-head">
            <span class="ab-kicker">02 · ${qProbe?tr('独立中文对话旁路','Isolated CN Dialogue'):'Isolated Tape()'}</span>
            <span class="v-pill ${asked?'warn':resolved?'active':'standby'}">${asked?tr('打开中 · 1/2 预算','OPEN · 1/2'):resolved?tr('已销毁 · 主缓存 +0','FREED · +0 TOK'):tr('休眠','IDLE')}</span>
          </div>
          <div class="ab-prompt-row">
            <span class="ab-q">${qProbe?tr('前方通道被挡住，选哪侧绕行？','Aisle blocked—which detour side?'):tr('检测到两只有效碗，放哪一个？','Two valid bowls—which one?')}</span>
            <div class="ab-opts">
              <span class="ab-opt ${resolved&&!choice?'chosen':''}">${optA}</span>
              <span class="ab-opt ${resolved&&!!choice?'chosen':''}">${optB}</span>
            </div>
          </div>
        </div>
        <div class="ab-card ${resolved?'ab-ok':''}">
          <div class="ab-head">
            <span class="ab-kicker">03 · ${tr('仅回传回答至冻结策略','Answer-Only Policy Handoff')}</span>
            <span class="v-pill ${resolved?'active':'standby'}">${qProbe?'Qwen 27B · 19/20':'Ora 9B · Frozen'}</span>
          </div>
          <div class="ab-target ${resolved?'ok':''}">
            <span>${tr('执行指令','Action')}</span>
            <b>${targetOut}</b>
          </div>
        </div>`;
    }else{
      const recalled=phase>=1, applied=phase>=2;
      board.innerHTML=`
        <div class="ab-split">
          <div class="ab-card ${recalled?'ab-focus':''}">
            <div class="ab-head">
              <span class="ab-kicker">01 · ${tr('双层记忆库','Dual-Tier Memory Store')}</span>
              <span class="v-pill ${recalled?'active':'standby'}">${recalled?tr('已召回','RECALLED'):tr('待检索','READY')}</span>
            </div>
            <dl class="ab-kv">
              <div class="${recalled?'hi':''}"><dt>${fold?'scene:310':tr('本局快照','Episode')}</dt><dd>${fold?tr('书桌站位 · 0 串台','Desk pose · 0 leak'):tr('右柜中层局部图','Right-mid drawer crop')}</dd></div>
              <div class="${applied?'hi':''}"><dt>${fold?'global':tr('偏好卡','Habit')}</dt><dd>${fold?tr('Δx −3.5 cm · 连错停用','Δx −3.5 cm · auto-retire'):tr('跨局物品位置规则','Cross-episode rule')}</dd></div>
            </dl>
          </div>
          <div class="ab-card ${applied?'ab-ok':''}">
            <div class="ab-head">
              <span class="ab-kicker">02 · ${fold?tr('腕部控制器注入','Wrist-Servo Injection'):tr('递归状态保持','Recurrent State')}</span>
              <span class="v-pill ${applied?'active':'standby'}">${fold?'Qwen 27B':'Ora 9B'}</span>
            </div>
            <dl class="ab-kv">
              <div class="${applied?'hi':''}"><dt>${fold?tr('接触偏置','Bias'):tr('画面核对','Verify')}</dt><dd><code>${fold?'dx:-3.5cm dz:-1.2cm':tr('当前把手重定位','Live handle check')}</code></dd></div>
              <div><dt>${fold?tr('窗口控制','History'):tr('状态空间','State')}</dt><dd>${fold?tr('历史折叠 · 0 输入','Folded · 0 input'):tr('GDN 常量递归','Constant GDN')}</dd></div>
            </dl>
          </div>
        </div>
        <div class="ab-card ${phase===3?'ab-ok':''}">
          <div class="ab-head">
            <span class="ab-kicker">03 · ${tr('物理结果验收','Closed-Loop Verification')}</span>
            <span class="v-pill ${phase===3?'active':'standby'}">${phase===3?tr('验收通过','PASSED'):tr('执行中','RUNNING')}</span>
          </div>
          <div class="ab-target ${phase===3?'ok':''}">
            <span>${fold?tr('实测结果','Measured'):tr('复用方式','Reuse')}</span>
            <b>${fold?tr('零输入两件入箱 · 随动 99.85%（Q = 2/6）','Zero-input 2 books · 99.85% hold (Q = 2/6)'):tr('复用抽屉位置，抓取动作按当前画面现算','Reuse drawer location, plan fresh grasp live')}</b>
          </div>
        </div>`;
    }
  }

  function narration(){
    const pro=mode===1,transfer=mode===2,fold=transfer&&qwen,qProbe=pro&&qwen;
    const endChoice=choice?tr(qProbe?'右绕行':'右碗',qProbe?'right detour':'right bowl'):tr(qProbe?'左绕行':'左碗',qProbe?'left detour':'left bowl');
    const lines=fold?[
      ['首轮把验过的站位和避坑偏置写进 SQLite。','Trial 1 writes verified poses and miss offsets to SQLite.'],
      ['第 2 轮零输入读取场景站位，跨任务不串台。','Trial 2 loads scene poses with zero input and zero cross-task leakage.'],
      ['把抓空与成功经验直接写成 6-DoF 腕部控制偏置。','Write verified records directly into 6-DoF wrist-servo offsets.'],
      ['随动和夹力检查通过（Q = 2/6）；失效条目连错 2 次自动停用。','Verified zero-input hold (Q = 2/6); stale cards retire after 2 fails.']
    ]:qProbe?[
      ['底盘遇障或深度无效时，先由本地控制器自己重试。','On occlusion or invalid depth, the local controller retries first.'],
      ['确认卡住后，临时开一段中文对话过滤遮挡并给出二选一问题。','When still stuck, open a temporary Chinese prompt with two clear choices.'],
      ['收到回答后立刻清掉临时对话，不占主窗口。','Clear the temporary dialogue right after the answer; zero tokens added to main window.'],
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
      ['先过滤自遮挡和无效深度，避免误问。','Filter self-occlusion and invalid depth first to avoid false questions.'],
      ['本地重试仍卡住时才开临时对话，每局最多问 2 次。','Only open a temporary dialogue after retries stall; max 2 questions per episode.'],
      ['操作者选定'+endChoice+'，临时对话立刻清空，方向约束交给控制器。','Operator selects '+endChoice+'. Temporary dialogue is cleared and direction passes to the controller.'],
      ['独立中文提问评测 19/20 准确、9/9 精确，主滑动窗口新增对话词元为 0。','19/20 accuracy and 9/9 precision on Chinese probing; 0 dialogue tokens added to main window.']
    ]:pro?[
      ['左碗和右碗都符合要求，仅靠相机画面无法判断用户偏好。','Both bowls are valid. Camera views alone cannot resolve the user preference.'],
      ['在独立 Tape() 旁路检查歧义，机器向操作者发问“放哪个碗？”','Isolated Tape() checks for missing preference and asks “Which bowl should I use?”'],
      ['操作者选择'+endChoice+'，独立探测上下文立即释放，主缓存 0 污染。','Selected '+endChoice+'. The probe context is immediately freed with 0 main-KV leakage.'],
      ['核对腕部画面和夹爪状态，下一局可零输入沿用这个偏好。','Check the wrist view and gripper. The saved preference guides future episodes with zero input.']
    ]:fold?[
      ['右侧为真实 route-310 第 2 轮录像（R1-Memory.mp4），全程 0 人工输入、0 提问。','Right: real route-310 trial 2 recording (R1-Memory.mp4) with 0 human inputs or questions.'],
      ['scene 站位卡严格按场景隔离（310 → 306 实测 0 串台），global 偏置卡跨轮复用。','Scene pose cards stay isolated (0 leakage 310 → 306); global bias cards transfer across trials.'],
      ['抓空与成功记录直接转成腕部接触偏移（±3.5 cm），而不只是写进纯文本提示。','Verified misses and holds update wrist contact offsets (±3.5 cm) instead of staying plain text.'],
      ['腕图随动与夹力检查通过才写库；错配旧条目连错 2 次自动停用并回退默认。','Verified by wrist tracking and gripper resistance; stale cards retire after 2 consecutive fails.']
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
      qProbe?(phase===1?tr('中文提问 · 准率 19/20','CN Probe · 19/20 acc'):tr('主滑动窗口新增词元 0','Main window · 0 probe tokens')):
      pro?(phase===1?'Tape() · 1/2':tr('主缓存新增探测词元 0','Main KV · 0 probe tokens')):
      fold?tr('零输入 Q = 2/6 · 连错 2 次停用','Zero-input Q = 2/6 · auto-retire'):tr('抽屉快照 · 右柜中层','Saved view · middle drawer on the right'));
    set('framing',fold?tr('R1 录像 ↗','R1 scene ↗'):tr('Ora 录像 ↗','Ora scene ↗'));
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
    renderBoard(progress,gate);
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
  function step(value){wantsPlay=false;sync();jump(value)}
  function refresh(){
    phase=-1;rail.dataset.stamp='';if(board)board.dataset.key='';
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
    frameScene();colorRail();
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
      const cut=time>=12&&time<=16?time:14.6;
      clip.marks[1]=cut;clip.marks[2]=cut+.864;
      colorRail();
    }
    wantsPlay=!motion.matches;
    jump(clip.marks[mode===1?2:1]+(motion.matches ? .34:.035));sync();
  }
  choices('#answers',intervene);
  trigger.onclick=()=>{
    if(mode===1){phase=-1;step(clip.marks[1]+.83)}
    else intervene(0);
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
