'use strict';
window.createLoop=function({$,tr,onLanguage,choices,motion,tooltip,playButton,clamp}){
  const root=$('#loop'),video=$('#scene-film'),seek=$('#loop-seek'),play=$('#loop-play');
  const trigger=$('#trigger'),pane=$('.film-pane'),reticle=$('#reticle'),crop=$('#crop');
  const rail=$('#tokens'),marks=$('#loop-marks'),speed=$('#speed'),plate=$('#mech-plate');

  // R1 web-ui recordings are 1536x920; crop onto shelf & arms (aspect ~1.53:1 fits 16:10 pane)
  const r1CamView=[.118,.36,.476,.52];
  const clips={
    qwenSteer:{dir:'qwen%20harness/demo/',src:'Qwen-Interact-Steer',posterDir:'qwen%20harness/docs/',poster:'interact-steer',marks:[3.0,8.0,15.0,21.0],end:23.5,view:[0,0,1,1],pin:[999,0,0]},
    qwenProbe:{dir:'qwen%20harness/demo/',src:'R1-Servo',posterDir:'qwen%20harness/docs/',poster:'r1-books',marks:[1.5,15.0,30.0,45.0],end:59.46,view:r1CamView,pin:[999,0,0]},
    qwenMem:{dir:'qwen%20harness/demo/',src:'R1-Memory',posterDir:'qwen%20harness/docs/',poster:'r1-books',marks:[1.5,10.5,22.0,40.0],end:50.0,view:r1CamView,pin:[999,0,0]},
    gptRef:{dir:'qwen%20harness/demo/',src:'Qwen-Stack',posterDir:'qwen%20harness/docs/',poster:'stack',marks:[2.0,10.0,18.0,32.0],end:42.0,view:[0,0,1,1],pin:[999,0,0]}
  };

  function activeClip(i=mode,r=route){
    if(r===2)return clips.gptRef;
    return [clips.qwenSteer,clips.qwenProbe,clips.qwenMem][i];
  }

  // Default route = 1 (Qwen 27B)
  let mode=0,route=1,clip=activeClip(0,1),time=clip.marks[0],choice=0,habit=false;
  let visible=false,wantsPlay=!motion.matches,frame=0,phase=-1,rate=1,ready=false,failed=false;

  const set=(id,str)=>{const el=$('#'+id);if(el&&el.textContent!==str)el.textContent=str};
  const show=(id,yes)=>{const el=$('#'+id);if(el)el.hidden=!yes};

  function syncAtlas(){
    document.querySelectorAll('#arch-atlas .arch-node-btn').forEach(b=>{
      b.setAttribute('aria-pressed',String(Number(b.dataset.mode)===mode));
    });
  }

  function syncAnswerLabels(){
    const ansBtns=[...document.querySelectorAll('#answers button')];
    const labels=route===1
      ? [tr('1 左转重看','1 Look left'),tr('2 右转重看','2 Look right')]
      : route===2
      ? [tr('1 目标 A','1 Option A'),tr('2 目标 B','2 Option B')]
      : [tr('1 目标 A','1 Option A'),tr('2 目标 B','2 Option B')];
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

  /* ---------- Physical-Intelligence RTC Beaded Spline Helpers (1600×900 space) ---------- */
  const GREEN='#3B7A54', GREEN_DARK='#234E34', CORAL='#C9684F', CORAL_SOFT='#E7A694', SLATE='#4E7794', AMBER='#B87D14', INK='#272B27', MUTED='#5E5A50';

  // Persistent DOM: never tear down <img> on phase change; read 0 ms inlined RGBA WebP from window.RTC_PLATES
  let rtcBg=null, rtcSvg=null, rtcNote=null, rtcPlateKey='';
  function ensureStage(){
    if(rtcBg&&rtcSvg&&rtcNote)return;
    plate.innerHTML=`<div class="rtc-stage"><img id="rtc-bg" alt="" decoding="sync"><svg id="rtc-svg" viewBox="0 0 1600 900" role="img"></svg></div><p class="rtc-note" id="rtc-note"></p>`;
    rtcBg=plate.querySelector('#rtc-bg');
    rtcSvg=plate.querySelector('#rtc-svg');
    rtcNote=plate.querySelector('#rtc-note');
  }
  function setStage(plateName, aria, svgHtml, noteHtml){
    ensureStage();
    if(rtcPlateKey!==plateName){
      rtcPlateKey=plateName;
      const inlined=window.RTC_PLATES&&window.RTC_PLATES[plateName];
      rtcBg.src=inlined||(`./site/media/mech_${plateName}_bg.webp?v=20261224rtc3`);
    }
    rtcSvg.setAttribute('aria-label', aria);
    rtcSvg.innerHTML=svgHtml;
    rtcNote.innerHTML=noteHtml+`<span class="rtc-mono">${mode===2?tr('场景线索／技能或控制经验；非用户偏好','Scene cues, skills or control experience; not a user preference'):habit?tr('用户明确选择：以后都这样','Explicit authorization: apply in future runs'):tr('用户明确选择：仅本次','Explicit choice: this run only')}</span>`;
  }

  // Bold PI-RTC circular trajectory beads with crisp rim (sized generously for 580px render width)
  function beads(pts, fill, stroke, op=1, delayBase=0, r=17){
    return pts.map(([x,y],i)=>`
      <circle class="rtc-bead" cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="4"
        opacity="${op}" style="animation-delay:${(delayBase+i*0.05).toFixed(2)}s"/>`).join('');
  }

  // Minimal hairline callout tick + legible 36px editorial label + optional 28px sublabel (ZERO card boxes!)
  function tickLabel(x, y, dir, text, color=INK, sub='', anchor='middle'){
    const y2=dir==='up'?y-48:y+48;
    const ty=dir==='up'?y2-16:y2+36;
    const sy=dir==='up'?ty-38:ty+38;
    return `
      <line x1="${x}" y1="${y}" x2="${x}" y2="${y2}" stroke="${color}" stroke-width="3" opacity=".78"/>
      <polygon points="${x},${y} ${x-8},${y+(dir==='up'?-13:13)} ${x+8},${y+(dir==='up'?-13:13)}" fill="${color}" opacity=".82"/>
      <text x="${x}" y="${ty}" text-anchor="${anchor}" font-family="var(--font-sans)" font-size="36" font-weight="650" fill="${color}">${text}</text>
      ${sub?`<text x="${x}" y="${sy}" text-anchor="${anchor}" font-family="var(--font-mono)" font-size="28" font-weight="500" fill="${MUTED}">${sub}</text>`:''}`;
  }

  // Soft pulsing target reticle on physical object
  function targetRing(x, y, color=GREEN){
    return `
      <circle class="rtc-pulse" cx="${x}" cy="${y}" r="34" fill="none" stroke="${color}" stroke-width="4" opacity=".68"/>
      <circle cx="${x}" cy="${y}" r="12" fill="${color}" stroke="#FFFFFF" stroke-width="3.5"/>`;
  }

  /* ---------- Physical-Intelligence RTC-Style Visual Mechanism Plates ---------- */
  function renderPlate(progress){
    if(!plate)return;
    const fill=$('#state-fill');
    if(fill)fill.style.width=(clamp(progress)*100).toFixed(1)+'%';

    set('state-name',
      route===2?tr('Codex · 6 个受控工具','Codex · 6 MCP tools'):
      mode===2&&route===1?tr('分场景存放 · 连错 2 次淘汰','Scene-isolated · auto-retire'):
      mode===1&&route===1?tr('每局最多问 2 次','Max 2 asks / ep'):
      mode===0&&route===1?tr('长句自动拆小步','Auto step compiler'):
      tr('运行状态','Runtime state'));
    set('cache-name',
      route===2?tr('独立会话 · ephemeral','Ephemeral session'):
      route===1?tr('折叠窗口 · Token 轨道','Folded window · tokens'):
      tr('折叠窗口 · Token 轨道','Folded window · tokens'));
    syncAtlas();

    const key=[mode,phase,habit,route,choice,document.documentElement.lang].join('|');
    if(plate.dataset.key===key)return;
    plate.dataset.key=key;

    /* ============================================================
       MODE 01 · 引导 (Steering)
       ============================================================ */
    if(mode===0){
      /* Qwen 27B DEFAULT: Studio gripper + wrist lens + bookcase (probe plate) */
      if(route===1){
        const st=phase;
        const halfPts=[[565,555],[675,520],[790,498],[910,492]];
        const fullPts=[[565,555],[675,520],[790,498],[910,492],[1028,498],[1142,516],[1254,536],[1362,554]];
        const svg=`
          <defs>
            <linearGradient id="qDepth" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stop-color="#4E7794" stop-opacity=".38"/>
              <stop offset="100%" stop-color="#4E7794" stop-opacity=".02"/>
            </linearGradient>
          </defs>
          <!-- Wrist RGB-D depth scan cone from actual lens (406, 444) -->
          <polygon class="rtc-cone" points="414,444 1060,295 1060,680" fill="url(#qDepth)" opacity="${st>=1?'.92':'.55'}"/>

          <!-- Upper editorial compiler strip -->
          <text x="86" y="106" font-family="var(--font-sans)" font-size="34" font-weight="500" fill="${MUTED}">${tr('自然语言：“向右转 90°，抓书架上的书”','Note: "turn right 90°, pick the shelf book"')}</text>
          <line x1="86" y1="136" x2="1510" y2="136" stroke="#D5D0C4" stroke-width="2.5"/>
          <text x="86" y="192" font-family="var(--font-sans)" font-size="34" font-weight="650" fill="${st>=2?GREEN_DARK:INK}">${tr('自动拆解 → 第 1 步：右转 90°','Step 1: turn right 90 deg')}</text>
          <text x="1510" y="192" text-anchor="end" font-family="var(--font-mono)" font-size="28" fill="${st>=3?GREEN_DARK:MUTED}">${tr('待办队列：[抓书架上的书]','pending: ["pick book"]')}</text>

          ${st===0?`
            <!-- Phase 0: Clean RGB-D depth scan locking onto book (ZERO partial green wire!) -->
            <path d="M680 398 A 280 280 0 0 1 680 578" fill="none" stroke="${SLATE}" stroke-width="3.5" stroke-dasharray="10 10" opacity=".65"/>
            <path d="M840 365 A 440 440 0 0 1 840 612" fill="none" stroke="${SLATE}" stroke-width="3.5" stroke-dasharray="10 10" opacity=".48"/>
            ${targetRing(1365, 554, SLATE)}
            ${tickLabel(765, 622, 'down', tr('深度扫描 · 先看清目标位置','RGB-D scan · locate target'), SLATE, tr('防手臂遮挡','filter occlusion'))}
          `:st===1?`
            <!-- Phase 1: Depth check passed + exact half trajectory matching 4 beads -->
            <path class="rtc-draw" d="M565 555 Q730 490, 910 492" fill="none" stroke="${GREEN}" stroke-width="7" stroke-linecap="round"/>
            ${beads(halfPts, GREEN, GREEN_DARK, 1, 0, 16)}
            ${targetRing(1365, 554, SLATE)}
            ${tickLabel(765, 536, 'down', tr('深度核验通过','Depth check OK'), SLATE, tr('无效点已剔除','mask filtered'))}
          `:`
            <!-- Phase 2–3: Full emerald trajectory landing directly on the cream book -->
            <path class="rtc-draw" d="M565 555 C760 472, 1040 480, 1362 554" fill="none" stroke="${GREEN}" stroke-width="7" stroke-linecap="round"/>
            ${beads(fullPts, GREEN, GREEN_DARK, 1, 0, 16)}
            ${targetRing(1362, 554, GREEN)}
            ${tickLabel(860, 466, 'up', tr('逐步执行短指令','Execute atomic step'), GREEN_DARK, tr('桌臂 / 双臂共用','tabletop & mobile'))}
          `}`;
        const note=`
          <span>${tr('把任意中英文长句自动拆成一步步短指令，不再靠写死的规则硬匹配。','Compiles free-form CN/EN notes into clean atomic steps with zero hardcoded regexes.')}</span>
          <span class="rtc-mono">❄ Qwen 27B · ${tr('不改权重','frozen')}</span>`;
        setStage('probe','Qwen 27B step compiler and depth check',svg,note);
        return;
      }

      /* GPT / Codex Steering: Exact matched path per phase (ZERO empty trailing wire!) */
      const st=phase;
      const p0=[[536,450],[720,450]];
      const p1=[[536,450],[720,450],[915,528]];
      const p2=[[536,450],[720,450],[915,528],[1100,618],[1272,658]];
      const svg=`
        <text x="86" y="112" font-family="var(--font-mono)" font-size="29" font-weight="500" fill="${MUTED}">${tr('Codex 独立会话 · 仅开放 6 个受控工具（关闭 Shell / 联网）','codex exec --ephemeral · 6 MCP tools only (no Shell / Web)')}</text>
        ${st===0?`
          <path d="M536 450 L720 450" fill="none" stroke="${SLATE}" stroke-width="7" stroke-linecap="round"/>
          ${beads(p0, '#DCE8F0', SLATE, 1, 0, 16)}
          ${tickLabel(720, 422, 'up', 'observe()', SLATE, tr('先核对深度图','depth check'))}
        `:st===1?`
          <path class="rtc-draw" d="M536 450 Q760 450, 915 528" fill="none" stroke="${GREEN}" stroke-width="7" stroke-linecap="round"/>
          ${beads(p1, GREEN, GREEN_DARK, 1, 0, 16)}
          ${tickLabel(720, 422, 'up', 'observe()', SLATE)}
          ${tickLabel(915, 560, 'down', 'cancel()', CORAL, tr('随时安全中止','safe abort'))}
        `:`
          <path class="rtc-draw" d="M536 450 C745 450, 960 610, 1272 658" fill="none" stroke="${GREEN}" stroke-width="7" stroke-linecap="round"/>
          ${beads(p2, GREEN, GREEN_DARK, 1, 0, 16)}
          ${targetRing(1272, 658, GREEN)}
          ${tickLabel(720, 422, 'up', 'observe()', SLATE)}
          ${tickLabel(1040, 565, 'up', 'act()', GREEN_DARK, tr('核验通过后执行','verified execute'))}
        `}`;
      const note=`
        <span>${tr('<b>GPT / Codex</b> 仅调用 6 个本地受控工具；仿真、深度核验与人工接管均留在 Python。','<b>GPT / Codex</b> only calls 6 local MCP tools; Python owns sim & depth checks.')}</span>
        <span class="rtc-mono">${tr('单测通过 · 真实仿真待跑','unit-tested · sim queued')}</span>`;
      setStage('probe','GPT Codex stdio MCP gated execution',svg,note);
      return;
    }

    /* ============================================================
       MODE 02 · 提问 (Probing)
       ============================================================ */
    if(mode===1){
      const asked=phase===1,resolved=phase>=2;
      /* Qwen 27B DEFAULT: Lift-back recovery first -> temporary question fork only if still stuck */
      if(route===1){
        const endOpt=choice?tr('右转重看','Look right'):tr('左转重看','Look left');
        const liftPts=[[565,555],[520,468],[536,382],[615,356]];
        const goPts=[[615,356],[805,382],[1005,442],[1195,504],[1362,554]];
        const svg=`
          <defs>
            <linearGradient id="pCone" x1="0" y1="0" x2="1" y2=".3">
              <stop offset="0%" stop-color="#4E7794" stop-opacity=".38"/>
              <stop offset="100%" stop-color="#4E7794" stop-opacity=".02"/>
            </linearGradient>
          </defs>
          ${phase===0?`
            <!-- Phase 0: Stall detected, stay quiet first before bothering human -->
            <polygon class="rtc-cone" points="414,444 1030,300 1030,660" fill="url(#pCone)" opacity=".55"/>
            <g stroke="${CORAL}" stroke-width="6.5" stroke-linecap="round">
              <line x1="550" y1="540" x2="580" y2="570"/><line x1="580" y1="540" x2="550" y2="570"/>
            </g>
            ${tickLabel(625, 612, 'down', tr('遇到遮挡或停滞 · 先不打扰人','Blocked / stalled · stay quiet first'), CORAL, tr('准备先自己微抬重看','try self-recovery first'))}
            <text x="920" y="150" text-anchor="middle" font-family="var(--font-sans)" font-size="33" fill="${MUTED}">${tr('平时保持安静：只有自救无果时，才临时问一句','Silent by default — only ask if self-recovery fails')}</text>
          `:`
            <!-- Phase 1–3: Wrist scan from lifted pose + slate Lift-back arc -->
            <polygon class="rtc-cone" points="615,356 1120,275 1120,665" fill="url(#pCone)" opacity="${asked?'.85':'.35'}"/>
            <path class="${asked?'rtc-draw':''}" d="M565 555 C490 465, 510 355, 615 356" fill="none" stroke="${SLATE}" stroke-width="6.5" stroke-linecap="round"/>
            ${beads(liftPts, '#DCE8F0', SLATE, 1, 0, 15)}
            ${tickLabel(590, 618, 'down', tr('① 先微抬退避 + 腕部重看','① Lift-back + wrist re-look'), SLATE, tr('连卡 2 步先自救','2× stopped'))}

            <!-- High dashed temporary question arch (dissolves once answered!) -->
            <path class="${asked?'rtc-dash':''}" d="M615 356 C735 120, 1085 120, 1225 316" fill="none"
              stroke="${asked?AMBER:GREEN}" stroke-width="${asked?'5.5':'4'}" stroke-dasharray="16 12" opacity="${resolved?'.35':'1'}"/>
            ${asked?`
              <circle class="rtc-pulse" cx="920" cy="182" r="18" fill="#F2CB46" stroke="#8C620A" stroke-width="4"/>
              <text x="920" y="124" text-anchor="middle" font-family="var(--font-sans)" font-size="35" font-weight="650" fill="#7A5408">${tr('② 仍受阻，临时问一句：“先往哪边看？”','② Still blocked: "Look left or right?"')}</text>
            `:`
              <text x="920" y="132" text-anchor="middle" font-family="var(--font-sans)" font-size="33" font-weight="650" fill="${GREEN_DARK}">${tr('临时提问已清空 · 主记忆零残留 · 已选：','Temp fork freed · +0 tok · ')+endOpt}</text>
            `}

            <!-- Resolved emerald trajectory straight onto cream book -->
            ${resolved?`
              <path class="rtc-draw" d="M615 356 C860 390, 1110 475, 1362 554" fill="none" stroke="${GREEN}" stroke-width="7.5" stroke-linecap="round"/>
              ${beads(goPts, GREEN, GREEN_DARK, 1, 0.05, 16)}
              ${targetRing(1362, 554, GREEN)}
            `:''}
          `}`;
        const note=`
          <span>${tr('先微抬退避自救，确实卡住才开临时小窗问一句，答完立刻清空、不占主记忆。','Recovers locally first; clears temporary prompt right after reply.')}</span>
          <span class="rtc-mono">${tr('中文提问 19/20 准确 · 9/9 精确','CN probe 19/20 acc · 9/9 prec')}</span>`;
        setStage('probe','Qwen 27B lift-back recovery and temporary question fork',svg,note);
        return;
      }

      /* GPT / Codex Probing */
      const goPts=[[565,555],[760,488],[965,480],[1165,512],[1362,554]];
      const svg=`
        <defs>
          <linearGradient id="gCone" x1="0" y1="0" x2="1" y2=".2">
            <stop offset="0%" stop-color="#4E7794" stop-opacity=".35"/>
            <stop offset="100%" stop-color="#4E7794" stop-opacity=".02"/>
          </linearGradient>
        </defs>
        <polygon class="rtc-cone" points="414,444 1030,300 1030,660" fill="url(#gCone)" opacity="${resolved?'.25':'.6'}"/>
        <path class="${asked?'rtc-dash':''}" d="M565 555 C690 175, 1080 175, 1260 415" fill="none" stroke="${asked?AMBER:resolved?GREEN:MUTED}" stroke-width="${asked?'5.5':'4'}" stroke-dasharray="16 12" opacity="${resolved?'.35':'1'}"/>
        ${asked?`<circle class="rtc-pulse" cx="920" cy="240" r="17" fill="#F2CB46" stroke="#8C620A" stroke-width="3.5"/>`:''}
        <text x="900" y="138" text-anchor="middle" font-family="var(--font-sans)" font-size="35" font-weight="650" fill="${asked?'#7A5408':resolved?GREEN_DARK:MUTED}">
          ${asked?tr('ask() · 1/2 打开：向操作者确认偏好','ask() · 1/2 OPEN: confirm preference'):resolved?tr('答完交给控制器 · 独立会话零污染','Resolved · ephemeral session clean'):tr('缺关键偏好时才触发 ask()（每局 ≤ 2 次）','Trigger ask() only when key prefs missing (≤ 2)')}
        </text>
        ${resolved?`
          <path class="rtc-draw" d="M565 555 C815 462, 1090 478, 1362 554" fill="none" stroke="${GREEN}" stroke-width="7.5" stroke-linecap="round"/>
          ${beads(goPts, GREEN, GREEN_DARK, 1, 0.05, 16)}
          ${targetRing(1362, 554, GREEN)}
        `:beads([[565,555]], '#DCE8F0', SLATE, 1, 0, 16)}`;
      const note=`
        <span>${tr('<b>GPT / Codex</b> 仅缺关键偏好时触发 <code>ask()</code>（每局最多 2 次），每局独立会话不串台。','<b>GPT / Codex</b> calls <code>ask()</code> only when key preferences are missing (max 2).')}</span>
        <span class="rtc-mono">${tr('独立会话 · 真实仿真待跑','ephemeral · sim queued')}</span>`;
      setStage('probe','GPT Codex ask() budget',svg,note);
      return;
    }

    /* ============================================================
       MODE 03 · 记忆 (Memory)
       ============================================================ */
    /* Qwen 27B DEFAULT: SHOWSTOPPER Pose-First hover-then-descend over real white divider wall onto cream book! */
    if(route===1){
      const applied=phase>=2, retired=phase===3;
      // Direct collision path emerging cleanly between gripper jaws (456, 558) -> wall face (738, 526)
      const badPts=[[456,558],[526,550],[596,542],[666,534],[738,526]];
      // Pose-First legs: Leg 1+2 (over wall) and Leg 3 (vertical descend onto book)
      const leg12Pts=[
        [456,558],[468,444],[482,330],[500,222],
        [626,214],[752,214],[878,214],[1004,214],[1130,214]
      ];
      const leg3Pts=[[1236,238],[1236,348],[1236,460],[1236,570]];
      const fullPfPts=[...leg12Pts, ...leg3Pts];
      const svg=`
        <!-- Direct path colliding with the physical white divider wall -->
        <path d="M456 558 L738 526" fill="none" stroke="${CORAL}" stroke-width="${phase===0?'7':'5'}" stroke-dasharray="16 12" opacity="${phase===0?'.95':'.38'}"/>
        ${beads(badPts, CORAL_SOFT, CORAL, phase===0?.96:.38, 0, 14)}
        <!-- Impact cross & ripple right on the white divider wall face -->
        <g stroke="${CORAL}" stroke-width="6.5" stroke-linecap="round" opacity="${phase===0?'1':'.48'}">
          <line x1="724" y1="512" x2="752" y2="540"/><line x1="752" y1="512" x2="724" y2="540"/>
          ${phase===0?`<circle class="rtc-pulse" cx="738" cy="526" r="28" fill="none" stroke-width="3.5" opacity=".7"/>`:''}
        </g>
        ${tickLabel(598, 622, 'down', tr('首轮直达碰壁 · 停滞 2 次','Trial 1 stall · stopped ×2'), CORAL, tr('仅文字提示 0/6','Text RAG 0/6'))}

        ${phase===0?`
          <!-- Phase 0: Complete whisper-subtle blueprint arch preview (ZERO ugly partial dots on empty wire!) -->
          <path d="M456 558 Q472 214, 545 214 L1185 214 Q1236 214, 1236 268 L1236 570"
            fill="none" stroke="${GREEN}" stroke-width="4.5" stroke-dasharray="12 14" stroke-linecap="round" opacity=".28"/>
          <text x="860" y="160" text-anchor="middle" font-family="var(--font-sans)" font-size="33" font-weight="500" fill="${MUTED}">${tr('撞壁后自动沉淀：先抬高越障 → 再垂直落爪','Next trial distills: lift over divider → descend vertically')}</text>
        `:phase===1?`
          <!-- Phase 1: Leg 1 + Leg 2 ONLY (path ends cleanly at last bead!) + faint descent guide -->
          <path class="rtc-draw" d="M456 558 Q472 214, 545 214 L1130 214"
            fill="none" stroke="${GREEN}" stroke-width="7.5" stroke-linecap="round"/>
          ${beads(leg12Pts, GREEN, GREEN_DARK, 1, 0.02, 16)}
          <path d="M1155 214 Q1236 214, 1236 270 L1236 560" fill="none" stroke="${GREEN}" stroke-width="4" stroke-dasharray="10 12" opacity=".32"/>
          <text x="505" y="148" text-anchor="middle" font-family="var(--font-sans)" font-size="35" font-weight="650" fill="${GREEN_DARK}">${tr('① 先抬高对姿态','① Lift & align')}</text>
          <text x="920" y="148" text-anchor="middle" font-family="var(--font-sans)" font-size="35" font-weight="650" fill="${GREEN_DARK}">${tr('② 越过挡板平推','② Hover across')}</text>
        `:`
          <!-- Phase 2–3: Full 3-leg Pose-First trajectory landing cleanly on the cream book -->
          <path class="rtc-draw" d="M456 558 Q472 214, 545 214 L1185 214 Q1236 214, 1236 268 L1236 570"
            fill="none" stroke="${GREEN}" stroke-width="7.5" stroke-linecap="round"/>
          ${beads(fullPfPts, GREEN, GREEN_DARK, 1, 0.02, 16)}
          ${targetRing(1236, 570, GREEN)}
          <text x="505" y="148" text-anchor="middle" font-family="var(--font-sans)" font-size="35" font-weight="650" fill="${GREEN_DARK}">${tr('① 先抬高对姿态','① Lift & align')}</text>
          <text x="920" y="148" text-anchor="middle" font-family="var(--font-sans)" font-size="35" font-weight="650" fill="${GREEN_DARK}">${tr('② 越过挡板平推','② Hover across')}</text>
          <text x="1192" y="388" text-anchor="end" font-family="var(--font-sans)" font-size="35" font-weight="650" fill="${GREEN_DARK}">${tr('③ 垂直落爪微调','③ Vertical place')}</text>
          <text x="1192" y="432" text-anchor="end" font-family="var(--font-mono)" font-size="28" fill="${MUTED}">${tr('左移 3.5 · 下探 1.2 cm','Δx −3.5 · Δz −1.2 cm')}</text>
          ${retired?`<text x="860" y="82" text-anchor="middle" font-family="var(--font-sans)" font-size="31" font-weight="650" fill="${SLATE}">${tr('✓ 腕部随动 99.85% · 分场景存放 · 连错 2 次淘汰','✓ 99.85% wrist hold · scene-isolated · retires @ 2 fails')}</text>`:''}
        `}`;
      const note=`
        <span>${tr('撞壁或抓空后自动记住<b>先抬后放</b>与<b>落爪微调</b>，第二轮全程零输入；腕部随动 <b>11.2% → 99.85%</b>。','Distills <b>Pose-First</b> detour and <b>grasp offsets</b> for zero-input trial 2 (wrist hold <b>11.2% → 99.85%</b>).')}</span>
        <span class="rtc-mono">R1 310 · 0/6 → 2/6</span>`;
      setStage('memory','Direct wall stall vs Pose-First hover-then-descend over divider',svg,note);
      return;
    }

    /* GPT / Codex Memory: Evidence-gated review() over memory backplate (matched length per phase!) */
    const p0=[[456,558],[610,335]];
    const p1=[[456,558],[610,335],[860,238]];
    const p2=[[456,558],[610,335],[860,238],[1110,280],[1236,570]];
    const svg=`
      ${phase===0?`
        <path d="M456 558 Q510 385, 610 335" fill="none" stroke="${SLATE}" stroke-width="7" stroke-linecap="round"/>
        ${beads(p0, '#DCE8F0', SLATE, 1, 0, 16)}
        ${tickLabel(610, 305, 'up', 'observe()', SLATE, tr('读取当前深度画面','read live RGB-D'))}
      `:phase===1?`
        <path class="rtc-draw" d="M456 558 Q535 245, 860 238" fill="none" stroke="${GREEN}" stroke-width="7" stroke-linecap="round"/>
        ${beads(p1, GREEN, GREEN_DARK, 1, 0, 16)}
        ${tickLabel(860, 210, 'up', 'act()', GREEN_DARK, tr('绕开障碍执行','execute detour'))}
      `:`
        <path class="rtc-draw" d="M456 558 C535 235, 680 235, 920 238 C1130 240, 1236 335, 1236 570" fill="none" stroke="${GREEN}" stroke-width="7.5" stroke-linecap="round"/>
        ${beads(p2, GREEN, GREEN_DARK, 1, 0, 16)}
        ${targetRing(1236, 570, GREEN)}
        ${tickLabel(885, 210, 'up', tr('review() → 写入经验库','review() → SQLite'), GREEN_DARK, tr('仅记录验过的真实恢复','verified recovery only'))}
      `}`;
    const note=`
      <span>${tr('局末 <b>review()</b> 只把真实恢复成功的做法写进经验库，每局独立会话不串台。','<b>review()</b> writes verified recovery cards into SQLite after each ephemeral run.')}</span>
      <span class="rtc-mono">${tr('单测通过 · 真实仿真待跑','unit-tested · sim queued')}</span>`;
    setStage('memory','GPT Codex review() evidence writeback',svg,note);
  }

  function narration(){
    const pro=mode===1,fold=mode===2&&route===1,isG=route===2;
    const endChoice=choice?tr(route===1?'右转重看':'目标 B',route===1?'look right':'option B'):tr(route===1?'左转重看':'目标 A',route===1?'look left':'option A');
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
    ]:mode===0?[
      ['操作者发来中英文多步指令或点选书架目标。','Operator sends a free-form note or clicks a shelf target.'],
      ['先做深度核验，剔除无效深度和机械臂遮挡。','Depth check filters invalid pixels and arm occlusion first.'],
      ['把长句拆成一步步简短指令，依次送入策略执行。','Splits long notes into short atomic steps and a pending queue.'],
      ['完成后自动推进下一步，桌臂和轮式双臂通用。','Advances automatically across both tabletop and mobile arms.']
    ]:fold?[
      ['首轮撞壁或抓空后，把确认有效的窍门写入经验库。','Trial 1 logs verified recovery rules and grasp offsets.'],
      ['第 2 轮全程零输入读取经验，不同房间不串台。','Trial 2 reads experience with zero input and zero room leakage.'],
      ['直接微调落爪位置（左移 / 下探）并先抬高绕过挡板。','Directly adjusts landing offsets and lifts over obstacles.'],
      ['腕部随动检查通过（99.85%）；旧经验连错 2 次自动淘汰。','Wrist tracking passed (99.85%); stale rules retire after 2 fails.']
    ]:[
      ['底盘接近书架时遇阻或深度无效，先不打扰人。','Blocked view or bad depth near the shelf—stay quiet first.'],
      ['连续卡住 2 步先微抬退避+腕部重看，仍受阻再临时问一句。','Lift-back & re-look after 2 stops; ask briefly only if still stuck.'],
      ['答完立刻清空临时提问，把方向约束交给控制器。','Temporary prompt clears immediately; direction goes to the arm.'],
      ['中文提问评测 19/20 准确、9/9 精确，主记忆零残留。','CN probing: 19/20 acc, 9/9 prec, +0 main-context tokens.']
    ];
    const trace=isG?[
      ['GPT / Codex 仅见 6 个 MCP 工具，无需配置 API Key。','Only 6 pre-approved MCP tools; zero API keys in repo.'],
      ['地标和点选均经当前深度图核验，拒绝未看清的猜点。','All landmarks are depth-checked before execution.'],
      ['每局新开 ephemeral 会话，防止旧对话串入。','Fresh ephemeral session per episode prevents context leaks.'],
      ['右侧借用 RoboDojo 示例帧占位，真实仿真待回填。','Right pane uses a RoboDojo reference clip; live Codex evals queued.']
    ]:mode===0?[
      ['右侧为 R1 书架仿真画面（已裁剪放大），支持随时点击转向或抓取。','Right: R1 shelf simulation cropped for clarity.'],
      ['去掉写死的任务/颜色正则后，任意中英文指令都能走同一编译接口。','Free-form CN/EN notes share one compiler with no hardcoded regexes.'],
      ['只把当前一步短英文送入策略，避免长句干扰低频规划器。','Feeds only the atomic step to the planner so context stays short.'],
      ['同一套意图协议覆盖 RoboDojo (relative_ee) 与 BEHAVIOR-1K (skills)。','One semantic protocol spans relative_ee and skills.']
    ]:pro?[
      ['右侧为 R1 书架仿真录像，已放大到机器人视角。','Right: R1 shelf simulation clip zoomed onto the robot camera.'],
      ['连续停滞时先微抬退避+腕视重看，减少无谓提问。','Lift-back & wrist re-look run first to avoid needless questions.'],
      ['已选定'+endChoice+'，临时对话当场清空。','Selected '+endChoice+'; temporary fork cleared right away.'],
      ['主滑动窗口新增对话词元为 0，每局提问上限 2 次。','+0 dialogue tokens in main window; max 2 questions/episode.']
    ]:[
      ['右侧为 route-310 第 2 轮实录（已放大机器人视角），全程 0 输入。','Right: route-310 trial 2 cropped onto the robot view (0 input).'],
      ['不同房间站位彼此隔离，桌臂与轮式双臂共用动作经验。','Room poses stay isolated; motion rules span tabletop and mobile arms.'],
      ['把验过的抓空教训写成落爪微调（±3.5 cm）和先抬后放步骤。','Verified misses write ±3.5 cm grasp offsets and lift-over steps.'],
      ['腕部随动检查 99.85% 通过；任务入箱得分另计（Q 2/6）。','Wrist check 99.85%; task placement score tracked separately (Q 2/6).']
    ];
    const placeholder=isG || (route===1&&pro);
    const safeLines=isG?[
      tr('参考画面：Qwen-Stack；对应 GPT / Codex Demo 待补。','Reference footage: Qwen-Stack; a matching GPT / Codex demo is pending.'),
      tr('机制图说明受控工具流程，录像不对应此阶段。','The diagram describes controlled tools; the clip does not show this phase.'),
      tr('拖动时间轴只浏览参考录像，不代表同一事件的逐帧追踪。','Scrubbing browses reference footage, not a frame-matched trace of this event.'),
      tr('协议核验与录像内容应分别阅读。','Read protocol checks separately from the reference clip.')
    ]:pro?[
      tr('复用演示：R1-Servo；提问专属 Demo 待补。','Reused demo: R1-Servo; a dedicated questioning demo is pending.'),
      tr('录像展示书架精伺服片段，不展示本机制的提问触发。','The clip shows shelf servoing, not the questioning trigger.'),
      tr('机制图中的旁路诊断是流程示意，与录像并非同一事件。','The side-channel diagram is illustrative and does not match the clip event.'),
      tr('时间轴浏览复用录像，不能据此验证提问成效。','The timeline browses reused footage; it does not validate questioning outcomes.')
    ]:null;
    set('step-note',placeholder?safeLines[phase]:tr(...lines[phase]));
    set('stage-id',String(phase+1).padStart(2,'0')+' / 04');
    set('explanation',placeholder?safeLines[phase]:tr(...trace[phase]));
    set('scope-status',mode===2?tr('此处展示经验记忆，不是用户偏好。','This is experience memory, not a user preference.'):habit?tr('用户已明确选择长期生效；仅在授权范围内保存偏好。','The user explicitly chose future use; save only within that authorization.'):tr('本次输入或回答仅用于当前任务，不自动保存为长期偏好。','This input or answer applies to this run only; no automatic long-term preference.'));
    set('state-change',placeholder?(isG?tr('参考画面 · 对应 Demo 待补','Reference footage · matching demo pending'):tr('复用演示 · 提问专属 Demo 待补','Reused demo · questioning demo pending')):mode===0?tr('长句自动拆小步 · 不靠写死规则','Auto step split · 0 hardcoded rules'):pro?(phase===1?tr('临时小窗 · 1/2 打开','Temp ask · 1/2 OPEN'):tr('主对话零残留 · +0 tok','Main context · +0 tok')):tr('零输入 Q = 2/6 · 随动 99.85%','Zero-input Q = 2/6 · 99.85% hold'));
    set('framing',isG?tr('示例录像 ↗','Ref clip ↗'):tr('R1 录像 ↗','R1 scene ↗'));
    [...marks.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===phase));
    show('probe-lane',pro);
    syncAnswerLabels();
    show('answers',pro&&phase===1);
    crop.hidden=true;
  }

  function paint(){
    const [a,b,d,v]=clip.marks;
    const progress=clamp((time-a)/(clip.end-a));
    const gate=clamp((time-b)/(d-b)),decode=clamp((time-d)/Math.min(.9,v-d)),verify=clamp((time-v)/.58);
    const next=time<b?0:time<d?1:time<v?2:3;
    if(phase!==next){phase=next;narration()}
    seek.value=time;
    set('loop-time',time.toFixed(2)+' s');
    const simulated=false;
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
    const names=(route===2||(route===1&&mode===1))?tr(['片段起点','片段中段','片段后段','片段末段'],['Clip start','Middle','Later','Final']):tr(['输入','门控','解码','核验'],['Input','Gate','Decode','Verify']);
    marks.replaceChildren(...names.map((name,i)=>{
      const b=document.createElement('button');b.textContent=name;
      b.onclick=()=>step(clip.marks[i]+(i===0?0:.12));return b;
    }));
    set('scene-change',tr(`当前为 ${route===1?'Qwen 27B':'GPT / Codex'} · ${['引导','提问','记忆'][mode]} 的独立演示场景；切换后并非上一录像的连续镜头。`,`Current scene: ${route===1?'Qwen 27B':'GPT / Codex'} · ${['Steering','Questioning','Memory'][mode]}. Switching scenes does not continue the previous recording.`));
    set('video-context',route===2?tr('参考画面 · Qwen-Stack · 对应 Demo 待补','Reference footage · Qwen-Stack · matching demo pending'):route===1&&mode===1?tr('复用演示 · R1-Servo · 提问专属 Demo 待补','Reused demo · R1-Servo · questioning demo pending'):tr(`当前录像：${clip.src} · ${mode===2?'对应场景':'引导演示'}`,`Current clip: ${clip.src} · ${mode===2?'corresponding scene':'steering demo'}`));
    set('scope-reason',route===1?tr('此状态展示经验证的抓取与控制经验，并非用户偏好，因此不显示偏好范围。','This state shows verified grasp and control experience, not a user preference, so scope is hidden.'):tr('此状态展示受控协议下的经验卡，并非用户偏好，因此不显示偏好范围。','This state shows protocol-governed experience cards, not a user preference, so scope is hidden.'));
    set('operation-hint',mode===0?tr('操作按钮会跳到干预后的引导阶段；不改变录像本身。','The action button jumps to the post-intervention steering phase; it does not edit the clip.'):mode===1?tr('操作按钮跳到提问触发阶段；占位录像不呈现该提问事件。','The action button jumps to the questioning phase; placeholder footage does not show that event.'):tr('操作按钮跳到经验复用阶段；此处不涉及偏好授权。','The action button jumps to the reuse phase; no preference authorization is implied.'));
    set('trigger',(route===2||(route===1&&mode===1))?tr('查看参考片段','View reference segment'):mode===0?tr('查看引导后续','Show steering step'):mode===1?tr('查看提问阶段','Show question phase'):tr('查看复用阶段','Show reuse phase'));
    video.setAttribute('aria-label',root.querySelector('#video-context').textContent);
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
    choice=0;habit=false;ready=failed=false;crop.hidden=true;
    document.querySelectorAll('#scope button').forEach((b,idx)=>b.setAttribute('aria-pressed',String(idx===0)));
    video.pause();
    time=clip.marks[keepIdx]+(keepIdx===0?0:.12);
    seek.min=clip.marks[0];seek.max=clip.end;
    show('scope-group',mode!==2);show('scope-reason',mode===2);
    show('runtime-peek',true);
    document.querySelectorAll('#modes button').forEach((b,idx)=>b.setAttribute('aria-pressed',idx===i));
    document.querySelectorAll('#runtime-peek button').forEach((b,idx)=>b.setAttribute('aria-pressed',idx+1===route));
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
    route=r;habit=false;
    document.querySelectorAll('#scope button').forEach((b,idx)=>b.setAttribute('aria-pressed',String(idx===0)));
    document.querySelectorAll('#runtime-peek button').forEach((b,idx)=>b.setAttribute('aria-pressed',idx+1===route));
    const nextBase=activeClip(mode,route);
    const nextSrc='./'+nextBase.dir+nextBase.src+'.mp4';
    if(nextSrc!==prevSrc){
      load(mode,false);
    }else{
      clip={...nextBase,marks:[...nextBase.marks]};
      show('scope-group',mode!==2);show('scope-reason',mode===2);
      frameScene();colorRail();refresh();
    }
  }
  document.querySelectorAll('#arch-atlas .arch-node-btn').forEach(btn=>{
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
  choices('#modes',i=>{wantsPlay=!motion.matches;load(i)});
  choices('#scope',i=>{habit=!!i;refresh()});
  choices('#runtime-peek',i=>setRoute(i+1));
  function intervene(answer){
    choice=answer;phase=-1;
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
  for(const v of [$('#pi-video')].filter(Boolean))v.addEventListener('play',()=>{wantsPlay=false;sync()});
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
