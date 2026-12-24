'use strict';
window.createLoop=function({$,tr,onLanguage,choices,motion,tooltip,playButton,clamp}){
  const root=$('#loop'),video=$('#scene-film'),seek=$('#loop-seek'),play=$('#loop-play');
  const trigger=$('#trigger'),pane=$('.film-pane'),reticle=$('#reticle'),crop=$('#crop');
  const rail=$('#tokens'),marks=$('#loop-marks'),speed=$('#speed'),plate=$('#mech-plate');

  // R1 web-ui recordings are 1536x920; crop onto the shelf & robot arms (aspect ~1.53:1 matches 16:10 pane!)
  const r1CamView=[.118,.36,.476,.52];
  const clips={
    oraSteer:{dir:'omni%20harness/demo/',src:'Point',poster:'Ora',marks:[5.5,14.6,15.464,20.5],end:22.1,view:[.035,.108,.608,.73],pin:[6.55,.324,.556]},
    oraProbe:{dir:'omni%20harness/demo/',src:'Ora',poster:'Ora',marks:[2.25,4.1,5.55,19.95],end:20.8,view:[.035,.12,.615,.735],pin:[5.55,.238,.46]},
    oraMem:{dir:'omni%20harness/demo/',src:'Demo4',poster:'Demo4',marks:[48,61.9,64,73],end:76,view:[.063,.109,.57,.76],pin:[62.2,.493,.49]},
    qwenSteer:{dir:'qwen%20harness/demo/',src:'R1-Servo',posterDir:'qwen%20harness/docs/',poster:'r1-books',marks:[3.0,15.0,26.0,46.0],end:58.0,view:r1CamView,pin:[999,0,0]},
    qwenProbe:{dir:'qwen%20harness/demo/',src:'R1-Servo',posterDir:'qwen%20harness/docs/',poster:'r1-books',marks:[2.0,14.0,28.0,48.0],end:58.0,view:r1CamView,pin:[999,0,0]},
    qwenMem:{dir:'qwen%20harness/demo/',src:'R1-Memory',posterDir:'qwen%20harness/docs/',poster:'r1-books',marks:[1.5,10.5,22.0,40.0],end:50.0,view:r1CamView,pin:[999,0,0]},
    gptRef:{dir:'qwen%20harness/demo/',src:'Qwen-Stack',posterDir:'qwen%20harness/docs/',poster:'stack',marks:[2.0,10.0,18.0,32.0],end:42.0,view:[0,0,1,1],pin:[999,0,0]}
  };

  function activeClip(i=mode,r=route){
    if(r===2)return clips.gptRef;
    if(i===0)return r===1?clips.qwenSteer:clips.oraSteer;
    if(i===1)return r===1?clips.qwenProbe:clips.oraProbe;
    return r===1?clips.qwenMem:clips.oraMem;
  }

  // route: 0 = Ora 9B, 1 = Qwen 27B, 2 = GPT / Codex (stdio MCP)
  let mode=0,clip=activeClip(0,0),time=clip.marks[0],choice=0,habit=false,route=0;
  let visible=false,wantsPlay=!motion.matches,frame=0,phase=-1,rate=1,ready=false,failed=false;

  const set=(id,str)=>{const el=$('#'+id);if(el&&el.textContent!==str)el.textContent=str};
  const show=(id,yes)=>{const el=$('#'+id);if(el)el.hidden=!yes};

  /* ---------- Sync Top Architecture Atlas Hotspots & Core Label ---------- */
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
  }

  /* ---------- Answer buttons matched to the active route & video ---------- */
  function syncAnswerLabels(){
    const ansBtns=[...document.querySelectorAll('#answers button')];
    const labels=route===1
      ? [tr('1 左转重看','1 Look left'),tr('2 右转重看','2 Look right')]
      : route===2
      ? [tr('1 目标 A','1 Option A'),tr('2 目标 B','2 Option B')]
      : [tr('1 左碗','1 Left bowl'),tr('2 右碗','2 Right bowl')];
    ansBtns.forEach((b,i)=>{if(labels[i])b.textContent=labels[i]});
  }

  /* ---------- Token Strip (bottom KV / folded-window track) ---------- */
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
      tape:tr('独立旁路 Tape() · 仅用于提问检查，答完即清空','Isolated Tape() · used for probe checks, then freed')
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
      if(phase===1)paintLane(isolated,['obs','tape','tape',gate>.45?'tape':''].filter(Boolean));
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

  /* ---------- Left Panel: Animated Mechanism & Innovation Readout ---------- */
  function renderPlate(progress){
    if(!plate)return;
    const fill=$('#state-fill');
    if(fill)fill.style.width=(clamp(progress)*100).toFixed(1)+'%';

    set('state-name',
      route===2?tr('Codex · 6 个受控工具','Codex · 6 MCP tools'):
      mode===2&&route===1?tr('场景隔离 · 连错停用','Isolated · auto-retire'):
      mode===1&&route===1?tr('每局最多问 2 次','Max 2 asks / ep'):
      mode===0&&route===1?tr('通用意图编译','Intent compiler'):
      tr('递归状态 · GDN','GDN state'));
    set('cache-name',
      route===2?tr('独立会话 · ephemeral','Ephemeral session'):
      route===1?tr('折叠窗口 · Token 轨道','Folded window · tokens'):
      tr('注意力缓存 · KV 轨道','Attention KV · tokens'));
    syncAtlas();

    const key=[mode,phase,habit,route,choice,document.documentElement.lang].join('|');
    if(plate.dataset.key===key)return;
    plate.dataset.key=key;

    /* ========== 01 引导 ========== */
    if(mode===0){
      const cut=phase>0,done=phase>=2;
      if(route===1){
        // Qwen 27B: universal semantic.py intent compiler
        plate.innerHTML=`
          <div class="mp-block">
            <div class="mp-khead">
              <span>01 · ${tr('通用意图编译（semantic.py）','Intent Compiler (semantic.py)')}</span>
              <b>${tr('零任务正则','No task regex')}</b>
            </div>
            <div class="mp-flow">
              <div class="mp-fnode ${phase===0?'now':'done'}"><small>STEP 01</small>${tr('中英长句','Free text')}</div>
              <div class="mp-fnode ${phase===1?'now':phase>1?'done':''}"><small>STEP 02</small>${tr('深度核验','RGB-D check')}</div>
              <div class="mp-fnode ${phase===2?'now':phase>2?'done':''}"><small>STEP 03</small>${tr('原子指令','Subgoal')}</div>
              <div class="mp-fnode ${phase===3?'now':''}"><small>STEP 04</small>${tr('自动推进','Advance')}</div>
            </div>
            <div class="mp-code-line">
              ${phase===0?tr('输入：“原地向右转 90 度，再抓右边书架那本”','Input: "turn right 90°, then grab the shelf book"'):
                phase===1?'contact: "surface" · arm: "left" · depth_ok: true':
                'current_subgoal_en: "turn right 90 deg" → pending: ["pick book"]'}
            </div>
          </div>
          <div class="mp-block">
            <table class="mp-matrix">
              <tr class="${phase>=1?'hi':''}"><td>${tr('遮挡过滤','Depth check')}</td><td>${phase>=1?tr('已剔除无效深度 / 臂身遮挡','Filtered occlusion & bad depth'):tr('等待点选或指令','Waiting for input')}</td></tr>
              <tr><td>${tr('适用本体','Embodiments')}</td><td>relative_ee · skills ${tr('共用一套协议','shared protocol')}</td></tr>
              <tr><td>${tr('底模状态','Base policy')}</td><td>Qwen 27B · ❄ ${tr('静态未微调','Static weights')}</td></tr>
            </table>
          </div>`;
        return;
      }
      if(route===2){
        // GPT / Codex: gated cancel() & observe()
        plate.innerHTML=`
          <div class="mp-block">
            <div class="mp-khead">
              <span>01 · ${tr('受控中断与深度核验','Gated cancel() & depth check')}</span>
              <b>stdio MCP</b>
            </div>
            <div class="mp-flow">
              <div class="mp-fnode ${phase===0?'now':'done'}"><small>observe()</small>${tr('读取帧与深度','Read RGB-D')}</div>
              <div class="mp-fnode ${phase===1?'now':phase>1?'done':''}"><small>cancel()</small>${tr('中止并回滚','Abort chunk')}</div>
              <div class="mp-fnode ${phase===2?'now':phase>2?'done':''}"><small>act()</small>${tr('核验后执行','Verified act')}</div>
              <div class="mp-fnode ${phase===3?'now':''}"><small>status</small>${tr('待跑真机仿真','Sim queued')}</div>
            </div>
          </div>
          <div class="mp-block">
            <table class="mp-matrix">
              <tr class="block"><td>${tr('Shell / 联网','Shell / web')}</td><td>${tr('已禁用，防越权读环境','Disabled in MCP sandbox')}</td></tr>
              <tr class="${phase>=1?'hi':''}"><td>${tr('地标检查','Depth check')}</td><td>${tr('头部百分数点经当前深度图核验','Head-% landmark depth-checked')}</td></tr>
              <tr><td>${tr('当前进度','Eval status')}</td><td>${tr('单测通过 · 右侧为参考示例录像','Unit-tested · ref clip on right')}</td></tr>
            </table>
          </div>`;
        return;
      }
      // Ora 9B: 8 ms action chunk fence + 864 ms measured redirect
      plate.innerHTML=`
        <div class="mp-block">
          <div class="mp-khead">
            <span>01 · ${tr('动作队列与 8 ms 围栏','Action Queue & 8 ms Fence')}</span>
            <b>${cut?tr('已撤销 #82–84','PRUNED #82–84'):'30 Hz STREAM'}</b>
          </div>
          <div class="mp-chunks">
            <span class="mp-chip ${phase===0?'now':'keep'}">#80</span>
            <span class="mp-chip ${phase===0?'':'keep'}">#81</span>
            ${cut?'<span class="mp-fence">8 ms</span>':''}
            <span class="mp-chip ${cut?'drop':''}">#82</span>
            <span class="mp-chip ${cut?'drop':''}">#83</span>
            <span class="mp-chip ${cut?'drop':''}">#84</span>
            ${done?`<span class="mp-chip new">${tr('FSQ×5 → 新目标','FSQ×5 → New target')}</span>`:''}
          </div>
        </div>
        <div class="mp-block">
          <div class="mp-khead">
            <span>02 · ${tr('原速改向耗时对比','Redirect Latency (1×)')}</span>
            <b>${tr('原速实测','measured')}</b>
          </div>
          <div class="mp-compare">
            <div class="mp-cbar warn">
              <span>${tr('等整段动作走完','Wait chunk end')}</span>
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
            <tr><td>${tr('深度核验 / 坐标','Depth & click')}</td><td>cam_head #146 · ${cut?'(0.24, 0.45) ✓':'—'}</td></tr>
            <tr><td>${tr('底模状态','Base policy')}</td><td>Ora 9B · ❄ ${tr('静态未微调','Static weights')}</td></tr>
            <tr class="${habit?'hi':''}"><td>${tr('生效范围','Scope')}</td><td>${habit?tr('写入长期偏好（次轮免教）','Persist habit (next run)'):tr('仅本局有效（不写偏好）','Episode only (no write)')}</td></tr>
          </table>
        </div>`;
      return;
    }

    /* ========== 02 提问 ========== */
    if(mode===1){
      const asked=phase===1,resolved=phase>=2;
      const isQ=route===1,isG=route===2;
      const optA=isQ?tr('1 左转重看','1 Look left'):isG?tr('1 目标 A','1 Option A'):tr('1 左碗（粉）','1 Left (pink)');
      const optB=isQ?tr('2 右转重看','2 Look right'):isG?tr('2 目标 B','2 Option B'):tr('2 右碗（紫）','2 Right (purple)');
      const qText=isQ?tr('微抬退避仍受阻：先往哪边转看？','Still blocked after lift-back—which side?'):
        isG?tr('发现缺失偏好：选哪个目标执行？','Missing preference—which option?'):
        tr('双碗均合法，放哪一个？','Two valid bowls—which one?');
      plate.innerHTML=`
        <div class="mp-block">
          <div class="mp-khead">
            <span>01 · ${tr('三级克制提问门控','Three-Tier Ask Gate')}</span>
            <b>${isG?'ask() ≤ 2':isQ?tr('CN 探测 19/20 · 9/9','CN 19/20 · 9/9'):tr('ABC 79/100 局零输入','79/100 zero-input')}</b>
          </div>
          <div class="mp-gate-row">
            <div class="mp-gstep ${phase===0?'open':'done'}">
              <small>STEP 01</small>
              <b>${isQ?tr('意图直译','Compile'):tr('清晰直通','Direct')}</b>
              <span>${isQ?tr('无歧义直接走','Act directly'):tr('能看清不打扰','Act without asking')}</span>
            </div>
            <div class="mp-gstep ${phase===0?'':asked?'done':resolved?'done':''}">
              <small>STEP 02</small>
              <b>${isQ?tr('停滞自救','Stall recovery'):tr('本地先重试','Local retry')}</b>
              <span>${isQ?tr('微抬退避+腕视重看','Lift-back + re-look'):tr('过滤遮挡与坏深度','Filter occlusion')}</span>
            </div>
            <div class="mp-gstep ${asked?'open':resolved?'done':''}">
              <small>STEP 03</small>
              <b>${tr('临时问一句','Ask once')}</b>
              <span>${tr('答完清空 · +0 tok','Freed · +0 tok')}</span>
            </div>
          </div>
        </div>
        <div class="mp-block">
          <div class="mp-side-call ${asked?'open':resolved?'freed':''}">
            <span>${asked?(isG?'Codex ask(): ':isQ?tr('临时旁路：','Temp fork: '):'Tape(): ')+qText:
              resolved?tr('已回传回答并清空临时旁路','Answer sent · side fork freed'):
              tr('独立旁路休眠中，不占主窗口','Side fork idle · 0 main tokens')}</span>
            <code>${asked?'1/2 OPEN':resolved?'+0 TOK':'IDLE'}</code>
          </div>
          <table class="mp-matrix">
            <tr class="block"><td>${tr('常规常驻对话','Persistent chat')}</td><td>${tr('拉长窗口 · 干扰后续动作','Bloats context')}</td></tr>
            <tr class="hi"><td>${tr('独立旁路','Isolated fork')}</td><td>${tr('答完即毁 · 主窗 +0 tok','Freed on reply · +0 tok')}</td></tr>
            <tr class="${resolved?'hi':''}"><td>${tr('当前回传','Handoff')}</td><td>${resolved?(choice?optB:optA):tr('等待触发 / 确认','Standby')}</td></tr>
          </table>
        </div>`;
      return;
    }

    /* ========== 03 记忆 ========== */
    if(route===0){
      const rec=phase>=1;
      plate.innerHTML=`
        <div class="mp-block">
          <div class="mp-khead">
            <span>01 · ${tr('Ora 9B 递归记忆优势','Ora 9B Recurrent Memory')}</span>
            <b>GDN O(1)</b>
          </div>
          <div class="mp-compare">
            <div class="mp-cbar warn">
              <span>${tr('全历史塞上下文','Full history')}</span>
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
            <tr><td>${tr('复用方式','Reuse rule')}</td><td>${tr('只记位置，不死板重放旧轨迹','Location only, no brittle replay')}</td></tr>
            <tr class="${phase>=2?'hi':''}"><td>${tr('动作生成','Execution')}</td><td>${tr('按当前画面重新定位把手抓取','Re-ground handle & grasp live')}</td></tr>
          </table>
        </div>`;
      return;
    }

    if(route===1){
      const applied=phase>=2;
      plate.innerHTML=`
        <div class="mp-block">
          <div class="mp-khead">
            <span>01 · ${tr('可执行记忆回写链路','Executable Memory Loop')}</span>
            <b>${tr('零任务特化','0 task hardcode')}</b>
          </div>
          <div class="mp-flow">
            <div class="mp-fnode ${phase===0?'now':'done'}"><small>EVENT</small>${tr('抓空/停滞','Miss / stop')}</div>
            <div class="mp-fnode ${phase===1?'now':phase>1?'done':''}"><small>KEY</small>${tr('相对特征','Rel. key')}</div>
            <div class="mp-fnode ${phase===2?'now':phase>2?'done':''}"><small>PATCH</small>${tr('控制偏置','Offset')}</div>
            <div class="mp-fnode ${phase===3?'now':''}"><small>AUDIT</small>${tr('连错停用','2-fail stop')}</div>
          </div>
        </div>
        <div class="mp-block">
          <div class="mp-khead">
            <span>02 · ${tr('腕部随动检查（实测帧验证）','Wrist Tracking Check (Verified)')}</span>
            <b>${tr('入箱另计','Separate from Q')}</b>
          </div>
          <div class="mp-compare">
            <div class="mp-cbar warn">
              <span>${tr('纯文本提示（RAG）','Plain-text RAG')}</span>
              <div class="mp-track"><i style="width:11.2%"></i></div>
              <b>11.2%</b>
            </div>
            <div class="mp-cbar ours">
              <span>Pose-First + ${tr('偏置','bias')}</span>
              <div class="mp-track"><i style="width:99.85%"></i></div>
              <b>99.85%</b>
            </div>
          </div>
        </div>
        <div class="mp-block">
          <table class="mp-matrix">
            <tr class="${applied?'hi':''}"><td>${tr('入箱得分 (R1 310)','Task score (R1 310)')}</td><td>${tr('RAG Q 0/6 → 零输入 Q 2/6','RAG Q 0/6 → zero-input Q 2/6')}</td></tr>
            <tr class="${applied?'hi':''}"><td>${tr('记忆键 / 改写','Key / motion.py')}</td><td>near_table+rot · Δx −3.5 / Δz −1.2 cm</td></tr>
            <tr class="block"><td>scene:310 → task:306</td><td>${tr('双舱隔离（0 串台）','Isolated (0 leakage)')}</td></tr>
          </table>
        </div>`;
      return;
    }

    /* route === 2: GPT / Codex stdio MCP */
    plate.innerHTML=`
      <div class="mp-block">
        <div class="mp-khead">
          <span>01 · ${tr('为什么不裸套 Codex？','Why Wrap Codex with MCP?')}</span>
          <b>6 Tools</b>
        </div>
        <div class="mp-flow">
          <div class="mp-fnode ${phase===0?'now':'done'}"><small>start</small>${tr('锁定库与局','Lock vault')}</div>
          <div class="mp-fnode ${phase===1?'now':phase>1?'done':''}"><small>observe</small>${tr('深度地标','Landmarks')}</div>
          <div class="mp-fnode ${phase===2?'now':phase>2?'done':''}"><small>act</small>${tr('受控执行','Safe act')}</div>
          <div class="mp-fnode ${phase===3?'now':''}"><small>review</small>${tr('证据写库','Write card')}</div>
        </div>
      </div>
      <div class="mp-block">
        <table class="mp-matrix">
          <tr class="block"><td>${tr('裸套通用 Agent','Raw agent')}</td><td>${tr('上下文失控 · 越权读状态','Unbounded ctx · leaks')}</td></tr>
          <tr class="hi"><td>Interact-Harness MCP</td><td>codex exec --ephemeral</td></tr>
          <tr><td>${tr('控制权归属','Ownership')}</td><td>${tr('Python 独占仿真、深度核验与记忆','Python owns sim, depth & SQLite')}</td></tr>
          <tr><td>${tr('当前状态','Eval status')}</td><td>${tr('单测通过 · 右侧为参考示例画面','Unit-tested · ref clip on right')}</td></tr>
        </table>
      </div>`;
  }

  function narration(){
    const pro=mode===1,transfer=mode===2,fold=transfer&&route===1,isG=route===2;
    const endChoice=choice
      ? tr(route===1?'右转重看':route===2?'目标 B':'右碗',route===1?'look right':route===2?'option B':'right bowl')
      : tr(route===1?'左转重看':route===2?'目标 A':'左碗',route===1?'look left':route===2?'option A':'left bowl');
    const lines=isG?[
      ['Codex 以独立 ephemeral 会话启动，仅通过 stdio MCP 读写。','Codex launches in an ephemeral session via stdio MCP only.'],
      ['Python 锁定仿真、深度核验与人工接管；Shell 和联网全关。','Python owns sim, depth check, and takeover; shell and web are off.'],
      ['局末 review() 从真实恢复记录中筛选可复用经验。','At episode end, review() picks cards from real recovery evidence.'],
      ['协议与 CPU 单测已通，右侧为参考画面，真实仿真待跑。','Protocol tests pass; right video is a reference clip while sim runs are queued.']
    ]:mode===0&&route===1?[
      ['操作者发来中英文多步指令或点选书架目标。','Operator sends a free-form note or clicks a shelf target.'],
      ['先做 RGB-D 深度核验，剔除无效深度和机械臂遮挡。','RGB-D check filters invalid depth and arm occlusion first.'],
      ['semantic.py 拆出简短英文原子子目标与待办队列。','semantic.py emits an atomic English subgoal and pending queue.'],
      ['执行完成后自动推进下一步，桌臂和轮式双臂共用协议。','Advances automatically after completion across relative_ee and skills.']
    ]:fold?[
      ['首轮抓空或停滞后，将验过的特征键与偏置写入 SQLite。','Trial 1 logs verified relative keys and offsets to SQLite.'],
      ['第 2 轮零输入读取相对特征键，跨场景不串台。','Trial 2 reads relative keys with zero input and zero leakage.'],
      ['直接改写 motion.py 控制偏置（Δx / Δz）与 Pose-First 分步。','Directly updates motion.py offsets (Δx / Δz) and Pose-First steps.'],
      ['腕图随动检查通过（99.85%）；旧条目连错 2 次自动停用。','Wrist tracking passed (99.85%); stale cards retire after 2 fails.']
    ]:pro&&route===1?[
      ['底盘接近书架时遇阻或深度无效，先不打扰人。','Blocked view or bad depth near the shelf—stay quiet first.'],
      ['连续 2 步 stopped 先微抬退避+腕视重看，仍卡住再开临时旁路。','Lift-back & re-look after 2 stops; open temp fork only if stuck.'],
      ['答完立刻清空临时旁路，方向约束交给控制器。','Temp fork clears immediately; direction passes to the controller.'],
      ['独立中文探测评测 19/20 准确、9/9 精确，主窗零增量。','CN probing: 19/20 acc, 9/9 prec, +0 main-window tokens.']
    ]:mode===0?[
      ['操作者框选红果，右臂开始抓取。','Operator marks the red fruit; right arm approaches.'],
      ['中途点选粉碗，8 ms 围栏撤销未发动作块。','Mid-motion click triggers the 8 ms fence and cancels pending chunks.'],
      ['解码新目标，864 ms 内右臂转向粉碗。','Decode the new target; right arm redirects within 864 ms.'],
      ['检查果实位置与夹爪开合，决定是否写入偏好。','Check placement and gripper opening; optionally persist habit.']
    ]:pro?[
      ['已选中红果，但两只碗都合法，画面无法判断偏好。','Fruit selected; both bowls are valid, so intent is ambiguous.'],
      ['在独立 Tape() 旁路检查歧义，轻声问“放哪个碗？”','Check ambiguity inside isolated Tape() and ask which bowl.'],
      ['收到回答后释放旁路，左臂开始抓取。','Free Tape() immediately and ground the next grasp.'],
      ['核对放置位置，按需保存偏好。','Check placement and save the preference if requested.']
    ]:[
      ['搜索时记下相邻抽屉里的物品快照。','Save an incidental crop during search.'],
      ['新任务匹配到先前的抽屉快照。','Next request matches the saved drawer view.'],
      ['按当前画面重新定位把手，不重放旧轨迹。','Locate the handle live rather than replaying brittle paths.'],
      ['回到目标抽屉，检查抓取结果。','Return to the remembered drawer and verify grasp.']
    ];
    const trace=isG?[
      ['GPT / Codex 仅见 6 个 MCP 工具，无需配置 API Key。','Only 6 pre-approved MCP tools; zero API keys in repo.'],
      ['地标和点选均经当前深度图核验，拒绝未看清的猜点。','All landmarks are depth-checked before execution.'],
      ['每局新开 ephemeral 会话，防止旧对话串入。','Fresh ephemeral session per episode prevents context leaks.'],
      ['右侧借用 RoboDojo 示例帧占位，真实仿真待回填。','Right pane uses a RoboDojo reference clip; live Codex evals queued.']
    ]:mode===0&&route===1?[
      ['右侧为真实 R1 书架画面（已裁剪放大），支持随时点击转向或抓取。','Right: real R1 shelf view cropped large for clarity.'],
      ['去掉写死的任务/颜色正则后，任意中英文指令都能走同一编译接口。','Free-form CN/EN notes share one compiler with no hardcoded regexes.'],
      ['只把当前一步短英文送入策略，避免长句干扰低频规划器。','Feeds only the atomic step to the planner so context stays short.'],
      ['同一套意图协议覆盖 RoboDojo (relative_ee) 与 BEHAVIOR-1K (skills)。','One semantic protocol spans relative_ee and skills.']
    ]:mode===0?[
      ['原录像中，操作者先框选红果，机械臂朝紫碗方向推进。','Recorded box marks the red fruit as the arm starts toward purple.'],
      ['点选粉碗触发 8 ms 围栏，撤销动作块 #82–84，实测 864 ms 改向。','Click triggers 8 ms fence, pruning #82–84 for an 864 ms redirect.'],
      ['新观测与点选送入冻结策略，5 个 FSQ 码解出改向轨迹。','View and point enter the static policy; 5 FSQ codes emit the new chunk.'],
      ['红果稳妥落入粉碗，检查下一局是否沿用该偏好。','Fruit lands in the pink bowl; choose whether to retain for next run.']
    ]:pro&&route===1?[
      ['右侧为真实 R1 书架转向/抓取录像，已放大到机器人视角。','Right: real R1 shelf clip zoomed onto the robot camera.'],
      ['连续停滞时先微抬退避+腕视重看，减少无谓提问。','Lift-back & wrist re-look run first to avoid needless questions.'],
      ['已选定'+endChoice+'，临时对话当场清空。','Selected '+endChoice+'; temporary fork cleared right away.'],
      ['主滑动窗口新增对话词元为 0，每局提问上限 2 次。','+0 dialogue tokens in main window; max 2 questions/episode.']
    ]:pro?[
      ['左碗和右碗都符合要求，单靠相机分不出偏好。','Both bowls are valid; vision alone cannot resolve preference.'],
      ['在独立 Tape() 旁路检查歧义，问“放哪个碗？”','Isolated Tape() asks “Which bowl should I use?”'],
      ['已选'+endChoice+'，旁路立即释放，主缓存零污染。','Selected '+endChoice+'; probe freed with 0 main-KV leakage.'],
      ['核对腕部画面与夹爪，下一局可零输入沿用。','Verify wrist view and gripper; usable with zero input next run.']
    ]:fold?[
      ['右侧为 route-310 第 2 轮实录（已放大机器人视角），全程 0 输入。','Right: route-310 trial 2 cropped onto the robot view (0 input).'],
      ['scene 站位按场景隔离，relative_ee 与 skills 共用相对特征键。','Scene poses stay isolated; relative keys span both embodiments.'],
      ['抓空与成功记录写成腕部偏置（±3.5 cm）和 Pose-First 步骤。','Verified records write ±3.5 cm offsets and Pose-First steps.'],
      ['腕部随动检查 99.85% 通过；任务入箱得分另计（Q 2/6）。','Wrist check 99.85%; task placement score tracked separately (Q 2/6).']
    ]:[
      ['Ora 搜索卷笔刀时看到马克笔，顺手存下局部快照。','Ora spots the marker during search and saves a local crop.'],
      ['新任务找马克笔，召回右柜中层抽屉。','Next task recalls the middle drawer on the right.'],
      ['用当前画面核对抽屉与把手后再接近。','Verify drawer and handle live before reaching.'],
      ['只复用位置线索，动作由眼前画面重新生成。','Reuse location only; regenerate grasp from the live view.']
    ];
    set('step-note',tr(...lines[phase]));
    set('stage-id',String(phase+1).padStart(2,'0')+' / 04');
    set('explanation',tr(...trace[phase]));
    set('state-change',isG?tr('示例参考画面 · Codex 真实仿真待跑','Reference clip · Codex sim queued'):
      mode===0&&route===1?tr('semantic.py · 零任务正则','semantic.py · 0 task regex'):
      mode===0?(habit?tr('写入偏好 · 红果 → 粉碗','Commit rule · red fruit → pink bowl'):tr('仅本局有效 · 不写入偏好','Episode only · no preference write')):
      pro&&route===1?(phase===1?tr('临时旁路 · 1/2 OPEN','Temp fork · 1/2 OPEN'):tr('主窗口新增词元 0','Main window · +0 tok')):
      pro?(phase===1?'Tape() · 1/2 OPEN':tr('主缓存新增探测词元 0','Main KV · +0 tok')):
      fold?tr('零输入 Q = 2/6 · 随动 99.85%','Zero-input Q = 2/6 · 99.85% hold'):tr('抽屉快照 · 右柜中层','Saved view · middle right drawer'));
    set('framing',isG?tr('示例录像 ↗','Ref clip ↗'):route===1?tr('R1 录像 ↗','R1 scene ↗'):tr('Ora 录像 ↗','Ora scene ↗'));
    [...marks.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===phase));
    // Show isolated Tape()/fork lane for ALL 3 routes in probing mode!
    show('probe-lane',pro);
    syncAnswerLabels();
    show('answers',pro&&phase===1);
    if(mode!==2||route!==0||phase===0)crop.hidden=true;
  }

  function paint(){
    const [a,b,d,v]=clip.marks;
    const progress=clamp((time-a)/(clip.end-a));
    const gate=clamp((time-b)/(d-b)),decode=clamp((time-d)/Math.min(.9,v-d)),verify=clamp((time-v)/.58);
    const next=time<b?0:time<d?1:time<v?2:3;
    if(phase!==next){phase=next;narration()}
    seek.value=time;
    set('loop-time',time.toFixed(2)+' s');
    const simulated=mode===0&&route===0&&phase===1;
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

  function load(i,preservePhase=false){
    const keepIdx=preservePhase?Math.max(0,phase):0;
    mode=i;
    const base=activeClip(i,route);
    clip={...base,marks:[...base.marks]};
    choice=0;ready=failed=false;crop.hidden=true;
    video.pause();
    time=clip.marks[keepIdx]+(keepIdx===0?0:.12);
    seek.min=clip.marks[0];seek.max=clip.end;
    show('scope',mode===0&&route===0);
    show('runtime-peek',true);
    document.querySelectorAll('#modes button').forEach((b,idx)=>b.setAttribute('aria-pressed',idx===i));
    document.querySelectorAll('#runtime-peek button').forEach((b,idx)=>b.setAttribute('aria-pressed',idx===route));
    document.querySelectorAll('#answers button').forEach(b=>b.setAttribute('aria-pressed','false'));
    frameScene();colorRail();
    const wantPoster='./'+(clip.posterDir||clip.dir)+clip.poster+'.jpg';
    const wantSrc='./'+clip.dir+clip.src+'.mp4';
    video.poster=wantPoster;
    if(video.getAttribute('src')!==wantSrc){
      video.src=wantSrc;
      video.preload=visible?'auto':'none';
      video.load();
    }else{
      ready=video.readyState>=1;
      jump(time);
    }
    refresh();
  }
  function setRoute(r){
    const prevSrc='./'+clip.dir+clip.src+'.mp4';
    route=r;
    document.querySelectorAll('#runtime-peek button').forEach((b,idx)=>b.setAttribute('aria-pressed',idx===route));
    const nextBase=activeClip(mode,route);
    const nextSrc='./'+nextBase.dir+nextBase.src+'.mp4';
    // Preserve current milestone phase when switching between Ora / Qwen / GPT!
    if(nextSrc!==prevSrc){
      load(mode,true);
    }else{
      clip={...nextBase,marks:[...nextBase.marks]};
      show('scope',mode===0&&route===0);
      frameScene();colorRail();refresh();
    }
  }
  /* Wire up Top Architecture Atlas clicks */
  document.querySelectorAll('#arch-atlas .atlas-hotspot').forEach(btn=>{
    btn.addEventListener('click',()=>{
      wantsPlay=!motion.matches;
      load(Number(btn.dataset.mode));
      root.scrollIntoView({behavior:'smooth',block:'nearest'});
    });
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
    if(mode===0&&route===0){
      const cut=time>=12&&time<=16?time:14.6;
      clip.marks[1]=cut;clip.marks[2]=cut+.864;
      colorRail();
    }
    wantsPlay=!motion.matches;
    jump(clip.marks[mode===1?2:1]+(motion.matches?.34:.035));sync();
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
    rate=rate===1?.5:rate===.5?.125:1;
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
