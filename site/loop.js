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

  /* ---------- Token Strip ---------- */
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

  /* ---------- Real-Frame Mechanism Plates (PI RTC / π0.5 / FAST / Anthropic style) ---------- */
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

    const key=[mode,phase,habit,route,choice,document.documentElement.lang].join('|');
    if(plate.dataset.key===key)return;
    plate.dataset.key=key;

    /* 01 引导 — PI RTC Style: Exact pixel-measured real-frame bead trajectories + 3-frame physical filmstrip */
    if(mode===0){
      const cut=phase>0, done=phase>=2;
      const imgSrc=done?'./site/media/mech/ora_steer_arc.jpg':'./site/media/mech/ora_steer_pre.jpg';
      plate.innerHTML=`
        <div class="mp-steer-grid">
          <figure class="mp-hero-frame">
            <img src="${imgSrc}" alt="${tr('Ora 头部相机真实帧','Ora real head camera frame')}">
            <span class="mp-tag">Point.mp4 · ${done?'16.80 s':'14.60 s'}</span>
            <span class="mp-tag ${cut?'right':'warn'}">${cut?tr('8 ms 撤销 · 864 ms 改向','8 ms · 864 ms'):tr('原计划 → 紫碗','Queued → Purple')}</span>
            <svg class="mp-ov" viewBox="0 0 952 640" aria-hidden="true">
              <!-- Exact measured centers on 952x640: gripper@14.6=(452,336), mid@16.8=(375,286), pink=(314,240), purple=(650,212) -->
              <path d="M 452 336 Q 542 268 650 212"
                    fill="none" stroke="${cut?'#e56b53':'#c3adf0'}" stroke-width="4.5"
                    stroke-dasharray="${cut?'11 10':'0'}" stroke-opacity="${cut?'0.94':'0.92'}"/>
              ${cut?`
                <!-- Cancelled queued beads (#82, #83, #84) on old purple branch -->
                <circle cx="518" cy="288" r="7.5" fill="#fff0ec" stroke="#e56b53" stroke-width="2.5"/>
                <circle cx="584" cy="249" r="7.5" fill="#fff0ec" stroke="#e56b53" stroke-width="2.5"/>
                <g stroke="#e56b53" stroke-width="3.2" stroke-linecap="round">
                  <path d="M638 200 l24 24 M662 200 l-24 24"/>
                </g>
                <!-- Redirected real trajectory beads into Pink bowl -->
                <path d="M 452 336 Q 388 296 314 240"
                      fill="none" stroke="#3aa87c" stroke-width="5.5" stroke-linecap="round"/>
                <circle cx="412" cy="311" r="7.5" fill="#4fd1a5" stroke="#fff" stroke-width="2.5"/>
                <circle cx="375" cy="286" r="7.5" fill="#4fd1a5" stroke="#fff" stroke-width="2.5"/>
                <circle cx="342" cy="262" r="7.5" fill="#4fd1a5" stroke="#fff" stroke-width="2.5"/>
                <circle cx="314" cy="240" r="19" fill="none" stroke="#f4cd5c" stroke-width="3.5"/>
                <circle cx="314" cy="240" r="6" fill="#f4cd5c"/>
                <circle cx="452" cy="336" r="10" fill="#e56b53" stroke="#fff" stroke-width="3"/>
              `:`
                <circle cx="518" cy="288" r="7" fill="#ece3fb" stroke="#6f4fa0" stroke-width="2"/>
                <circle cx="584" cy="249" r="7" fill="#ece3fb" stroke="#6f4fa0" stroke-width="2"/>
                <circle cx="650" cy="212" r="16" fill="none" stroke="#e7dcff" stroke-width="3"/>
                <circle cx="650" cy="212" r="4.5" fill="#fff"/>
                <circle cx="452" cy="336" r="9" fill="#fff" stroke="#6f4fa0" stroke-width="3"/>
              `}
            </svg>
          </figure>
          <div class="mp-filmstrip">
            <figure class="mp-frame-cell ${phase===0?'warn':''}">
              <img src="./site/media/mech/ora_steer_pre.jpg" alt="14.6s queued toward purple" loading="lazy">
              <figcaption><span>14.6s</span><span>${tr('原','Q')}</span></figcaption>
            </figure>
            <figure class="mp-frame-cell ${phase===1||phase===2?'active':''}">
              <img src="./site/media/mech/ora_steer_arc.jpg" alt="16.8s redirecting to pink" loading="lazy">
              <figcaption><span>16.8s</span><span>${tr('转','R')}</span></figcaption>
            </figure>
            <figure class="mp-frame-cell ${phase===3?'active':''}">
              <img src="./site/media/mech/ora_steer_post.jpg" alt="18.2s placed in pink bowl" loading="lazy">
              <figcaption><span>18.2s</span><span>${tr('落','✓')}</span></figcaption>
            </figure>
          </div>
        </div>
        <div class="mp-chunk-rail">
          <span class="mp-rail-lbl">${tr('动作队列','Chunks')}</span>
          <div class="mp-chunks">
            <span class="mp-chip keep">#80</span>
            <span class="mp-chip keep">#81</span>
            ${cut?'<span class="mp-fence">8 ms</span>':''}
            <span class="mp-chip ${cut?'drop':''}">#82</span>
            <span class="mp-chip ${cut?'drop':''}">#83</span>
            <span class="mp-chip ${cut?'drop':''}">#84</span>
            ${done?'<span class="mp-chip new">FSQ×5 → 粉</span>':''}
          </div>
          <span class="mp-metric">${cut?'864 ms':'30 Hz'}</span>
        </div>
        <div class="mp-pipe">
          <span class="mp-pin"><code>click (u,v)</code>${cut?'0.24, 0.45':'—'}</span>
          <span class="mp-pin lock"><code>Ora 9B · Frozen</code>${tr('权重未改','No finetune')}</span>
          <span class="mp-pin ${habit?'hi':''}"><code>scope</code>${habit?tr('以后都这样','Persistent'):tr('仅本局','Once')}</span>
        </div>`;
      return;
    }

    /* 02 提问 — Anthropic Causal Intervention Style: 3 crisp horizontal real-frame rows */
    if(mode===1){
      const asked=phase===1, resolved=phase>=2;
      const isQ=route===1, isG=route===2;
      const img=isQ||isG?'./site/media/mech/qwen_stack_cam.jpg':'./site/media/mech/ora_probe_bowls.jpg';
      const qTxt=isG?tr('Codex 调用 ask()：任务缺少关键偏好，确认后继续（≤2 次）','Codex calls ask(): missing preference, pause for confirmation (≤2×)'):
        isQ?tr('前方受阻且深度无效，选哪侧绕行？','Aisle blocked with invalid depth—which detour side?'):
        tr('检测到粉碗和紫碗都合法，放哪一个？','Both pink and purple bowls are valid—which one?');
      const optA=isQ||isG?tr('1 左绕行','1 Left detour'):tr('1 左碗（粉）','1 Left (pink)');
      const optB=isQ||isG?tr('2 右绕行','2 Right detour'):tr('2 右碗（紫）','2 Right (purple)');
      plate.innerHTML=`
        <div class="mp-causal">
          <div class="mp-crow">
            <div class="mp-cthumb"><img src="${img}" alt="${tr('当前真实观测','Live camera observation')}"></div>
            <div class="mp-cbody">
              <span class="mp-ckick">01 · ${tr('观测与触发门控','Live Observation & Ask Gate')}</span>
              <span class="mp-ctext">${isG?tr('guided 模式核对首帧与地标百分数坐标','guided mode checks frame & % landmark coordinates'):isQ?tr('先过滤自遮挡与无效深度，本地重试失败才提问','Filter occlusion & invalid depth; retry locally before asking'):tr('仅靠视觉无法决定个人偏好（双碗均合法）','Visual observation alone cannot resolve user preference')}</span>
              <div class="mp-cchips">
                <span class="mp-pill ${phase===0?'ok':''}">${tr('清晰直通','Direct')}</span>
                <span class="mp-pill ${asked?'hi':resolved?'ok':''}">${isG?'ask() · ≤2':isQ?'19/20 · 9/9':tr('仅真歧义才问','Ambiguity only')}</span>
              </div>
            </div>
          </div>
          <div class="mp-crow ${phase===0?'dim':''}">
            <div class="mp-cbadge ${asked?'open':resolved?'freed':''}">${asked?tr('旁路打开<br>1/2 预算','OPEN<br>1/2'):resolved?tr('已清空<br>+0 tok','FREED<br>+0 tok'):tr('旁路休眠','IDLE')}</div>
            <div class="mp-cbody">
              <span class="mp-ckick">02 · ${isG?'stdio MCP ask()':isQ?tr('独立中文对话旁路','Isolated CN Dialogue'):'Isolated Tape()'}</span>
              <span class="mp-ctext">${qTxt}</span>
              <div class="mp-cchips">
                <span class="mp-pill ${resolved&&!choice?'ok':asked?'hi':''}">${optA}</span>
                <span class="mp-pill ${resolved&&!!choice?'ok':asked?'hi':''}">${optB}</span>
                ${resolved?`<span class="mp-pill ok">${tr('主上下文无残留','Main ctx +0 tok')}</span>`:''}
              </div>
            </div>
          </div>
          <div class="mp-crow ${resolved?'':'dim'}">
            <div class="mp-cbadge ${resolved?'freed':''}">${isG?'act()':isQ?'Qwen 27B':'Ora 9B'}</div>
            <div class="mp-cbody">
              <span class="mp-ckick">03 · ${tr('仅回传回答至执行层','Answer-Only Handoff')}</span>
              <span class="mp-ctext">${resolved?(choice?optB:optA)+' → '+tr('继续执行冻结策略（权重不变）','Resume frozen policy execution'):tr('等待操作者确认…','Awaiting operator confirmation…')}</span>
            </div>
          </div>
        </div>`;
      return;
    }

    /* 03 记忆 — Real-Frame Visual Recall (Ora) / Control-Offset Matrix (Qwen) / MCP Review (GPT) */
    if(route===0){
      const rec=phase>=1;
      plate.innerHTML=`
        <div class="mp-mem-pair">
          <figure class="mp-mem-card">
            <div class="mp-hero-frame">
              <img src="./site/media/mech/ora_drawer_crop.jpg" alt="${tr('保存的抽屉局部快照','Saved drawer crop')}">
              <span class="mp-tag">${tr('快照','Saved')}</span>
            </div>
            <figcaption><b>${tr('右柜中层','Mid drawer')}</b><span>#048</span></figcaption>
          </figure>
          <span class="mp-mem-arrow">→</span>
          <figure class="mp-mem-card">
            <div class="mp-hero-frame ratio-drawer">
              <img src="./site/media/mech/ora_drawer_live.jpg" alt="${tr('当前真实抽屉画面','Live drawer view')}">
              <span class="mp-tag ${rec?'right':''}">${rec?tr('重定位把手','Re-grounded'):tr('当前画面','Live view')}</span>
              ${rec?`<svg class="mp-ov" viewBox="0 0 1104 718" aria-hidden="true">
                <!-- Exact measured open middle drawer on 1104x718: (802, 278, 162, 160) -->
                <g fill="none" stroke="#4fd1a5" stroke-width="6" stroke-linecap="round">
                  <path d="M802 316 V278 H840"/>
                  <path d="M926 278 H964 V316"/>
                  <path d="M802 400 V438 H840"/>
                  <path d="M926 438 H964 V400"/>
                </g>
                <circle cx="883" cy="358" r="14" fill="none" stroke="#f4cd5c" stroke-width="4"/>
                <circle cx="883" cy="358" r="4.5" fill="#f4cd5c"/>
              </svg>`:''}
            </div>
            <figcaption><b>${tr('当前观测','Live view')}</b><span>${tr('抓取现算','Fresh grasp')}</span></figcaption>
          </figure>
        </div>
        <table class="mp-matrix">
          <tr class="${rec?'hi':''}"><td>${tr('状态表示','State space')}</td><td>GDN O(1) · ${tr('不膨胀 KV','Constant memory')}</td></tr>
          <tr><td>${tr('复用内容','Recalled')}</td><td>${tr('物体所在抽屉位置（非死板轨迹）','Drawer location (not brittle replay)')}</td></tr>
          <tr class="${phase>=2?'hi':''}"><td>${tr('动作生成','Execution')}</td><td>${tr('按当前画面重新规划抓取','Plan fresh grasp from live view')}</td></tr>
        </table>`;
      return;
    }

    if(route===1){
      const applied=phase>=2;
      plate.innerHTML=`
        <div class="mp-mem-pair">
          <figure class="mp-mem-card">
            <div class="mp-hero-frame">
              <img src="./site/media/mech/qwen_r1_cam.jpg" alt="${tr('R1 Pro 书柜真实帧','R1 Pro bookshelf frame')}">
              <span class="mp-tag warn">Trial 1 · #137</span>
            </div>
            <figcaption><b>${tr('抓空检测','Miss detected')}</b><span>edge slip</span></figcaption>
          </figure>
          <span class="mp-mem-arrow">→</span>
          <figure class="mp-mem-card">
            <div class="mp-hero-frame">
              <img src="./site/media/mech/qwen_r1_box.jpg" alt="${tr('零输入装箱成功真实帧','Zero-input placement frame')}">
              <span class="mp-tag right">Trial 2 · Q = 2/6</span>
            </div>
            <figcaption><b>${tr('零输入入箱','0-input placed')}</b><span>99.85% hold</span></figcaption>
          </figure>
        </div>
        <table class="mp-matrix">
          <tr class="${applied?'hi':''}"><td>contact_offset_x / z</td><td>0.00 → −3.50 / −1.20 cm</td></tr>
          <tr class="block"><td>scene:310 → task:306</td><td>${tr('隔离拦截（0 串台）','Isolated (0 leakage)')}</td></tr>
          <tr class="${phase>=3?'hi':''}"><td>auto_retire_rule</td><td>${tr('连错 2 次自动停用回退','Retire after 2 fails')}</td></tr>
        </table>`;
      return;
    }

    /* route === 2: GPT / Codex stdio MCP Memory & Review */
    plate.innerHTML=`
      <div class="mp-mem-pair">
        <figure class="mp-mem-card">
          <div class="mp-hero-frame">
            <img src="./site/media/mech/qwen_r1_cam.jpg" alt="${tr('Codex 头部百分数地标','Codex head-% landmarks')}">
            <span class="mp-tag">observe() · RGB-D</span>
          </div>
          <figcaption><b>${tr('深度核验地标','Depth-checked')}</b><span>head %</span></figcaption>
        </figure>
        <span class="mp-mem-arrow">→</span>
        <figure class="mp-mem-card">
          <div class="mp-hero-frame">
            <img src="./site/media/mech/qwen_stack_cam.jpg" alt="${tr('独立会话复盘','Ephemeral session review')}">
            <span class="mp-tag right">review() · SQLite</span>
          </div>
          <figcaption><b>${tr('证据复盘','Evidence card')}</b><span>--memory</span></figcaption>
        </figure>
      </div>
      <table class="mp-matrix">
        <tr><td>${tr('通信协议','Transport')}</td><td>codex exec --ephemeral · stdio MCP</td></tr>
        <tr class="hi"><td>${tr('授权工具','Tools')}</td><td>start / observe / act / ask / review / cancel</td></tr>
        <tr><td>${tr('评测状态','Eval status')}</td><td>${tr('单测通过 · 真实仿真待跑','Unit-tested · sim eval pending')}</td></tr>
      </table>`;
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
  choices('#runtime-peek',i=>{route=i;if(mode===2)load(2);else refresh()});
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
