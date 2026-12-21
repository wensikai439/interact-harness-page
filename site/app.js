(() => {
  // 1. Scroll-driven pop-in reveals + staggered comparison bar fills
  const revealEls = [...document.querySelectorAll(".reveal")];
  const barPanels = [...document.querySelectorAll(".bar-panel")];

  const animatePanelBars = (panel) => {
    panel.querySelectorAll("[data-target-w]").forEach((bar, i) => {
      setTimeout(() => {
        bar.style.width = bar.dataset.targetW;
      }, i * 85);
    });
  };

  if ("IntersectionObserver" in window) {
    const revObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            revObs.unobserve(en.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -32px 0px" }
    );
    revealEls.forEach((el) => revObs.observe(el));

    const barObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            animatePanelBars(en.target);
            barObs.unobserve(en.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    barPanels.forEach((panel) => barObs.observe(panel));
  } else {
    revealEls.forEach((el) => el.classList.add("in"));
    barPanels.forEach(animatePanelBars);
  }

  // 2. Reading progress bar + Left TOC rail & Top Nav sync
  const progEl = document.getElementById("read-progress");
  const tocPctEl = document.getElementById("toc-pct");
  const railLinks = [...document.querySelectorAll(".toc-rail a")];
  const topLinks = [...document.querySelectorAll(".top-nav a")];
  const chapters = [...document.querySelectorAll("[data-chapter]")];

  const onScroll = () => {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const pct = maxScroll > 0 ? Math.min(100, Math.max(0, Math.round((window.scrollY / maxScroll) * 100))) : 0;
    if (progEl) progEl.style.width = pct + "%";
    if (tocPctEl) tocPctEl.textContent = pct + "%";

    const triggerY = Math.min(window.innerHeight * 0.42, 360);
    let activeId = chapters[0]?.id || "top";
    if (pct >= 98 && chapters.length) {
      activeId = chapters[chapters.length - 1].id;
    } else {
      for (const ch of chapters) {
        if (ch.getBoundingClientRect().top <= triggerY) activeId = ch.id;
      }
    }
    railLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + activeId));
    topLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + activeId));
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // 3. Publication-grade EN / ZH dictionaries
  const i18n = {
    en: {
      title: "Interact Harness — Robots that act with you, not just for you",
      toc_head: "CONTENTS",
      toc_0: "Overview",
      toc_1: "Motivation",
      toc_2: "Results",
      toc_3: "Steering",
      toc_4: "Probing",
      toc_5: "Refining",
      toc_6: "Architecture",
      hero_kicker: "INTERACT HARNESS · HUMAN-IN-THE-LOOP ROBOTICS",
      hero_h1: "Robots that act <span>with you,</span><br />not just for you.",
      hero_desc:
        "Long-horizon manipulation fails when a policy must guess user intent, recall unseen containers, and recover from physical drift alone. <strong>Interact Harness</strong> adds a model-agnostic interaction layer over frozen weights—combining mid-execution <strong>steering</strong>, calibrated <strong>probing</strong>, and cross-episode <strong>refining</strong> to raise task success while learning how you work.",
      hero_cta1: "Results ↓",
      hero_cta2: "Interactive Demos",
      hero_metrics:
        "<span>ABC 100 pairs <b>72% → 79%</b></span><i>·</i><span>Point latency <b>373 ms</b></span><i>·</i><span>RoboDojo <b>0/11 → 7/11</b></span>",
      aleg_steer: "⊕ Steering",
      aleg_probe: "? Probing",
      aleg_refine: "♡ Refining",
      tip_steer: "Redirect execution mid-trajectory via clicks or text (373 ms mean latency).",
      tip_probe: "Ask only when missing intent changes the action—capped at 2 queries per episode.",
      tip_refine: "Retain scene snapshots and user preferences across episodes alongside physical guardrails.",
      hero_tip_default: "Select a mechanism above to jump to its interactive walkthrough.",
      s1_tag: "01 · MOTIVATION",
      s1_h2: "Why one-shot execution breaks down.",
      s1_sub:
        "Most long-horizon failures are not pure motor failures—they stem from missing user intent, lost scene context, and uncorrected physical drift.",
      c1_k: "01 · OPEN-LOOP",
      c1_h: "Silent compounding errors",
      c1_p: "A frozen policy cannot infer personal ownership, forgets previously opened drawers, and rarely halts after a slipped grasp—exhausting its step budget.",
      c1_q: "Two identical items force an uninformed guess with irreversible consequences.",
      c2_k: "02 · IN-THE-LOOP",
      c2_h: "Low-latency human steering",
      c2_p: "A single pixel click or brief verbal correction redirects motion within milliseconds—without weight updates or task-specific scripts.",
      c2_q: "One initial bounding box unlocks a 17-step three-block stack.",
      c3_k: "03 · ADAPTATION",
      c3_h: "Persistent user and scene memory",
      c3_p: "Visual crops of inspected containers and stated user rules persist across turns and episodes, reducing operator effort over time.",
      c3_q: "88 of 100 paired ABC episodes complete with zero human intervention.",
      s2_tag: "02 · RESULTS",
      s2_h2: "Frozen weights, measured gains.",
      s2_sub:
        "Paired same-seed rollouts with zero privileged simulator state across two policy architectures and three embodiments.",
      rtab_stack: "▶ 3-Block Stack (Qwen 27B)",
      rtab_pref: "▶ Preference Memory (Ora 9B)",
      rtab_swap: "▶ Mid-Air Redirect · 864 ms (Ora 9B)",
      rtab_long: "▶ Multi-Turn Rollout (Ora 9B)",
      spd_lbl: "Speed",
      sc1_p: "<strong>+7 pp</strong> net gain across five tasks with 0 regressions; 88/100 episodes run with zero intervention (0.18 mean), <strong>373 ms</strong> point latency.",
      sc2_p: "<strong>4/4</strong> arranging and <strong>3/3</strong> stacking with <strong>38%</strong> shorter episodes; independent pick-and-place re-eval with updated guardrails reaches <strong>2/3</strong> (3.67 inputs).",
      sc3_p: "Cross-embodiment transfer to wheeled bimanual mobile manipulation: cup placement down to <strong>4 inputs</strong>, upright high-shelf bottle placement, <strong>0</strong> IK-reach faults on 302.",
      bp1_h: "Ora 9B × ABC (5 tasks) <small>Gray: Base / Green: +Harness</small>",
      bp2_h: "Qwen 27B × RoboDojo &amp; R1 Pro <small>Gray: Base / Color: +Harness</small>",
      b_drawer: "Drawer Search",
      b_sort: "Block Sorting",
      b_count: "Box Counting",
      b_tray: "Tray Loading",
      b_clutter: "Cluttered Grasp",
      b_arr: "Block Arranging",
      b_stk: "Block Stacking",
      b_pick: "Pick-and-Place (v2)",
      b_r301: "R1 Coffee 301",
      b_r302: "R1 Coffee 302",
      m_tag: "03–05 · METHOD",
      m_h2: "Steering, Probing, and Refining.",
      m_sub: "Three orthogonal mechanisms run above frozen model weights. Each module below is interactive.",
      st_h: "Mid-execution redirection",
      st_p: "Interrupt queued actions via Esc, short language overrides, or pixel selection on the live camera feed.",
      st_badge: "Click any object on the workspace",
      sp_0: "Purple block",
      sp_1: "Black base",
      sp_2: "White block",
      st_m1: "<strong>ORA 9B · FEATURE-REUSE PATH</strong>Binds clicks to the exact frame hash and reuses cached visual encodings; 15/15 measured clicks finish under 400 ms (373 ms mean).",
      st_m2: "<strong>QWEN 27B · VISUAL PROMPTING</strong>Draws high-contrast bounding cues onto an annotated frame copy and translates Chinese directives into in-distribution English prompts.",
      pr_h: "Calibrated clarification under a strict budget",
      pr_p: "Query the human only when missing intent alters the action or physical sensors detect a stall—capped at two questions per episode.",
      pr_qsmall: "INTERACTIVE CHECK · WOULD YOU PROCEED OR CLARIFY?",
      pr_go: "Proceed (GO)",
      pr_ask: "Clarify (ASK)",
      rf_h: "User memory and physical guardrails",
      rf_p: "Episodic snapshots and user preferences carry across episodes, while recurring kinematic failures are captured as deterministic execution guards.",
      rf_t1: "Episode 1 · Acquisition",
      rf_t2: "Episode 2 · Reuse",
      rf_t3: "Episode 3 · Guardrails",
      rf_state: "MEMORY & GUARDRAIL STATE",
      rf_meter: "ADAPTATION & RELIABILITY",
      t_tag: "06 · ARCHITECTURE",
      t_h2: "Shared protocol, model-native runtime.",
      t_sub: "A 30 Hz hybrid-recurrent Omni policy and a 1 Hz reasoning RUA share the same human protocol while diverging cleanly at the KV cache, grounding, and trigger layers.",
      th_layer: "Layer",
      th_share: "Sharing",
      th_ora: "Ora 9B (30 Hz Hybrid Recurrent Omni)",
      th_qwen: "Qwen 27B (1 Hz FlashRobo RUA)",
      tr1_a: "Protocol & Dual Memory",
      tr1_b: "Shared",
      tr1_c: "Unified dual-pane UI, frame-hashed <code>Pin(view, x, y, box)</code>, cancel fence, episodic + preference memory stores, and pluggable <code>EmbodimentProfile</code>.",
      tr2_a: "KV Cache & Context",
      tr2_b: "Model-native",
      tr2_c: "<code>trim_attention()</code> evicts full-attention K/V after each action turn while Gated DeltaNet preserves 30 Hz motion history; probes run in an isolated <code>Tape()</code>.",
      tr2_d: "<code>ActionWindow</code> retains frame 0 + last 3 frames, folds older steps into compact JSON, strips prior <code>&lt;think&gt;</code>, and reuses vLLM prefixes via per-episode <code>cache_salt</code>.",
      tr3_a: "Grounding & Control",
      tr3_b: "Model-native",
      tr3_c: "5 native FSQ action tokens decoded into 5×20 bimanual chunks; 373 ms visual-feature reuse path on pixel clicks.",
      tr3_d: "Visual Prompting overlays + Chinese-to-English intent translation; centimeter-scale JSON deltas passed through deterministic guardrails to IK.",
      tr4_a: "Probing Triggers",
      tr4_b: "Model-native",
      tr4_c: "Millisecond side-channel probe routing + A/B order-swap debiasing + counterfactual action-change audit.",
      tr4_d: "Zero-inference-cost physical <code>Ledger</code> detecting empty grasps, slips, stalls, and oscillation under task-mode gating.",
      kv_t1: "Ora 9B · Attention Eviction",
      kv_t2: "Qwen 27B · Window Folding",
      kv_lbl: "Simulated turn",
      kv_s1: "Active KV context",
      kv_s2: "Unpruned growth",
      kv_s3: "Leaked think / probe tokens",
      lim1_h: "Limitations · Multi-cabinet drawer retrieval",
      lim1_p: "Across 20 drawer-search rollouts, single-cabinet (3-drawer) item completion reaches <strong>95% (6/7 clears)</strong>, while multi-cabinet (6/9-drawer) drops to <strong>18.4% (1/13)</strong>. Episodic memory logs the correct compartment, but closing the loop from recalled location to verified extraction remains open.",
      lim2_h: "Limitations · Thin-object grasping & user studies",
      lim2_p: "On BEHAVIOR-1K (R1 Pro), straight-elbow IK, obstacle-aware docking, and upright shelf placement are resolved, whereas thin compliant coffee filters remain difficult to grasp reliably. Next steps target thin-object contact control and live human studies to collect interruption traces for full-duplex models.",
    },
    zh: {
      title: "Interact Harness — 面向具身智能体的人机协同交互框架",
      toc_head: "目录",
      toc_0: "概览",
      toc_1: "研究动机",
      toc_2: "实验结果",
      toc_3: "引导 Steering",
      toc_4: "探测 Probing",
      toc_5: "精修 Refining",
      toc_6: "系统架构",
      hero_kicker: "INTERACT HARNESS · 人机协同具身交互框架",
      hero_h1: "让机器人<span>与人协同</span>，<br />而非单次盲猜。",
      hero_desc:
        "长程操作任务的失败往往源于意图缺失、上下文遗忘与物理漂移累积。<strong>Interact Harness</strong> 在冻结权重之上引入轻量交互层，通过执行中<strong>引导（Steering）</strong>、校准式<strong>探测（Probing）</strong>与跨局<strong>精修（Refining）</strong>，同步提升任务成功率与个体偏好适配能力。",
      hero_cta1: "实验结果 ↓",
      hero_cta2: "交互演示",
      hero_metrics:
        "<span>ABC 100 组对照 <b>72% → 79%</b></span><i>·</i><span>点选延迟 <b>373 ms</b></span><i>·</i><span>RoboDojo <b>0/11 → 7/11</b></span>",
      aleg_steer: "⊕ 引导 Steering",
      aleg_probe: "? 探测 Probing",
      aleg_refine: "♡ 精修 Refining",
      tip_steer: "在执行中通过像素点选或短句即时改向（实测均值 373 ms）。",
      tip_probe: "仅在缺失信息会改变动作或物理卡死时发问，单局上限 2 次。",
      tip_refine: "跨轮保留场景缩略图与用户偏好，并以确定性护栏消除物理失效。",
      hero_tip_default: "点击上方机制标签，跳转至对应交互演示。",
      s1_tag: "01 · 研究动机",
      s1_h2: "单次指令开环执行的局限",
      s1_sub: "长程操作中的多数失败并非底层运动不可达，而是意图歧义、历史遗忘与未纠偏的物理误差累积。",
      c1_k: "01 · 开环执行",
      c1_h: "误差隐式累积",
      c1_p: "冻结策略无法凭图像推断私人物品归属，容易遗忘已检查的抽屉内容，且在空抓或滑落后往往耗尽步数上限。",
      c1_q: "面对同类候选物，开环策略只能以高风险随机猜测推进。",
      c2_k: "02 · 在环纠偏",
      c2_h: "低延迟实时引导",
      c2_p: "无需微调模型或编写任务脚本，操作者在画面上单次点选或补充短句，即可在百毫秒级重定轨迹。",
      c2_q: "单次初始框选与顺序约束即可驱动 17 步三层积木堆叠。",
      c3_k: "03 · 持续适配",
      c3_h: "情景与偏好持久化",
      c3_p: "已观察到的容器局部图像与用户明确规则跨轮次与跨局复用，持续降低后续人工介入频率。",
      c3_q: "ABC 100 组配对评测中，88 局在零人工介入下完成。",
      s2_tag: "02 · 实验结果",
      s2_h2: "冻结权重下的定量与定性结果",
      s2_sub: "全部评测均采用同种子配对对照、零仿真特权真值，覆盖两类异构模型与三种机器人本体。",
      rtab_stack: "▶ 三层积木堆叠 (Qwen 27B)",
      rtab_pref: "▶ 主动提问与偏好记忆 (Ora 9B)",
      rtab_swap: "▶ 空中临时换碗 · 864 ms (Ora 9B)",
      rtab_long: "▶ 长程多轮协作 (Ora 9B)",
      spd_lbl: "倍速",
      sc1_p: "五项任务净增 <strong>+7 pp</strong> 且 0 退步；88/100 局零人工介入（均值 0.18 次），点选至新动作平均延迟 <strong>373 ms</strong>。",
      sc2_p: "排列 <strong>4/4</strong>、堆叠 <strong>3/3</strong>，局均耗时下降 <strong>38%</strong>；拾取任务引入新护栏后独立复测达 <strong>2/3</strong>（均值 3.67 次输入）。",
      sc3_p: "跨本体迁移至轮式双臂移动操作：放杯输入降至 <strong>4 次</strong>，实现高架咖啡瓶直立放置，302 场景全程 <strong>0 次</strong>手臂不可达故障。",
      bp1_h: "Ora 9B × ABC（五项评测） <small>灰：裸模型 / 绿：+Harness</small>",
      bp2_h: "Qwen 27B × RoboDojo 与 R1 Pro <small>灰：Baseline / 彩：+Harness</small>",
      b_drawer: "抽屉找物",
      b_sort: "积木分类",
      b_count: "不透明盒计数",
      b_tray: "装盘入架",
      b_clutter: "杂物指定抓取",
      b_arr: "排列积木",
      b_stk: "堆叠积木",
      b_pick: "拾取复测 (v2)",
      b_r301: "R1 咖啡角 301",
      b_r302: "R1 咖啡角 302",
      m_tag: "03–05 · 核心方法",
      m_h2: "引导、探测与精修",
      m_sub: "三项正交机制构建于冻结基座模型之上，下方各模块均支持直接交互检验。",
      st_h: "执行中低延迟纠偏",
      st_p: "支持 Esc 中断、自然语言覆盖或相机画面像素点选，即时废弃未执行动作队列。",
      st_badge: "点击工作台任意目标",
      sp_0: "紫色积木",
      sp_1: "黑色底座",
      sp_2: "白色积木",
      st_m1: "<strong>ORA 9B · 视觉特征复用快路径</strong>点选坐标绑定精确原帧哈希并复用视觉编码；15 次实测点选均低于 400 ms（均值 373 ms）。",
      st_m2: "<strong>QWEN 27B · VISUAL PROMPTING</strong>在原图副本绘制高对比度红框，并将中文短句意译为训练分布内的英文指令。",
      pr_h: "受限预算下的校准式提问",
      pr_p: "仅当缺失意图会实质改变动作或传感器检测到物理停滞时向人发问，单局严格限制在 2 次以内。",
      pr_qsmall: "交互判定 · 该继续执行还是停下确认？",
      pr_go: "继续执行 (GO)",
      pr_ask: "停下确认 (ASK)",
      rf_h: "双层记忆与确定性物理护栏",
      rf_p: "情景快照与用户偏好跨局沉淀复用，高频运动学失效则收敛为确定性物理护栏。",
      rf_t1: "第 1 局 · 采集",
      rf_t2: "第 2 局 · 复用",
      rf_t3: "第 3 局 · 护栏",
      rf_state: "记忆与护栏状态",
      rf_meter: "个体适配与执行稳定性",
      t_tag: "06 · 系统架构",
      t_h2: "统一交互协议与异构底层运行时",
      t_sub: "30 Hz 混合递归 Omni 策略与 1 Hz 推理型 RUA 共享同一上层交互协议，在 KV 缓存、视觉接地与提问触发三层解耦适配。",
      th_layer: "系统层级",
      th_share: "复用方式",
      th_ora: "Ora 9B（30 Hz 混合递归 Omni）",
      th_qwen: "Qwen 27B（1 Hz FlashRobo RUA）",
      tr1_a: "交互协议与双层记忆",
      tr1_b: "完全共用",
      tr1_c: "统一双栏界面、原帧哈希 <code>Pin(view, x, y, box)</code>、取消围栏、情景/偏好双层记忆及可插拔 <code>EmbodimentProfile</code>。",
      tr2_a: "KV 缓存与上下文",
      tr2_b: "异构适配",
      tr2_c: "动作轮结束调用 <code>trim_attention()</code> 回收全注意力 K/V，由 Gated DeltaNet 维持 30 Hz 运动状态；探针在一次性 <code>Tape()</code> 内运行。",
      tr2_d: "<code>ActionWindow</code> 固定保留首帧与近 3 帧，旧动作折为紧凑 JSON 并剥离历史 <code>&lt;think&gt;</code>，vLLM 借 <code>cache_salt</code> 复用前缀。",
      tr3_a: "视觉接地与动作执行",
      tr3_b: "异构适配",
      tr3_c: "原生输出 5 个 FSQ 动作词元解码为 5×20 双臂轨迹；点选走 373 ms 视觉特征复用快路径。",
      tr3_d: "原图副本红框 Visual Prompting 配合中文意译；厘米级 JSON 位移经确定性物理护栏送入逆运动学执行。",
      tr4_a: "探测触发机制",
      tr4_b: "异构适配",
      tr4_c: "毫秒级侧信道探针路由 + 正反序 A/B 互换去偏 + 反事实行动变更审计。",
      tr4_d: "零推理开销物理账本 <code>Ledger</code>，在任务模式门控下拦截空抓、滑落、停滞与振荡。",
      kv_t1: "Ora 9B · 注意力回收",
      kv_t2: "Qwen 27B · 滑窗折叠",
      kv_lbl: "模拟轮次",
      kv_s1: "活跃 KV 上下文",
      kv_s2: "未裁剪原始增长",
      kv_s3: "历史思考 / 侧信道残留",
      lim1_h: "局限 · 多柜抽屉召回闭环",
      lim1_p: "20 局抽屉复盘显示：单柜（3 抽屉）物品完成率达 <strong>95%（6/7 通关）</strong>，而多柜（6/9 抽屉）降至 <strong>18.4%（1/13）</strong>。情景记忆已准确记录格位，后续重点在于打通从位置召回到抽屉确认提取的闭环。",
      lim2_h: "局限 · 薄物夹持与真人评测",
      lim2_p: "BEHAVIOR-1K（R1 Pro）已完成直肘逆解、避障停靠与高架瓶直立放置，但柔性薄咖啡滤纸仍难以稳定夹持。后续将补齐薄物接触控制，并开展真人实时打断实验，为全双工模型积累带时间戳的交互轨迹。",
    },
  };

  let lang = "en";
  let curReplay = "stack";
  let curSteer = { x: 33, y: 40, preset: 0 };
  let pIdx = 1;
  let lastGuess = null;
  let curRef = "r1";
  let kvMode = "ora";

  const replaysByLang = {
    en: {
      stack: {
        src: "./qwen%20harness/demo/Qwen-Stack.mp4",
        poster: "./qwen%20harness/docs/stack.jpg",
        title: "Single-box guidance unlocks 17-step stacking (48 s)",
        desc: "The unassisted Qwen 27B baseline scores 0/3 on RoboDojo stacking. With one initial bounding box and an order constraint, Interact Harness completes all 17 steps and resets both arms.",
        chips: ["Qwen 27B · FlashRobo", "1 initial box", "0/3 → 3/3", "-62% episode time"],
      },
      pref: {
        src: "./omni%20harness/demo/Ora.mp4",
        poster: "./omni%20harness/demo/Ora.jpg",
        title: "Selective clarification and cross-episode memory (61 s)",
        desc: "When instructed to keep an item without specifying a bowl, Ora 9B pauses for a single clarification, completes placement, and stores the rule for subsequent episodes.",
        chips: ["Ora 9B · 30 Hz", "Selective probing", "Preference memory", "Zero privileged state"],
      },
      swap: {
        src: "./omni%20harness/demo/Point.mp4",
        poster: "./omni%20harness/demo/Ora.jpg",
        title: "864 ms mid-trajectory target switch (30 s, 1×)",
        desc: "While holding the red fruit above the purple bowl, the operator clicks the pink bowl instead. The cancel fence discards queued chunks and redirects the arm in under one second.",
        chips: ["Ora 9B · 1× unedited", "864 ms redirect", "Cancel fence"],
      },
      long: {
        src: "./omni%20harness/demo/Demo4.mp4",
        poster: "./omni%20harness/demo/Demo4.jpg",
        title: "Extended multi-turn collaboration (116 s, 1×)",
        desc: "Unedited rollout showing live visual pointing, text overrides, FSQ action token telemetry, and memory recall across three camera views.",
        chips: ["Multi-turn", "3 camera views", "Inspectable memory"],
      },
    },
    zh: {
      stack: {
        src: "./qwen%20harness/demo/Qwen-Stack.mp4",
        poster: "./qwen%20harness/docs/stack.jpg",
        title: "单次框选完成 17 步三层堆叠（48 s）",
        desc: "RoboDojo 堆叠任务中，基线 Qwen 27B 成绩为 0/3。接入外壳后，仅凭初始单次红框与顺序约束，模型连续执行 17 步完成堆叠并复位双臂。",
        chips: ["Qwen 27B · FlashRobo", "单次初始框选", "0/3 → 3/3", "耗时 -62%"],
      },
      pref: {
        src: "./omni%20harness/demo/Ora.mp4",
        poster: "./omni%20harness/demo/Ora.jpg",
        title: "校准式提问与跨局偏好记忆（61 s）",
        desc: "当用户指示保留红果却未指定目标碗时，Ora 9B 仅发问一次确认碗位，完成放置并将该偏好持久化，供后续局次自动复用。",
        chips: ["Ora 9B · 30 Hz", "选择性提问", "偏好记忆", "零特权真值"],
      },
      swap: {
        src: "./omni%20harness/demo/Point.mp4",
        poster: "./omni%20harness/demo/Ora.jpg",
        title: "864 ms 空中轨迹重定（30 s 原速）",
        desc: "右手夹持红果悬于紫碗上方时，操作者改点左侧粉碗；取消围栏即时废弃原动作队列，机械臂在 1 秒内改道放入粉碗。",
        chips: ["Ora 9B · 1× 原速", "864 ms 改道", "取消围栏"],
      },
      long: {
        src: "./omni%20harness/demo/Demo4.mp4",
        poster: "./omni%20harness/demo/Demo4.jpg",
        title: "长程多轮在环协作实录（116 s 原速）",
        desc: "无剪辑展示长程任务中的实时像素指认、文本覆写、FSQ 动作词元状态及三视角记忆召回全过程。",
        chips: ["多轮长程", "三路相机", "记忆可检视"],
      },
    },
  };

  const steerPresetsByLang = {
    en: [
      { x: 33, y: 40, cmd: "Grasp the purple block first", ora: "Reuse cached visual encoding; redirect to purple block in 373 ms", qwen: "Draw red box on frame copy + prompt 'Grasp the marked purple block'" },
      { x: 22, y: 40, cmd: "Use the black block as the base", ora: "Discard queued chunks; enter black-block trajectory in 375 ms", qwen: "Visual Prompting marks base + lift-before-translate guardrail active" },
      { x: 19, y: 49, cmd: "Low-clearance grasp on white block", ora: "Trigger wrist-cam verification to clear adjacent blocks", qwen: "Enable table-height check + align-down-before-yaw guardrail" },
    ],
    zh: [
      { x: 33, y: 40, cmd: "先抓取紫色积木", ora: "复用当前帧视觉编码，373 ms 内重定至紫块轨迹", qwen: "原图副本画红框 + 意译 'Grasp the marked purple block'" },
      { x: 22, y: 40, cmd: "黑色积木作底座", ora: "清空未执行 chunk，375 ms 切入黑块抓取轨迹", qwen: "Visual Prompting 标定底座 + 先抬后移护栏生效" },
      { x: 19, y: 49, cmd: "贴桌低位夹持白块", ora: "腕部视角补拍核验，避让邻近积木", qwen: "开启贴桌高度核对 + 先朝下再转腕护栏" },
    ],
  };

  const probeByLang = {
    en: [
      {
        label: '"Grab one for me—either is fine."',
        answer: "go",
        steps: [
          ["Intent Route", "G · Explicit user delegation", "route = 'G'"],
          ["Autonomy Check", "No clarification required", "AUTONOMY < -1.0"],
          ["Counterfactual", "Skipped", "0 interruption cost"],
          ["Decision", "Proceed (GO)", "Silent execution", "is-go"],
        ],
        tip: "The instruction explicitly delegates selection; the policy proceeds without interrupting the operator.",
        hearts: "Budget: 2 / 2 ♥♥",
      },
      {
        label: '"Keep mine, ship the rest."',
        answer: "ask",
        steps: [
          ["Dual Route", "U · Missing ownership", "ROUTE + WITNESS = U"],
          ["A/B Debiasing", "Private state missing", "logit margin = +3.42"],
          ["Counterfactual", "Answer changes action", "REVIEW => 'Y'"],
          ["Decision", "Clarify (ASK)", '"Which one is yours?"', "is-ask"],
        ],
        tip: "Personal ownership cannot be inferred from RGB alone, and guessing wrong is irreversible.",
        hearts: "Budget: 1 / 2 ♥♡",
      },
      {
        label: '"Hand me that one."',
        answer: "ask",
        steps: [
          ["Intent Route", "V · Missing spatial referent", "route = 'V'"],
          ["Deixis Audit", "Multiple candidates visible", "POINTING => 'Y'"],
          ["Episodic Memory", "No prior match stored", "hint = None"],
          ["Decision", "Request click (ASK)", '"Select the target on screen"', "is-ask"],
        ],
        tip: "An unresolved deictic phrase with no episodic match triggers a single pixel-click prompt.",
        hearts: "Budget: 1 / 2 ♥♡",
      },
      {
        label: "Sensor: 0.0 cm gripper width after close",
        answer: "ask",
        steps: [
          ["Physical Ledger", "Grasping mode active", "mode = grasping"],
          ["Contact Check", "No object thickness detected", "contact = False"],
          ["Anti-spam Gate", "Non-press task, budget ok", "key='grasp' first fire"],
          ["Decision", "Request re-pin (ASK)", '"Grasp missed—mark wrist view"', "is-ask"],
        ],
        tip: "For 1 Hz reasoning policies, a zero-cost proprioceptive ledger catches empty grasps immediately.",
        hearts: "Budget: 1 / 2 ♥♡",
      },
      {
        label: "Sensor: closed gripper during button press",
        answer: "go",
        steps: [
          ["Physical Ledger", "Pressing mode active", "mode = pressing"],
          ["Empty-Grasp Gate", "Closed fingers expected", "empty_check = OFF"],
          ["Stall Monitor", "Nominal pose progress", "stalls = 0"],
          ["Decision", "Proceed (GO)", "False positive suppressed", "is-go"],
        ],
        tip: "Task-mode gating disables empty-grasp alerts during pressing or pushing skills.",
        hearts: "Budget: 2 / 2 ♥♥",
      },
    ],
    zh: [
      {
        label: "“拿一份给我，哪份都行”",
        answer: "go",
        steps: [
          ["意图路由", "G · 明确授权任选", "route = 'G'"],
          ["自主权复核", "无需追问人类", "AUTONOMY < -1.0"],
          ["反事实审计", "跳过", "0 打扰成本"],
          ["最终判决", "继续执行 (GO)", "不弹窗 · 保持流畅", "is-go"],
        ],
        tip: "指令已明确授权自主选择，策略直接执行，避免多余打断。",
        hearts: "剩余预算：2 / 2 ♥♥",
      },
      {
        label: "“把我的那份留着，其他寄走”",
        answer: "ask",
        steps: [
          ["双路路由", "U · 缺私人归属", "ROUTE + WITNESS = U"],
          ["A/B 正反去偏", "显著缺私人信息", "logit margin = +3.42"],
          ["反事实审计", "不同答复会改动作", "REVIEW => 'Y'"],
          ["最终判决", "停下确认 (ASK)", "“哪一份是你的？”", "is-ask"],
        ],
        tip: "仅凭视觉无法判断私人物品归属，误操作不可逆，因此触发单次确认。",
        hearts: "剩余预算：1 / 2 ♥♡",
      },
      {
        label: "“把那个递给我”",
        answer: "ask",
        steps: [
          ["意图路由", "V · 缺失空间指代", "route = 'V'"],
          ["指代复核", "存在多个候选物体", "POINTING => 'Y'"],
          ["情景记忆", "历史记录未命中", "hint = None"],
          ["最终判决", "请求点选 (ASK)", "“请在画面点选目标”", "is-ask"],
        ],
        tip: "指令缺乏空间指代且记忆无命中，拉起画面请求单次点选。",
        hearts: "剩余预算：1 / 2 ♥♡",
      },
      {
        label: "传感器：合爪后间距 0.0 cm",
        answer: "ask",
        steps: [
          ["物理账本", "当前处于抓取模式", "mode = grasping"],
          ["接触核验", "未测得物体厚度", "contact = False"],
          ["防骚扰门控", "非按压任务且步数充足", "key='grasp' 首次触发"],
          ["最终判决", "请求复标 (ASK)", "“未抓稳，请在腕部视角重标”", "is-ask"],
        ],
        tip: "面向 1 Hz 推理模型的零推理开销物理账本，空抓发生时立即止损。",
        hearts: "剩余预算：1 / 2 ♥♡",
      },
      {
        label: "传感器：按压任务合爪推进",
        answer: "go",
        steps: [
          ["物理账本", "按压任务模式", "mode = pressing"],
          ["空抓门控", "按压动作预期合爪", "empty_check = OFF"],
          ["停滞检测", "末端位姿正常推进", "stalls = 0"],
          ["最终判决", "继续执行 (GO)", "抑制误报弹窗", "is-go"],
        ],
        tip: "任务模式门控识别按压技能后自动关闭空抓报警，杜绝误触发。",
        hearts: "剩余预算：2 / 2 ♥♥",
      },
    ],
  };

  const refByLang = {
    en: {
      r1: {
        lv: "EPISODE 01 · ACQUISITION",
        bondPct: "36%",
        bondText: "36% · 1 user rule logged",
        img: "./omni%20harness/demo/Ora.jpg",
        cap: "Episode 1: The operator clicks the red fruit and specifies 'keep it for me in the left bowl.' The harness executes immediately while logging both the preference and inspected drawer crops.",
        rows: [
          { t: "Scene snapshot: potato in top-left drawer", m: "Episodic memory · cropped RGB + compartment tag", b: "EPISODIC", c: "" },
          { t: "User preference: keep red fruit for owner", m: "Persistent preference · inspectable & editable in UI", b: "PREFERENCE", c: "pref" },
          { t: "Handedness rule: prefer left arm", m: "Distinguishes one-off overrides from persistent rules", b: "PREFERENCE", c: "pref" },
        ],
      },
      r2: {
        lv: "EPISODE 02 · REUSE",
        bondPct: "74%",
        bondText: "74% · automatic preference reuse",
        img: "./qwen%20harness/docs/memory.png",
        cap: "Episode 2: In a new scene, 'prefer left arm' injects automatically (recalled 31 times on R1 Pro 302) and drawer search consults stored snapshots first—reducing human queries.",
        rows: [
          { t: "Episodic recall: navigate directly to top-left", m: "Single-cabinet drawer completion reaches 95% (19/20)", b: "RECALLED", c: "" },
          { t: "Preference injection: left-arm priority active", m: "Applied automatically without re-prompting", b: "AUTO-APPLY", c: "pref" },
          { t: "88/100 paired ABC episodes at zero intervention", m: "Mean human intervention reduced to 0.18 per episode", b: "LOW EFFORT", c: "guard" },
        ],
      },
      r3: {
        lv: "EPISODE 03 · GUARDRAILS",
        bondPct: "100%",
        bondText: "100% · user memory + physical guardrails",
        img: "./qwen%20harness/docs/stack.jpg",
        cap: "Episode 3: Recurring physical failures are eliminated by deterministic guardrails—lift-before-translate, align-down-before-yaw, and vertical retract—bringing RoboDojo to 4/4 arranging, 3/3 stacking, and 2/3 pick-and-place.",
        rows: [
          { t: "Lift-before-translate + staged release", m: "Eliminates lateral knock-overs · stacking 0/3 → 3/3", b: "GUARDRAIL", c: "guard" },
          { t: "Table-height check + align-down-before-yaw", m: "Pick-and-place re-eval 0/3 → 2/3 (5.0 → 3.67 inputs)", b: "GUARDRAIL", c: "guard" },
          { t: "Straight-elbow IK + contour docking + high-shelf", m: "R1 Pro coffee corner Q: 0 → 0.25, 0 reach faults on 302", b: "MOBILE R1", c: "guard" },
        ],
      },
    },
    zh: {
      r1: {
        lv: "第 1 局 · 采集阶段",
        bondPct: "36%",
        bondText: "36% · 已记录 1 条用户规则",
        img: "./omni%20harness/demo/Ora.jpg",
        cap: "第 1 局：操作者点选红果并交代“以后留给我、放左碗”。外壳即时执行，同时分别写入长期偏好与顺带观察到的抽屉快照。",
        rows: [
          { t: "场景快照：左上格抽屉含土豆", m: "局内情景记忆 · 局部 RGB 裁剪图 + 格位标注", b: "EPISODIC", c: "" },
          { t: "用户偏好：红果归属保留", m: "跨局长期偏好 · 右栏随时可检视、停用或删除", b: "PREFERENCE", c: "pref" },
          { t: "手别规则：后续优先使用左手", m: "严格区分单次覆写与长期规则，避免误固化", b: "PREFERENCE", c: "pref" },
        ],
      },
      r2: {
        lv: "第 2 局 · 复用阶段",
        bondPct: "74%",
        bondText: "74% · 偏好自动复用",
        img: "./qwen%20harness/docs/memory.png",
        cap: "第 2 局：切换新任务后，“优先左手”自动注入（R1 Pro 302 局自动引用 31 次），抽屉找物亦先召回旧快照，显著减少重复介入。",
        rows: [
          { t: "情景召回：跳过盲搜直达左上格", m: "单柜抽屉物品完成率达 95%（19/20）", b: "RECALLED", c: "" },
          { t: "偏好注入：左手优先策略生效", m: "跨局自动沿用，无需重复交代", b: "AUTO-APPLY", c: "pref" },
          { t: "ABC 88/100 局实现零人工介入", m: "局均人工介入次数压低至 0.18 次", b: "LOW EFFORT", c: "guard" },
        ],
      },
      r3: {
        lv: "第 3 局 · 物理护栏",
        bondPct: "100%",
        bondText: "100% · 记忆适配 + 确定性护栏",
        img: "./qwen%20harness/docs/stack.jpg",
        cap: "第 3 局：高频物理失效沉淀为确定性执行护栏——先抬后移、先朝下再转腕、分步松爪——使 RoboDojo 排列达 4/4、堆叠 3/3、拾取复测 2/3。",
        rows: [
          { t: "先抬高再横移 + 分步松爪", m: "消除平拖碰倒与悬空偏落 · 堆叠 0/3 → 3/3", b: "GUARDRAIL", c: "guard" },
          { t: "贴桌高度核对 + 先朝下再转腕", m: "拾取复测 0/3 → 2/3（输入 5.0 → 3.67 次）", b: "GUARDRAIL", c: "guard" },
          { t: "直肘逆解 + 轮廓停靠 + 高架抓取", m: "R1 Pro 咖啡角 Q: 0 → 0.25，302 全程零不可达", b: "MOBILE R1", c: "guard" },
        ],
      },
    },
  };

  // Hero sticker hover tips
  const heroTip = document.getElementById("hero-tip");
  [
    ["aleg-steer", "tip_steer"],
    ["aleg-probe", "tip_probe"],
    ["aleg-refine", "tip_refine"],
  ].forEach(([id, key]) => {
    const el = document.getElementById(id);
    el?.addEventListener("mouseenter", () => {
      if (heroTip) heroTip.textContent = i18n[lang][key];
    });
    el?.addEventListener("mouseleave", () => {
      if (heroTip) heroTip.textContent = i18n[lang].hero_tip_default;
    });
  });

  // 4. Results Replay Switcher
  const rVideo = document.getElementById("replay-video");
  const rTitle = document.getElementById("replay-title");
  const rDesc = document.getElementById("replay-desc");
  const rChips = document.getElementById("replay-chips");

  const renderReplay = (key, reloadVideo = false) => {
    curReplay = key;
    const d = replaysByLang[lang][key];
    if (!d) return;
    document.querySelectorAll("[data-replay]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.replay === key)));
    if (reloadVideo) {
      rVideo.pause();
      rVideo.poster = d.poster;
      rVideo.src = d.src;
      rVideo.load();
    }
    rTitle.textContent = d.title;
    rDesc.textContent = d.desc;
    rChips.innerHTML = d.chips.map((c) => `<span class="chip">${c}</span>`).join("");
  };

  document.querySelectorAll("[data-replay]").forEach((btn) => {
    btn.addEventListener("click", () => renderReplay(btn.dataset.replay, true));
  });

  document.querySelectorAll("[data-rspd]").forEach((btn) => {
    btn.addEventListener("click", () => {
      rVideo.playbackRate = Number(btn.dataset.rspd);
      document.querySelectorAll("[data-rspd]").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    });
  });

  // 5. Move 1: Steering
  const steerWrap = document.getElementById("steer-wrap");
  const crosshair = document.getElementById("steer-cross");
  const steerArc = document.getElementById("steer-arc");
  const steerConsole = document.getElementById("steer-console");

  const spawnRipple = (xPct, yPct) => {
    if (!steerWrap) return;
    const r = document.createElement("span");
    r.className = "ripple";
    r.style.left = xPct + "%";
    r.style.top = yPct + "%";
    steerWrap.appendChild(r);
    setTimeout(() => r.remove(), 680);
  };

  const renderSteer = (withRipple = false) => {
    const cx = Math.max(6, Math.min(94, curSteer.x));
    const cy = Math.max(10, Math.min(90, curSteer.y));
    crosshair.style.left = cx + "%";
    crosshair.style.top = cy + "%";
    if (steerArc) {
      const sx = cx < 42 ? 15 : 54;
      const sy = 64;
      const mx = (sx + cx) / 2;
      const my = Math.min(sy, cy) - 16;
      steerArc.setAttribute("d", `M ${sx} ${sy} Q ${mx} ${my} ${cx} ${cy}`);
    }
    if (withRipple) spawnRipple(cx, cy);
    const hash = Math.abs(Math.round(cx * 997 + cy * 313)).toString(16).padStart(6, "0").slice(0, 6);
    const p = curSteer.preset !== null ? steerPresetsByLang[lang][curSteer.preset] : null;
    const cmd = p ? p.cmd : lang === "en" ? "Custom workspace target" : "自定义画面点选目标";
    const oraTxt = p
      ? p.ora
      : lang === "en"
        ? "Visual features locked on current frame; redirect in 373 ms"
        : "已锁定当前帧视觉编码，373 ms 内转向新目标";
    const qwenTxt = p
      ? p.qwen
      : lang === "en"
        ? "Red box overlaid on frame copy; guardrails replan safe path"
        : "已在原图副本绘制红框，确定性护栏重新规划路径";
    const fenceLine =
      lang === "en"
        ? "[FENCE ] Interrupt received -> queued action chunks discarded (cancel P95: 8 ms)"
        : "[FENCE ] 收到中断信号 -> 已清空未执行动作队列 (cancel P95: 8 ms)";

    steerConsole.textContent = `${fenceLine}
[PIN   ] view="head"  coord=(${(cx / 100).toFixed(3)}, ${(cy / 100).toFixed(3)})  frame="f9${hash}"
[INTENT] "${cmd}"
[ORA   ] ${oraTxt}
[QWEN  ] ${qwenTxt}`;
  };

  steerWrap?.addEventListener("click", (e) => {
    const r = steerWrap.getBoundingClientRect();
    curSteer = {
      x: ((e.clientX - r.left) / r.width) * 100,
      y: ((e.clientY - r.top) / r.height) * 100,
      preset: null,
    };
    document.querySelectorAll("[data-spreset]").forEach((b) => b.setAttribute("aria-selected", "false"));
    renderSteer(true);
  });

  document.querySelectorAll("[data-spreset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.spreset);
      const p = steerPresetsByLang[lang][idx];
      if (!p) return;
      curSteer = { x: p.x, y: p.y, preset: idx };
      document.querySelectorAll("[data-spreset]").forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
      renderSteer(true);
    });
  });

  // 6. Move 2: Probing Interactive Check
  const pBtns = document.getElementById("probe-btns");
  const pScenario = document.getElementById("probe-scenario");
  const pGrid = document.getElementById("probe-grid");
  const pTip = document.getElementById("probe-tip");
  const pHearts = document.getElementById("probe-hearts");
  const qGo = document.getElementById("q-go");
  const qAsk = document.getElementById("q-ask");

  const renderProbe = (guess = null) => {
    lastGuess = guess;
    const list = probeByLang[lang];
    const cur = list[pIdx];
    pBtns.innerHTML = list
      .map((item, i) => `<button class="tab-pill" type="button" data-pb="${i}" aria-selected="${i === pIdx}">${item.label}</button>`)
      .join("");
    pBtns.querySelectorAll("[data-pb]").forEach((b) =>
      b.addEventListener("click", () => {
        pIdx = Number(b.dataset.pb);
        renderProbe(null);
      })
    );
    pScenario.textContent = cur.label;
    qGo.className = "qbtn";
    qAsk.className = "qbtn";
    if (guess) {
      const btn = guess === "go" ? qGo : qAsk;
      btn.classList.add(guess === cur.answer ? "picked-right" : "picked-wrong");
    }
    pGrid.innerHTML = cur.steps
      .map(
        (s, i) => `
      <div class="pnode ${s[3] || ""}" style="animation-delay:${i * 55}ms">
        <small>STEP 0${i + 1} · ${s[0]}</small>
        <strong>${s[1]}</strong>
        <span>${s[2]}</span>
      </div>`
      )
      .join("");
    let prefix = "";
    if (guess) {
      if (lang === "en") {
        prefix = guess === cur.answer ? "Matches Harness decision — " : "Harness chooses otherwise — ";
      } else {
        prefix = guess === cur.answer ? "与 Harness 判决一致：" : "Harness 判决不同：";
      }
    }
    pTip.textContent = prefix + cur.tip;
    pHearts.textContent = cur.hearts;
  };

  qGo?.addEventListener("click", () => renderProbe("go"));
  qAsk?.addEventListener("click", () => renderProbe("ask"));

  // 7. Move 3: Refining
  const invLv = document.getElementById("inv-lv");
  const bondText = document.getElementById("bond-text");
  const bondFill = document.getElementById("bond-fill");
  const invRows = document.getElementById("inv-rows");
  const refImg = document.getElementById("ref-img");
  const refCap = document.getElementById("ref-cap");

  const renderRef = (k) => {
    curRef = k;
    const s = refByLang[lang][k];
    invLv.textContent = s.lv;
    bondText.textContent = s.bondText;
    bondFill.style.width = s.bondPct;
    invRows.innerHTML = s.rows
      .map(
        (r, i) =>
          `<div class="inv-row" style="animation-delay:${i * 60}ms"><div><b>${r.t}</b><small>${r.m}</small></div><span class="ibadge ${r.c}">${r.b}</span></div>`
      )
      .join("");
    refImg.src = s.img;
    refCap.textContent = s.cap;
  };

  document.querySelectorAll("[data-ref]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-ref]").forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
      renderRef(btn.dataset.ref);
    });
  });

  // 8. Architecture: KV Cache Slider
  const kvSlider = document.getElementById("kv-slider");
  const kvTurn = document.getElementById("kv-turn");
  const kvBlocks = document.getElementById("kv-blocks");
  const kvLive = document.getElementById("kv-live");
  const kvRaw = document.getElementById("kv-raw");
  const kvNote = document.getElementById("kv-note");

  const renderKV = () => {
    const t = Number(kvSlider.value);
    kvTurn.textContent = `Turn ${t}`;
    const arr = [];
    if (kvMode === "ora") {
      arr.push(`<span class="ktok sys">Instruction + Text KV</span>`);
      arr.push(`<span class="ktok rec">${lang === "en" ? "Gated DeltaNet State O(1)" : "Gated DeltaNet 递归状态 O(1)"}</span>`);
      const show = Math.min(t, 16);
      for (let i = 1; i <= show; i++) {
        if (i === show) arr.push(`<span class="ktok act">T${t} 3-Cam + 5 FSQ</span>`);
        else if (i % 6 === 0) arr.push(`<span class="ktok fold">T${i} ${lang === "en" ? "Chat (kept)" : "对话轮(保留)"}</span>`);
        else arr.push(`<span class="ktok drop">T${i} ${lang === "en" ? "Action K/V evicted" : "动作K/V已回收"}</span>`);
      }
      kvLive.textContent = (1150 + Math.floor(t / 6) * 260 + 980).toLocaleString() + " tok";
      kvRaw.textContent = (1150 + t * 980).toLocaleString() + " tok";
      kvNote.textContent =
        lang === "en"
          ? "After each action turn, trim_attention() evicts full-attention K/V while Gated DeltaNet carries 30 Hz motion history; side-channel probes run in an isolated Tape()."
          : "动作轮结束后调用 trim_attention() 回收全注意力 K/V，由 Gated DeltaNet 维持 30 Hz 运动历史；侧信道探针运行在隔离的一次性 Tape() 中。";
    } else {
      arr.push(`<span class="ktok sys">System (Prefix Cache)</span>`);
      arr.push(`<span class="ktok rec">Frame 0 + Memory Cards</span>`);
      if (t > 3) arr.push(`<span class="ktok fold">T1..T${t - 3} ${lang === "en" ? "Folded JSON" : "折叠紧凑 JSON"}</span>`);
      for (let i = Math.max(1, t - 2); i <= t; i++) {
        arr.push(`<span class="ktok act">T${i} RGB + Pose + JSON</span>`);
      }
      arr.push(`<span class="ktok drop">${lang === "en" ? "Prior <think> stripped (0 tok)" : "历史 <think> 已剥离 (0 tok)"}</span>`);
      kvLive.textContent = Math.min(9200, 2100 + Math.min(t, 3) * 1650 + Math.max(0, t - 3) * 42).toLocaleString() + " tok";
      kvRaw.textContent = (2100 + t * 2650).toLocaleString() + " tok";
      kvNote.textContent =
        lang === "en"
          ? "ActionWindow keeps frame 0 plus the 3 most recent frames, folds earlier steps into compact JSON, strips historical <think> traces, and shares prefixes via per-episode cache_salt."
          : "ActionWindow 固定保留首帧与最近 3 帧，旧动作折成紧凑位移 JSON 并剥离历史思考，vLLM 借助每局独立 cache_salt 复用前缀。";
    }
    kvBlocks.innerHTML = arr.join("");
  };

  document.querySelectorAll("[data-kv]").forEach((btn) => {
    btn.addEventListener("click", () => {
      kvMode = btn.dataset.kv;
      document.querySelectorAll("[data-kv]").forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
      renderKV();
    });
  });
  kvSlider?.addEventListener("input", renderKV);

  // 9. Language Switcher (EN default, ZH top-lab toggle)
  const applyLang = (nextLang) => {
    lang = nextLang;
    document.documentElement.lang = lang === "en" ? "en" : "zh-CN";
    document.title = i18n[lang].title;
    document.querySelectorAll("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const v = i18n[lang][el.dataset.i18n];
      if (v !== undefined) el.textContent = v;
    });
    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      const v = i18n[lang][el.dataset.i18nHtml];
      if (v !== undefined) el.innerHTML = v;
    });
    renderReplay(curReplay, false);
    renderSteer(false);
    renderProbe(lastGuess);
    renderRef(curRef);
    renderKV();
  };

  document.querySelectorAll("[data-lang]").forEach((btn) => {
    btn.addEventListener("click", () => applyLang(btn.dataset.lang));
  });

  // Initial render (EN)
  applyLang("en");
})();
