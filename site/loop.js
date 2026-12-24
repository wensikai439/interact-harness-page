'use strict';
window.createLoop=function({$,tr,onLanguage,choices,motion,tooltip,playButton,clamp}){
  const root=$('#loop'),video=$('#scene-film'),seek=$('#loop-seek'),play=$('#loop-play');
  const trigger=$('#trigger'),pane=$('.film-pane'),reticle=$('#reticle'),crop=$('#crop');
  const rail=$('#tokens'),marks=$('#loop-marks'),speed=$('#speed'),plate=$('#mech-plate');

  const clips=[
    {dir:'omni%20harness/demo/',src:'Point',poster:'Ora',marks:[5.5,14.6,15.464,20.5],end:22.1,view:[.035,.108,.608,.73],pin:[6.55,.324,.556]},
    {dir:'omni%20harness/demo/',src:'Ora',poster:'Ora',marks:[2.25,4.1,5.55,19.95],end:20.8,view:[.035,.12,.615,.735],pin:[5.55,.238,.46]},
    {dir:'omni%20harness/demo/',src:'Demo4',poster:'Demo4',marks:[48,61.9,64,73],end:76,view:[.063,.109,.57,.76],pin:[62.2,.493,.49]}
  ];
  const qwenMemClip={dir:'qwen%20harness/demo/',src:'R1-Memory',posterDir:'qwen%20harness/docs/',poster:'r1-books',marks:[1.5,10.5,22.0,40.0],end:50.0,view:[0,0,1,1],pin:[999,0,0]};
  const gptMemClip={dir:'qwen%20harness/demo/',src:'Qwen-Stack',posterDir:'qwen%20harness/docs/',poster:'stack',marks:[2.0,10.0,18.0,32.0],end:42.0,view:[0,0,1,1],pin:[999,0,0]};
  const activeClip=(i=mode)=>i===2?(route===1?qwenMemClip:route===2?gptMemClip:clips[i]):clips[i];

  // route: 0 = Ora 9B, 1 = Qwen 27B, 2 = GPT / Codex (stdio MCP)
  let mode=0,clip=clips[0],time=clip.marks[0],choice=0,habit=false,route=0;
  let visible=false,wantsPlay=!motion.matches,frame=0,phase=-1,rate=1,ready=false,failed=false;

  const set=(id,str)=>{const el=$('#'+id);if(el&&el.textContent!==str)el.textContent=str};
  const show=(id,yes)=>{const el=$('#'+id);if(el)el.hidden=!yes};

  /* ---------- Sync Top Codex Architecture Atlas Hotspots, Core Label & Borderless Editorial Essay ---------- */
  function syncAtlas(){
    const coreMeta=[
      ['Ora 9B','30 Hz · YAM'],
      ['Qwen 27B','NVFP4 · R1'],
      ['GPT / Codex','stdio MCP']
    ][route];
    set('ac-name',coreMeta[0]);
    set('ac-sub',coreMeta[1]);
    document.querySelectorAll('#arch-atlas .atlas-hotspot').forEach(b=>{
      b.setAttribute('aria-pressed',Number(b.dataset.mode)===mode);
    });
    document.querySelectorAll('#atlas-routes button').forEach((b,i)=>{
      b.setAttribute('aria-pressed',i===route);
    });
    const essayEl=$('#atlas-essay');
    if(essayEl){
      const key=route+'|'+document.documentElement.lang;
      if(essayEl.dataset.key!==key){
        essayEl.dataset.key=key;
        if(route===0){
          essayEl.innerHTML=`
            <p><b>${tr('为何能随时引导','Why we can steer')}</b>${tr('不是把整段动作推倒重来，而是在 30 Hz 输出队列前立起一道 <code>8 ms</code> 的拦截栅栏。当你的点选落到此刻的高清原帧，尚未发出的动作块（<code>#82–#84</code>）立刻撤回，新意图在 <strong>864 ms</strong> 内接管下一段轨迹——手还悬在半空，方向就已经转了过来。','Rather than waiting for an entire chunk to finish, an <code>8 ms</code> fence sits in front of the 30 Hz queue. When you click a live frame, pending chunks (<code>#82–#84</code>) drop immediately and the redirected trajectory takes over in <strong>864 ms</strong>.')}</p>
            <p><b>${tr('为何能克制提问','Why we can ask quietly')}</b>${tr('只有当画面里两只碗都合法、光靠眼睛分不出你的心意时，系统才会在主对话之外开辟一条用完即毁的临时旁路 <code>Tape()</code>。答案一回到执行层，旁路立刻消散，主缓存 <strong>+0 tok</strong>——ABC 100 局里，有 <strong>79 局</strong> 它安静地独自做完，一句话也没打扰你。','Only when visual evidence is genuinely ambiguous does the runtime fork a disposable <code>Tape()</code> side-context. Once answered, the fork vanishes with <strong>+0 tok</strong> added to the main cache—79 of 100 ABC episodes finished in complete silence.')}</p>
            <p><b>${tr('为何能留下记性','Why it remembers')}</b>${tr('<strong>Ora 9B</strong> 用 <code>GDN O(1)</code> 常量递归随身带着看过的局部快照，只记下“哪格抽屉藏着什么”，而不死板复刻旧动作；再严格区分“仅本次”的临时纠偏与“以后都这样”的长期偏好。等到真正要取物时，它依旧会按眼前的把手重新落爪。','<strong>Ora 9B</strong> carries incidental drawer crops inside a constant-memory <code>GDN O(1)</code> state, recalling <em>where</em> an object lives rather than replaying brittle motions—keeping one-off corrections cleanly separate from lasting habits.')}</p>`;
        }else if(route===1){
          essayEl.innerHTML=`
            <p><b>${tr('为何能随时引导','Why we can steer')}</b>${tr('我们彻底移除了写死任务名、颜色名与尺子的正则模板，改由 <strong>通用意图编译层</strong>（<code>semantic.py</code>）把任意中英文多步长句，编译成当前一步简短的原子英文指令 <code>current_subgoal_en</code>、自动推进的 <code>pending_steps</code> 队列以及 <code>contact</code> / <code>arm</code> 槽位。无论桌臂（<code>relative_ee</code>）还是轮式双臂（<code>skills</code>），都在同一套语义协议里听懂你的指引，再经 RGB-D 深度滤除遮挡误指。','Hardcoded task, color, and ruler regexes are gone. A <strong>universal intent compiler</strong> (<code>semantic.py</code>) distills any free-form Chinese or English multi-step sentence into an atomic <code>current_subgoal_en</code>, an auto-advancing <code>pending_steps</code> queue, and structured <code>contact</code>/<code>arm</code> slots—unified across both <code>relative_ee</code> and <code>skills</code>.')}</p>
            <p><b>${tr('为何能克制提问','Why we can ask quietly')}</b>${tr('遇到连续 2 步 <code>stopped</code> 或末端几乎未动时，底层会先执行一次安全的<strong>微抬退避 + 腕视重看</strong>自救，避免盲目撞满步数上限；只有自救仍无进展、或开局存在真实歧义时，才在独立中文旁路轻声抛出二选一（每局最多 2 次，答完清空主窗口，独立评测 <strong>19/20 准确、9/9 精确</strong>）。','After two consecutive <code>stopped</code> steps or near-zero displacement, a safe <strong>lift-back &amp; wrist re-look</strong> recovery runs first. Only unresolved deadlocks or true ambiguity open the temporary two-choice prompt (max 2×, <strong>19/20 acc · 9/9 prec</strong>).')}</p>
            <p><b>${tr('为何能跨任务越做越熟','Why it transfers across tasks')}</b>${tr('统一后的双向可执行记忆（<code>Learning</code>）只用<strong>相对物理特征</strong>建键（空手接近 / 持物搬运 / 桌面近场 / 大幅度旋转 / 高度区间），零任务名与绝对坐标。连续 <code>stopped</code> 自动沉淀 <strong>Pose-First / Hover-Then-Descend</strong>（高位先对齐姿态、再平推、最后下降）；抓空或滑落直接改写 <code>motion.py</code> 中的 <code>Δz / Δx / Δy</code> 接触偏置与停稳条件，并记录每次实际改动。双舱隔离防串台，旧卡连错 2 次自动停用回退。','The unified executable memory (<code>Learning</code>) keys purely on <strong>relative physical features</strong>—no task names, colors, or absolute coordinates. Repeated stops synthesize <strong>Pose-First / Hover-Then-Descend</strong> constraints, while misses write <code>Δz/Δx/Δy</code> offsets straight into <code>motion.py</code>. Scene vaults stay isolated and stale cards retire after two fails.')}</p>`;
        }else{
          essayEl.innerHTML=`
            <p><b>${tr('为何能随时引导','Why we can steer')}</b>${tr('如果直接把闭源智能体裸套在机器人上，上下文会迅速膨胀、失控甚至误读环境状态。我们将 <strong>GPT / Codex</strong> 约束在本机 <code>stdio MCP</code> 的 6 个受控工具之内，关掉 Shell 与网页搜索，由 Python 独占仿真与人工接管：随时 <code>cancel()</code> 中止回滚，所有 <code>act()</code> 都须先经当前深度图核验。','Raw agent wrappers quickly lose control of context and state. We confine <strong>GPT / Codex</strong> to 6 pre-approved local <code>stdio MCP</code> tools with shell and web disabled: Python owns the simulator, takeover, and depth check—canceling cleanly via <code>cancel()</code> and verifying every <code>act()</code> target.')}</p>
            <p><b>${tr('为何能克制提问','Why we can ask quietly')}</b>${tr('在 <code>guided</code> 模式下，Codex 仅在首帧或新视角发现关键偏好缺失时，通过 <code>ask()</code> 暂停询问最多 2 次；每局启动全新的 <code>ephemeral</code> 会话，避免上一轮对话悄悄污染这一轮判断。','In <code>guided</code> mode, Codex invokes <code>ask()</code> at most twice when key preferences are missing. Each episode runs inside a fresh <code>ephemeral</code> session so prior dialogue never leaks forward.')}</p>
            <p><b>${tr('为何能留下记性','Why it remembers')}</b>${tr('每局由 <code>start_episode()</code> 锁定任务与记忆库，过程中用 <code>observe()</code> 标记头部百分数地标；直到局末，才由 <code>review()</code> 依据真实恢复证据挑选可复用经验写入命名 SQLite——目前已完成协议与 CPU 替身单测，真实 RoboDojo / BEHAVIOR-1K 仿真结果待回填。','<code>start_episode()</code> locks plan and memory vault; <code>observe()</code> logs head-% landmarks; <code>review()</code> distills verified recovery cards into named SQLite at episode end. Protocol and CPU unit tests pass; live sim benchmarks are queued next.')}</p>
            <div class="atlas-essay-foot">MCP: <code>start_episode</code> · <code>observe</code> · <code>act</code> · <code>ask</code> · <code>review</code> · <code>cancel</code></div>`;
        }
      }
    }
  }

  /* ---------- Token Strip (User-approved bottom KV/Token track) ---------- */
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
      out.push('evict','evict',route===1?'memory':'evict','memory','obs');
      if(phase>=1)out.push('memory');
      if(phase>=2)for(let i=0;i<Math.ceil(decode*(route===1?4:5));i++)out.push('action');
      if(phase===3)out.push('obs');
      paintLane(isolated,[]);
    }
    paintLane(cells,out);
  }

  /* ---------- Zero-Duplication Advantage & Mechanism Readout (video lives ONLY on the right!) ---------- */
  function renderPlate(progress){
    if(!plate)return;
    const fill=$('#state-fill');
    if(fill)fill.style.width=(clamp(progress)*100).toFixed(1)+'%';

    set('state-name',
      route===2?tr('Codex · stdio MCP 6 工具','Codex · stdio MCP 6 tools'):
      mode===2&&route===1?tr('场景隔离 · 连错停用','Isolated · auto-retire'):
      mode===1&&route===1?tr('提问准率 19/20 · 9/9','19/20 acc · 9/9 prec'):
      tr('递归状态 · GDN','GDN state'));
    set('cache-name',
      route===2?tr('独立会话 · ephemeral','Ephemeral session'):
      route===1&&(mode===1||mode===2)?tr('折叠窗口 · Token 轨道','Folded window · tokens'):
      tr('注意力缓存 · KV 轨道','Attention KV · tokens'));
    syncAtlas();

    const key=[mode,phase,habit,route,choice,document.documentElement.lang].join('|');
    if(plate.dataset.key===key)return;
    plate.dataset.key=key;

    /* 01 引导 — Action-Chunk Fence & Latency Advantage (NO duplicate video!) */
    if(mode===0){
      const cut=phase>0, done=phase>=2;
      plate.innerHTML=`
        <div class="mp-block">
          <div class="mp-khead">
            <span>01 · ${tr('动作队列与 8 ms 围栏','Action Queue & 8 ms Fence')}</span>
            <b>${cut?tr('已撤销 #82–84','PRUNED #82–84'):'30 Hz STREAM'}</b>
          </div>
          <div class="mp-chunks">
            <span class="mp-chip keep">#80</span>
            <span class="mp-chip keep">#81</span>
            ${cut?'<span class="mp-fence">8 ms</span>':''}
            <span class="mp-chip ${cut?'drop':''}">#82</span>
            <span class="mp-chip ${cut?'drop':''}">#83</span>
            <span class="mp-chip ${cut?'drop':''}">#84</span>
            ${done?`<span class="mp-chip new">${tr('FSQ×5 → 新目标','FSQ×5 → New target')}</span>`:''}
          </div>
        </div>
        <div class="mp-block">
          <div class="mp-khead">
            <span>02 · ${tr('为什么比“等走完再改”更好','Advantage vs Waiting for Chunk End')}</span>
            <b>${tr('原速实测','1× measured')}</b>
          </div>
          <div class="mp-compare">
            <div class="mp-cbar warn">
              <span>${tr('常规策略（跑完整段）','Wait full chunk')}</span>
              <div class="mp-track"><i style="width:100%"></i></div>
              <b>~3–6 s</b>
            </div>
            <div class="mp-cbar ours">
              <span>Interact-Harness</span>
              <div class="mp-track"><i style="width:${cut?'19%':'14%'}"></i></div>
              <b>864 ms</b>
            </div>
          </div>
        </div>
        <div class="mp-block">
          <table class="mp-matrix">
            <tr><td>${tr('绑定帧 / 点选坐标','Frame / click')}</td><td>cam_head #146 · ${cut?'(0.24, 0.45)':'—'}</td></tr>
            <tr><td>${tr('底座权重','Policy weights')}</td><td>${tr('Ora 9B · 全程冻结','Ora 9B · Frozen')}</td></tr>
            <tr class="${habit?'hi':''}"><td>${tr('生效范围','Scope')}</td><td>${habit?tr('写入长期偏好（次轮免教）','Persist habit (Day 2 auto)'):tr('仅本局有效（不污染记忆）','Episode only (no write)')}</td></tr>
          </table>
        </div>`;
      return;
    }

    /* 02 提问 — 3-Tier Ask Gate + Ephemeral Tape() vs Persistent Chat */
    if(mode===1){
      const asked=phase===1, resolved=phase>=2;
      const isQ=route===1, isG=route===2;
      const optA=isQ||isG?tr('1 左绕行','1 Left detour'):tr('1 左碗（粉）','1 Left (pink)');
      const optB=isQ||isG?tr('2 右绕行','2 Right detour'):tr('2 右碗（紫）','2 Right (purple)');
      plate.innerHTML=`
        <div class="mp-block">
          <div class="mp-khead">
            <span>01 · ${tr('三级克制提问门控','Three-Tier Restrained Ask Gate')}</span>
            <b>${isG?'ask() ≤ 2':isQ?'19/20 · 9/9':tr('79/100 局零输入','79/100 zero-input')}</b>
          </div>
          <div class="mp-gate-row">
            <div class="mp-gstep ${phase===0?'done':''}">
              <small>STEP 01</small>
              <b>${tr('清晰直通','Direct')}</b>
              <span>${tr('无歧义直接干活','Act without asking')}</span>
            </div>
            <div class="mp-gstep ${phase>=1?'done':''}">
              <small>STEP 02</small>
              <b>${tr('本地先重试','Local retry')}</b>
              <span>${tr('过滤遮挡与无效深度','Filter occlusion first')}</span>
            </div>
            <div class="mp-gstep ${asked?'open':resolved?'done':''}">
              <small>STEP 03</small>
              <b>${tr('临时问一句','Ask once')}</b>
              <span>${tr('每局最多 2 次','Max 2 per episode')}</span>
            </div>
          </div>
        </div>
        <div class="mp-block">
          <div class="mp-side-call ${asked?'open':resolved?'freed':''}">
            <span>${asked?(isG?'Codex ask(): ':'Tape(): ')+(isQ||isG?tr('通道受阻，选哪侧绕行？','Aisle blocked—which detour?'):tr('双碗均合法，放哪一个？','Two valid bowls—which one?')):
              resolved?tr('已回传回答并清空临时旁路','Answer sent · side context freed'):
              tr('独立旁路休眠中，不占主窗口','Side fork idle · 0 main tokens')}</span>
            <code>${asked?'1/2 OPEN':resolved?'+0 TOK':'IDLE'}</code>
          </div>
          <table class="mp-matrix">
            <tr class="block"><td>${tr('常规常驻对话','Persistent chat')}</td><td>${tr('拉长窗口 · 干扰后续动作','Bloats context · distracts')}</td></tr>
            <tr class="hi"><td>${tr('独立旁路 Tape()','Isolated Tape()')}</td><td>${tr('答完即毁 · 主上下文 +0 tok','Freed on reply · +0 tok')}</td></tr>
            <tr class="${resolved?'hi':''}"><td>${tr('当前回传','Handoff')}</td><td>${resolved?(choice?optB:optA):tr('等待触发 / 确认','Standby')}</td></tr>
          </table>
        </div>`;
      return;
    }

    /* 03 记忆 — Structured Control-Offset Advantage Matrix (Ora / Qwen / GPT) */
    if(route===0){
      const rec=phase>=1;
      plate.innerHTML=`
        <div class="mp-block">
          <div class="mp-khead">
            <span>01 · ${tr('Ora 9B 递归记忆优势','Ora 9B Recurrent Memory Edge')}</span>
            <b>GDN O(1)</b>
          </div>
          <div class="mp-compare">
            <div class="mp-cbar warn">
              <span>${tr('全历史塞进上下文','Full frame history')}</span>
              <div class="mp-track"><i style="width:94%"></i></div>
              <b>O(T) ↑</b>
            </div>
            <div class="mp-cbar ours">
              <span>GDN + ${tr('局部快照','Crop')}</span>
              <div class="mp-track"><i style="width:24%"></i></div>
              <b>O(1)</b>
            </div>
          </div>
        </div>
        <div class="mp-block">
          <table class="mp-matrix">
            <tr class="${rec?'hi':''}"><td>${tr('召回线索','Recalled cue')}</td><td>${tr('右柜中层局部快照 (#048)','Right-mid drawer crop (#048)')}</td></tr>
            <tr><td>${tr('复用方式','Reuse strategy')}</td><td>${tr('只记位置，不死板重放旧轨迹','Location only, not brittle replay')}</td></tr>
            <tr class="${phase>=2?'hi':''}"><td>${tr('动作生成','Execution')}</td><td>${tr('按当前画面重新定位把手并抓取','Re-ground handle & grasp live')}</td></tr>
          </table>
        </div>`;
      return;
    }

    if(route===1){
      const applied=phase>=2;
      plate.innerHTML=`
        <div class="mp-block">
          <div class="mp-khead">
            <span>01 · ${tr('跨本体统一可执行记忆（relative_ee + skills）','Unified Executable Memory (relative_ee + skills)')}</span>
            <b>${tr('零任务特化','0 task hardcode')}</b>
          </div>
          <div class="mp-compare">
            <div class="mp-cbar warn">
              <span>${tr('纯文本提示（RAG）','Plain-text RAG')}</span>
              <div class="mp-track"><i style="width:11.2%"></i></div>
              <b>11.2% · Q 0</b>
            </div>
            <div class="mp-cbar ours">
              <span>${tr('Pose-First + 偏置','Pose-First + bias')}</span>
              <div class="mp-track"><i style="width:99.85%"></i></div>
              <b>99.85% · Q 2/6</b>
            </div>
          </div>
        </div>
        <div class="mp-block">
          <table class="mp-matrix">
            <tr class="${applied?'hi':''}"><td>${tr('记忆键（相对特征）','Memory key')}</td><td>empty · tabletop · high_rot · z_band</td></tr>
            <tr class="${applied?'hi':''}"><td>${tr('控制层改写','motion.py patch')}</td><td>Pose-First · Δx −3.5 / Δz −1.2 cm</td></tr>
            <tr><td>${tr('通用意图编译','semantic.py')}</td><td>current_subgoal_en + pending_steps</td></tr>
            <tr class="block"><td>scene:310 → task:306</td><td>${tr('严格隔离（0 串台）','Isolated (0 leakage)')}</td></tr>
            <tr class="${phase>=3?'hi':''}"><td>auto_retire_rule</td><td>${tr('连错 2 次自动停用 · 日志审计','Retire at 2 fails · audited')}</td></tr>
          </table>
        </div>`;
      return;
    }

    /* route === 2: GPT / Codex stdio MCP */
    plate.innerHTML=`
      <div class="mp-block">
        <div class="mp-khead">
          <span>01 · ${tr('为什么不直接裸套 Codex？','Why Wrap Codex with Strict MCP?')}</span>
          <b>6 Tools</b>
        </div>
        <table class="mp-matrix">
          <tr class="block"><td>${tr('裸套通用 Agent','Raw agent wrapper')}</td><td>${tr('上下文失控 · 越权读状态','Unbounded ctx · leaks')}</td></tr>
          <tr class="hi"><td>${tr('Interact-Harness MCP','Our stdio MCP')}</td><td>codex exec --ephemeral</td></tr>
          <tr><td>${tr('控制权归属','Ownership')}</td><td>${tr('Python 独占仿真、深度核验与记忆','Python owns sim, depth & SQLite')}</td></tr>
          <tr><td>${tr('授权工具','Tools')}</td><td>start / observe / act / ask / review / cancel</td></tr>
          <tr><td>${tr('当前状态','Eval status')}</td><td>${tr('单测通过 · 真实仿真待跑','Unit-tested · sim eval pending')}</td></tr>
        </table>
      </div>`;
  }

  function narration(){
    const pro=mode===1,transfer=mode===2,fold=transfer&&route===1,isG=route===2&&(pro||transfer);
    const endChoice=choice?tr(route>0?'右绕行':'右碗',route>0?'right detour':'right bowl'):tr(route>0?'左绕行':'左碗',route>0?'left detour':'left bowl');
    const lines=isG?[
      ['Codex 以独立 ephemeral 会话启动，通过 stdio MCP 读取相机帧。','Codex launches in an ephemeral session, reading frames via stdio MCP.'],
      ['Python 锁定仿真、深度核验与人工接管；Shell 和网页搜索全关。','Python owns sim, depth check, and takeover; shell and web search are disabled.'],
      ['局末通过 review() 从真实恢复记录中提炼可复用策略。','At episode end, review() selects reusable cards from real recovery evidence.'],
      ['协议与 CPU 替身单测已通，RoboDojo / BEHAVIOR-1K 真实仿真待跑。','Protocol & CPU tests pass; real RoboDojo / BEHAVIOR-1K evals are pending.']
    ]:fold?[
      ['首轮把验过的站位和避坑偏置写进 SQLite。','Trial 1 writes verified poses and miss offsets to SQLite.'],
      ['第 2 轮零输入读取场景站位，跨任务不串台。','Trial 2 loads scene poses with zero input and zero cross-task leakage.'],
      ['把抓空与成功经验直接写成 6-DoF 腕部控制偏置。','Write verified records directly into 6-DoF wrist-servo offsets.'],
      ['随动和夹力检查通过（Q = 2/6）；失效条目连错 2 次自动停用。','Verified zero-input hold (Q = 2/6); stale cards retire after 2 fails.']
    ]:pro&&route===1?[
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
    const trace=isG?[
      ['GPT / Codex 仅通过 6 个受控 MCP 工具交互，无需在仓库配置 API Key。','GPT / Codex sees only 6 pre-approved MCP tools—zero API keys in repo.'],
      ['所有地标与点选先用当前深度图核验，拒绝未看清的猜点。','All landmarks and points are depth-checked before execution.'],
      ['每次正式对照都会新开 ephemeral 会话，防止旧对话泄漏。','Formal trials start a fresh ephemeral session to prevent context leakage.'],
      ['已通过全部协议与控制单元测试，真实仿真数据待回填。','All protocol unit tests pass; live sim benchmarks are queued next.']
    ]:mode===0?[
      ['原录像中，操作者在抓取前框选红果，机械臂朝紫碗方向推进。','The recorded box selects the red fruit as the arm starts toward the purple bowl.'],
      ['点选粉碗触发 8 ms 中断围栏，撤销待执行动作块 82–84，实测 864 ms 完成改向。','Click on pink triggers the 8 ms cancel fence, pruning chunks 82–84 for an 864 ms redirect.'],
      ['新观测与点选一同输入冻结策略，5 个 FSQ 码解出下一段改向轨迹。','The frozen policy reads the view and point. Five FSQ codes specify the redirected chunk.'],
      ['红果稳妥落入粉碗。检查下一局是否仍应沿用这个目标偏好。','The fruit lands in the pink bowl. Check whether this target should persist across episodes.']
    ]:pro&&route===1?[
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
    set('state-change',isG?tr('stdio MCP · 6 个受控工具','stdio MCP · 6 tools'):
      mode===0?(habit?tr('写入偏好 · 红果 → 粉碗','Commit rule · red fruit → pink bowl'):tr('仅本局有效 · 不写入偏好','Episode only · no preference write')):
      pro&&route===1?(phase===1?tr('中文提问 · 准率 19/20','CN Probe · 19/20 acc'):tr('主滑动窗口新增词元 0','Main window · 0 probe tokens')):
      pro?(phase===1?'Tape() · 1/2':tr('主缓存新增探测词元 0','Main KV · 0 probe tokens')):
      fold?tr('零输入 Q = 2/6 · 连错 2 次停用','Zero-input Q = 2/6 · auto-retire'):tr('抽屉快照 · 右柜中层','Saved view · middle drawer on the right'));
    set('framing',isG?tr('MCP 参考帧 ↗','MCP ref ↗'):fold?tr('R1 录像 ↗','R1 scene ↗'):tr('Ora 录像 ↗','Ora scene ↗'));
    [...marks.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===phase));
    show('probe-lane',pro&&route===0);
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
    renderPlate(progress);
    const stamp=[mode,phase,habit,route,choice,Math.floor((time-a)*3),Math.floor(gate*3),Math.ceil(decode*5),Math.ceil(verify*3)].join('/');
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
    phase=-1;rail.dataset.stamp='';if(plate)plate.dataset.key='';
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
    document.querySelectorAll('#modes button').forEach((b,idx)=>b.setAttribute('aria-pressed',idx===i));
    document.querySelectorAll('#runtime-peek button').forEach((b,idx)=>b.setAttribute('aria-pressed',idx===route));
    document.querySelectorAll('#answers button').forEach(b=>b.setAttribute('aria-pressed','false'));
    frameScene();colorRail();
    video.poster='./'+(clip.posterDir||clip.dir)+clip.poster+'.jpg';
    video.src='./'+clip.dir+clip.src+'.mp4';
    video.preload=visible?'auto':'none';
    video.load();refresh();
  }
  function setRoute(r){
    route=r;
    document.querySelectorAll('#runtime-peek button').forEach((b,idx)=>b.setAttribute('aria-pressed',idx===route));
    if(mode===2)load(2);
    else refresh();
  }
  /* Wire up Top Codex Architecture Atlas clicks */
  document.querySelectorAll('#arch-atlas .atlas-hotspot').forEach(btn=>{
    btn.addEventListener('click',()=>{
      wantsPlay=!motion.matches;
      load(Number(btn.dataset.mode));
      root.scrollIntoView({behavior:'smooth',block:'nearest'});
    });
  });
  document.querySelectorAll('#atlas-routes button').forEach(btn=>{
    btn.addEventListener('click',()=>setRoute(Number(btn.dataset.route)));
  });

  video.onloadedmetadata=()=>{ready=true;frameScene();jump(time);sync()};
  video.onplaying=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(tick)};
  video.onerror=()=>{
    failed=true;wantsPlay=false;sync();
    set('step-note',tr('当前浏览器无法播放录像，可拖动查看机制。','Video unavailable. Scrub to inspect the model.'));
  };
  function capture(){
    if(mode!==2||route!==0||time<62||time>76||video.readyState<2||video.seeking)return;
    const w=video.videoWidth,h=video.videoHeight;
    const expanded=time>=62.7&&time<63.5;
    const [x,y,size]=expanded?[.716,.49,.15]:[.68,.64,.056];
    crop.getContext('2d').drawImage(video,w*x,h*y,w*size,w*size,0,0,112,112);
    crop.hidden=false;
  }
  video.ontimeupdate=video.onseeked=capture;
  choices('#modes',i=>{wantsPlay=!motion.matches;load(i)});
  choices('#scope',i=>{habit=!!i;refresh()});
  choices('#runtime-peek',i=>setRoute(i));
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
  },{rootMargin:'60px'}).observe(root);
  load(0);onLanguage(refresh);
};
