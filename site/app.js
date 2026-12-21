(() => {
  // 0. Animated Pixel Starfield (TwinRUA cosmic canvas)
  const canvas = document.getElementById("star-canvas");
  if (canvas) {
    const ctx = canvas.getContext("2d");
    let stars = [];
    const colors = ["#f3f1ea", "#b8d9cf", "#c9bddd", "#f2dfa1", "#a8c8db", "#edbfad"];
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      const n = Math.min(180, Math.floor((canvas.width * canvas.height) / 9000));
      stars = Array.from({ length: n }, () => ({
        x: Math.floor(Math.random() * canvas.width),
        y: Math.floor(Math.random() * canvas.height),
        s: Math.random() < 0.22 ? 3 : 2,
        c: colors[Math.floor(Math.random() * colors.length)],
        phase: Math.random() * Math.PI * 2,
        speed: 0.6 + Math.random() * 1.4,
      }));
    };
    resize();
    window.addEventListener("resize", resize);
    const draw = (t) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const sec = t * 0.001;
      for (const st of stars) {
        const a = 0.28 + 0.72 * (Math.sin(sec * st.speed + st.phase) > 0 ? 1 : 0.35);
        ctx.globalAlpha = a;
        ctx.fillStyle = st.c;
        ctx.fillRect(st.x, st.y, st.s, st.s);
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  }

  // 1. Floating HUD Nav visibility + active section tracking
  const hud = document.getElementById("hud-nav");
  const hudLinks = [...document.querySelectorAll(".hud-nav a")];
  const chapters = [...document.querySelectorAll("section[data-nav]")];
  const onScroll = () => {
    const show = window.scrollY > window.innerHeight * 0.58;
    hud?.classList.toggle("visible", show);
    let cur = "story";
    for (const c of chapters) {
      if (c.getBoundingClientRect().top <= 180) cur = c.id;
    }
    hudLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + cur));
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // 2. Results Replay Theater
  const replays = {
    stack: {
      src: "./qwen%20harness/demo/Qwen-Stack.mp4",
      poster: "./qwen%20harness/docs/stack.jpg",
      title: "STAGE CLEAR · 一次框选三层积木堆叠（48s）",
      desc: "裸模型在 RoboDojo 堆叠上 0/3 全军覆没。开启联机后，你在头部画面框住黄块并说一句“黑块打底，先放黄块，再叠紫块”，Qwen 27B 连续 17 个动作顺畅通关并双臂复位。",
      chips: ["Qwen 27B · FlashRobo", "1 次框选输入", "Baseline 0/3 → 3/3", "耗时 -62%"],
    },
    pref: {
      src: "./omni%20harness/demo/Ora.mp4",
      poster: "./omni%20harness/demo/Ora.jpg",
      title: "BOND UP · 听懂你的习惯，记住红色水果留给你（61s）",
      desc: "说一句“以后把这个留给我”并点中红果，机器人不会瞎猜，先简短反问“用哪个碗？”，答完立刻执行并把你的个人偏好写进长期存档，下次直接按你的习惯做。",
      chips: ["Ora 9B · 30 Hz", "主动探测提问", "长期偏好存档", "零特权真值"],
    },
    swap: {
      src: "./omni%20harness/demo/Point.mp4",
      poster: "./omni%20harness/demo/Ora.jpg",
      title: "INSTANT STEER · 红果空中 864 ms 临时换碗（30s 原速）",
      desc: "右手已经夹起红果来到紫碗上方，松手前你临时改变主意改点左边粉碗——Harness 瞬间截停旧轨迹，不到 1 秒钟机械臂直接拐弯把红果放进粉碗。",
      chips: ["Ora 9B · 原速无剪辑", "864 ms 空中改向", "随时打断重规划"],
    },
    long: {
      src: "./omni%20harness/demo/Demo4.mp4",
      poster: "./omni%20harness/demo/Demo4.jpg",
      title: "CO-OP RUN · 多轮长程任务持续配合（116s）",
      desc: "展示长程操作里点击指认、文字纠偏、状态观测与情景记忆协同发挥作用的完整联机过程。",
      chips: ["长程多轮协作", "三路相机视角", "记忆可回溯"],
    },
  };

  const rVideo = document.getElementById("replay-video");
  const rTitle = document.getElementById("replay-title");
  const rDesc = document.getElementById("replay-desc");
  const rChips = document.getElementById("replay-chips");

  document.querySelectorAll("[data-replay]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const d = replays[btn.dataset.replay];
      if (!d) return;
      document.querySelectorAll("[data-replay]").forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
      rVideo.pause();
      rVideo.poster = d.poster;
      rVideo.src = d.src;
      rVideo.load();
      rTitle.textContent = d.title;
      rDesc.textContent = d.desc;
      rChips.innerHTML = d.chips.map((c) => `<span class="chip">${c}</span>`).join("");
    });
  });

  document.querySelectorAll("[data-rspd]").forEach((btn) => {
    btn.addEventListener("click", () => {
      rVideo.playbackRate = Number(btn.dataset.rspd);
      document.querySelectorAll("[data-rspd]").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    });
  });

  // 3. PILLAR 1: STEERING Interactive Click-on-Table Sandbox
  const steerWrap = document.getElementById("steer-wrap");
  const crosshair = document.getElementById("steer-cross");
  const steerConsole = document.getElementById("steer-console");
  const steerPresets = [
    { name: "点紫色积木", x: 33, y: 40, cmd: "先拿紫色这块", ora: "373 ms 复用视觉特征算出抓取轨迹", qwen: "原帧画红框 + 译成 'Grasp the marked purple block'" },
    { name: "点黑色积木打底", x: 22, y: 40, cmd: "黑块打底放中间", ora: "丢弃未执行 chunk，375 ms 转向黑块", qwen: "Visual Prompting 标定底座坐标 + 护栏先抬再移" },
    { name: "点白色积木", x: 19, y: 49, cmd: "贴桌面轻夹白块", ora: "腕部视角补拍确认，避免碰翻邻块", qwen: "开启低位贴桌核对 + 先朝下再转腕" },
  ];

  const updateSteer = (xPct, yPct, label, oraTxt, qwenTxt) => {
    const cx = Math.max(6, Math.min(94, xPct));
    const cy = Math.max(10, Math.min(90, yPct));
    crosshair.style.left = cx + "%";
    crosshair.style.top = cy + "%";
    const nx = (cx / 100).toFixed(3);
    const ny = (cy / 100).toFixed(3);
    const hash = Math.abs(Math.round(cx * 997 + cy * 313)).toString(16).padStart(6, "0").slice(0, 6);
    steerConsole.textContent =
`[FENCE ] Esc / Click detected -> 旧动作段已丢弃 (cancel P95: 8 ms)
[PIN   ] view="head"  norm=(${nx}, ${ny})  frame_sha="f9${hash}"
[INTENT] "${label}"
[ORA   ] ${oraTxt}
[QWEN  ] ${qwenTxt}`;
  };

  steerWrap?.addEventListener("click", (e) => {
    const rect = steerWrap.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    document.querySelectorAll("[data-spreset]").forEach((b) => b.setAttribute("aria-selected", "false"));
    updateSteer(
      xPct,
      yPct,
      "自定义画面指认目标",
      "已锁定当前帧视觉特征，373 ms 内转向你刚点的位置",
      "已在原图副本绘制白边红框，重规划安全接近路径"
    );
  });

  document.querySelectorAll("[data-spreset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = steerPresets[Number(btn.dataset.spreset)];
      if (!p) return;
      document.querySelectorAll("[data-spreset]").forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
      updateSteer(p.x, p.y, p.cmd, p.ora, p.qwen);
    });
  });
  updateSteer(steerPresets[0].x, steerPresets[0].y, steerPresets[0].cmd, steerPresets[0].ora, steerPresets[0].qwen);

  // 4. PILLAR 2: PROBING Interactive Gate Game
  const probeData = [
    {
      label: "“拿一份给我，哪份都行”",
      s1: ["意图路由", "G · 已授权任选", "route = 'G'"],
      s2: ["去偏复核", "无需追问人类", "AUTONOMY < -1.0"],
      s3: ["反事实检查", "跳过", "0 打扰成本"],
      s4: ["行动判决", "直接执行 (GO)", "不弹窗 · 保持流畅", "verdict-go"],
      hearts: "♥♥ (剩余 2/2 次提问额度)",
      tip: "结论：用户已经明确授权由机器人决定，绝不废话弹窗。",
    },
    {
      label: "“把我的那份留着，其他寄走”",
      s1: ["双路路由", "U · 缺私人归属", "ROUTE + WITNESS = U"],
      s2: ["A/B 互换去偏", "正反序消偏置", "logit margin = +3.42"],
      s3: ["反事实价值", "答复不同会改行动", "REVIEW => 'Y'"],
      s4: ["行动判决", "停下发问 (ASK)", "“哪一份是你的？”", "verdict-ask"],
      hearts: "♥♡ (消耗 1 次 · 剩余 1/2)",
      tip: "结论：私人归属靠看图猜不出来，猜错会寄错东西，必须简短问一句。",
    },
    {
      label: "“把那个拿过来”",
      s1: ["意图路由", "V · 缺失指向手势", "route = 'V'"],
      s2: ["指代复核", "无具体区分特征", "POINTING => 'Y'"],
      s3: ["情景记忆", "检索旧照片未命中", "hint = None"],
      s4: ["行动判决", "请人点选 (ASK)", "“你指的是画面里哪个？”", "verdict-ask"],
      hearts: "♥♡ (消耗 1 次 · 剩余 1/2)",
      tip: "结论：指令缺空间指代且历史画面无记录，拉起画面请人轻点一下即可。",
    },
    {
      label: "物理现场：合爪后间距 0.0 cm",
      s1: ["Ledger 账本", "抓取任务模式", "mode = grasping"],
      s2: ["持物区间校验", "未检测到物体厚度", "contact = False"],
      s3: ["防骚扰门控", "非按压/推物且余步足", "key='grasp' 首次触发"],
      s4: ["行动判决", "请求复核 (ASK)", "“未抓稳，请看腕部标新抓点”", "verdict-ask"],
      hearts: "♥♡ (消耗 1 次 · 剩余 1/2)",
      tip: "结论：对低频推理模型用零开销物理账本做探测，空抓滑落立刻止损。",
    },
    {
      label: "物理现场：按按钮任务合爪前进",
      s1: ["Ledger 账本", "按压任务模式", "mode = pressing"],
      s2: ["空抓检测门控", "按压天然闭合手指", "empty_check = OFF"],
      s3: ["停滞/振荡检查", "位姿正常推进", "stalls = 0"],
      s4: ["行动判决", "静默放行 (GO)", "不误报 · 继续执行", "verdict-go"],
      hearts: "♥♥ (剩余 2/2 次提问额度)",
      tip: "结论：门控识别出这是按按钮任务，自动关闭空抓报警，避免误打扰。",
    },
  ];

  const pCasesEl = document.getElementById("probe-cases");
  const pStageEl = document.getElementById("probe-stage");
  const pHeartsEl = document.getElementById("probe-hearts");
  const pTipEl = document.getElementById("probe-tip");
  let activeProbe = 1;

  const renderProbe = () => {
    pCasesEl.innerHTML = probeData
      .map((d, i) => `<button class="pcase" type="button" data-pc="${i}" aria-selected="${i === activeProbe}">${d.label}</button>`)
      .join("");
    pCasesEl.querySelectorAll("[data-pc]").forEach((b) =>
      b.addEventListener("click", () => {
        activeProbe = Number(b.dataset.pc);
        renderProbe();
      })
    );
    const cur = probeData[activeProbe];
    pStageEl.innerHTML = [cur.s1, cur.s2, cur.s3, cur.s4]
      .map(
        (n, i) => `
      <div class="pnode ${n[3] || ""}">
        <small>CHECK 0${i + 1} · ${n[0]}</small>
        <strong>${n[1]}</strong>
        <span>${n[2]}</span>
      </div>`
      )
      .join("");
    pHeartsEl.textContent = cur.hearts;
    pTipEl.textContent = cur.tip;
  };
  renderProbe();

  // 5. PILLAR 3: REFINING (Day 1 -> Day 3 Personality & Skill Level-Up)
  const refineStages = {
    r1: {
      level: "LV.1 · 初次联机",
      shot: "./omni%20harness/demo/Ora.jpg",
      shotCap: "第 1 轮：你在界面里指认红果并说明“以后把红色水果留给我、放进左边粉碗”。机器人当场完成，并把这条规则和刚刚看过的抽屉画面同时存入记忆背包。",
      items: [
        { title: "记下环境线索：左上格抽屉有土豆", meta: "局内情景记忆 · 附带局部 RGB 照片", badge: "EPISODIC", cls: "" },
        { title: "记下你的个性：红色水果留给主人", meta: "跨局长期偏好 · 可在右栏随时停用或删除", badge: "PREFERENCE", cls: "pref" },
        { title: "记下习惯手别：以后优先用左手", meta: "跨局长期偏好 · 严格区分「这次」与「以后」", badge: "PREFERENCE", cls: "pref" },
      ],
    },
    r2: {
      level: "LV.2 · 懂你习惯（自动复用）",
      shot: "./qwen%20harness/docs/memory.png",
      shotCap: "第 2 轮：换了新任务，机器人自动从偏好面板召回“以后优先用左手”（在 R1 Pro 302 局里实测自动引用 31 次），找土豆时也先召回左上格旧照片——需要你开口的次数大幅下降。",
      items: [
        { title: "自动命中情景记忆：跳过盲搜，直奔左上格", meta: "单柜抽屉物品完成率已达 95%（19/20）", badge: "RECALLED", cls: "" },
        { title: "自动沿用长期偏好：全程左手优先", meta: "R1 Pro 302 局自动引用 31 次 · 无需重复交代", badge: "AUTO-APPLIED", cls: "pref" },
        { title: "88/100 局实现零人工输入过关", meta: "ABC 100 局实测平均介入压到 0.18 次/局", badge: "LOW FRICTION", cls: "guard" },
      ],
    },
    r3: {
      level: "LV.3 · 动作精修（稳准通关）",
      shot: "./qwen%20harness/docs/stack.jpg",
      shotCap: "第 3 轮：除了懂你个性，Harness 还把历史踩坑固化成确定性执行护栏——先抬高再横移、先朝下再转腕、松爪后直提防带偏，直接把 RoboDojo 排列 4/4、堆叠 3/3、拾取新护栏拉到 2/3。",
      items: [
        { title: "先抬高再横移 + 分步松爪", meta: "消除平拖撞倒积木与悬空松爪 · 堆叠 0/3 → 3/3", badge: "GUARDRAIL", cls: "guard" },
        { title: "贴桌高度核对 + 先朝下再转腕", meta: "拾取独立复测 0/3 → 2/3，输入 5.0 → 3.67 次", badge: "GUARDRAIL", cls: "guard" },
        { title: "直肘逆解 + 轮廓停靠 + 高架抓取", meta: "R1 Pro 咖啡角 Q = 0 → 0.25，302 全程 0 次未到位", badge: "MOBILE R1", cls: "guard" },
      ],
    },
  };

  const invLevel = document.getElementById("inv-level");
  const invList = document.getElementById("inv-list");
  const refImg = document.getElementById("ref-img");
  const refCap = document.getElementById("ref-cap");

  const renderRefine = (key) => {
    const s = refineStages[key];
    invLevel.textContent = s.level;
    invList.innerHTML = s.items
      .map(
        (it) => `
      <div class="inv-item">
        <div><b>${it.title}</b><small>${it.meta}</small></div>
        <span class="inv-badge ${it.cls}">${it.badge}</span>
      </div>`
      )
      .join("");
    refImg.src = s.shot;
    refCap.textContent = s.shotCap;
  };

  document.querySelectorAll("[data-ref]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-ref]").forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
      renderRefine(btn.dataset.ref);
    });
  });
  renderRefine("r1");

  // 6. TECH: Live KV Cache Slider
  let kvMode = "ora";
  const kvSlider = document.getElementById("kv-slider");
  const kvTurn = document.getElementById("kv-turn");
  const kvBlocks = document.getElementById("kv-blocks");
  const kvLive = document.getElementById("kv-live");
  const kvRaw = document.getElementById("kv-raw");
  const kvExplain = document.getElementById("kv-explain");

  const renderKV = () => {
    const t = Number(kvSlider.value);
    kvTurn.textContent = `Turn ${t}`;
    const arr = [];
    if (kvMode === "ora") {
      arr.push(`<span class="ktok sys">Instruction + Text KV</span>`);
      arr.push(`<span class="ktok rec">Gated DeltaNet 递归状态 O(1)</span>`);
      const show = Math.min(t, 16);
      for (let i = 1; i <= show; i++) {
        if (i === show) arr.push(`<span class="ktok act">T${t} 3-Cam + 5 FSQ</span>`);
        else if (i % 6 === 0) arr.push(`<span class="ktok fold">T${i} 对话轮(保留)</span>`);
        else arr.push(`<span class="ktok drop">T${i} 动作K/V已回收</span>`);
      }
      const live = 1150 + Math.floor(t / 6) * 260 + 980;
      const raw = 1150 + t * 980;
      kvLive.textContent = live.toLocaleString() + " tok";
      kvRaw.textContent = raw.toLocaleString() + " tok";
      kvExplain.textContent = "Ora 9B 每轮动作结束后用 trim_attention() 裁剪全注意力 K/V，仅由 DeltaNet 递归状态延续 30 Hz 运动历史；侧信道提问走一次性 Tape()，绝不污染主控缓存。";
    } else {
      arr.push(`<span class="ktok sys">System (Prefix Cache)</span>`);
      arr.push(`<span class="ktok rec">Frame 0 + Cards</span>`);
      if (t > 3) arr.push(`<span class="ktok fold">T1..T${t - 3} 折成紧凑 JSON</span>`);
      for (let i = Math.max(1, t - 2); i <= t; i++) {
        arr.push(`<span class="ktok act">T${i} RGB + Pose + JSON</span>`);
      }
      arr.push(`<span class="ktok drop">历史 &lt;think&gt; 已剥离 (0 tok)</span>`);
      const live = Math.min(9200, 2100 + Math.min(t, 3) * 1650 + Math.max(0, t - 3) * 42);
      const raw = 2100 + t * 2650;
      kvLive.textContent = live.toLocaleString() + " tok";
      kvRaw.textContent = raw.toLocaleString() + " tok";
      kvExplain.textContent = "Qwen 27B 通过 ActionWindow 固定保留首帧 + 最近 3 帧原图，旧步骤压成纯文本位移 JSON 并强制 preserve_thinking=False，配合 vLLM cache_salt 复用前缀。";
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
  renderKV();
})();
