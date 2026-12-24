'use strict';
window.createLoop=function({$,tr,onLanguage,choices,motion,tooltip,playButton,clamp}){
  const root=$('#loop'),video=$('#scene-film'),seek=$('#loop-seek'),play=$('#loop-play');
  const trigger=$('#trigger'),pane=$('.film-pane'),reticle=$('#reticle'),crop=$('#crop');
  const rail=$('#tokens'),marks=$('#loop-marks'),speed=$('#speed'),plate=$('#mech-plate');

  // R1 web-ui recordings are 1536x920; crop onto shelf & arms (aspect ~1.53:1 fits 16:10 pane)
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

  // Default route = 1 (Qwen 27B)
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

  /* ---------- Physical-Intelligence RTC Beaded Spline Helpers (1600×900 space) ---------- */
  const GREEN='#3B7A54', GREEN_DARK='#265439', CORAL='#C9684F', CORAL_SOFT='#E7A694', SLATE='#557E9B', INK='#2E332F', MUTED='#6A665C';

  // Render crisp PI-RTC circular trajectory beads with delicate rim & staggered pop-in
  function beads(pts, fill, stroke, op=1, delayBase=0, r=14){
    return pts.map(([x,y],i)=>`
      <circle class="rtc-bead" cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="3.2"
        opacity="${op}" style="animation-delay:${(delayBase+i*0.055).toFixed(2)}s"/>`).join('');
  }

  // Minimal hairline vertical callout tick + plain editorial label (ZERO boxes!)
  function tickLabel(x, y, dir, text, color=INK, sub='', anchor='middle'){
    const y2=dir==='up'?y-42:y+42;
    const ty=dir==='up'?y2-14:y2+28;
    const sy=dir==='up'?ty-30:ty+30;
    return `
      <line x1="${x}" y1="${y}" x2="${x}" y2="${y2}" stroke="${color}" stroke-width="2.2" opacity=".72"/>
      <polygon points="${x},${y} ${x-6},${y+(dir==='up'?-10:10)} ${x+6},${y+(dir==='up'?-10:10)}" fill="${color}" opacity=".75"/>
      <text x="${x}" y="${ty}" text-anchor="${anchor}" font-family="var(--font-sans)" font-size="27" font-weight="600" fill="${color}">${text}</text>
      ${sub?`<text x="${x}" y="${sy}" text-anchor="${anchor}" font-family="var(--font-mono)" font-size="22" font-weight="500" fill="${MUTED}">${sub}</text>`:''}`;
  }

  /* ---------- Physical-Intelligence RTC-Style Visual Mechanism Plates ---------- */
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
      /* Qwen 27B DEFAULT: Studio gripper + bookcase (mech_probe_bg) + RGB-D depth cone + compiled subgoal arc */
      if(route===1){
        const st=phase;
        const pts=[[575,555],[675,522],[785,498],[900,492],[1015,500],[1130,520],[1245,542],[1355,558]];
        const shown=st===0?pts.slice(0,2):st===1?pts.slice(0,4):pts;
        plate.innerHTML=`
          <div class="rtc-stage">
            <img src="./site/media/mech_probe_bg.webp?v=20261224rtc" alt="">
            <svg viewBox="0 0 1600 900" role="img" aria-label="Qwen 27B semantic compiler and depth check">
              <defs>
                <linearGradient id="qDepth" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stop-color="#557E9B" stop-opacity=".34"/>
                  <stop offset="100%" stop-color="#557E9B" stop-opacity=".02"/>
                </linearGradient>
              </defs>
              <!-- Subtle RGB-D cone directly from the real wrist lens (406, 444) -->
              <polygon class="${st>=1?'rtc-cone':''}" points="414,444 1030,300 1030,660" fill="url(#qDepth)" opacity="${st>=1?'.85':'.22'}"/>

              <!-- Minimal editorial compile line floating cleanly in upper whitespace -->
              <text x="108" y="138" font-family="var(--font-sans)" font-size="27" fill="${MUTED}">${tr('自然语言：“向右转 90°，抓书架上的书”','Note: "turn right 90°, pick the shelf book"')}</text>
              <line x1="108" y1="168" x2="1480" y2="168" stroke="#D8D4C9" stroke-width="2"/>
              <text x="108" y="216" font-family="var(--font-mono)" font-size="25" font-weight="600" fill="${st>=2?GREEN_DARK:INK}">current_subgoal_en: "turn right 90 deg"</text>
              <text x="880" y="216" font-family="var(--font-mono)" font-size="23" fill="${st>=3?GREEN:MUTED}">→ pending: ["pick book"]</text>

              <!-- Beaded emerald trajectory from gripper tip straight to the cream book -->
              <path class="${st>=2?'rtc-draw':''}" d="M575 555 C760 475, 1020 480, 1355 558" fill="none" stroke="${GREEN}" stroke-width="5" opacity="${st>=1?'.92':'.32'}"/>
              ${beads(shown, GREEN, GREEN_DARK, st>=1?1:.45, 0, 13)}
              ${st>=1?tickLabel(765, 524, 'down', tr('深度核验通过','Depth check OK'), SLATE, 'mask filtered'):''}
              ${st>=2?tickLabel(955, 474, 'up', tr('原子子目标执行','Atomic step'), GREEN_DARK, 'relative_ee / skills'):''}
            </svg>
          </div>
          <p class="rtc-note">
            <span><b>semantic.py</b> ${tr('将任意中英长句拆为单步短指令与待办队列，不再写死任务正则。','Compiles free-form notes into atomic subgoals with zero hardcoded regexes.')}</span>
            <span class="rtc-mono">❄ Qwen 27B · ${tr('静态未微调','static')}</span>
          </p>`;
        return;
      }

      /* Ora 9B: Pure Physical-Intelligence RTC Trajectory Fork over studio gripper + lavender/rose bowls! */
      if(route===0){
        const cut=phase>0,done=phase>=2;
        const trunk=[[536,450],[618,450],[700,450],[782,446]];
        const oldPts=[[860,418],[942,374],[1026,330],[1112,294],[1198,272],[1272,262]];
        const newPts=[[864,484],[946,536],[1028,588],[1114,628],[1200,650],[1272,658]];
        plate.innerHTML=`
          <div class="rtc-stage">
            <img src="./site/media/mech_steer_bg.webp?v=20261224rtc" alt="">
            <svg viewBox="0 0 1600 900" role="img" aria-label="Ora 9B 8ms real-time redirect fork">
              <!-- Executed trunk #80 -> #81 -->
              <path d="M536 450 L782 446" fill="none" stroke="${GREEN}" stroke-width="5.5"/>
              ${beads(trunk, GREEN, GREEN_DARK, 1, 0, 13)}

              <!-- Upper branch (old plan -> lavender bowl): solid before cut, faded coral once cancelled! -->
              <path d="M782 446 C930 375, 1085 282, 1272 262" fill="none" stroke="${cut?CORAL:INK}" stroke-width="4.5" stroke-dasharray="${cut?'14 10':'none'}" opacity="${cut?'.42':'.72'}"/>
              ${beads(oldPts, cut?CORAL_SOFT:'#D8D4C9', cut?CORAL:INK, cut?.42:.85, 0, 12)}
              <text x="1030" y="218" text-anchor="middle" font-family="var(--font-sans)" font-size="26" font-weight="600" fill="${cut?CORAL:MUTED}">${cut?tr('原计划 #82–84（已撤销）','Pruned #82–84'):tr('原计划（紫碗）','Initial path')}</text>

              <!-- 8 ms hairline fence -->
              ${cut?`
                <line x1="782" y1="310" x2="782" y2="590" stroke="${CORAL}" stroke-width="3" stroke-dasharray="10 8" opacity=".85"/>
                ${tickLabel(782, 304, 'up', tr('点选介入 · 8 ms 撤销','Click · 8 ms cancel'), CORAL)}
              `:''}

              <!-- Lower branch (FSQ×5 redirected curve -> dusty-rose bowl) -->
              ${done?`
                <path class="rtc-draw" d="M782 446 C935 538, 1085 642, 1272 658" fill="none" stroke="${GREEN}" stroke-width="5.5"/>
                ${beads(newPts, GREEN, GREEN_DARK, 1, 0.08, 13)}
                ${tickLabel(1030, 624, 'down', tr('FSQ×5 改向 · 864 ms 接管','FSQ×5 redirect · 864 ms'), GREEN_DARK)}
              `:''}
            </svg>
          </div>
          <p class="rtc-note">
            <span>${tr('中途点选后 <b>8 ms</b> 撤回待发块，实测 <b>864 ms</b> 转向粉碗（等整段需 3–6 s）。','Cancels pending chunks in <b>8 ms</b> and redirects in <b>864 ms</b> (vs 3–6 s full chunk).')}</span>
            <span class="rtc-mono">${habit?tr('写入长期偏好','persist habit'):tr('仅本局有效','episode only')}</span>
          </p>`;
        return;
      }

      /* GPT / Codex: Minimal hairline MCP waypoints over studio plate */
      const st=phase;
      const pts=[[536,450],[710,450],[895,525],[1090,618],[1272,658]];
      plate.innerHTML=`
        <div class="rtc-stage">
          <img src="./site/media/mech_steer_bg.webp?v=20261224rtc" alt="">
          <svg viewBox="0 0 1600 900" role="img" aria-label="GPT Codex stdio MCP gated execution">
            <path class="rtc-draw" d="M536 450 C740 450, 960 610, 1272 658" fill="none" stroke="${GREEN}" stroke-width="5"/>
            ${beads(pts.slice(0,Math.max(2,st+2)), GREEN, GREEN_DARK, 1, 0, 13)}
            ${tickLabel(710, 428, 'up', 'observe()', SLATE, tr('深度图核验','depth check'))}
            ${st>=1?tickLabel(895, 548, 'down', 'cancel()', CORAL, tr('随时中止','abort')):''}
            ${st>=2?tickLabel(1090, 594, 'up', 'act()', GREEN_DARK, tr('受控执行','verified')):''}
            <text x="116" y="138" font-family="var(--font-mono)" font-size="24" fill="${MUTED}">codex exec --ephemeral · Shell / Web disabled</text>
          </svg>
        </div>
        <p class="rtc-note">
          <span>${tr('<b>GPT / Codex</b> 仅通过 6 个本机 <b>stdio MCP</b> 工具交互，仿真与深度核验均留在 Python。','<b>GPT / Codex</b> only calls 6 local <b>stdio MCP</b> tools; Python owns sim & depth checks.')}</span>
          <span class="rtc-mono">${tr('单测通过 · 真实仿真待跑','unit-tested · sim queued')}</span>
        </p>`;
      return;
    }

    /* ============================================================
       MODE 02 · 提问 (Probing)
       ============================================================ */
    if(mode===1){
      const asked=phase===1,resolved=phase>=2;
      /* Qwen 27B DEFAULT: Studio gripper + wrist camera + bookcase + lift-back arc + high dashed Tape() arc */
      if(route===1){
        const endOpt=choice?tr('右转重看','Look right'):tr('左转重看','Look left');
        const liftPts=[[565,555],[520,468],[535,382],[615,358]];
        const goPts=[[615,358],[810,382],[1015,442],[1210,506],[1365,552]];
        plate.innerHTML=`
          <div class="rtc-stage">
            <img src="./site/media/mech_probe_bg.webp?v=20261224rtc" alt="">
            <svg viewBox="0 0 1600 900" role="img" aria-label="Qwen 27B lift-back recovery and temporary fork">
              <defs>
                <linearGradient id="pCone" x1="0" y1="0" x2="1" y2=".3">
                  <stop offset="0%" stop-color="#557E9B" stop-opacity=".35"/>
                  <stop offset="100%" stop-color="#557E9B" stop-opacity=".02"/>
                </linearGradient>
              </defs>
              <!-- Soft wrist camera scan cone from lifted posture -->
              <polygon class="rtc-cone" points="615,358 1120,275 1120,665" fill="url(#pCone)" opacity="${phase>=1?'.8':'.25'}"/>

              <!-- Tier 2: Slate-blue Lift-back recovery curve (label cleanly BELOW arc in open space!) -->
              <path d="M565 555 C492 465, 510 355, 615 358" fill="none" stroke="${SLATE}" stroke-width="5"/>
              ${beads(liftPts, '#DCE8F0', SLATE, 1, 0, 12)}
              ${tickLabel(565, 608, 'down', tr('先微抬退避 + 腕视重看','Lift-back + wrist re-look'), SLATE, '2× stopped')}

              <!-- Tier 3: Delicate high dashed temporary bypass arc (dissolves cleanly once answered!) -->
              <path class="${asked?'rtc-dash':''}" d="M615 358 C735 120, 1085 120, 1225 320" fill="none"
                stroke="${asked?'#C58B1B':resolved?GREEN:'#C8C4B8'}" stroke-width="${asked?'4.5':'3'}" stroke-dasharray="14 10" opacity="${resolved?'.35':'1'}"/>
              ${asked?`
                <circle class="rtc-pulse" cx="920" cy="180" r="14" fill="#F2CB46" stroke="#8C620A" stroke-width="3"/>
                <text x="920" y="132" text-anchor="middle" font-family="var(--font-sans)" font-size="28" font-weight="650" fill="#7A5408">${tr('临时旁路 · 1/2 OPEN：“微抬后仍受阻，先往哪边看？”','Temp fork · 1/2 OPEN: "Still blocked—which side?"')}</text>
              `:resolved?`
                <text x="920" y="148" text-anchor="middle" font-family="var(--font-mono)" font-size="24" font-weight="600" fill="${GREEN_DARK}">${tr('临时旁路已清空 · 主窗 +0 tok · 已选：','Temp fork freed · +0 tok · ')+endOpt}</text>
              `:`
                <text x="920" y="148" text-anchor="middle" font-family="var(--font-sans)" font-size="25" fill="${MUTED}">${tr('只有自救无果时，才在临时旁路问一句','Only ask on a disposable fork if recovery stalls')}</text>
              `}

              <!-- Resolved emerald trajectory straight to shelf book -->
              ${resolved?`
                <path class="rtc-draw" d="M615 358 C860 390, 1110 475, 1365 552" fill="none" stroke="${GREEN}" stroke-width="5.5"/>
                ${beads(goPts, GREEN, GREEN_DARK, 1, 0.05, 13)}
              `:''}
            </svg>
          </div>
          <p class="rtc-note">
            <span>${tr('先自救再发问，答完当场清空临时旁路。','Recovers locally first; clears temporary prompt right after reply.')}</span>
            <span class="rtc-mono">${tr('中文探测 19/20 准确 · 9/9 精确','CN probe 19/20 acc · 9/9 prec')}</span>
          </p>`;
        return;
      }

      /* Ora 9B: Two equally valid bowls (50% / 50%) -> Tape() dashed arch -> snaps to chosen bowl! */
      if(route===0){
        const topPick=resolved&&choice===1, botPick=resolved&&choice===0;
        const upPts=[[670,418],[820,362],[970,316],[1120,282],[1270,262]];
        const dnPts=[[670,482],[820,538],[970,588],[1120,630],[1270,658]];
        plate.innerHTML=`
          <div class="rtc-stage">
            <img src="./site/media/mech_steer_bg.webp?v=20261224rtc" alt="">
            <svg viewBox="0 0 1600 900" role="img" aria-label="Ora 9B dual-bowl ambiguity and Tape() fork">
              <path d="M536 450 C760 375, 1020 288, 1270 262" fill="none" stroke="${topPick?GREEN:MUTED}" stroke-width="${topPick?'5.5':'3.5'}" stroke-dasharray="${topPick?'none':'12 10'}" opacity="${botPick?'.18':topPick?'1':'.58'}"/>
              ${beads(upPts, topPick?GREEN:'#E4E0D6', topPick?GREEN_DARK:MUTED, botPick?.18:topPick?1:.75, 0, 12)}
              <text x="1030" y="218" text-anchor="middle" font-family="var(--font-mono)" font-size="24" font-weight="600" fill="${topPick?GREEN_DARK:MUTED}">${resolved?(topPick?'100%':'0%'):'50%'}</text>

              <path d="M536 450 C760 525, 1020 622, 1270 658" fill="none" stroke="${botPick?GREEN:MUTED}" stroke-width="${botPick?'5.5':'3.5'}" stroke-dasharray="${botPick?'none':'12 10'}" opacity="${topPick?'.18':botPick?'1':'.58'}"/>
              ${beads(dnPts, botPick?GREEN:'#E4E0D6', botPick?GREEN_DARK:MUTED, topPick?.18:botPick?1:.75, 0, 12)}
              <text x="1030" y="726" text-anchor="middle" font-family="var(--font-mono)" font-size="24" font-weight="600" fill="${botPick?GREEN_DARK:MUTED}">${resolved?(botPick?'100%':'0%'):'50%'}</text>

              <!-- High dashed Tape() arch -->
              <path class="${asked?'rtc-dash':''}" d="M536 450 C610 150, 880 140, 995 225" fill="none" stroke="${asked?'#C58B1B':GREEN}" stroke-width="3.8" stroke-dasharray="14 10" opacity="${resolved?'.3':'1'}"/>
              <text x="720" y="138" text-anchor="middle" font-family="var(--font-sans)" font-size="27" font-weight="600" fill="${asked?'#7A5408':resolved?GREEN_DARK:MUTED}">
                ${asked?tr('Tape() 旁路：“两只碗都合规，放哪一只？”','Tape(): "Two valid bowls—which one?"'):resolved?tr('Tape() 已释放 · 主缓存 +0 tok','Tape() freed · +0 main KV tokens'):tr('两只碗先验均等（50% / 50%）','Visual tie (50% / 50%)')}
              </text>
            </svg>
          </div>
          <p class="rtc-note">
            <span>${tr('仅在视觉无法分辨偏好时开临时 <b>Tape()</b>，答完即清空。','Opens disposable <b>Tape()</b> only on genuine preference ties.')}</span>
            <span class="rtc-mono">${tr('ABC 79/100 局全程零输入','ABC 79/100 zero-input')}</span>
          </p>`;
        return;
      }

      /* GPT / Codex Probing */
      plate.innerHTML=`
        <div class="rtc-stage">
          <img src="./site/media/mech_probe_bg.webp?v=20261224rtc" alt="">
          <svg viewBox="0 0 1600 900" role="img" aria-label="GPT Codex ask() budget">
            <path class="${asked?'rtc-dash':''}" d="M565 555 C690 180, 1080 180, 1265 420" fill="none" stroke="${asked?'#C58B1B':GREEN}" stroke-width="4.5" stroke-dasharray="14 10"/>
            <text x="900" y="168" text-anchor="middle" font-family="var(--font-mono)" font-size="27" font-weight="600" fill="${asked?'#7A5408':GREEN_DARK}">
              ${asked?'Codex ask() · 1 / 2 OPEN':resolved?'ask() resolved · ephemeral session clean':'ask() ≤ 2 · standby'}
            </text>
          </svg>
        </div>
        <p class="rtc-note">
          <span>${tr('<b>GPT / Codex</b> 仅缺关键偏好时触发 <code>ask()</code>（每局上限 2 次）。','<b>GPT / Codex</b> calls <code>ask()</code> only when key preferences are missing (max 2).')}</span>
          <span class="rtc-mono">${tr('独立会话 · 真实仿真待跑','ephemeral · sim queued')}</span>
        </p>`;
      return;
    }

    /* ============================================================
       MODE 03 · 记忆 (Memory)
       ============================================================ */
    /* Qwen 27B DEFAULT: SHOWSTOPPER Pose-First hover-then-descend over real white divider wall onto cream book! */
    if(route===1){
      const applied=phase>=2, retired=phase===3;
      // Direct collision path emerging cleanly between gripper jaws (456, 558) -> wall face (738, 526)!
      const badPts=[[456,558],[528,550],[600,542],[672,534],[738,526]];
      // Pose-First 3-leg spline rising cleanly from jaws over divider (top y=397 -> fly at y=218) onto cream book (1236, 574)!
      const pfPts=[
        [456,558],[468,446],[482,334],[498,224],
        [620,218],[744,218],[868,218],[992,218],[1116,218],[1236,224],
        [1236,342],[1236,460],[1236,574]
      ];
      const shownPf=phase===0?pfPts.slice(0,4):phase===1?pfPts.slice(0,8):pfPts;
      plate.innerHTML=`
        <div class="rtc-stage">
          <img src="./site/media/mech_memory_bg.webp?v=20261224rtc" alt="">
          <svg viewBox="0 0 1600 900" role="img" aria-label="Direct wall stop vs Pose-First hover-then-descend over divider">
            <!-- Direct path colliding with the physical white divider wall -->
            <path d="M456 558 L738 526" fill="none" stroke="${CORAL}" stroke-width="4.5" stroke-dasharray="14 10" opacity="${applied?'.45':'.9'}"/>
            ${beads(badPts, CORAL_SOFT, CORAL, applied?.45:.9, 0, 11)}
            <!-- Impact cross right on the wall face -->
            <g stroke="${CORAL}" stroke-width="5" stroke-linecap="round" opacity="${applied?'.6':'1'}">
              <line x1="726" y1="514" x2="750" y2="538"/><line x1="750" y1="514" x2="726" y2="538"/>
            </g>
            ${tickLabel(605, 610, 'down', tr('直达碰壁 · stopped ×2','Direct stall · stopped ×2'), CORAL, 'RAG Q 0/6')}

            <!-- Pose-First 3-leg emerald trajectory gliding cleanly OVER the physical wall onto the cream book -->
            <path class="${applied?'rtc-draw':''}" d="M456 558 Q472 218, 540 218 L1190 218 Q1236 218, 1236 270 L1236 574"
              fill="none" stroke="${GREEN}" stroke-width="5.5" stroke-linecap="round" opacity="${phase===0?'.45':'1'}"/>
            ${beads(shownPf, GREEN, GREEN_DARK, phase===0?.55:1, 0.04, 13)}

            <!-- Whisper-clean editorial annotations (NO boxes!) -->
            <text x="488" y="166" text-anchor="middle" font-family="var(--font-sans)" font-size="25" font-weight="600" fill="${GREEN_DARK}">${tr('① 高位对姿态','① Align high')}</text>
            <text x="868" y="166" text-anchor="middle" font-family="var(--font-sans)" font-size="25" font-weight="600" fill="${GREEN_DARK}">${tr('② 越障平推','② Hover across')}</text>
            ${applied?`<text x="1282" y="405" font-family="var(--font-sans)" font-size="25" font-weight="600" fill="${GREEN_DARK}">${tr('③ 垂直落位','③ Descend')}</text>
            <text x="1282" y="440" font-family="var(--font-mono)" font-size="22" fill="${MUTED}">Δx −3.5 · Δz −1.2 cm</text>`:''}
            ${retired?`<text x="1480" y="114" text-anchor="end" font-family="var(--font-mono)" font-size="23" font-weight="600" fill="${SLATE}">${tr('场景隔离 · 连错 2 次自动停用','Scene isolated · auto-retire @ 2 fails')}</text>`:''}
          </svg>
        </div>
        <p class="rtc-note">
          <span>${tr('按相对特征建键，自动沉淀 <b>Pose-First</b> 与 <code>motion.py</code> 偏置；腕部随动 <b>11.2% → 99.85%</b>。','Keyed on relative features: synthesizes <b>Pose-First</b> & <code>motion.py</code> offsets (wrist hold <b>11.2% → 99.85%</b>).')}</span>
          <span class="rtc-mono">R1 310 · RAG Q 0/6 → 2/6</span>
        </p>`;
      return;
    }

    /* Ora 9B: Studio cubby cabinet + GDN O(1) hairline constant memory recall thread */
    if(route===0){
      const rec=phase>=1;
      const pts=[[565,555],[720,518],[885,500],[1055,512],[1220,536],[1365,554]];
      plate.innerHTML=`
        <div class="rtc-stage">
          <img src="./site/media/mech_probe_bg.webp?v=20261224rtc" alt="">
          <svg viewBox="0 0 1600 900" role="img" aria-label="Ora 9B GDN O(1) drawer memory recall">
            <!-- Quiet top-left O(T) vs GDN O(1) hairline curve comparison (no card box!) -->
            <path d="M108 240 L520 112" fill="none" stroke="${CORAL}" stroke-width="3" stroke-dasharray="10 8" opacity=".6"/>
            <text x="536" y="122" font-family="var(--font-mono)" font-size="23" fill="${CORAL}">O(T) ↑</text>
            <path d="M108 214 Q260 206 380 212 T520 210" fill="none" stroke="${GREEN}" stroke-width="4.5"/>
            <text x="536" y="218" font-family="var(--font-mono)" font-size="24" font-weight="600" fill="${GREEN_DARK}">GDN O(1)</text>

            <!-- Memory recall dashed thread from GDN wave directly to the right cubby -->
            <path class="${rec?'rtc-dash':''}" d="M680 210 C960 210, 1220 220, 1365 440" fill="none" stroke="#C58B1B" stroke-width="3.5" stroke-dasharray="12 10" opacity="${rec?'.9':'.4'}"/>
            <text x="1030" y="192" text-anchor="middle" font-family="var(--font-sans)" font-size="26" font-weight="600" fill="#7A5408">${tr('召回 #048 右柜中层快照','Recalled #048 right-mid drawer')}</text>

            <!-- Live re-grounded emerald trajectory from gripper -->
            ${phase>=2?`
              <path class="rtc-draw" d="M565 555 C820 482, 1085 492, 1365 554" fill="none" stroke="${GREEN}" stroke-width="5.5"/>
              ${beads(pts, GREEN, GREEN_DARK, 1, 0.05, 13)}
              ${tickLabel(960, 526, 'down', tr('按当前画面重新定位把手','Re-ground handle live'), GREEN_DARK)}
            `:''}
          </svg>
        </div>
        <p class="rtc-note">
          <span>${tr('<b>Ora 9B</b> 用 <b>GDN O(1)</b> 常量状态记住物品在哪一格，不死板重放旧轨迹。','<b>Ora 9B</b> keeps location cues in constant-memory <b>GDN O(1)</b> and re-grounds live.')}</span>
          <span class="rtc-mono">${tr('局部快照 #048','crop #048')}</span>
        </p>`;
      return;
    }

    /* GPT / Codex Memory: Evidence-gated review() over memory backplate */
    const pts=[[456,558],[680,290],[960,290],[1236,574]];
    plate.innerHTML=`
      <div class="rtc-stage">
        <img src="./site/media/mech_memory_bg.webp?v=20261224rtc" alt="">
        <svg viewBox="0 0 1600 900" role="img" aria-label="GPT Codex review() evidence writeback">
          <path class="rtc-draw" d="M456 558 C535 290, 620 290, 960 290 C1140 290, 1236 380, 1236 574" fill="none" stroke="${GREEN}" stroke-width="5"/>
          ${beads(pts.slice(0,Math.max(2,phase+1)), GREEN, GREEN_DARK, 1, 0, 13)}
          ${tickLabel(680, 266, 'up', 'observe() → act()', SLATE)}
          ${tickLabel(960, 266, 'up', 'review() → SQLite', GREEN_DARK, tr('按真实恢复证据入库','verified evidence only'))}
        </svg>
      </div>
      <p class="rtc-note">
        <span>${tr('局末 <b>review()</b> 从真实恢复记录挑选策略写入命名 SQLite，每局独立 <code>ephemeral</code> 会话。','<b>review()</b> writes verified recovery cards into named SQLite after each <code>ephemeral</code> run.')}</span>
        <span class="rtc-mono">${tr('单测通过 · 真实仿真待跑','unit-tested · sim queued')}</span>
      </p>`;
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
      ['新观测与点选送入策略，5 个 FSQ 码解出改向轨迹。','View and point enter the static policy; 5 FSQ codes emit the new chunk.'],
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
