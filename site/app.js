(() => {
  // 0. Reading progress bar + active nav/TOC highlighting
  const progressBar = document.getElementById("progress-bar");
  const topLinks = [...document.querySelectorAll(".topnav a")];
  const tocLinks = [...document.querySelectorAll(".toc-list a")];
  const allTargets = [...document.querySelectorAll("section[id], article[id]")];
  const tocTargets = [...document.querySelectorAll("article[id]")];

  const updateScroll = () => {
    const h = document.documentElement.scrollHeight - window.innerHeight;
    const pct = h > 0 ? Math.min(100, Math.max(0, (window.scrollY / h) * 100)) : 0;
    if (progressBar) progressBar.style.width = pct + "%";

    let curTop = "top";
    for (const el of allTargets) {
      if (el.getBoundingClientRect().top <= 160) curTop = el.id;
    }
    topLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + curTop));

    let curToc = tocTargets[0]?.id || "why";
    for (const el of tocTargets) {
      if (el.getBoundingClientRect().top <= 200) curToc = el.id;
    }
    tocLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + curToc));
  };
  window.addEventListener("scroll", updateScroll, { passive: true });
  updateScroll();

  // 1. Hero Synchronized Dual-Video Controls
  const hvOra = document.getElementById("hero-v-ora");
  const hvQwen = document.getElementById("hero-v-qwen");
  const hToggle = document.getElementById("hero-toggle");
  const hScrub = document.getElementById("hero-scrub");
  const hTime = document.getElementById("hero-time");

  const syncPlayState = () => {
    const paused = hvOra.paused && hvQwen.paused;
    hToggle.textContent = paused ? "▶ 播放双路" : "❚❚ 暂停双路";
  };

  hToggle?.addEventListener("click", () => {
    if (hvOra.paused) {
      hvOra.play().catch(() => {});
      hvQwen.play().catch(() => {});
    } else {
      hvOra.pause();
      hvQwen.pause();
    }
    syncPlayState();
  });

  hvOra?.addEventListener("timeupdate", () => {
    if (!hvOra.duration) return;
    const ratio = hvOra.currentTime / hvOra.duration;
    hScrub.value = String(Math.round(ratio * 100));
    hTime.textContent = `${hvOra.currentTime.toFixed(1)}s / ${hvOra.duration.toFixed(0)}s`;
  });

  hScrub?.addEventListener("input", () => {
    const r = Number(hScrub.value) / 100;
    if (hvOra.duration) hvOra.currentTime = r * hvOra.duration;
    if (hvQwen.duration) hvQwen.currentTime = r * hvQwen.duration;
  });

  // 2. Ora-style Filterable Gallery Explorer
  const episodes = [
    {
      id: "qwen-stack",
      cat: ["qwen", "interrupt"],
      title: "三层积木堆叠 · 一次框选 17 动作通关",
      short: "三层积木堆叠",
      meta: "Qwen 27B · 48s · 1080p60",
      src: "./qwen%20harness/demo/Qwen-Stack.mp4",
      thumb: "./qwen%20harness/docs/stack.jpg",
      tags: [["qwen", "FlashRobo-27B-NVFP4"], ["human", "1 次框选输入"], ["", "17 动作 · 原生通关"]],
      desc: "头部画面拖框选中黄块，附一句“黑块打底，先放黄块，再叠紫块”，模型连续完成 17 个动作与双臂复位，原生评测器判定成功。",
    },
    {
      id: "ora-pref",
      cat: ["ora", "memory"],
      title: "水果分餐 · 主动提问与跨局偏好记忆",
      short: "水果分餐 · 偏好记忆",
      meta: "Ora 9B · 61s · 30 Hz",
      src: "./omni%20harness/demo/Ora.mp4",
      thumb: "./omni%20harness/demo/Ora.jpg",
      tags: [["ora", "Ora-BF16 (9B)"], ["human", "主动确认 · 偏好写入"], ["", "零特权真值"]],
      desc: "人发一句“以后把这个留给我”并点中红果，Harness 判断缺少目标容器后简短追问“用哪个碗？”，随后持久化偏好并在后续自动复用。",
    },
    {
      id: "ora-point",
      cat: ["ora", "interrupt"],
      title: "红果换碗 · 空中打断与 864 ms 实时改向",
      short: "红果换碗 · 空中改向",
      meta: "Ora 9B · 30s 原速",
      src: "./omni%20harness/demo/Point.mp4",
      thumb: "./omni%20harness/demo/Ora.jpg",
      tags: [["ora", "Ora-BF16 (9B)"], ["human", "864 ms 空中改向"], ["", "原速无剪辑"]],
      desc: "右手夹起红果到达紫碗上方、松手前临时改点左侧粉碗，Harness 立即丢弃未执行动作 chunk 并重规划，顺畅改放粉碗。",
    },
    {
      id: "ora-demo4",
      cat: ["ora", "memory"],
      title: "多轮长程协作 · 实时打断与记忆复核",
      short: "多轮长程协作",
      meta: "Ora 9B · 116s",
      src: "./omni%20harness/demo/Demo4.mp4",
      thumb: "./omni%20harness/demo/Demo4.jpg",
      tags: [["ora", "Ora-BF16 (9B)"], ["", "三路相机同步"], ["human", "随时打断"]],
      desc: "完整呈现长程任务中实时点击指认、随时文字改口、查看动作词元与记忆召回的交互全过程。",
    },
    {
      id: "ora-demo2",
      cat: ["ora", "interrupt"],
      title: "双臂实时纠偏 · 阶段二对比实录",
      short: "双臂实时纠偏",
      meta: "Ora 9B · Demo 2",
      src: "./omni%20harness/demo/Demo2.mp4",
      thumb: "./omni%20harness/demo/Demo2.jpg",
      tags: [["ora", "Ora-BF16 (9B)"], ["", "双臂 YAM"], ["human", "画面指认"]],
      desc: "演示实时点选绑定原帧坐标、避免因画面刷新导致指偏的稳定交互过程。",
    },
    {
      id: "ora-demo3",
      cat: ["ora", "memory"],
      title: "长程场景复核 · 阶段三实录",
      short: "长程场景复核",
      meta: "Ora 9B · Demo 3",
      src: "./omni%20harness/demo/Demo3.mp4",
      thumb: "./omni%20harness/demo/Demo3.jpg",
      tags: [["ora", "Ora-BF16 (9B)"], ["", "情景记忆"], ["", "零特权真值"]],
      desc: "在复杂桌面与多物体场景中，通过局部视觉线索与按需确认维持长程任务推进。",
    },
  ];

  const gVideo = document.getElementById("gal-video");
  const gTitle = document.getElementById("gal-title");
  const gTags = document.getElementById("gal-tags");
  const gDesc = document.getElementById("gal-desc");
  const gList = document.getElementById("gal-list");
  let activeEp = episodes[0].id;
  let activeCat = "all";

  const selectEpisode = (ep) => {
    activeEp = ep.id;
    gVideo.pause();
    gVideo.poster = ep.thumb;
    gVideo.src = ep.src;
    gVideo.load();
    gTitle.textContent = ep.title;
    gDesc.textContent = ep.desc;
    gTags.innerHTML = ep.tags
      .map(([kind, text]) => `<span class="mtag${kind ? " mtag-" + kind : ""}">${text}</span>`)
      .join("");
    renderGalList();
  };

  const renderGalList = () => {
    const visible = activeCat === "all" ? episodes : episodes.filter((e) => e.cat.includes(activeCat));
    gList.innerHTML = visible
      .map(
        (ep) => `
        <button class="gal-item" type="button" data-ep="${ep.id}" aria-selected="${ep.id === activeEp}">
          <img src="${ep.thumb}" alt="${ep.short}" />
          <div>
            <strong>${ep.short}</strong>
            <small>${ep.meta}</small>
          </div>
        </button>`
      )
      .join("");
    gList.querySelectorAll("[data-ep]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ep = episodes.find((x) => x.id === btn.dataset.ep);
        if (ep) selectEpisode(ep);
      });
    });
  };

  document.querySelectorAll("[data-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCat = btn.dataset.cat;
      document.querySelectorAll("[data-cat]").forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
      const visible = activeCat === "all" ? episodes : episodes.filter((e) => e.cat.includes(activeCat));
      if (visible.length && !visible.some((e) => e.id === activeEp)) {
        selectEpisode(visible[0]);
      } else {
        renderGalList();
      }
    });
  });

  document.querySelectorAll("[data-speed]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const spd = Number(btn.dataset.speed);
      gVideo.playbackRate = spd;
      document.querySelectorAll("[data-speed]").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    });
  });

  renderGalList();

  // 3. Interactive 5-Stage Episode Walkthrough (Unified-RUA style)
  const walkthroughs = {
    drawer: [
      {
        label: "初始搜索",
        title: "01 · 正常开柜，零打扰执行",
        img: "./omni%20harness/demo/Ora.jpg",
        body: "Ora 9B 以 30 Hz 连续输出 5 步双臂 FSQ 动作词元。目标明确时，Harness 路由返回 G（Go），完全不打断主控流。",
        trace: `[turn 01] route(ROUTE) => <span class="hl-ora">G (Go)</span>\n[motor ] 5 FSQ tokens -> 5×20 bimanual delta\n[kv    ] trim_attention() -> Full-Attn K/V evicted\n[state ] DeltaNet recurrent motor history kept`,
      },
      {
        label: "顺带记线索",
        title: "02 · 情景记忆自动记下顺带看到的物体",
        img: "./qwen%20harness/docs/memory.png",
        body: "找第一个目标打开左上格抽屉时，Harness 在侧信道轻量记录该格出现的物品局部照片与方位，不污染主控 Motor Tape。",
        trace: `[episodic] photo_saved: drawer="top_left"\n[sight   ] seen="potato (verified RGB crop)"\n[cache   ] Policy.chat() ran on disposable Tape()\n[motor   ] main KV unaffected (0 extra tokens)`,
      },
      {
        label: "发现偏航",
        title: "03 · 切目标后准备错开右柜，记忆召回拦截",
        img: "./omni%20harness/demo/Ora.jpg",
        body: "后面轮到找土豆时左上格已经合上。Ora 准备转向右边开柜，Harness 查到之前拍过的左上格线索并与当前计划比对出冲突。",
        trace: `[memory  ] memory.lookup("potato") => <span class="hl-ora">HIT (top_left)</span>\n[check   ] ALIGNMENT(plan="open right", mem="top_left") => Y\n[fence   ] <span class="hl-human">halt queued chunks (cancel P95: 8 ms)</span>`,
      },
      {
        label: "极简确认",
        title: "04 · 弹出旧照片，人按一次回车或点一下画面",
        img: "./qwen%20harness/docs/point.png",
        body: "界面展示刚才拍到的局部照片并简短询问，或允许人直接在腕部/头部画面轻点目标；点选同时绑定原帧哈希戳防止错位。",
        trace: `[ask     ] "先按之前左上格的照片找吗？" (budget 1/2)\n[human   ] <span class="hl-human">Confirm / Pin(view=left_wrist, x=0.41, y=0.53)</span>\n[focus   ] vision grid hash matched -> cache reused`,
      },
      {
        label: "373 ms 改向",
        title: "05 · 快路径 373 ms 算出新动作，直接转向目标",
        img: "./qwen%20harness/docs/desktop.png",
        body: "依托 focus.py 视觉特征复用快路径，从收到点选到 Ora 产出新动作平均仅 373 ms（15 次实测全部 < 400 ms），双臂直接改开左上格拿回目标。",
        trace: `[latency ] point -> new action: <span class="hl-ora">373 ms</span> (wrist 375 ms)\n[latency ] point -> sim step 1: 911 ms\n[result  ] <span class="hl-qwen">ABC pair flipped 0 -> 1 (0 regressions)</span>`,
      },
    ],
    stack: [
      {
        label: "首帧锚定",
        title: "01 · System + Frame 0 锚点建立前缀缓存",
        img: "./qwen%20harness/docs/desktop.png",
        body: "FlashRobo-27B-NVFP4 + DFlash2 在单张 5090 启动。System Prompt 与首帧多路画面、物体参考卡锁定为不可变前缀，通过每局随机 cache_salt 在 vLLM 中高效复用。",
        trace: `[vllm   ] model=DCTR/FlashRobo-27B-NVFP4 + DFlash2\n[prefix ] System + Frame_0 + object cards pinned\n[salt   ] per-episode cache_salt isolated\n[budget ] live<=9,600 tok | episode<=128,000 tok`,
      },
      {
        label: "拖框+中文",
        title: "02 · 头部画面框住黄块，一句话交代堆叠顺序",
        img: "./qwen%20harness/docs/point.png",
        body: "人在头部画面拖框选中黄块并输入“黑块打底，先放黄块，再叠紫块”。Harness 在送给模型的 RGB 副本上直接画白边红框，并将中文译成模型训练分布内的英文短句。",
        trace: `[pin    ] <span class="hl-human">Box(view=head, x1=0.22, y1=0.41, x2=0.28, y2=0.48)</span>\n[visual ] draw white-bordered red box on RGB copy\n[lang   ] translate ZH -> concise EN operator plan`,
      },
      {
        label: "滑窗折叠",
        title: "03 · 长程执行不爆上下文，历史思考强制剥离",
        img: "./qwen%20harness/docs/memory.png",
        body: "ActionWindow 始终只留首帧与最近 3 帧原图，超过窗口的旧步骤折成紧凑位移 JSON；严格开启 preserve_thinking=False，历史 <think> 占 0 token。",
        trace: `[window ] kept frames = [0, 9, 10, 11]\n[folded ] steps 1..8 -> compact L/R delta JSON\n[check  ] history_reasoning_tokens == <span class="hl-qwen">0 (verified)</span>`,
      },
      {
        label: "物理护栏",
        title: "04 · 确定性物理护栏挡住碰撞与悬空松爪",
        img: "./qwen%20harness/docs/stack.jpg",
        body: "大模型吐出的厘米级 JSON 位移经过 motion.py 护栏校验：持物横移前先抬到安全高度、下降与松爪拆分、松爪后直提防带偏积木；若被 max_tokens 截断则原帧自动重试一次。",
        trace: `[guard  ] <span class="hl-qwen">lift_before_translate: OK (+clearance)</span>\n[guard  ] split_descend_and_release: OK\n[ledger ] stalls=0, slips=0, oscillation=False`,
      },
      {
        label: "17 步通关",
        title: "05 · 17 个动作完成三层堆叠与双臂复位",
        img: "./qwen%20harness/docs/stack.jpg",
        body: "全程仅 1 次框选输入，模型连续执行 17 个动作、91 个控制步达成 RoboDojo 原生成功判定；11 对扩样里堆叠 3/3、排列 4/4，局均耗时反降 38%。",
        trace: `[eval   ] <span class="hl-qwen">RoboDojo stack_blocks: SUCCESS (17 moves)</span>\n[pairs  ] Baseline 0/3 -> +Harness <span class="hl-qwen">3/3</span>\n[time   ] 737.4 s -> 280.3 s (-62%)`,
      },
    ],
  };

  let activeWalk = "drawer";
  let activeStage = 0;
  const stageStrip = document.getElementById("stage-strip");
  const wsImg = document.getElementById("ws-img");
  const wsTitle = document.getElementById("ws-title");
  const wsBody = document.getElementById("ws-body");
  const wsTrace = document.getElementById("ws-trace");

  const renderWalk = () => {
    const arr = walkthroughs[activeWalk];
    stageStrip.innerHTML = arr
      .map(
        (st, i) => `
        <button class="st-card" type="button" data-st="${i}" aria-selected="${i === activeStage}">
          <small>0${i + 1}</small>
          <strong>${st.label}</strong>
        </button>`
      )
      .join("");
    stageStrip.querySelectorAll("[data-st]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeStage = Number(btn.dataset.st);
        renderWalk();
      });
    });
    const cur = arr[activeStage];
    wsImg.src = cur.img;
    wsTitle.textContent = cur.title;
    wsBody.textContent = cur.body;
    wsTrace.innerHTML = cur.trace;
  };

  document.querySelectorAll("[data-wk]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeWalk = btn.dataset.wk;
      activeStage = 0;
      document.querySelectorAll("[data-wk]").forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
      renderWalk();
    });
  });
  renderWalk();

  // 4. Live Interactive KV Cache & Context Inspector
  let kvMode = "ora";
  const kvSlider = document.getElementById("kv-slider");
  const kvTurnVal = document.getElementById("kv-turn-val");
  const kvBlocks = document.getElementById("kv-blocks");
  const kvLive = document.getElementById("kv-live");
  const kvNaive = document.getElementById("kv-naive");
  const kvNote = document.getElementById("kv-note");

  const renderKV = () => {
    const turn = Number(kvSlider.value);
    kvTurnVal.textContent = `Turn ${turn}`;
    const blocks = [];

    if (kvMode === "ora") {
      blocks.push(`<span class="tok tok-sys">Prompt + Text KV</span>`);
      blocks.push(`<span class="tok tok-state">DeltaNet 递归状态 (固定 O(1))</span>`);
      const showN = Math.min(turn, 18);
      for (let i = 1; i <= showN; i++) {
        if (i === showN) {
          blocks.push(`<span class="tok tok-active">T${turn} 3-Cam + 5 FSQ</span>`);
        } else if (i % 7 === 0) {
          blocks.push(`<span class="tok tok-fold">T${i} 交互文字(保留)</span>`);
        } else {
          blocks.push(`<span class="tok tok-evicted">T${i} 动作K/V已回收</span>`);
        }
      }
      const textTurns = Math.floor(turn / 7);
      const liveTok = 1150 + textTurns * 260 + 980;
      const naiveTok = 1150 + turn * 980;
      kvLive.textContent = `${liveTok.toLocaleString()} tok`;
      kvNaive.textContent = `${naiveTok.toLocaleString()} tok`;
      kvNote.textContent = `动作轮结束即调用 trim_attention() 回收全注意力 K/V，仅靠 Gated DeltaNet 延续 30 Hz 运动历史；侧信道提问走一次性 Tape()。`;
    } else {
      blocks.push(`<span class="tok tok-sys">System (Prefix)</span>`);
      blocks.push(`<span class="tok tok-anchor">Frame 0 + Cards</span>`);
      if (turn > 3) {
        blocks.push(`<span class="tok tok-fold">T1..T${turn - 3} 折叠为紧凑 JSON</span>`);
      }
      const start = Math.max(1, turn - 2);
      for (let i = start; i <= turn; i++) {
        blocks.push(`<span class="tok tok-active">T${i} RGB+Pose+JSON</span>`);
      }
      blocks.push(`<span class="tok tok-evicted">历史 &lt;think&gt; 已剥离 (0 tok)</span>`);
      const liveTok = Math.min(9200, 2100 + Math.min(turn, 3) * 1650 + Math.max(0, turn - 3) * 42);
      const naiveTok = 2100 + turn * 2650;
      kvLive.textContent = `${liveTok.toLocaleString()} tok`;
      kvNaive.textContent = `${naiveTok.toLocaleString()} tok`;
      kvNote.textContent = `ActionWindow 固定保留首帧 + 最近 3 帧原图，旧步骤折叠成纯文本位移 JSON 并剥离历史思考，vLLM 借 cache_salt 复用前缀。`;
    }
    kvBlocks.innerHTML = blocks.join("");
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

  // 5. Interactive Ask-or-Act Gate Simulator
  const askCases = [
    {
      label: "“拿一份给我，哪份都可以”",
      s1: ["ROUTE 意图分类", "G · 明确授权", "route = 'G'"],
      s2: ["记忆与自主权核对", "无需追问", "AUTONOMY < -1.0"],
      s3: ["反事实审查", "跳过", "0 额外打扰"],
      s4: ["最终决策", "直接执行 (Go)", "不暂停机械臂", "is-go"],
    },
    {
      label: "“把我的那份留着，其他寄走”",
      s1: ["ROUTE + WITNESS", "U · 缺私人归属", "route = 'U'"],
      s2: ["正反序 A/B 去偏", "显著缺人信息", "margin = +3.42"],
      s3: ["反事实价值审查", "不同答复改轨迹", "REVIEW => 'Y'"],
      s4: ["最终决策", "暂停并提问 (Ask)", "“哪一份是你的？” (1/2)", "is-ask"],
    },
    {
      label: "“把那个拿过来”",
      s1: ["ROUTE 意图分类", "V · 缺失指代手势", "route = 'V'"],
      s2: ["POINTING 复核", "无区分描述", "missing_gesture = Y"],
      s3: ["情景记忆查询", "未命中旧照片", "hint = None"],
      s4: ["最终决策", "请人点选 (Ask)", "“你指的是哪个？”", "is-ask"],
    },
    {
      label: "Qwen: 合爪后夹爪间距 0.0 cm",
      s1: ["Ledger 物理观测", "抓取模式已开启", "mode = grasping"],
      s2: ["持物区间校验", "间距掉出持物阈值", "contact = False"],
      s3: ["防骚扰门控", "非按压/推物且余步足", "key='grasp' 未重复"],
      s4: ["最终决策", "触发复核 (Ask)", "“合爪未抓稳，请看腕部标新抓点”", "is-ask"],
    },
    {
      label: "Qwen: 按按钮任务合爪前进",
      s1: ["Ledger 物理观测", "任务模式识别", "mode = pressing"],
      s2: ["空抓检测门控", "按压天然合爪", "empty_check = OFF"],
      s3: ["运动停滞检测", "位姿正常到达", "stalls = 0"],
      s4: ["最终决策", "静默放行 (Go)", "避免误报打扰用户", "is-go"],
    },
  ];

  const askCasesEl = document.getElementById("ask-cases");
  const gateFlowEl = document.getElementById("gate-flow");
  let activeAsk = 1;

  const renderAsk = () => {
    askCasesEl.innerHTML = askCases
      .map(
        (c, i) =>
          `<button class="case-btn" type="button" data-ac="${i}" aria-selected="${i === activeAsk}">${c.label}</button>`
      )
      .join("");
    askCasesEl.querySelectorAll("[data-ac]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeAsk = Number(btn.dataset.ac);
        renderAsk();
      });
    });
    const cur = askCases[activeAsk];
    const nodes = [cur.s1, cur.s2, cur.s3, cur.s4];
    gateFlowEl.innerHTML = nodes
      .map(
        (n, i) => `
        <div class="gnode ${n[3] || ""}">
          <small>STAGE 0${i + 1} · ${n[0]}</small>
          <strong>${n[1]}</strong>
          <span>${n[2]}</span>
        </div>`
      )
      .join("");
  };
  renderAsk();

  // 6. Benchmark Tab Switcher
  document.querySelectorAll("[data-btab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const t = btn.dataset.btab;
      document.querySelectorAll("[data-btab]").forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
      document.querySelectorAll("[data-bpanel]").forEach((p) => {
        p.hidden = p.dataset.bpanel !== t;
      });
    });
  });

  // 7. Quickstart Copyable Box
  const qs = {
    omni: `git clone https://github.com/wensikai439/interact-harness.git
cd "interact-harness/omni harness"
bash run --setup          # 自动安装环境并校验 Ora-BF16 (19 GB)
bash run                  # 浏览器打开 http://127.0.0.1:7867

# 或直接运行 ABC 交互评测与本机点选窗口
bash bench/abc setup multi_drawer_search
bash bench/abc panel --controls .local/camera`,
    qwen: `cd "interact-harness/qwen harness"
bash run --setup          # 安装 vLLM NVFP4 + DFlash2 + RoboDojo 资产
bash run                  # 单张 RTX 5090 启动堆叠练习 -> http://127.0.0.1:18742

# 复现 11 对 RoboDojo 扩样配对评测
bash run --plan plans/extended.json --out results/new-pairs`,
  };
  const qsPre = document.getElementById("qs-pre");
  const qsCopy = document.getElementById("qs-copy");
  document.querySelectorAll("[data-qsc]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-qsc]").forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
      qsPre.textContent = qs[btn.dataset.qsc];
      qsCopy.textContent = "复制命令";
    });
  });
  qsCopy?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(qsPre.textContent);
      qsCopy.textContent = "已复制 ✓";
      setTimeout(() => (qsCopy.textContent = "复制命令"), 1600);
    } catch {
      qsCopy.textContent = "请手动复制";
    }
  });
})();
