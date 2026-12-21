(() => {
  // 1. Scroll-driven pop-in reveals (TwinRUA-like module entrance) + animated progress bars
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

  // 3. Hero sticker hover tips
  const heroTip = document.getElementById("hero-tip");
  document.querySelectorAll("[data-htip]").forEach((el) => {
    el.addEventListener("mouseenter", () => {
      if (heroTip) heroTip.textContent = el.dataset.htip;
    });
    el.addEventListener("mouseleave", () => {
      if (heroTip) heroTip.textContent = "点上面任意标签，直达对应可玩互动沙盒";
    });
  });

  // 4. Results Replay Switcher
  const replays = {
    stack: {
      src: "./qwen%20harness/demo/Qwen-Stack.mp4",
      poster: "./qwen%20harness/docs/stack.jpg",
      title: "一次框选，17 步完成三层积木堆叠（48s）",
      desc: "Baseline 在 RoboDojo 堆叠上 0/3 全军覆没。开启 Interact Harness 后，你在头部画面框住黄块并说一句“黑块打底，先放黄块，再叠紫块”，Qwen 27B 连续 17 个动作顺畅通关并双臂复位。",
      chips: ["Qwen 27B · FlashRobo", "1 次框选输入", "Baseline 0/3 → 3/3", "耗时 -62%"],
    },
    pref: {
      src: "./omni%20harness/demo/Ora.mp4",
      poster: "./omni%20harness/demo/Ora.jpg",
      title: "听懂你的习惯，记住红果放左碗（61s）",
      desc: "说一句“以后把这个留给我”并点中红果，机器人不会瞎猜，先简短反问“用哪个碗？”，答完立刻执行并把个人偏好写进长期存档，下次直接按你的习惯做。",
      chips: ["Ora 9B · 30 Hz", "主动探测提问", "长期偏好存档", "零特权真值"],
    },
    swap: {
      src: "./omni%20harness/demo/Point.mp4",
      poster: "./omni%20harness/demo/Ora.jpg",
      title: "红果空中 864 ms 临时改道换碗（30s 原速）",
      desc: "右手夹起红果到达紫碗上方，松手前你临时改变主意改点左边粉碗——Harness 瞬间截停旧轨迹，不到 1 秒机械臂直接拐弯把红果放进粉碗。",
      chips: ["Ora 9B · 原速无剪辑", "864 ms 空中改向", "随时打断重规划"],
    },
    long: {
      src: "./omni%20harness/demo/Demo4.mp4",
      poster: "./omni%20harness/demo/Demo4.jpg",
      title: "多轮长程任务持续联机配合（116s）",
      desc: "完整展示长程任务中实时点击指认、随时文字改口、查看动作词元与记忆复用的协作全过程。",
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

  // 5. Move 1: Steering Interactive Click-the-Desk + Ripple + Dotted Guidance Arc
  const steerWrap = document.getElementById("steer-wrap");
  const crosshair = document.getElementById("steer-cross");
  const steerArc = document.getElementById("steer-arc");
  const steerConsole = document.getElementById("steer-console");
  const presets = [
    { x: 33, y: 40, cmd: "先拿紫色这块", ora: "373 ms 复用当前帧视觉特征，直接转向抓紫块", qwen: "在原图画红框 + 译成 'Grasp the marked purple block'" },
    { x: 22, y: 40, cmd: "黑块打底放中间", ora: "丢弃未执行 chunk，375 ms 切入黑块轨迹", qwen: "Visual Prompting 标定底座 + 护栏先抬再横移" },
    { x: 19, y: 49, cmd: "贴桌面轻夹白块", ora: "腕部视角补拍确认，避开邻近积木", qwen: "开启低位贴桌核对 + 先朝下再转腕" },
  ];

  const spawnRipple = (xPct, yPct) => {
    if (!steerWrap) return;
    const r = document.createElement("span");
    r.className = "ripple";
    r.style.left = xPct + "%";
    r.style.top = yPct + "%";
    steerWrap.appendChild(r);
    setTimeout(() => r.remove(), 680);
  };

  const setSteer = (x, y, cmd, oraTxt, qwenTxt, withRipple = false) => {
    const cx = Math.max(6, Math.min(94, x));
    const cy = Math.max(10, Math.min(90, y));
    crosshair.style.left = cx + "%";
    crosshair.style.top = cy + "%";
    if (steerArc) {
      // Draw playful dotted arc from nearest arm gripper (left or right) to clicked point
      const sx = cx < 42 ? 15 : 54;
      const sy = 64;
      const mx = (sx + cx) / 2;
      const my = Math.min(sy, cy) - 16;
      steerArc.setAttribute("d", `M ${sx} ${sy} Q ${mx} ${my} ${cx} ${cy}`);
    }
    if (withRipple) spawnRipple(cx, cy);
    const hash = Math.abs(Math.round(cx * 997 + cy * 313)).toString(16).padStart(6, "0").slice(0, 6);
    steerConsole.textContent =
`[FENCE ] 中断信号触发 -> 旧动作队列即时丢弃 (cancel P95: 8 ms)
[PIN   ] view="head"  coord=(${(cx/100).toFixed(3)}, ${(cy/100).toFixed(3)})  frame="f9${hash}"
[INTENT] "${cmd}"
[ORA   ] ${oraTxt}
[QWEN  ] ${qwenTxt}`;
  };

  steerWrap?.addEventListener("click", (e) => {
    const r = steerWrap.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    const y = ((e.clientY - r.top) / r.height) * 100;
    document.querySelectorAll("[data-spreset]").forEach((b) => b.setAttribute("aria-selected", "false"));
    setSteer(x, y, "你刚点选的画面目标", "已锁定本帧视觉特征，373 ms 内转向新目标", "已在原帧副本画上红框，安全护栏重规划路径", true);
  });

  document.querySelectorAll("[data-spreset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = presets[Number(btn.dataset.spreset)];
      if (!p) return;
      document.querySelectorAll("[data-spreset]").forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
      setSteer(p.x, p.y, p.cmd, p.ora, p.qwen, true);
    });
  });
  setSteer(presets[0].x, presets[0].y, presets[0].cmd, presets[0].ora, presets[0].qwen, false);

  // 6. Move 2: Probing Interactive "You Judge First!" Mini-Game
  const probeList = [
    {
      label: "“拿一份给我，哪份都行”",
      answer: "go",
      steps: [
        ["意图路由", "G · 明确授权任选", "route = 'G'"],
        ["自主权复核", "无需追问人类", "AUTONOMY < -1.0"],
        ["反事实检查", "跳过", "0 打扰成本"],
        ["最终判决", "自己干 (GO)", "不弹窗 · 保持流畅", "is-go"],
      ],
      tip: "用户已经明确说“哪份都行”，机器人直接挑一份完成，不废话打扰。",
      hearts: "提问额度 ♥♥ (2/2)",
    },
    {
      label: "“把我的那份留着，其他寄走”",
      answer: "ask",
      steps: [
        ["双路路由", "U · 缺私人归属", "ROUTE + WITNESS = U"],
        ["A/B 正反去偏", "显著缺私人信息", "logit margin = +3.42"],
        ["反事实审计", "答复不同会改行动", "REVIEW => 'Y'"],
        ["最终判决", "停下发问 (ASK)", "“哪一份是你的？”", "is-ask"],
      ],
      tip: "私人归属靠看图猜不出来，猜错会寄错物品，必须停下来简短确认。",
      hearts: "提问额度 ♥♡ (1/2)",
    },
    {
      label: "“把那个递给我”",
      answer: "ask",
      steps: [
        ["意图路由", "V · 缺失指向手势", "route = 'V'"],
        ["指代复核", "无区分描述特征", "POINTING => 'Y'"],
        ["情景记忆", "检索旧照片未命中", "hint = None"],
        ["最终判决", "请人点选 (ASK)", "“你指的是画面里哪个？”", "is-ask"],
      ],
      tip: "指令缺空间指代且历史画面无记录，拉起画面请人轻点一下即可。",
      hearts: "提问额度 ♥♡ (1/2)",
    },
    {
      label: "物理现场：合爪后间距 0.0 cm",
      answer: "ask",
      steps: [
        ["Ledger 账本", "抓取模式已开启", "mode = grasping"],
        ["持物区间校验", "未测到物体厚度", "contact = False"],
        ["防骚扰门控", "非按压/推物且余步足", "key='grasp' 首次触发"],
        ["最终判决", "请求复核 (ASK)", "“未抓稳，请看腕部标新抓点”", "is-ask"],
      ],
      tip: "对 1 Hz 推理模型用零推理开销的物理账本探测，空抓滑落立刻止损。",
      hearts: "提问额度 ♥♡ (1/2)",
    },
    {
      label: "物理现场：按按钮任务合爪前进",
      answer: "go",
      steps: [
        ["Ledger 账本", "按压任务模式", "mode = pressing"],
        ["空抓检测门控", "按压天然闭合手指", "empty_check = OFF"],
        ["停滞/振荡检查", "位姿正常推进", "stalls = 0"],
        ["最终判决", "静默放行 (GO)", "避免误报打扰用户", "is-go"],
      ],
      tip: "任务模式门控识别出按按钮任务，自动关闭空抓报警，绝不误弹提示。",
      hearts: "提问额度 ♥♥ (2/2)",
    },
  ];

  const pBtns = document.getElementById("probe-btns");
  const pScenario = document.getElementById("probe-scenario");
  const pGrid = document.getElementById("probe-grid");
  const pTip = document.getElementById("probe-tip");
  const pHearts = document.getElementById("probe-hearts");
  const qGo = document.getElementById("q-go");
  const qAsk = document.getElementById("q-ask");
  let pIdx = 1;

  const renderProbe = (guess = null) => {
    const cur = probeList[pIdx];
    pBtns.innerHTML = probeList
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
    const prefix = guess
      ? guess === cur.answer
        ? "✓ 判得跟 Harness 一样！"
        : "× 差点踩坑！看 Harness 为什么这么判："
      : "";
    pTip.textContent = (prefix ? prefix + " " : "") + cur.tip;
    pHearts.textContent = cur.hearts;
  };

  qGo?.addEventListener("click", () => renderProbe("go"));
  qAsk?.addEventListener("click", () => renderProbe("ask"));
  renderProbe(null);

  // 7. Move 3: Refining Personality & Skill Level-Up + Bond Meter
  const refData = {
    r1: {
      lv: "ROUND 01 · 初次联机",
      bondPct: "36%",
      bondText: "默契度 36% · 需要你教 1 次",
      img: "./omni%20harness/demo/Ora.jpg",
      cap: "第 1 轮：你点中红果并交代“以后把红果留给我、放左碗”。机器人立刻执行，并把这条偏好规则与顺带看到的抽屉画面同时记进记忆背包。",
      rows: [
        { t: "记下环境线索：左上格抽屉有土豆", m: "局内情景记忆 · 附带局部 RGB 照片", b: "EPISODIC", c: "" },
        { t: "记下个人喜好：红果留给主人", m: "跨局长期偏好 · 右栏随时可查、停用或删除", b: "PREFERENCE", c: "pref" },
        { t: "记下操作习惯：以后优先用左手", m: "严格区分「这次」与「以后」，不乱写死", b: "PREFERENCE", c: "pref" },
      ],
    },
    r2: {
      lv: "ROUND 02 · 越用越懂你",
      bondPct: "74%",
      bondText: "默契度 74% · 自动沿用偏好，几乎零打扰",
      img: "./qwen%20harness/docs/memory.png",
      cap: "第 2 轮：换了新任务，机器人自动召回“以后优先用左手”（R1 Pro 302 局实测自动引用 31 次），找土豆也先召回左上格旧照片——需要你开口的次数越来越少。",
      rows: [
        { t: "命中情景记忆：跳过盲搜直奔左上格", m: "单柜抽屉物品完成率已达 95%（19/20）", b: "RECALLED", c: "" },
        { t: "自动沿用习惯：全程左手优先", m: "跨局偏好自动注入 · 无需重复说明", b: "AUTO-APPLY", c: "pref" },
        { t: "88/100 局实现零人工介入通关", m: "ABC 100 局平均介入压到 0.18 次/局", b: "LOW EFFORT", c: "guard" },
      ],
    },
    r3: {
      lv: "ROUND 03 · 动作精修更稳",
      bondPct: "100%",
      bondText: "默契度 100% · 懂个性 + 物理护栏拉满",
      img: "./qwen%20harness/docs/stack.jpg",
      cap: "第 3 轮：除了懂你个性，Harness 把物理踩坑精修成确定性护栏——先抬高再横移、先朝下再转腕、松爪直提防带偏，把 RoboDojo 排列 4/4、堆叠 3/3、拾取新护栏拉到 2/3。",
      rows: [
        { t: "先抬高再横移 + 分步松爪", m: "消除平拖撞倒与悬空松爪 · 堆叠 0/3 → 3/3", b: "GUARDRAIL", c: "guard" },
        { t: "贴桌高度核对 + 先朝下再转腕", m: "拾取复测 0/3 → 2/3，输入 5.0 → 3.67 次", b: "GUARDRAIL", c: "guard" },
        { t: "直肘逆解 + 轮廓停靠 + 高架抓取", m: "R1 Pro 咖啡角 Q: 0 → 0.25，302 零未到位", b: "MOBILE R1", c: "guard" },
      ],
    },
  };

  const invLv = document.getElementById("inv-lv");
  const bondText = document.getElementById("bond-text");
  const bondFill = document.getElementById("bond-fill");
  const invRows = document.getElementById("inv-rows");
  const refImg = document.getElementById("ref-img");
  const refCap = document.getElementById("ref-cap");

  const renderRef = (k) => {
    const s = refData[k];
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
  renderRef("r1");

  // 8. Tech: Live KV Cache Slider
  let kvMode = "ora";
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
      arr.push(`<span class="ktok rec">Gated DeltaNet 递归状态 O(1)</span>`);
      const show = Math.min(t, 16);
      for (let i = 1; i <= show; i++) {
        if (i === show) arr.push(`<span class="ktok act">T${t} 3-Cam + 5 FSQ</span>`);
        else if (i % 6 === 0) arr.push(`<span class="ktok fold">T${i} 对话轮(保留)</span>`);
        else arr.push(`<span class="ktok drop">T${i} 动作K/V已回收</span>`);
      }
      kvLive.textContent = (1150 + Math.floor(t / 6) * 260 + 980).toLocaleString() + " tok";
      kvRaw.textContent = (1150 + t * 980).toLocaleString() + " tok";
      kvNote.textContent = "Ora 9B 动作轮结束后用 trim_attention() 回收全注意力 K/V，由 Gated DeltaNet 延续 30 Hz 运动历史；侧信道探测走一次性 Tape()，绝不污染主控缓存。";
    } else {
      arr.push(`<span class="ktok sys">System (Prefix Cache)</span>`);
      arr.push(`<span class="ktok rec">Frame 0 + Cards</span>`);
      if (t > 3) arr.push(`<span class="ktok fold">T1..T${t - 3} 折成紧凑 JSON</span>`);
      for (let i = Math.max(1, t - 2); i <= t; i++) {
        arr.push(`<span class="ktok act">T${i} RGB + Pose + JSON</span>`);
      }
      arr.push(`<span class="ktok drop">历史 &lt;think&gt; 已剥离 (0 tok)</span>`);
      kvLive.textContent = Math.min(9200, 2100 + Math.min(t, 3) * 1650 + Math.max(0, t - 3) * 42).toLocaleString() + " tok";
      kvRaw.textContent = (2100 + t * 2650).toLocaleString() + " tok";
      kvNote.textContent = "Qwen 27B 用 ActionWindow 固定保留首帧 + 最近 3 帧，旧动作折成纯文本位移 JSON 并剥离历史思考，vLLM 借每局独立 cache_salt 复用前缀。";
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
