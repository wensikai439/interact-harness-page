'use strict';
window.createPiModules = function createPiModules({ $, tr, onLanguage }) {
  // 1. Scroll-driven reveals
  const revEls = [...document.querySelectorAll('.pi-reveal')];
  if ('IntersectionObserver' in window) {
    const ro = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          ro.unobserve(en.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });
    revEls.forEach((el) => ro.observe(el));
  } else {
    revEls.forEach((el) => el.classList.add('is-in'));
  }

  // 2. Real Rollout Video Theater (Qwen 27B & Ora 9B actual simulation MP4s)
  const videoData = {
    stack: {
      src: './qwen%20harness/demo/Qwen-Stack.mp4',
      poster: './qwen%20harness/docs/stack.jpg',
      kicker: ['QWEN 27B · ROBODOJO', 'QWEN 27B · ROBODOJO'],
      title: ['单次框选完成 17 步三层堆叠（48s）', 'Single-box guidance unlocks 17-step stacking (48 s)'],
      desc: [
        '基线 Qwen 27B 在 RoboDojo 堆叠上 0/3。开启 Interact Harness 后，仅在开头框住黄块并补一句顺序约束，策略连续执行 17 个动作顺畅叠完并复位双臂。',
        'The unassisted Qwen 27B baseline scores 0/3 on RoboDojo stacking. One initial bounding box and an order constraint unlock all 17 steps and full bimanual reset.'
      ],
      chips: [
        ['FlashRobo-27B-NVFP4', '开头框选 1 次', '0/3 → 3/3', '耗时 -62%'],
        ['FlashRobo-27B-NVFP4', '1 initial box', '0/3 → 3/3', '-62% time']
      ]
    },
    pref: {
      src: './omni%20harness/demo/Ora.mp4',
      poster: './omni%20harness/demo/Ora.jpg',
      kicker: ['ORA 9B · 30 HZ OMNI', 'ORA 9B · 30 HZ OMNI'],
      title: ['主动探测偏好并跨局持久化（61s）', 'Calibrated probing and persistent preference memory (61 s)'],
      desc: [
        '指示“以后把红果留给我”却未指定容器时，Ora 9B 主动停下发问一次“用哪个碗？”，答复后直接放入左碗并写入跨局偏好，后续局次自动沿用。',
        'When told to keep the red fruit without specifying a bowl, Ora 9B asks once for clarification, executes placement, and stores the rule for future episodes.'
      ],
      chips: [
        ['Ora 9B · 30 Hz', '单次主动提问', '跨局长期偏好', '零特权真值'],
        ['Ora 9B · 30 Hz', '1 clarification', 'Persistent memory', 'Zero privileged state']
      ]
    },
    swap: {
      src: './omni%20harness/demo/Point.mp4',
      poster: './omni%20harness/demo/Ora.jpg',
      kicker: ['ORA 9B · 1× UNEDITED', 'ORA 9B · 1× UNEDITED'],
      title: ['持物空中 864 ms 临时改道换碗（30s 原速）', '864 ms mid-trajectory target redirect (30 s, 1×)'],
      desc: [
        '右手夹起红果到达紫碗上方，松手前操作者临时改点左侧粉碗——取消围栏即时废弃旧动作块，0.86 秒内机械臂拐弯落入粉碗。',
        'While holding the red fruit above the purple bowl, the operator clicks the pink bowl instead. The cancel fence discards queued chunks and redirects in under 1 s.'
      ],
      chips: [
        ['原速无剪辑', '864 ms 空中改向', '取消围栏即时生效'],
        ['1× unedited', '864 ms redirect', 'Cancel fence']
      ]
    },
    long: {
      src: './omni%20harness/demo/Demo4.mp4',
      poster: './omni%20harness/demo/Demo4.jpg',
      kicker: ['ORA 9B · LONG-HORIZON', 'ORA 9B · LONG-HORIZON'],
      title: ['长程多轮协作与抽屉记忆召回（116s）', 'Long-horizon drawer search with episodic recall (116 s)'],
      desc: [
        '在找前序目标时顺带拍下左上格抽屉里的土豆，1,205 步后抽屉已合上，Harness 自动召回局部快照并由操作者一键确认，跳过盲搜直奔目标。',
        'An incidental snapshot captures a potato in the top-left drawer; 1,205 steps later, the harness recalls the crop so one Enter press redirects the arm directly.'
      ],
      chips: [
        ['三路相机视角', '1,205 步跨轮召回', '记忆可检视'],
        ['3 camera views', '1,205-step recall', 'Inspectable memory']
      ]
    }
  };

  let curVid = 'stack';
  const vEl = $('#pi-video');
  const vKicker = $('#pi-video-kicker');
  const vTitle = $('#pi-video-title');
  const vDesc = $('#pi-video-desc');
  const vChips = $('#pi-video-chips');

  function renderVideo(key, reload = false) {
    curVid = key;
    const d = videoData[key];
    if (!d || !vEl) return;
    document.querySelectorAll('[data-pivid]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.pivid === key)));
    if (reload) {
      vEl.pause();
      vEl.poster = d.poster;
      vEl.src = d.src;
      vEl.load();
    }
    const isEn = document.documentElement.lang === 'en';
    vKicker.textContent = d.kicker[isEn ? 1 : 0];
    vTitle.textContent = d.title[isEn ? 1 : 0];
    vDesc.textContent = d.desc[isEn ? 1 : 0];
    vChips.innerHTML = d.chips[isEn ? 1 : 0].map((c) => `<span class="pi-chip">${c}</span>`).join('');
  }

  document.querySelectorAll('[data-pivid]').forEach((b) => b.addEventListener('click', () => renderVideo(b.dataset.pivid, true)));
  document.querySelectorAll('[data-pispd]').forEach((b) => b.addEventListener('click', () => {
    if (vEl) vEl.playbackRate = Number(b.dataset.pispd);
    document.querySelectorAll('[data-pispd]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  }));

  // 3. Refining mini-card interactive toggle
  const refChoices = [...document.querySelectorAll('#refining-choices button')];
  const refBox = $('#refining-diagram');
  const refReply = $('#refining-feedback');
  let curRefTab = 0;

  function renderRefMini() {
    if (!refBox || !refReply) return;
    refChoices.forEach((b, i) => b.setAttribute('aria-pressed', String(i === curRefTab)));
    if (curRefTab === 0) {
      refBox.innerHTML = `<div class="ref-mini-bars">
        <div class="ref-mini-row"><span>${tr('左上抽屉 · 土豆局部图', 'Top-left drawer · potato crop')}</span><code>EPISODIC</code></div>
        <div class="ref-mini-row"><span>${tr('单柜抽屉物品完成率', 'Single-cabinet item completion')}</span><code>95% (19/20)</code></div>
        <div class="ref-mini-row"><span>${tr('持续 3D 锚点跨帧核验', 'Persistent 3D pin verified')}</span><code>39/40 frames</code></div>
      </div>`;
      refReply.textContent = tr(
        '“看过的容器自动留存局部快照，换目标后跳过盲搜直接召回。”',
        '“Inspected containers persist as visual crops so later goals skip blind search.”'
      );
    } else if (curRefTab === 1) {
      refBox.innerHTML = `<div class="ref-mini-bars">
        <div class="ref-mini-row"><span>${tr('301 写入 → 302 跨局引用', '301 saved → 302 recalled')}</span><code>31× RECALL</code></div>
        <div class="ref-mini-row"><span>${tr('自然中文长期/临时区分', 'Persistent vs. one-off scope')}</span><code>6/6 (100%)</code></div>
        <div class="ref-mini-row"><span>${tr('ABC 零人工介入通关比例', 'ABC zero-intervention episodes')}</span><code>88 / 100</code></div>
      </div>`;
      refReply.textContent = tr(
        '“严格区分‘这次’与‘以后’，只把长期习惯带入下一局。”',
        '“Strictly separates one-off overrides from persistent user rules across episodes.”'
      );
    } else {
      refBox.innerHTML = `<div class="ref-mini-bars">
        <div class="ref-mini-row"><span>${tr('选择性坏分支 KV 回滚', 'Selective bad-branch KV rollback')}</span><code>75 turns kept</code></div>
        <div class="ref-mini-row"><span>${tr('先抬后移 + 分步松爪护栏', 'Lift-before-translate guardrails')}</span><code>Stack 3/3</code></div>
        <div class="ref-mini-row"><span>${tr('腕部视觉跟随防误报空抓', 'Wrist visual-follow grasp verify')}</span><code>216/216 empty</code></div>
      </div>`;
      refReply.textContent = tr(
        '“把高频物理失效沉淀为通用护栏，纠偏时仅撤回错误分支、保留有效历史。”',
        '“Captures recurring kinematic faults as general guardrails while rolling back only stale plan branches.”'
      );
    }
  }
  refChoices.forEach((b, i) => b.addEventListener('click', () => { curRefTab = i; renderRefMini(); }));

  // 4. π1-Style Color-Coded Modular Architecture Inspector
  const archSpecs = {
    anchor: [
      'Persistent 3D Anchor · 持续 3D 目标锚点',
      '通过 RGB-D 深度与里程计将二维像素反投影为 3D 锚点；底盘移动或转向后自动重投影回最新头图（咖啡角 303 实测 2.56 m 远距框选、绕行后 39/40 帧核验通过）。',
      'Back-projects 2D clicks via RGB-D + odometry into persistent 3D anchors and reprojects onto live views across base motion (39/40 frames verified at 2.56 m on Holdout 303).'
    ],
    steer: [
      'Steering Cancel Fence · 执行中中断围栏',
      'Esc、文字覆写或像素点选到达后立即清空未执行动作队列，以单一真相状态机消除旧建议冲突；Ora 9B 15 次实测点选平均 373 ms 算出新动作。',
      'Discards queued action chunks immediately on Esc, text, or pixel clicks under a single-source-of-truth intent state machine (373 ms mean proposal latency on Ora 9B).'
    ],
    memory: [
      'Dual Memory · 情景与偏好双层记忆',
      '局内情景记忆保存局部裁剪图与空间格位，跨局偏好记忆支持检视与删除；BEHAVIOR-1K 实例 301 写入偏好在 302 被自动引用 31 次。',
      'Separates episodic visual crops from inspectable cross-episode user rules; preferences logged in Instance 301 are automatically recalled 31 times in Instance 302.'
    ],
    probe: [
      'Calibrated Probing & Selective KV Rollback · 校准探测与坏分支回滚',
      '语义歧义核验（自然中文 19/20、精确率 9/9）与物理停滞账本共享单局 2 问预算；纠偏时仅撤回错误计划分支、保留前 75 轮有效上下文，已整局救回多柜抽屉旧失败局（#13: 0/2 → 2/2）。',
      'Pairs semantic ambiguity checks (19/20 acc, 9/9 precision) with physical stall ledgers under a 2-question budget; selective KV rollback preserves 75 prior turns while rewinding wrong branches (#13 rescued 0/2 → 2/2).'
    ],
    ora: [
      'Ora 9B Runtime Expert · 30 Hz 混合递归引擎',
      '动作轮结束调用 trim_attention() 回收全注意力 K/V，由 Gated DeltaNet 维持 O(1) 30 Hz 运动历史；侧信道探针运行在一次性 Tape() 内实现严格缓存隔离。',
      'Reclaims full-attention K/V via trim_attention() each action turn while Gated DeltaNet carries O(1) 30 Hz motion history; probes execute in isolated Tape() buffers.'
    ],
    qwen: [
      'Qwen 27B Runtime Expert · 1 Hz FlashRobo RUA 引擎',
      'ActionWindow 固定留首帧 + 近 3 帧并将旧步折为紧凑 JSON、剥离历史 <think>，配合 vLLM cache_salt 复用前缀；叠加以 RGB-D 为底的左右臂可达域与 2 m 局部障碍俯视图，单步动作压至 4.72 s。',
      'ActionWindow retains frame 0 + last 3 frames, folds older trajectories into compact JSON, strips prior <think>, shares vLLM prefixes via cache_salt, and pairs RGB-D reachability overlays with a 2 m BEV (4.72 s median).'
    ]
  };

  let curArch = 'anchor';
  const archDetail = $('#pi-arch-detail');
  function renderArch(k = curArch) {
    curArch = k;
    document.querySelectorAll('[data-arch]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.arch === k)));
    const spec = archSpecs[k];
    if (archDetail && spec) {
      const isEn = document.documentElement.lang === 'en';
      archDetail.innerHTML = `<b>${spec[0]}</b>${spec[isEn ? 2 : 1]}`;
    }
  }
  document.querySelectorAll('[data-arch]').forEach((b) => b.addEventListener('click', () => renderArch(b.dataset.arch)));

  // 5. π1-Style Synchronized 3-Track Multi-Level Reasoning & Waveform Player
  const trackScenarios = [
    {
      tab: ['抽屉冲突回滚 (#12)', 'KV Rollback (#12)'],
      blueH: ['保留前 75 轮情景记忆', '75 Prior Turns Preserved'],
      blueP: [
        '目标：取走红苹果。前序扫描已将左中格苹果写入情景库，当前帧却将其误判为番茄准备关柜。',
        'Goal: retrieve red apple. Earlier scan logged apple in mid-left drawer; current frame mislabels it as tomato.'
      ],
      peachH: ['367 ms 触发冲突探测 + 坏分支回滚', '367 ms Probe + Bad-Branch Rollback'],
      peachP: [
        '在关抽屉前暂停发问；人点选果实后仅撤回“关抽屉”错误计划段，保留前 75 轮有效历史（预算 1/2）。',
        'Pauses before closing; human click rewinds only the stale close-drawer branch while preserving 75 turns (budget 1/2).'
      ],
      greenH: ['30 Hz FSQ 动作流即时拐弯', '30 Hz FSQ Stream Redirected'],
      greenP: ['旧“关抽屉”动作块被截断，367 ms 切入抓取轨迹，苹果成功入盒（0/3 → 2/3）。', 'Old close-drawer chunk cut; new grasp chunk lands in 367 ms, apple placed into box (0/3 → 2/3).'],
      wave: [32, 38, 44, 40, 35, 30, 26, 22, 18, 92, 74, 84, 68, 78, 86, 72, 62, 76, 82, 66, 58, 70, 64, 54],
      cutIdx: 9
    },
    {
      tab: ['2.56m 持续 3D 锚点 (303)', '2.56 m 3D Anchor (303)'],
      blueH: ['BEHAVIOR-1K · 白杯 3D 持久锚点', 'BEHAVIOR-1K · Persistent Cup Anchor'],
      blueP: [
        '2.56 m 外框选白杯后反投影至里程计 3D 坐标；底盘绕行前进 95 cm + 右移 34 cm 后 39/40 帧核验命中。',
        'Box click at 2.56 m back-projected to 3D odom; reprojects onto live head view across 95 cm detour (39/40 frames).'
      ],
      peachH: ['RGB-D 可达域 + 局部障碍图避让', 'Reachability Overlay + 2 m BEV'],
      peachP: [
        '首次直达被侧障拦停后自动切换地板绕行点；试提通过腕部视觉跟随核验，无场景硬编码。',
        'Lateral obstacle triggers floor detour; wrist visual-follow confirms held cup with zero task-specific code.'
      ],
      greenH: ['1 Hz JSON 技能流 + 护栏执行', '1 Hz Skill Stream + Guardrails'],
      greenP: ['单步推理 4.72 s，杯子稳坐碟上，零特化 Holdout 303 从 Baseline Q 0 升至 1/6。', '4.72 s/step median; cup seated on saucer, lifting zero-hack Holdout 303 from Q 0 to 1/6.'],
      wave: [24, 28, 34, 42, 46, 38, 28, 88, 60, 66, 72, 78, 84, 76, 68, 74, 80, 72, 64, 58, 62, 54, 48, 42],
      cutIdx: 7
    },
    {
      tab: ['864 ms 空中换碗 (Ora)', '864 ms Mid-Air Switch'],
      blueH: ['持物状态 + 偏好规则更新', 'Carrying State + Rule Update'],
      blueP: [
        '右手已将红果提至紫碗上方；操作者临门一脚改点左侧粉碗并声明“以后放左碗”。',
        'Right gripper holds red fruit above purple bowl; operator clicks pink bowl and states a persistent left-bowl rule.'
      ],
      peachH: ['Cancel Fence 8 ms 截停旧队列', '8 ms Cancel Fence Override'],
      peachP: [
        '中断围栏 8 ms 丢弃未执行动作块，复用当前帧视觉特征，373 ms 算出转向新动作。',
        'Cancel fence discards queued chunks in 8 ms; visual-feature reuse yields redirected proposal in 373 ms.'
      ],
      greenH: ['0.86 s 机械臂空中拐弯入粉碗', '0.86 s Mid-Air Trajectory Bend'],
      greenP: ['仿真 864 ms 接收新轨迹，红果平滑落入粉碗，偏好写入长期库供下局复用。', 'Sim receives redirected trajectory at 864 ms; fruit placed in pink bowl and rule persisted.'],
      wave: [54, 60, 64, 58, 52, 48, 44, 40, 36, 32, 28, 95, 86, 78, 84, 76, 70, 64, 58, 52, 46, 40, 36, 30],
      cutIdx: 11
    }
  ];

  let curTrack = 0;
  function renderTracks(idx = curTrack) {
    curTrack = idx;
    const sc = trackScenarios[idx];
    const isEn = document.documentElement.lang === 'en';
    const tabsEl = $('#pi1-track-tabs');
    if (tabsEl) {
      tabsEl.innerHTML = trackScenarios.map((s, i) =>
        `<button type="button" class="pi-vtab" aria-selected="${i === idx}" data-tridx="${i}">${s.tab[isEn ? 1 : 0]}</button>`
      ).join('');
      tabsEl.querySelectorAll('[data-tridx]').forEach((b) => b.addEventListener('click', () => renderTracks(Number(b.dataset.tridx))));
    }
    if ($('#tr-blue-h')) $('#tr-blue-h').textContent = sc.blueH[isEn ? 1 : 0];
    if ($('#tr-blue-p')) $('#tr-blue-p').textContent = sc.blueP[isEn ? 1 : 0];
    if ($('#tr-peach-h')) $('#tr-peach-h').textContent = sc.peachH[isEn ? 1 : 0];
    if ($('#tr-peach-p')) $('#tr-peach-p').textContent = sc.peachP[isEn ? 1 : 0];
    if ($('#tr-green-h')) $('#tr-green-h').textContent = sc.greenH[isEn ? 1 : 0];
    if ($('#tr-green-p')) $('#tr-green-p').textContent = sc.greenP[isEn ? 1 : 0];
    const wEl = $('#tr-wave');
    if (wEl) {
      wEl.innerHTML = sc.wave.map((h, i) => {
        const cls = i < sc.cutIdx ? 'old' : i === sc.cutIdx ? 'cut' : '';
        return `<i class="${cls}" style="height:${h}%"></i>`;
      }).join('');
    }
  }

  // 6. Interactive KV Cache Context Budget Slider
  let kvMode = 'ora';
  const kvSlider = $('#pi-kv-slider');
  const kvTurn = $('#pi-kv-turn');
  const kvBlocks = $('#pi-kv-blocks');
  const kvLive = $('#pi-kv-live');
  const kvRaw = $('#pi-kv-raw');
  const kvNote = $('#pi-kv-note');

  function renderKV() {
    if (!kvSlider || !kvBlocks) return;
    const t = Number(kvSlider.value);
    const isEn = document.documentElement.lang === 'en';
    kvTurn.textContent = `Turn ${t}`;
    const arr = [];
    if (kvMode === 'ora') {
      arr.push(`<span class="pi-tok">Instruction + Text KV</span>`);
      arr.push(`<span class="pi-tok rec">${isEn ? 'Gated DeltaNet O(1)' : 'Gated DeltaNet 递归 O(1)'}</span>`);
      const show = Math.min(t, 14);
      for (let i = 1; i <= show; i++) {
        if (i === show) arr.push(`<span class="pi-tok act">T${t} 3-Cam + 5 FSQ</span>`);
        else if (i % 5 === 0) arr.push(`<span class="pi-tok fold">T${i} ${isEn ? 'Chat (kept)' : '对话(保留)'}</span>`);
        else arr.push(`<span class="pi-tok drop">T${i} ${isEn ? 'K/V evicted' : 'K/V已回收'}</span>`);
      }
      kvLive.textContent = (1150 + Math.floor(t / 5) * 240 + 980).toLocaleString() + ' tok';
      kvRaw.textContent = (1150 + t * 980).toLocaleString() + ' tok';
      kvNote.textContent = isEn
        ? 'trim_attention() reclaims full-attention action K/V each turn while Gated DeltaNet carries 30 Hz motion history; probes execute in isolated Tape().'
        : '动作轮结束后 trim_attention() 回收全注意力 K/V，由 Gated DeltaNet 延续 30 Hz 运动历史；侧信道探针运行在独立 Tape() 内零污染主缓存。';
    } else {
      arr.push(`<span class="pi-tok">System (Prefix Cache)</span>`);
      arr.push(`<span class="pi-tok rec">Frame 0 + Memory Cards</span>`);
      if (t > 3) arr.push(`<span class="pi-tok fold">T1..T${t - 3} ${isEn ? 'Folded JSON' : '折叠紧凑 JSON'}</span>`);
      for (let i = Math.max(1, t - 2); i <= t; i++) {
        arr.push(`<span class="pi-tok act">T${i} RGB + BEV + JSON</span>`);
      }
      arr.push(`<span class="pi-tok drop">${isEn ? 'Prior <think> stripped (0 tok)' : '历史 <think> 已剥离 (0 tok)'}</span>`);
      kvLive.textContent = Math.min(9200, 2100 + Math.min(t, 3) * 1650 + Math.max(0, t - 3) * 42).toLocaleString() + ' tok';
      kvRaw.textContent = (2100 + t * 2650).toLocaleString() + ' tok';
      kvNote.textContent = isEn
        ? 'ActionWindow retains frame 0 + last 3 frames, folds older steps into compact JSON, strips prior <think>, and shares vLLM prefixes via cache_salt.'
        : 'ActionWindow 固定保留首帧与近 3 帧，旧轨迹折为紧凑 JSON 并剥离历史思考，vLLM 借每局独立 cache_salt 复用前缀缓存。';
    }
    kvBlocks.innerHTML = arr.join('');
  }

  document.querySelectorAll('[data-pikv]').forEach((b) => b.addEventListener('click', () => {
    kvMode = b.dataset.pikv;
    document.querySelectorAll('[data-pikv]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    renderKV();
  }));
  if (kvSlider) kvSlider.addEventListener('input', renderKV);

  // 7. π1-Style Interactive Question-Accordion Ablation Explorer + 3D Offset-Shadow Vertical SVG Bar Chart
  const ablationQs = [
    {
      q: ['冻结权重只加交互外壳，成功率提升多少？', 'Does Interact Harness lift frozen policies without fine-tuning?'],
      sub: ['ABC 100 对与 RoboDojo 11 对同种子配对对比', 'Same-seed paired rollouts on ABC (100) and RoboDojo (11)'],
      chartTitle: ['Success Rate (%) · Frozen Base vs. +Interact Harness', 'Success Rate (%) · Frozen Base vs. +Interact Harness'],
      bars: [
        { lbl: ['ABC 100对', 'ABC 100'], base: 72, ours: 79, delta: '+7.0 pp', focus: true },
        { lbl: ['RoboDojo', 'RoboDojo'], base: 0, ours: 63.6, delta: '+63.6 pp', focus: true },
        { lbl: ['拾取 v2', 'Pickup v2'], base: 0, ours: 66.7, delta: '+66.7 pp', focus: false },
      ]
    },
    {
      q: ['中途轻点引导，能把 0 分长程任务拉到多高？', 'Does mid-execution Steering unlock zero-score long-horizon tasks?'],
      sub: ['RoboDojo 排列 4/4、堆叠 3/3 且耗时下降 38%', '4/4 align & 3/3 stack with 38% faster episode completion'],
      chartTitle: ['RoboDojo Per-Task Success (%) · Qwen 27B', 'RoboDojo Per-Task Success (%) · Qwen 27B'],
      bars: [
        { lbl: ['排列积木', 'Align'], base: 0, ours: 100, delta: '+100 pp', focus: true },
        { lbl: ['三层堆叠', 'Stack'], base: 0, ours: 100, delta: '+100 pp', focus: true },
        { lbl: ['拾取复测', 'Pickup v2'], base: 0, ours: 66.7, delta: '+66.7 pp', focus: true },
      ]
    },
    {
      q: ['主动探测会打扰人吗？介入成本和准确率如何？', 'Does Probing stay quiet instead of spamming the operator?'],
      sub: ['ABC 88% 零介入；自然中文探测 19/20、精确率 9/9', '88% zero-intervention on ABC; 19/20 acc & 9/9 precision on ZH'],
      chartTitle: ['Calibration & Autonomy Rates (%)', 'Calibration & Autonomy Rates (%)'],
      bars: [
        { lbl: ['ABC 零介入', 'Zero-Input'], base: 0, ours: 88, delta: '0.18/ep', focus: true },
        { lbl: ['语义探测准', 'Probe Acc'], base: 50, ours: 95, delta: '19/20', focus: true },
        { lbl: ['不乱问精度', 'Precision'], base: 50, ours: 100, delta: '9/9', focus: true },
      ]
    },
    {
      q: ['跨本体迁到轮式双臂 R1 Pro，泛化与回滚效果如何？', 'Does cross-embodiment transfer hold on mobile R1 Pro?'],
      sub: ['301/302 Q=0.25，零特化 303 Q=1/6；多柜抽屉旧失败救回', 'Dev 301/302 Q=0.25, Holdout 303 Q=1/6, 39/40 anchor frames'],
      chartTitle: ['Progress & Verification Rates (%) · Mobile R1 Pro', 'Progress & Verification Rates (%) · Mobile R1 Pro'],
      bars: [
        { lbl: ['咖啡角开发', 'Dev Q (%)'], base: 0, ours: 25, delta: '+25 pp', focus: true },
        { lbl: ['303 零特化', 'Holdout 303'], base: 0, ours: 16.7, delta: '2.56m pin', focus: true },
        { lbl: ['3D 锚点稳', '3D Anchor'], base: 0, ours: 97.5, delta: '39/40 fr', focus: true },
      ]
    }
  ];

  let curQ = 0;
  function renderAblation(idx = curQ) {
    curQ = idx;
    const isEn = document.documentElement.lang === 'en';
    const qList = $('#pi1-q-list');
    if (qList) {
      qList.innerHTML = ablationQs.map((item, i) => `
        <button type="button" class="pi1-q-btn" aria-pressed="${i === idx}" data-qidx="${i}">
          <strong>${item.q[isEn ? 1 : 0]}</strong>
          <span>${item.sub[isEn ? 1 : 0]}</span>
        </button>
      `).join('');
      qList.querySelectorAll('[data-qidx]').forEach((b) => b.addEventListener('click', () => renderAblation(Number(b.dataset.qidx))));
    }
    const cur = ablationQs[idx];
    const titleEl = $('#pi1-ablation-title');
    if (titleEl) titleEl.textContent = cur.chartTitle[isEn ? 1 : 0];
    const svgEl = $('#pi1-ablation-svg');
    if (!svgEl) return;

    const W = 480, H = 262, padL = 42, padR = 16, padT = 34, padB = 42;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const yOf = (v) => padT + plotH * (1 - v / 100);
    const ink = getComputedStyle(document.documentElement).getPropertyValue('--pi-ink-stroke').trim() || '#1B1A18';
    const muted = getComputedStyle(document.documentElement).getPropertyValue('--muted').trim() || '#6E6A63';
    const grid = getComputedStyle(document.documentElement).getPropertyValue('--border').trim() || '#E5E2DB';

    let out = '';
    for (const tick of [0, 25, 50, 75, 100]) {
      const y = yOf(tick).toFixed(1);
      out += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="${grid}" stroke-dasharray="${tick === 0 ? '' : '3 3'}" stroke-width="1"/>`;
      out += `<text x="${padL - 8}" y="${Number(y) + 4}" text-anchor="end" font-family="ui-monospace,monospace" font-size="10" fill="${muted}">${tick}%</text>`;
    }

    const n = cur.bars.length;
    const grpW = plotW / n;
    const bw = 36, gap = 12;
    cur.bars.forEach((b, i) => {
      const cx = padL + grpW * (i + 0.5);
      const bx1 = cx - bw - gap / 2;
      const bx2 = cx + gap / 2;
      const by1 = yOf(Math.max(b.base, 2.5));
      const bh1 = Math.max(4, padT + plotH - by1);
      const by2 = yOf(Math.max(b.ours, 2.5));
      const bh2 = Math.max(4, padT + plotH - by2);
      const op = b.focus ? 1 : 0.36;

      out += `<g opacity="${op}">`;
      // Baseline bar (olive/slate muted)
      out += `<rect x="${bx1}" y="${by1}" width="${bw}" height="${bh1}" rx="3" fill="#B5B8BE" stroke="${ink}" stroke-width="1.4"/>`;
      out += `<text x="${bx1 + bw / 2}" y="${by1 - 6}" text-anchor="middle" font-family="ui-monospace,monospace" font-size="10" fill="${muted}">${b.base}%</text>`;

      // +Interact Harness bar with π1 3D solid offset shadow + golden yellow fill!
      out += `<rect x="${bx2 + 4}" y="${by2 + 4}" width="${bw}" height="${bh2}" rx="3" fill="${ink}" opacity="0.88"/>`;
      out += `<rect x="${bx2}" y="${by2}" width="${bw}" height="${bh2}" rx="3" fill="#F2CB46" stroke="${ink}" stroke-width="1.5"/>`;
      out += `<text x="${bx2 + bw / 2}" y="${by2 - 6}" text-anchor="middle" font-family="ui-monospace,monospace" font-size="10.5" font-weight="700" fill="${ink}">${b.ours}%</text>`;

      // Dashed L-shaped π1 delta callout arrow from base top to ours top!
      const lx1 = bx1 + bw / 2, ly1 = by1 - 16;
      const lx2 = bx2 + bw / 2, ly2 = Math.max(12, by2 - 22);
      if (by1 - by2 > 14) {
        out += `<path d="M ${lx1} ${ly1} L ${lx1} ${ly2} L ${lx2 - 6} ${ly2}" fill="none" stroke="${ink}" stroke-width="1.2" stroke-dasharray="3 2.5"/>`;
        out += `<polygon points="${lx2 - 2},${ly2} ${lx2 - 8},${ly2 - 3.5} ${lx2 - 8},${ly2 + 3.5}" fill="${ink}"/>`;
      }
      // Delta badge pill
      const midX = (lx1 + lx2) / 2;
      out += `<rect x="${midX - 28}" y="${ly2 - 14}" width="56" height="16" rx="8" fill="#181715"/>`;
      out += `<text x="${midX}" y="${ly2 - 3}" text-anchor="middle" font-family="ui-monospace,monospace" font-size="9.5" font-weight="700" fill="#F2CB46">${b.delta}</text>`;

      // Category x-axis label
      out += `<text x="${cx}" y="${H - 14}" text-anchor="middle" font-family="Space Grotesk,sans-serif" font-size="11.5" font-weight="600" fill="${ink}">${b.lbl[isEn ? 1 : 0]}</text>`;
      out += `</g>`;
    });
    svgEl.innerHTML = out;
  }

  // 8. π1-Style Cross-Embodiment Grouped Vertical Bar Chart (vertical labels inside pastel/golden bordered bars!)
  function renderEmbodimentChart() {
    const svgEl = $('#pi1-emb-svg');
    if (!svgEl) return;
    const isEn = document.documentElement.lang === 'en';
    const ink = getComputedStyle(document.documentElement).getPropertyValue('--pi-ink-stroke').trim() || '#1B1A18';
    const muted = getComputedStyle(document.documentElement).getPropertyValue('--muted').trim() || '#6E6A63';
    const grid = getComputedStyle(document.documentElement).getPropertyValue('--border').trim() || '#E5E2DB';

    const W = 760, H = 250, padL = 40, padR = 16, padT = 34, padB = 46;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const yOf = (v) => padT + plotH * (1 - v / 100);

    const groups = [
      { name: isEn ? 'Drawer' : '抽屉找物', base: 20, ours: 35, sec: 0 },
      { name: isEn ? 'Sort' : '积木分类', base: 70, ours: 80, sec: 0 },
      { name: isEn ? 'Count' : '盒内计数', base: 85, ours: 90, sec: 0 },
      { name: isEn ? 'Clutter' : '杂物抓取', base: 95, ours: 100, sec: 0 },
      { name: isEn ? 'Align' : '积木排列', base: 0, ours: 100, sec: 1 },
      { name: isEn ? 'Stack' : '三层堆叠', base: 0, ours: 100, sec: 1 },
      { name: isEn ? 'Pickup v2' : '拾取复测', base: 0, ours: 66.7, sec: 1 },
      { name: isEn ? 'R1 Dev Q' : 'R1 咖啡角', base: 0, ours: 25, sec: 2 },
      { name: isEn ? 'R1 303 Q' : 'R1 303', base: 0, ours: 16.7, sec: 2 },
    ];

    let out = '';
    // Subtle shaded band for Mobile section on right
    const stepW = plotW / groups.length;
    const div1X = padL + stepW * 4;
    const div2X = padL + stepW * 7;
    out += `<rect x="${div2X}" y="${padT}" width="${W - padR - div2X}" height="${plotH}" fill="${grid}" opacity="0.34"/>`;

    // Section headers above chart (exact π1 Zero-Shot Generalization style!)
    out += `<text x="${(padL + div1X) / 2}" y="16" text-anchor="middle" font-family="ui-monospace,monospace" font-size="10.5" font-weight="700" fill="${muted}">DESKTOP · ORA 9B (ABC)</text>`;
    out += `<text x="${(div1X + div2X) / 2}" y="16" text-anchor="middle" font-family="ui-monospace,monospace" font-size="10.5" font-weight="700" fill="${muted}">DESKTOP · QWEN 27B (ROBODOJO)</text>`;
    out += `<text x="${(div2X + W - padR) / 2}" y="16" text-anchor="middle" font-family="ui-monospace,monospace" font-size="10.5" font-weight="700" fill="${muted}">MOBILE · R1 PRO (B1K Q)</text>`;

    for (const tick of [0, 25, 50, 75, 100]) {
      const y = yOf(tick).toFixed(1);
      out += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="${grid}" stroke-dasharray="${tick === 0 ? '' : '3 3'}" stroke-width="1"/>`;
      out += `<text x="${padL - 8}" y="${Number(y) + 4}" text-anchor="end" font-family="ui-monospace,monospace" font-size="9.5" fill="${muted}">${tick}%</text>`;
    }

    // Vertical section dividers
    out += `<line x1="${div1X}" y1="${padT - 8}" x2="${div1X}" y2="${padT + plotH}" stroke="${muted}" stroke-dasharray="4 3" stroke-width="1"/>`;
    out += `<line x1="${div2X}" y1="${padT - 8}" x2="${div2X}" y2="${padT + plotH}" stroke="${muted}" stroke-dasharray="4 3" stroke-width="1"/>`;

    const bw = 22;
    groups.forEach((g, i) => {
      const cx = padL + stepW * (i + 0.5);
      const x1 = cx - bw - 2;
      const x2 = cx + 2;
      const y1 = yOf(Math.max(g.base, 2));
      const h1 = Math.max(3, padT + plotH - y1);
      const y2 = yOf(Math.max(g.ours, 2));
      const h2 = Math.max(3, padT + plotH - y2);
      const oursFill = g.sec === 0 ? '#A5BC8D' : g.sec === 1 ? '#F2CB46' : '#E39582';

      out += `<rect x="${x1}" y="${y1}" width="${bw}" height="${h1}" rx="2.5" fill="#C7CBD1" stroke="${ink}" stroke-width="1.2"/>`;
      out += `<rect x="${x2 + 2.5}" y="${y2 + 2.5}" width="${bw}" height="${h2}" rx="2.5" fill="${ink}" opacity="0.82"/>`;
      out += `<rect x="${x2}" y="${y2}" width="${bw}" height="${h2}" rx="2.5" fill="${oursFill}" stroke="${ink}" stroke-width="1.35"/>`;
      out += `<text x="${x2 + bw / 2}" y="${y2 - 5}" text-anchor="middle" font-family="ui-monospace,monospace" font-size="9.5" font-weight="700" fill="${ink}">${g.ours % 1 === 0 ? g.ours : g.ours.toFixed(0)}%</text>`;
      if (h2 >= 58) {
        out += `<text x="${x2 + bw / 2}" y="${y2 + h2 / 2}" text-anchor="middle" dominant-baseline="middle" transform="rotate(-90 ${x2 + bw / 2} ${y2 + h2 / 2})" font-family="ui-monospace,monospace" font-size="8.5" font-weight="700" fill="#141413">+HARNESS</text>`;
      }
      out += `<text x="${cx}" y="${H - 18}" text-anchor="middle" font-family="Space Grotesk,sans-serif" font-size="11" font-weight="600" fill="${ink}">${g.name}</text>`;
    });
    svgEl.innerHTML = out;
  }

  function renderAll() {
    renderVideo(curVid, false);
    renderRefMini();
    renderArch(curArch);
    renderTracks(curTrack);
    renderKV();
    renderAblation(curQ);
    renderEmbodimentChart();
  }
  renderAll();
  onLanguage(renderAll);
  document.addEventListener('themechange', () => { renderAblation(curQ); renderEmbodimentChart(); });
};
