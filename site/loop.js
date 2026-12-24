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

  // DEFAULT route = 1 (Qwen 27B flagship universal harness!)
  let mode=0,route=1,clip=activeClip(0,1),time=clip.marks[0],choice=0,habit=false;
  let visible=false,wantsPlay=!motion.matches,frame=0,phase=-1,rate=1,ready=false,failed=false;

  const set=(id,str)=>{const el=$('#'+id);if(el&&el.textContent!==str)el.textContent=str};
  const show=(id,yes)=>{const el=$('#'+id);if(el)el.hidden=!yes};

  function syncAtlas(){
    const coreMeta=[
      ['Ora 9B','30 Hz · YAM'],
      ['Qwen 27B','FlashRobo · R1'],
      ['GPT / Codex','stdio MCP']
    ][route];
    set('ac-name',coreMeta[0]);
    set('ac-sub',coreMeta[1]);
    document.querySelectorAll('#arch-atlas .atlas-hotspot').forEach(b=>{
      b.setAttribute('aria-pressed',Number(b.dataset.mode)===mode);
    });
  }

  function syncAnswerLabels(){
    const ansBtns=[...document.querySelectorAll('#answers button')];
    const labels=route===1
      ? [tr('1 左转重看','1 Look left'),tr('2 右转重看','2 Look right')]
      : route===2
      ? [tr('1 目标 A','1 Option A'),tr('2 目标 B','2 Option B')]
      : [tr('1 左碗','1 Left bowl'),tr('2 右碗','2 Right bowl')];
    ansBtns.forEach((b,i)=>{if(labels[i])b.textContent=labels[i]});
  }

  /* ---------- Bottom KV / Folded-Window Token Strip ---------- */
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

  /* ---------- Small SVG Helpers ---------- */
  const dots20=(ok=19)=>{
    let s='';for(let i=0;i<20;i++)s+=`<i${i>=ok?' class="miss"':''}></i>`;
    return `<div class="mp-dots-20" aria-hidden="true">${s}</div>`;
  };
  const dots50=(silent=40)=>{
    let s='';for(let i=0;i<50;i++)s+=`<i${i>=silent?' class="ask"':''}></i>`;
    return `<div class="mp-dots-50" aria-hidden="true">${s}</div>`;
  };

  /* ---------- Rich Animated Interactive Mechanism Stages (3 Modes × 3 Routes) ---------- */
  function renderPlate(progress){
    if(!plate)return;
    const fill=$('#state-fill');
    if(fill)fill.style.width=(clamp(progress)*100).toFixed(1)+'%';

    set('state-name',
      route===2?tr('Codex · 6 个受控工具','Codex · 6 MCP tools'):
      mode===2&&route===1?tr('相对特征键 · 连错停用','Rel. key · auto-retire'):
      mode===1&&route===1?tr('每局最多问 2 次','Max 2 asks / ep'):
      mode===0&&route===1?tr('semantic.py · 零正则','semantic.py · 0 regex'):
      tr('递归状态 · GDN','GDN state'));
    set('cache-name',
      route===2?tr('独立会话 · ephemeral','Ephemeral session'):
      route===1?tr('折叠窗口 · Token 轨道','Folded window · tokens'):
      tr('注意力缓存 · KV 轨道','Attention KV · tokens'));
    syncAtlas();

    const key=[mode,phase,habit,route,choice,document.documentElement.lang].join('|');
    if(plate.dataset.key===key)return;
    plate.dataset.key=key;

    /* ============================================================
       MODE 01 · 引导 (Steering)
       ============================================================ */
    if(mode===0){
      /* Qwen 27B DEFAULT: semantic.py Live Compiler + RGB-D Depth Radar */
      if(route===1){
        const st=phase;
        plate.innerHTML=`
          <div class="mp-block">
            <div class="mp-khead">
              <span>01 · ${tr('通用意图编译 · 实时拆解流','Intent Compiler · Live Stream')}</span>
              <b>semantic.py</b>
            </div>
            <div class="mp-clause">
              <small>CN/EN →</small>
              <span class="hl-act">${tr('原地向右转 90°','turn right 90°')}</span>
              <span>${tr('，再抓','then grab')}</span>
              <span class="hl-obj">${tr('右边书架那本','shelf book')}</span>
            </div>
            <div class="mp-canvas">
              <svg viewBox="0 0 460 132" role="img" aria-label="semantic.py compile flow">
                <defs>
                  <linearGradient id="radCone" x1="0" y1="1" x2="0" y2="0">
                    <stop offset="0%" stop-color="#5E8BAA" stop-opacity=".42"/>
                    <stop offset="100%" stop-color="#5E8BAA" stop-opacity=".04"/>
                  </linearGradient>
                </defs>
                <!-- Left: RGB-D Depth Radar -->
                <rect x="8" y="14" width="122" height="104" rx="8" fill="var(--paper)" stroke="var(--border-strong)"/>
                <text x="18" y="30" font-family="var(--font-mono)" font-size="9" font-weight="650" fill="var(--muted)">RGB-D GATE</text>
                <g opacity=".45" stroke="var(--border-strong)" stroke-width=".7">
                  <line x1="20" y1="54" x2="118" y2="54"/><line x1="20" y1="74" x2="118" y2="74"/><line x1="20" y1="94" x2="118" y2="94"/>
                  <line x1="44" y1="38" x2="44" y2="108"/><line x1="69" y1="38" x2="69" y2="108"/><line x1="94" y1="38" x2="94" y2="108"/>
                </g>
                <polygon class="${st>=1?'mp-radar-sweep':''}" points="69,106 38,38 100,38" fill="url(#radCone)"/>
                <circle cx="52" cy="68" r="3.5" fill="var(--leaf)"/>
                <circle cx="84" cy="62" r="3.5" fill="var(--leaf)"/>
                <circle cx="76" cy="88" r="3.5" fill="var(--rust)"/>
                <text x="84" y="91" font-family="var(--font-mono)" font-size="8" fill="var(--rust)">mask</text>
                <text x="18" y="111" font-family="var(--font-mono)" font-size="8.5" font-weight="600" fill="${st>=1?'var(--leaf)':'var(--muted)'}">${st>=1?'depth_ok: true':'scan...'}</text>

                <!-- Flow lines from Radar -> Compiler -->
                <path d="M130 66 C152 66, 152 44, 170 44" fill="none" stroke="${st>=1?'var(--leaf)':'var(--grid)'}" stroke-width="1.6" class="${st>=1?'mp-flow-dash':''}"/>
                <path d="M130 66 C152 66, 152 95, 170 95" fill="none" stroke="${st>=2?'var(--ochre)':'var(--grid)'}" stroke-width="1.6" class="${st>=2?'mp-flow-dash':''}"/>

                <!-- Center: Atomic Subgoal Card -->
                <rect x="170" y="18" width="174" height="52" rx="8" fill="${st>=2?'var(--cream)':'var(--node)'}" stroke="${st>=2?'var(--ochre)':'var(--border-strong)'}" stroke-width="${st>=2?'1.6':'1'}"/>
                <text x="181" y="34" font-family="var(--font-mono)" font-size="8.5" font-weight="700" fill="${st>=2?'var(--gold-ink)':'var(--muted)'}">CURRENT_SUBGOAL_EN</text>
                <text x="181" y="53" font-family="var(--font-mono)" font-size="10.8" font-weight="700" fill="var(--ink)">"turn right 90 deg"</text>

                <!-- Center-Bottom: Pending Queue -->
                <rect x="170" y="76" width="174" height="38" rx="7" fill="var(--paper)" stroke="var(--border-strong)" stroke-dasharray="${st>=3?'none':'4 3'}"/>
                <text x="181" y="92" font-family="var(--font-mono)" font-size="8" font-weight="650" fill="var(--muted)">PENDING_STEPS</text>
                <text x="181" y="106" font-family="var(--font-mono)" font-size="9.6" font-weight="600" fill="${st>=3?'var(--leaf)':'var(--ink-body)'}">["pick shelf book"] ${st>=3?'→ RUN':''}</text>

                <!-- Out to Dual Embodiments (wider pills so relative_ee stays on 1 clean line!) -->
                <path d="M344 44 L368 44" fill="none" stroke="var(--leaf)" stroke-width="1.6" class="mp-flow-dash"/>
                <path d="M344 95 L368 95" fill="none" stroke="var(--leaf)" stroke-width="1.6" class="mp-flow-dash"/>
                <rect x="368" y="26" width="84" height="34" rx="6" fill="var(--leaf-bg)" stroke="var(--leaf)" stroke-opacity=".55"/>
                <text x="410" y="46" text-anchor="middle" font-family="var(--font-mono)" font-size="9.2" font-weight="700" fill="var(--leaf)">relative_ee</text>
                <rect x="368" y="78" width="84" height="34" rx="6" fill="var(--leaf-bg)" stroke="var(--leaf)" stroke-opacity=".55"/>
                <text x="410" y="98" text-anchor="middle" font-family="var(--font-mono)" font-size="9.5" font-weight="700" fill="var(--leaf)">skills</text>
              </svg>
            </div>
          </div>
          <div class="mp-pills">
            <span class="mp-pill ok"><i></i>${tr('零任务正则','0 task regex')}</span>
            <span class="mp-pill">❄ Qwen 27B · ${tr('静态未微调','static')}</span>
            <span class="mp-pill ${st>=1?'ok':'warn'}">contact: surface · arm: left</span>
          </div>`;
        return;
      }

      /* GPT / Codex: Sandboxed 6-Tool Firewall Bus */
      if(route===2){
        const st=phase;
        plate.innerHTML=`
          <div class="mp-block">
            <div class="mp-khead">
              <span>01 · ${tr('MCP 沙盒总线 · 越权隔离','MCP Sandbox Bus · Hard Guardrail')}</span>
              <b>stdio MCP</b>
            </div>
            <div class="mp-canvas">
              <svg viewBox="0 0 460 132" role="img" aria-label="GPT Codex MCP firewall bus">
                <rect x="8" y="24" width="96" height="84" rx="9" fill="var(--cream)" stroke="var(--ochre)" stroke-width="1.4"/>
                <text x="56" y="58" text-anchor="middle" font-family="var(--font-serif)" font-size="12.5" font-weight="700" fill="var(--gold-ink)">Codex</text>
                <text x="56" y="75" text-anchor="middle" font-family="var(--font-mono)" font-size="8.5" fill="var(--muted)">ephemeral</text>
                <text x="56" y="90" text-anchor="middle" font-family="var(--font-mono)" font-size="8" fill="var(--muted)">per episode</text>

                <!-- Blocked Shell/Web -->
                <path d="M104 34 L162 34" stroke="var(--rust)" stroke-width="1.5" stroke-dasharray="3 3"/>
                <rect x="162" y="18" width="94" height="30" rx="6" fill="var(--rose)" stroke="var(--rust)" stroke-width="1.3"/>
                <text x="209" y="37" text-anchor="middle" font-family="var(--font-mono)" font-size="9" font-weight="700" fill="var(--rust)">✕ Shell / Web</text>

                <!-- Allowed 6 Tools -->
                <path d="M104 78 L162 78" stroke="var(--leaf)" stroke-width="1.8" class="mp-flow-dash"/>
                <rect x="162" y="56" width="166" height="58" rx="8" fill="var(--leaf-bg)" stroke="var(--leaf)" stroke-opacity=".6"/>
                <text x="245" y="73" text-anchor="middle" font-family="var(--font-mono)" font-size="8.5" font-weight="700" fill="var(--leaf)">6 ALLOWED MCP TOOLS</text>
                <text x="245" y="89" text-anchor="middle" font-family="var(--font-mono)" font-size="9" fill="var(--ink)">start · observe · cancel</text>
                <text x="245" y="103" text-anchor="middle" font-family="var(--font-mono)" font-size="9" fill="var(--ink)">act · ask · review</text>

                <!-- Python Owner -->
                <path d="M328 85 L358 85" stroke="var(--leaf)" stroke-width="1.8" class="mp-flow-dash"/>
                <rect x="358" y="34" width="94" height="78" rx="8" fill="var(--paper)" stroke="var(--border-strong)" stroke-width="1.4"/>
                <text x="405" y="60" text-anchor="middle" font-family="var(--font-mono)" font-size="10" font-weight="700" fill="var(--ink)">Python</text>
                <text x="405" y="76" text-anchor="middle" font-family="var(--font-sans)" font-size="9.5" fill="var(--muted)">${tr('仿真 · 深度','Sim · Depth')}</text>
                <text x="405" y="92" text-anchor="middle" font-family="var(--font-sans)" font-size="9.5" fill="${st>=2?'var(--leaf)':'var(--muted)'}">${tr('接管 · SQLite','Takeover · DB')}</text>
              </svg>
            </div>
          </div>
          <div class="mp-pills">
            <span class="mp-pill ok"><i></i>${tr('协议单测通过','Unit tests pass')}</span>
            <span class="mp-pill warn"><i></i>${tr('真实仿真待跑','Sim eval queued')}</span>
            <span class="mp-pill">${tr('零 API Key 入库','0 API keys in repo')}</span>
          </div>`;
        return;
      }

      /* Ora 9B: Live Action-Chunk Interrupt Trajectory Fork Oscilloscope */
      const cut=phase>0,done=phase>=2;
      plate.innerHTML=`
        <div class="mp-block">
          <div class="mp-khead">
            <span>01 · ${tr('30 Hz 轨迹分叉与 8 ms 围栏','30 Hz Trajectory Fork & 8 ms Fence')}</span>
            <b>${cut?tr('已撤销 #82–84','PRUNED #82–84'):'30 Hz LIVE'}</b>
          </div>
          <div class="mp-canvas">
            <svg viewBox="0 0 460 124" role="img" aria-label="Ora 9B 8ms steering trajectory fork">
              <!-- Axes/Grid -->
              <line x1="16" y1="112" x2="444" y2="112" stroke="var(--border-strong)" stroke-width=".9"/>
              <text x="20" y="20" font-family="var(--font-mono)" font-size="8.8" font-weight="600" fill="var(--ink-body)">#80</text>
              <text x="90" y="20" font-family="var(--font-mono)" font-size="8.8" font-weight="600" fill="var(--ink-body)">#81</text>
              <text x="228" y="20" font-family="var(--font-mono)" font-size="8.8" font-weight="600" fill="var(--ink-body)">#82</text>
              <text x="302" y="20" font-family="var(--font-mono)" font-size="8.8" font-weight="600" fill="var(--ink-body)">#83</text>
              <text x="372" y="20" font-family="var(--font-mono)" font-size="8.8" font-weight="600" fill="var(--ink-body)">#84</text>

              <!-- Executed trunk #80 -> #81 -->
              <path d="M20 74 C68 70, 118 66, 166 62" fill="none" stroke="var(--ink)" stroke-width="2.6" stroke-linecap="round"/>

              <!-- Old branch to purple bowl (label well ABOVE endpoint!) -->
              <path d="M166 62 C244 54, 326 42, 422 34" fill="none" stroke="${cut?'var(--rust)':'#6D5E9B'}" stroke-width="2" stroke-dasharray="${cut?'5 5':'none'}" opacity="${cut?'.58':'.95'}"/>
              <circle cx="422" cy="34" r="4.8" fill="${cut?'var(--rust)':'#6D5E9B'}" opacity="${cut?'.55':'1'}"/>
              <text x="430" y="20" text-anchor="end" font-family="var(--font-sans)" font-size="9.5" font-weight="650" fill="${cut?'var(--rust)':'#6D5E9B'}">${cut?tr('紫碗（已撤销）','Purple (pruned)'):tr('紫碗（原计划）','Purple (old)')}</text>

              <!-- Fence vertical bar -->
              ${cut?`<line x1="166" y1="18" x2="166" y2="112" stroke="var(--rust)" stroke-width="2" stroke-dasharray="4 3"/>
              <rect x="142" y="3" width="48" height="16" rx="4" fill="var(--rose)" stroke="var(--rust)" stroke-width="1"/>
              <text x="166" y="14" text-anchor="middle" font-family="var(--font-mono)" font-size="8.5" font-weight="700" fill="var(--rust)">8 ms</text>`:''}

              <!-- New FSQ×5 curve to pink bowl (label well BELOW curve!) -->
              ${done?`<path class="mp-draw-path" d="M166 62 C230 66, 294 82, 422 82" fill="none" stroke="var(--leaf)" stroke-width="3" stroke-linecap="round"/>
              <circle cx="422" cy="82" r="5" fill="var(--leaf)"/>
              <text x="430" y="102" text-anchor="end" font-family="var(--font-sans)" font-size="9.5" font-weight="700" fill="var(--leaf)">${tr('粉碗 · 864 ms 接管','Pink · 864 ms')}</text>`:''}

              <!-- Playhead marker cleanly away from labels -->
              <circle class="mp-live-dot" cx="${phase===0?96:done?296:166}" cy="${phase===0?67:done?76:62}" r="4.5" fill="${done?'var(--leaf)':cut?'var(--rust)':'var(--ochre)'}"/>
            </svg>
          </div>
          <div class="mp-chunks">
            <span class="mp-chip ${phase===0?'now':'keep'}">#80</span>
            <span class="mp-chip ${phase===0?'':'keep'}">#81</span>
            ${cut?'<span class="mp-fence">8 ms</span>':''}
            <span class="mp-chip ${cut?'drop':''}">#82</span>
            <span class="mp-chip ${cut?'drop':''}">#83</span>
            <span class="mp-chip ${cut?'drop':''}">#84</span>
            ${done?`<span class="mp-chip new">${tr('FSQ×5 → 新轨迹','FSQ×5 → Redirect')}</span>`:''}
          </div>
        </div>
        <div class="mp-compare">
          <div class="mp-cbar warn">
            <span>${tr('等整段动作走完','Wait chunk end')}</span>
            <div class="mp-track"><i style="width:100%"></i></div>
            <b>3–6 s</b>
          </div>
          <div class="mp-cbar ours">
            <span>Interact-Harness</span>
            <div class="mp-track"><i style="width:${cut?'19%':'14%'}"></i></div>
            <b>864 ms</b>
          </div>
        </div>`;
      return;
    }

    /* ============================================================
       MODE 02 · 提问 (Probing)
       ============================================================ */
    if(mode===1){
      const asked=phase===1,resolved=phase>=2;
      const isQ=route===1,isG=route===2;
      const forkLabel=isG?'ask() ≤ 2':isQ?tr('临时旁路 · 中文二选一','Temp fork · CN 2-choice'):'Tape() · +0 tok';
      const endOpt=choice?(isQ?tr('右转重看','Look right'):isG?tr('目标 B','Option B'):tr('右碗','Right')):(isQ?tr('左转重看','Look left'):isG?tr('目标 A','Option A'):tr('左碗','Left'));
      plate.innerHTML=`
        <div class="mp-block">
          <div class="mp-khead">
            <span>01 · ${tr('克制提问与停滞自救回路','Decision & Stall-Recovery Circuit')}</span>
            <b>${isG?'ask() ≤ 2':isQ?tr('CN 探测 19/20 · 9/9','CN 19/20 · 9/9'):tr('ABC 79/100 零输入','79/100 silent')}</b>
          </div>
          <div class="mp-canvas">
            <svg viewBox="0 0 460 138" role="img" aria-label="Three-tier probing and stall-recovery circuit">
              <!-- Upper dashed ephemeral Tape() fork -->
              <path d="M124 68 C134 26, 154 26, 168 26 L316 26 C332 26, 344 44, 352 68" fill="none" stroke="${asked?'var(--ochre)':resolved?'var(--leaf)':'var(--grid)'}" stroke-width="${asked?'2':'1.4'}" stroke-dasharray="5 4" class="${asked?'mp-flow-dash':''}"/>
              <rect x="168" y="8" width="148" height="36" rx="18" fill="${asked?'var(--cream)':resolved?'var(--leaf-bg)':'var(--paper)'}" stroke="${asked?'var(--ochre)':resolved?'var(--leaf)':'var(--border-strong)'}" stroke-dasharray="${resolved?'none':'4 3'}" stroke-width="1.3"/>
              <text x="242" y="23" text-anchor="middle" font-family="var(--font-mono)" font-size="8.5" font-weight="700" fill="${asked?'var(--gold-ink)':resolved?'var(--leaf)':'var(--muted)'}">${asked?'1/2 OPEN':resolved?'FREED · +0 TOK':forkLabel}</text>
              <text x="242" y="36" text-anchor="middle" font-family="var(--font-sans)" font-size="9" fill="var(--ink-body)">${asked?tr('二选一确认中…','Awaiting choice…'):resolved?tr('已回传：','Sent: ')+endOpt:tr('独立旁路 · 答完即毁','Disposable fork')}</text>

              <!-- Main execution rail -->
              <line x1="96" y1="68" x2="364" y2="68" stroke="var(--border-strong)" stroke-width="1.6"/>
              <rect x="12" y="51" width="84" height="34" rx="7" fill="${phase===0?'var(--cream)':'var(--leaf-bg)'}" stroke="${phase===0?'var(--ochre)':'var(--leaf)'}" stroke-width="1.3"/>
              <text x="54" y="66" text-anchor="middle" font-family="var(--font-mono)" font-size="8" font-weight="700" fill="${phase===0?'var(--gold-ink)':'var(--leaf)'}">TIER 01</text>
              <text x="54" y="78" text-anchor="middle" font-family="var(--font-sans)" font-size="9.5" font-weight="600" fill="var(--ink)">${tr('清晰直通','Direct act')}</text>

              <!-- Middle Lift-Back & Re-Look Recovery Arc cleanly enters LEFT/RIGHT of TIER 02 box (zero crossing!) -->
              <g>
                <path d="M138 68 C138 112, 152 112, 174 112" fill="none" stroke="${isQ?'#5E8BAA':'var(--grid)'}" stroke-width="1.7" class="${isQ?'mp-flow-dash':''}"/>
                <path d="M310 112 C332 112, 344 112, 344 68" fill="none" stroke="${isQ?'#5E8BAA':'var(--grid)'}" stroke-width="1.7" class="${isQ?'mp-flow-dash':''}"/>
                <rect x="174" y="94" width="136" height="34" rx="7" fill="var(--paper)" stroke="${isQ?'#5E8BAA':'var(--border-strong)'}" stroke-width="1.25"/>
                <text x="242" y="109" text-anchor="middle" font-family="var(--font-mono)" font-size="8" font-weight="700" fill="${isQ?'#466F8C':'var(--muted)'}">TIER 02 · ${isQ?'2× stopped':'occlusion'}</text>
                <text x="242" y="121" text-anchor="middle" font-family="var(--font-sans)" font-size="9" fill="var(--ink-body)">${isQ?tr('微抬退避 + 腕视重看','Lift-back + re-look'):tr('本地重试 / 滤除遮挡','Local retry first')}</text>
              </g>

              <!-- Right execution node -->
              <rect x="364" y="51" width="84" height="34" rx="7" fill="${resolved?'var(--leaf-bg)':'var(--node)'}" stroke="${resolved?'var(--leaf)':'var(--border-strong)'}" stroke-width="1.3"/>
              <text x="406" y="66" text-anchor="middle" font-family="var(--font-mono)" font-size="8" font-weight="700" fill="${resolved?'var(--leaf)':'var(--muted)'}">${resolved?'RESUME':'GATE'}</text>
              <text x="406" y="78" text-anchor="middle" font-family="var(--font-sans)" font-size="9.5" font-weight="600" fill="var(--ink)">${resolved?endOpt:tr('继续执行','Continue')}</text>

              <!-- Traveling signal dot placed on clean junction node (NEVER overlapping text!) -->
              <circle class="mp-live-dot" cx="${phase===0?96:asked?168:resolved?364:138}" cy="${asked?26:68}" r="4.5" fill="${asked?'var(--ochre)':'var(--leaf)'}"/>
            </svg>
          </div>
        </div>
        ${isQ?`
        <div class="mp-dotbar">
          <div class="mp-dotmeta">
            <b>${tr('19/20 准确 · 9/9 精确','19/20 acc · 9/9 prec')}</b>
            <span>${tr('独立中文探测集 · 问出的 9 次全部确有必要','Held-out CN probing · every ask was needed')}</span>
          </div>
          ${dots20(19)}
        </div>`:isG?`
        <div class="mp-pills">
          <span class="mp-pill ok"><i></i>${tr('ephemeral 独立会话','Fresh ephemeral session')}</span>
          <span class="mp-pill warn">ask() ${asked?'1':'0'} / 2</span>
          <span class="mp-pill">${tr('主窗 +0 tok','Main ctx +0 tok')}</span>
        </div>`:`
        <div class="mp-prob">
          <div class="mp-prob-row pink"><span>${tr('左碗(粉)','Pink')}</span><div class="mp-track"><i style="width:${resolved?(choice?0:100):50}%"></i></div><b>${resolved?(choice?'0%':'100%'):'50%'}</b></div>
          <div class="mp-prob-row purple"><span>${tr('右碗(紫)','Purple')}</span><div class="mp-track"><i style="width:${resolved?(choice?100:0):50}%"></i></div><b>${resolved?(choice?'100%':'0%'):'50%'}</b></div>
        </div>
        <div class="mp-dotbar">
          <div class="mp-dotmeta"><b>${tr('ABC 79/100 局零输入','79/100 ABC zero-input')}</b><span>${tr('绿 = 全程安静自做 · 黄 = 仅问一次','Green silent · Amber asked once')}</span></div>
          ${dots50(40)}
        </div>`}`;
      return;
    }

    /* ============================================================
       MODE 03 · 记忆 (Memory)
       ============================================================ */
    /* Qwen 27B DEFAULT: Pose-First Trajectory Morph + Dual Honest Gauges */
    if(route===1){
      const applied=phase>=2,retired=phase===3;
      const circ=106.8,dash=(circ*(1-0.9985)).toFixed(1);
      plate.innerHTML=`
        <div class="mp-block">
          <div class="mp-khead">
            <span>01 · ${tr('Pose-First 自动沉淀 · 轨迹对比','Pose-First Synthesis · Path Morph')}</span>
            <span class="mp-fuse">${tr('停用保险丝','Fuse')} ${retired?'2/2':'0/2'}<i class="${retired?'warn':'on'}"></i><i class="${retired?'trip':''}"></i></span>
          </div>
          <div class="mp-canvas">
            <svg viewBox="0 0 460 118" role="img" aria-label="Direct collision vs Pose-First hover then descend">
              <!-- Left Panel: Direct Fail -->
              <rect x="6" y="6" width="212" height="106" rx="8" fill="var(--paper)" stroke="var(--border-strong)"/>
              <text x="16" y="22" font-family="var(--font-mono)" font-size="8.5" font-weight="700" fill="var(--rust)">BEFORE · DIRECT</text>
              <rect x="112" y="48" width="16" height="58" fill="var(--linen)" stroke="var(--border-strong)"/>
              <rect x="152" y="74" width="38" height="28" rx="3" fill="var(--cream)" stroke="var(--ochre)"/>
              <path d="M26 88 L112 58" stroke="var(--rust)" stroke-width="2.4" stroke-dasharray="5 3"/>
              <circle class="mp-live-dot" cx="112" cy="58" r="4.8" fill="var(--rust)"/>
              <text x="16" y="102" font-family="var(--font-mono)" font-size="8.5" font-weight="700" fill="var(--rust)">stopped ×2</text>

              <!-- Right Panel: Pose-First 3-leg spline (ALL labels well clear of lines!) -->
              <rect x="242" y="6" width="212" height="106" rx="8" fill="var(--leaf-bg)" fill-opacity=".42" stroke="var(--leaf)" stroke-opacity=".6"/>
              <text x="252" y="22" font-family="var(--font-mono)" font-size="8.5" font-weight="700" fill="var(--leaf)">AFTER · POSE-FIRST</text>
              <rect x="340" y="56" width="16" height="50" fill="var(--linen)" stroke="var(--border-strong)"/>
              <rect x="374" y="76" width="38" height="26" rx="3" fill="var(--cream)" stroke="var(--ochre)"/>
              <path class="${applied?'mp-draw-path':''}" d="M264 88 L264 44 L393 44 L393 72" fill="none" stroke="var(--leaf)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
              <circle cx="264" cy="44" r="3.5" fill="var(--ochre)"/>
              <circle cx="393" cy="44" r="3.5" fill="var(--ochre)"/>
              <circle cx="393" cy="72" r="4.5" fill="var(--leaf)"/>
              <text x="272" y="58" font-family="var(--font-mono)" font-size="8" font-weight="650" fill="var(--gold-ink)">①对齐</text>
              <text x="328" y="36" text-anchor="middle" font-family="var(--font-mono)" font-size="8" font-weight="650" fill="var(--leaf)">②平推</text>
              <text x="403" y="62" font-family="var(--font-mono)" font-size="8" font-weight="650" fill="var(--leaf)">③−1.2cm</text>
              <text x="252" y="102" font-family="var(--font-mono)" font-size="8.3" font-weight="700" fill="var(--leaf)">Δx −3.5 · Δz −1.2</text>

              <!-- Transfer arrow between subplots -->
              <path d="M220 59 L240 59" stroke="var(--pine)" stroke-width="2" class="mp-flow-dash"/>
            </svg>
          </div>
          <div class="mp-pills">
            <span class="mp-pill">key: <b>empty·tabletop·rot</b></span>
            <span class="mp-pill ok"><i></i>scene:310 ⊗ 306</span>
            <span class="mp-pill warn"><i></i>${tr('连错 2 次停用','Retire @ 2 fails')}</span>
          </div>
        </div>
        <div class="mp-dual-gauge">
          <div class="mp-gcard">
            <svg class="mp-ring" viewBox="0 0 44 44" aria-hidden="true">
              <circle cx="22" cy="22" r="17" fill="none" stroke="var(--linen)" stroke-width="5"/>
              <circle cx="22" cy="22" r="17" fill="none" stroke="var(--leaf)" stroke-width="5" stroke-linecap="round"
                stroke-dasharray="${circ}" stroke-dashoffset="${applied?dash:94}" transform="rotate(-90 22 22)" style="transition:stroke-dashoffset .65s var(--ease)"/>
              <text x="22" y="25" text-anchor="middle" font-family="var(--font-mono)" font-size="8.8" font-weight="700" fill="var(--leaf)">${applied?'99.8':'11.2'}</text>
            </svg>
            <div class="mp-gtxt">
              <small>${tr('腕部随动检查','Wrist tracking')}</small>
              <b>${applied?'99.85%':'11.2%'}</b>
              <span>${tr('RAG → 偏置实测','RAG → offset check')}</span>
            </div>
          </div>
          <div class="mp-gcard">
            <div class="mp-gtxt">
              <small>${tr('R1 310 入箱得分','R1 310 task score')}</small>
              <b>RAG 0/6 → 2/6</b>
              <div class="mp-books" aria-hidden="true">
                <i class="${applied?'done':'rag'}"></i><i class="${applied?'done':''}"></i><i></i><i></i><i></i><i></i>
              </div>
            </div>
          </div>
        </div>`;
      return;
    }

    /* Ora 9B: GDN O(1) Constant State vs O(T) Attention Bloat Area Chart */
    if(route===0){
      const rec=phase>=1;
      plate.innerHTML=`
        <div class="mp-block">
          <div class="mp-khead">
            <span>01 · ${tr('GDN O(1) 常量记忆 vs 全历史 O(T)','GDN O(1) vs Full History O(T)')}</span>
            <b>O(1) STATE</b>
          </div>
          <div class="mp-canvas">
            <svg viewBox="0 0 460 128" role="img" aria-label="GDN O(1) constant memory vs O(T) linear growth">
              <defs>
                <linearGradient id="otFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#C86A50" stop-opacity=".35"/>
                  <stop offset="100%" stop-color="#C86A50" stop-opacity=".02"/>
                </linearGradient>
                <linearGradient id="gdnFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#3E7A56" stop-opacity=".35"/>
                  <stop offset="100%" stop-color="#3E7A56" stop-opacity=".04"/>
                </linearGradient>
              </defs>
              <line x1="28" y1="104" x2="442" y2="104" stroke="var(--border-strong)" stroke-width="1"/>
              <line x1="28" y1="14" x2="28" y2="104" stroke="var(--border-strong)" stroke-width="1"/>
              <!-- O(T) linear blowup -->
              <path d="M28 96 L432 18 L432 104 L28 104 Z" fill="url(#otFill)"/>
              <path d="M28 96 L432 18" stroke="var(--rust)" stroke-width="2.2" stroke-dasharray="5 4"/>
              <text x="396" y="16" text-anchor="end" font-family="var(--font-mono)" font-size="9" font-weight="700" fill="var(--rust)">O(T) ↑</text>

              <!-- GDN O(1) flat wave -->
              <path d="M28 84 Q110 80 180 83 T340 82 T432 82 L432 104 L28 104 Z" fill="url(#gdnFill)"/>
              <path class="mp-draw-path" d="M28 84 Q110 80 180 83 T340 82 T432 82" fill="none" stroke="var(--leaf)" stroke-width="2.8"/>
              <text x="430" y="74" text-anchor="end" font-family="var(--font-mono)" font-size="9.5" font-weight="700" fill="var(--leaf)">GDN O(1)</text>

              <!-- Saved crop pin #048 -->
              <line x1="158" y1="82" x2="158" y2="48" stroke="var(--ochre)" stroke-width="1.4" stroke-dasharray="3 2"/>
              <rect x="116" y="28" width="84" height="22" rx="5" fill="var(--cream)" stroke="var(--ochre)"/>
              <text x="158" y="42" text-anchor="middle" font-family="var(--font-mono)" font-size="8.5" font-weight="700" fill="var(--gold-ink)">#048 抽屉快照</text>

              <!-- Recall marker with crisp pill shifted left of 'GDN O(1)' label (0 overlap!) -->
              <circle class="mp-live-dot" cx="${rec?304:158}" cy="82" r="5" fill="var(--leaf)"/>
              ${rec?`<rect x="246" y="48" width="116" height="20" rx="5" fill="var(--paper)" stroke="var(--leaf)" stroke-opacity=".7"/>
              <text x="304" y="61" text-anchor="middle" font-family="var(--font-sans)" font-size="8.8" font-weight="650" fill="var(--leaf)">${tr('按当前画面重找把手','Re-ground live')}</text>`:''}
              <text x="28" y="118" font-family="var(--font-mono)" font-size="8.5" fill="var(--muted)">t = 0</text>
              <text x="432" y="118" text-anchor="end" font-family="var(--font-mono)" font-size="8.5" fill="var(--muted)">${tr('长时运行 T →','Long horizon T →')}</text>
            </svg>
          </div>
        </div>
        <div class="mp-pills">
          <span class="mp-pill ok"><i></i>${tr('右柜中层 (#048)','Right-mid (#048)')}</span>
          <span class="mp-pill">${tr('只记位置，不重放旧轨迹','Location only, no replay')}</span>
        </div>`;
      return;
    }

    /* route === 2: GPT / Codex Evidence-Gated review() -> SQLite Bus */
    plate.innerHTML=`
      <div class="mp-block">
        <div class="mp-khead">
          <span>01 · ${tr('证据门控写库链路（MCP）','Evidence-Gated SQLite Loop')}</span>
          <b>6 Tools</b>
        </div>
        <div class="mp-canvas">
          <svg viewBox="0 0 460 124" role="img" aria-label="GPT Codex review evidence-gated SQLite bus">
            <path d="M56 62 L404 62" stroke="var(--leaf)" stroke-width="2" class="mp-flow-dash"/>
            <rect x="12" y="42" width="76" height="40" rx="7" fill="${phase===0?'var(--cream)':'var(--leaf-bg)'}" stroke="${phase===0?'var(--ochre)':'var(--leaf)'}"/>
            <text x="50" y="59" text-anchor="middle" font-family="var(--font-mono)" font-size="8.5" font-weight="700" fill="var(--ink)">start()</text>
            <text x="50" y="72" text-anchor="middle" font-family="var(--font-sans)" font-size="8.5" fill="var(--muted)">${tr('锁库与局','Lock vault')}</text>

            <rect x="108" y="42" width="78" height="40" rx="7" fill="${phase===1?'var(--cream)':'var(--paper)'}" stroke="${phase===1?'var(--ochre)':'var(--border-strong)'}"/>
            <text x="147" y="59" text-anchor="middle" font-family="var(--font-mono)" font-size="8.5" font-weight="700" fill="var(--ink)">observe()</text>
            <text x="147" y="72" text-anchor="middle" font-family="var(--font-sans)" font-size="8.5" fill="var(--muted)">${tr('深度地标','Landmarks')}</text>

            <rect x="206" y="42" width="66" height="40" rx="7" fill="${phase===2?'var(--cream)':'var(--paper)'}" stroke="${phase===2?'var(--ochre)':'var(--border-strong)'}"/>
            <text x="239" y="59" text-anchor="middle" font-family="var(--font-mono)" font-size="8.5" font-weight="700" fill="var(--ink)">act()</text>
            <text x="239" y="72" text-anchor="middle" font-family="var(--font-sans)" font-size="8.5" fill="var(--muted)">${tr('受控执行','Safe act')}</text>

            <!-- Diamond evidence gate -->
            <polygon points="322,28 358,62 322,96 286,62" fill="${phase===3?'var(--cream)':'var(--node)'}" stroke="${phase===3?'var(--ochre)':'var(--leaf)'}" stroke-width="1.5"/>
            <text x="322" y="60" text-anchor="middle" font-family="var(--font-mono)" font-size="7.8" font-weight="700" fill="var(--ink)">review</text>
            <text x="322" y="70" text-anchor="middle" font-family="var(--font-sans)" font-size="8.2" font-weight="650" fill="var(--ink-body)">${tr('验真','check')}</text>

            <rect x="372" y="40" width="76" height="44" rx="7" fill="var(--leaf-bg)" stroke="var(--leaf)"/>
            <text x="410" y="59" text-anchor="middle" font-family="var(--font-mono)" font-size="8.8" font-weight="700" fill="var(--leaf)">SQLite</text>
            <text x="410" y="73" text-anchor="middle" font-family="var(--font-sans)" font-size="8.2" fill="var(--ink-body)">${tr('命名隔离库','Named DB')}</text>
          </svg>
        </div>
      </div>
      <div class="mp-pills">
        <span class="mp-pill ok"><i></i>codex exec --ephemeral</span>
        <span class="mp-pill warn"><i></i>${tr('真实仿真待跑 · 右侧为示例画面','Sim queued · ref clip on right')}</span>
      </div>`;
  }

  function narration(){
    const pro=mode===1,transfer=mode===2,fold=transfer&&route===1,isG=route===2;
    const endChoice=choice
      ? tr(route===1?'右转重看':route===2?'目标 B':'右碗',route===1?'look right':route===2?'option B':'right bowl')
      : tr(route===1?'左转重看':route===2?'目标 A':'左碗',route===1?'look left':route===2?'option A':'left bowl');
    const lines=isG&&mode===0?[
      ['Codex 以独立 ephemeral 会话启动，仅通过 stdio MCP 读写。','Codex launches in an ephemeral session via stdio MCP only.'],
      ['Python 拦截越权操作，Shell 和网页搜索全关。','Python blocks unsafe calls; shell and web search are disabled.'],
      ['所有点选和地标须先经当前深度图核验再执行 act()。','All clicks and landmarks pass depth checks before act().'],
      ['协议与 CPU 单测已通，右侧为参考画面，真实仿真待跑。','Protocol tests pass; right video is a ref clip while sim runs are queued.']
    ]:isG&&mode===1?[
      ['Codex 仅在发现缺失偏好时通过 ask() 暂停询问。','Codex only pauses with ask() when key preferences are missing.'],
      ['每局最多问 2 次，使用独立会话防止旧上下文泄漏。','Max 2 questions/ep inside a fresh ephemeral session.'],
      ['答完立即将选择交给控制器继续执行。','Passes the operator choice straight to the controller.'],
      ['主上下文零污染；右侧借用示例画面占位，真实仿真待跑。','Zero context leakage; ref clip on right, live sim queued.']
    ]:isG?[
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
    if(nextSrc!==prevSrc){
      load(mode,true);
    }else{
      clip={...nextBase,marks:[...nextBase.marks]};
      show('scope',mode===0&&route===0);
      frameScene();colorRail();refresh();
    }
  }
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
