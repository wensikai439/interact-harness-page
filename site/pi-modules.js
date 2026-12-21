'use strict';
window.createPiModules = function createPiModules({ $, tr, onLanguage }) {
  // 1. Scroll-driven reveals + staggered π1 progression bar animation
  const revEls = [...document.querySelectorAll('.pi-reveal')];
  const progCard = $('#pi-eval-hero');
  const animateProgBars = () => {
    if (!progCard) return;
    progCard.querySelectorAll('[data-pi-w]').forEach((el, i) => {
      setTimeout(() => { el.style.width = el.dataset.piW; }, i * 90);
    });
  };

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

    if (progCard) {
      const bo = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            animateProgBars();
            bo.unobserve(en.target);
          }
        });
      }, { threshold: 0.15 });
      bo.observe(progCard);
    }
  } else {
    revEls.forEach((el) => el.classList.add('is-in'));
    animateProgBars();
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

  // 3. Refining mini-card interactive toggle (in 02 Three-Pillar Interaction section)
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
        <div class="ref-mini-row"><span>${tr('视觉追踪重投影核验', 'Persistent 3D pin verification')}</span><code>39/40 frames</code></div>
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
        '“把高频物理失效沉淀为通用护栏，同时在纠偏时仅撤回错误分支、保留有效历史。”',
        '“Captures recurring kinematic faults as general guardrails while rolling back only stale plan branches.”'
      );
    }
  }
  refChoices.forEach((b, i) => b.addEventListener('click', () => { curRefTab = i; renderRefMini(); }));

  // 4. π1-Style Interactive Modular Architecture Diagram
  const archSpecs = {
    anchor: [
      'Persistent 3D Anchor · 持续目标锚点',
      '将二维像素点选通过深度与里程计反投影为 3D 锚点，底盘移动或转向后自动重投影回最新头图（咖啡角 303 实测 2.56 m 远距框选、绕行后 39/40 帧核验通过）。',
      'Projects 2D clicks via RGB-D + odometry into persistent 3D anchors and reprojects onto live views across base motion (39/40 frames verified at 2.56 m on Instance 303).'
    ],
    steer: [
      'Steering Cancel Fence · 执行中中断围栏',
      '支持 Esc、文字覆写与像素点选；收到中断即废弃未执行动作块，并以单一真相状态机清空旧建议，Ora 9B 实测 15 次点选均值 373 ms 返回新动作。',
      'Discards queued action chunks immediately on Esc, text, or pixel clicks under a single-source-of-truth intent state machine (373 ms mean proposal latency on Ora 9B).'
    ],
    probe: [
      'Calibrated Probing · 双问预算校准探测',
      '语义歧义与物理停滞共享每局 2 次提问硬上限；Qwen 27B 自然中文偏好与指代测例二分类达 19/20、精确率 9/9，Ora 9B 结合 A/B 正反去偏与反事实审计。',
      'Combines semantic ambiguity checks and physical stall detection under a hard 2-question budget per episode (19/20 accuracy, 9/9 precision on natural-ZH probes).'
    ],
    memory: [
      'Dual Memory · 情景与偏好双层记忆',
      '局内情景记忆保留局部裁剪图与空间位置，跨局偏好记忆可随时检视、停用或删除；BEHAVIOR-1K 实例 301 写入偏好在 302 被自动引用 31 次。',
      'Separates episodic visual crops from inspectable cross-episode user rules; preferences logged in Instance 301 are automatically recalled 31 times in Instance 302.'
    ],
    ora: [
      'Ora 9B Runtime · 30 Hz 混合递归引擎（类 π1 知识隔离思路）',
      '动作轮结束用 trim_attention() 回收全注意力 K/V，由 Gated DeltaNet 以 O(1) 延续 30 Hz 运动历史；侧信道探针运行在一次性 Tape() 内零污染主控缓存；纠偏时支持保留前 75 轮有效上下文仅回滚错误分支。',
      'Evicts full-attention K/V via trim_attention() after each action chunk while Gated DeltaNet maintains O(1) 30 Hz motion history; probes execute in isolated Tape() buffers with selective bad-branch KV rollback.'
    ],
    qwen: [
      'Qwen 27B Runtime · 1 Hz FlashRobo RUA 引擎',
      'ActionWindow 固定保留首帧 + 近 3 帧并将旧步折为紧凑 JSON、剥离历史 <think>，配合 vLLM cache_salt 复用前缀；叠加以 RGB-D 为底的左右臂可达域与 2m×2m 局部障碍俯视图，单步动作推理压至 4.72 s。',
      'ActionWindow retains frame 0 + last 3 frames, folds older steps into compact JSON, strips prior <think>, shares vLLM prefixes via cache_salt, and pairs RGB-D reachability overlays with a 2 m local occupancy BEV (4.72 s median step).'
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

  // 5. Interactive KV Cache Context Budget Slider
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
      arr.push(`<span class="pi-tok rec">${isEn ? 'Gated DeltaNet State O(1)' : 'Gated DeltaNet 递归状态 O(1)'}</span>`);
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
        ? 'ActionWindow retains frame 0 + last 3 frames, folds older trajectories into compact JSON, strips prior <think>, and shares vLLM prefixes via cache_salt.'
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

  function renderAll() {
    renderVideo(curVid, false);
    renderRefMini();
    renderArch(curArch);
    renderKV();
  }
  renderAll();
  onLanguage(renderAll);
};
