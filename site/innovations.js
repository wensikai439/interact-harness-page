'use strict';
window.createInnovations = function ({ $, tr, onLanguage, choices }) {
  const root = $('#inno-lab');
  if (!root) return;

  const stage = $('#inno-stage');
  const vid = $('#inno-vid');
  const vidTag = $('#inno-vid-tag');
  const vidCap = $('#inno-vid-cap');
  const caption = $('#inno-caption');
  const badge = $('#inno-badge');

  let tab = 0; // 0: Parameter Diff (Executable Memory vs RAG), 1: SQLite Vault & 2-Fail Fuse, 2: Ephemeral Sandbox Gate

  const memState = { trial: 2 }; // 1: Frame-137 miss -> retry; 2: Zero-input Q=2/6
  const fuseState = { task: '306', fails: 2 };
  const gateState = { regime: 2, answered: null };

  function setVideo(src, poster, tag, cap) {
    if (vid.getAttribute('src') !== src) {
      vid.pause();
      vid.setAttribute('poster', poster);
      vid.setAttribute('src', src);
      vid.load();
      vid.play().catch(() => {});
    }
    vidTag.textContent = tag;
    vidCap.textContent = cap;
  }

  /* =========================================================
     TAB 0: DUAL-COLUMN RUNTIME PARAMETER DIFF COMPONENT
     (Zero hand-drawn SVG doodles — pure Stripe/Linear engineering UI)
  ========================================================= */
  function renderMemory() {
    const isT2 = memState.trial === 2;

    badge.textContent = isT2
      ? tr('零输入 Q = 2/6 · 偏置 Δx −3.5 cm · 随动 99.85%', 'Zero-input Q = 2/6 · Δx −3.5 cm · 99.85% hold')
      : tr('第 137 帧抓空 → 自动换抓持稳 Q = 3/6', 'Frame 137 miss → auto-retry hold Q = 3/6');

    caption.textContent = tr(
      '纯文本 RAG 只把教训写进提示词，底层控制器接触点仍是 0.0 cm，导致反复抓空；Interact-Harness 把正反记忆直接编译进 6-DoF 腕视控制器参数，并经随动与夹力闭环验收。',
      'Plain-text RAG injects prose hints while controller coordinates stay at 0.0 cm, repeating misses. Interact-Harness compiles verified cards directly into 6-DoF wrist-servo parameters.');

    if (!isT2) {
      setVideo(
        './qwen%20harness/demo/R1-Retry.mp4', './qwen%20harness/docs/r1-books.jpg',
        tr('R1 Pro · carry-310 换抓实录', 'R1 Pro · carry-310 auto-retry'),
        tr('第 137 帧抓空写入避坑卡后，零人工介入自动换抓并以 99.85% 随动持稳（Q = 3/6）。',
           'After frame-137 grasp miss writes an avoidance card, wrist servo auto-adjusts and holds at 99.85% tracking (Q = 3/6).')
      );
    } else {
      setVideo(
        './qwen%20harness/demo/R1-Memory.mp4', './qwen%20harness/docs/r1-books.jpg',
        tr('R1 Pro · route-310 第 2 轮实录', 'R1 Pro · route-310 trial 2'),
        tr('继承首轮正反可执行记忆：0 人工输入、0 提问，自主偏移抓稳并完成两件入箱（Q = 2/6）。',
           'Reusing trial-1 executable memory with 0 human inputs or questions to place two books (native Q = 2/6).')
      );
    }

    stage.innerHTML = `
      <div class="inno-bar">
        <div class="inno-seg">
          <button type="button" data-t="1" aria-pressed="${!isT2}">${tr('第 1 轮 · 137 帧抓空自动换抓', 'Trial 1 · Frame-137 auto-retry')}</button>
          <button type="button" data-t="2" aria-pressed="${isT2}">${tr('第 2 轮 · 零输入复用（Q = 2/6）', 'Trial 2 · Zero-input (Q = 2/6)')}</button>
        </div>
        <span class="inno-meta">${tr('同场景实测对比 · 权重冻结', 'Matched runs · Frozen weights')}</span>
      </div>

      <div class="diff-cols">
        <!-- Left Column: Plain-Text RAG -->
        <div class="diff-card muted-card">
          <div class="dc-head">
            <span>${tr('传统纯文本 RAG', 'Plain-Text RAG')}</span>
            <span class="v-pill quarantined">${tr('听而不做', 'NO EFFECT')}</span>
          </div>
          <div class="dc-prompt">
            <small>PROMPT CONTEXT</small>
            <code>${tr('“上次在书本右沿抓空，这次请小心抓牢。”', '"Last time you slipped on the right edge, be careful."')}</code>
          </div>
          <dl class="dc-kv">
            <div><dt>contact_offset_x</dt><dd>0.00 cm</dd></div>
            <div><dt>approach_depth_z</dt><dd>0.00 cm</dd></div>
            <div><dt>human_inputs</dt><dd>0</dd></div>
          </dl>
          <div class="dc-meter">
            <div class="dm-row"><span>${tr('腕图目标随动验收', 'Wrist tracking gate')}</span><b class="bad">11.2%</b></div>
            <div class="dm-track"><i class="bad" style="width:11.2%"></i></div>
          </div>
          <div class="dc-foot bad">${tr('控制器未收到参数改写 · 沿原位滑脱（Q = 0/6）', 'Controller pose unchanged · repeats edge slip (Q = 0/6)')}</div>
        </div>

        <!-- Right Column: Interact-Harness Executable Memory -->
        <div class="diff-card active-card">
          <div class="dc-head">
            <span>${tr('Interact-Harness 可执行记忆', 'Interact-Harness Executable')}</span>
            <span class="v-pill active">${isT2 ? tr('零输入编译', 'ZERO-INPUT') : tr('自动换抓', 'AUTO-RETRY')}</span>
          </div>
          <div class="dc-prompt ok">
            <small>SQLITE CARD · avoid_edge_137</small>
            <code>{ scope: "global", dx: -0.035, dz: -0.012, verify: "wrist+force" }</code>
          </div>
          <dl class="dc-kv">
            <div class="changed"><dt>contact_offset_x</dt><dd>0.00 → <b>−3.50 cm</b></dd></div>
            <div class="changed"><dt>approach_depth_z</dt><dd>0.00 → <b>−1.20 cm</b></dd></div>
            <div><dt>human_inputs</dt><dd class="ok"><b>${isT2 ? '0' : '0 (retry)'}</b></dd></div>
          </dl>
          <div class="dc-meter">
            <div class="dm-row"><span>${tr('腕图目标随动验收', 'Wrist tracking gate')}</span><b class="ok">99.85%</b></div>
            <div class="dm-track"><i class="ok" style="width:99.85%"></i></div>
          </div>
          <div class="dc-foot ok">${isT2
            ? tr('直接编译进腕视控制器 · 零输入两件入箱（Q = 2/6）', 'Compiled into wrist servo · zero-input 2 books (Q = 2/6)')
            : tr('第 137 帧抓空即刻偏置换抓 · 持稳得分（Q = 3/6）', 'Frame-137 miss triggers instant offset re-grasp (Q = 3/6)')}</div>
        </div>
      </div>`;

    stage.querySelectorAll('button[data-t]').forEach(b => b.onclick = () => {
      memState.trial = Number(b.dataset.t);
      renderMemory();
    });
  }

  /* =========================================================
     TAB 1: DUAL-TIER SCENE ISOLATION & 2-FAIL AUTO-QUARANTINE
     Live SQLite Memory Vault Audit Table Component
  ========================================================= */
  function renderFuse() {
    const cross = fuseState.task === '306';
    const tripped = cross && fuseState.fails >= 2;

    badge.textContent = !cross
      ? tr('310 同场景 · 双层记忆正常激活（Q = 2/6）', '310 home scene · both tiers active (Q = 2/6)')
      : tripped
        ? tr('306 跨任务 · Scene 0 串台 · 旧卡连败 2 次已熔断', '306 cross-task · 0 leak · auto-quarantined (2/2)')
        : tr(`306 跨任务 · Scene 0 串台 · 失败计数 ${fuseState.fails}/2`, `306 cross-task · 0 leak · fails ${fuseState.fails}/2`);

    caption.textContent = tr(
      '把 310 图书装箱积累的 SQLite 记忆直接带入 306 走廊捡垃圾：scene 站位卡被严格隔离（0 串台）；若 global 偏置卡在新任务连败 2 次，熔断器自动将其隔离并回退空库自主（1/3）。',
      'Carry 310 book-boxing SQLite memory straight into 306 trash pickup: scene pose cards stay isolated (0 leak), and any global bias card that fails twice auto-quarantines back to clean autonomy (1/3).');

    if (cross) {
      setVideo(
        './qwen%20harness/demo/R1-Recovery.mp4', './qwen%20harness/docs/r1-books.jpg',
        tr('R1 Pro · fresh-306 自主实录', 'R1 Pro · fresh-306 autonomy'),
        tr('310 → 306 跨任务验证：场景卡 0 串台，错配避坑卡连败 2 次自动隔离，空库自主完成 1/3 捡拾入桶。',
           'Cross-task 310 → 306 verification: 0 scene leakage, misfired card auto-quarantined after 2 fails, clean autonomy reaches 1/3.')
      );
    } else {
      setVideo(
        './qwen%20harness/demo/R1-Memory.mp4', './qwen%20harness/docs/r1-books.jpg',
        tr('R1 Pro · route-310 第 2 轮实录', 'R1 Pro · route-310 trial 2'),
        tr('同场景 310 第 2 轮：scene 站位卡与 global 偏置卡共同生效，零输入自主翻倍至 Q = 2/6。',
           'Same-scene 310 trial 2: scene pose and global bias cards work together for zero-input Q = 2/6.')
      );
    }

    const rows = [
      {
        id: 'scene_310_desk_pose',
        scope: 'scene:310',
        desc: tr('书桌靠近站位与底盘朝向', 'Desk approach pose & heading'),
        fails: '0 / 2',
        cls: cross ? 'blocked' : 'active',
        st: cross ? tr('已隔离 · 0 串台', 'ISOLATED · 0 LEAK') : tr('生效 · 召回站位', 'ACTIVE · RECALLED')
      },
      {
        id: 'scene_310_box_anchor',
        scope: 'scene:310',
        desc: tr('白色收纳箱 3D 投放锚点', 'White bin 3D drop anchor'),
        fails: '0 / 2',
        cls: cross ? 'blocked' : 'active',
        st: cross ? tr('已隔离 · 0 串台', 'ISOLATED · 0 LEAK') : tr('生效 · 锁定锚点', 'ACTIVE · LOCKED')
      },
      {
        id: 'global_edge_avoid_137',
        scope: 'global',
        desc: tr('抓空避坑偏置 (Δx −3.5 cm)', 'Miss avoidance (Δx −3.5 cm)'),
        fails: cross ? `${fuseState.fails} / 2` : '0 / 2',
        cls: tripped ? 'quarantined' : (cross && fuseState.fails === 1 ? 'warn' : 'active'),
        st: tripped ? tr('熔断隔离 · 已停用', 'QUARANTINED') : (cross && fuseState.fails === 1 ? tr('警告 · 失灵 1 次', 'WARN · 1 FAIL') : tr('跨任务试运行', 'TRIAL ACTIVE'))
      },
      {
        id: 'fallback_empty_policy',
        scope: 'default',
        desc: tr('冻结基座空库自主策略', 'Frozen empty-DB autonomy'),
        fails: '—',
        cls: tripped ? 'active' : 'standby',
        st: tripped ? tr('已接管 · 306 得 1/3', 'ENGAGED · 1/3') : tr('热备待命', 'STANDBY')
      }
    ];

    stage.innerHTML = `
      <div class="inno-bar">
        <div class="inno-seg">
          <button type="button" data-task="310" aria-pressed="${!cross}">${tr('任务 310 · 图书装箱（原场景）', 'Task 310 · Books (origin)')}</button>
          <button type="button" data-task="306" aria-pressed="${cross}">${tr('任务 306 · 捡拾垃圾（跨任务）', 'Task 306 · Trash (cross-task)')}</button>
        </div>
        <div class="inno-seg">
          <button type="button" class="cta" data-fail="1" ${!cross || tripped ? 'disabled' : ''}>${tr(`记录错配失败 (${fuseState.fails}/2)`, `Log mismatch fail (${fuseState.fails}/2)`)}</button>
          <button type="button" data-fail="0" ${!cross || fuseState.fails === 0 ? 'disabled' : ''}>${tr('复位计数', 'Reset')}</button>
        </div>
      </div>

      <div class="vault-table-wrap">
        <table class="vault-tbl">
          <thead>
            <tr>
              <th>${tr('SQLite 记忆条目', 'SQLite Card ID')}</th>
              <th>Scope</th>
              <th>${tr('控制作用', 'Control Effect')}</th>
              <th class="num">${tr('连败计数', 'Fails')}</th>
              <th class="num">${tr('门控状态', 'Gate Status')}</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(r => `
              <tr class="vr-${r.cls}">
                <td><code>${r.id}</code></td>
                <td><span class="v-scope">${r.scope}</span></td>
                <td>${r.desc}</td>
                <td class="num"><b>${r.fails}</b></td>
                <td class="num"><span class="v-pill ${r.cls}">${r.st}</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <div class="fuse-strip">
        <span>${tr('熔断规则', 'Fuse rule')}</span>
        <code>if card.scope != current_scene → block(0 leak) &nbsp;|&nbsp; if consecutive_fails ≥ 2 → quarantine() &amp; fallback()</code>
      </div>`;

    stage.querySelectorAll('button[data-task]').forEach(b => b.onclick = () => {
      fuseState.task = b.dataset.task;
      if (fuseState.task === '310') fuseState.fails = 0;
      renderFuse();
    });
    stage.querySelectorAll('button[data-fail]').forEach(b => b.onclick = () => {
      if (b.dataset.fail === '1' && fuseState.fails < 2) fuseState.fails++;
      else if (b.dataset.fail === '0') fuseState.fails = 0;
      renderFuse();
    });
  }

  /* =========================================================
     TAB 2: THREE-TIER PROBING & EPHEMERAL SANDBOX COMMAND DRAWER
     (Zero SVG boxes — pure interactive trace + live disposable modal UI)
  ========================================================= */
  function renderGate() {
    const regimes = [
      {
        nameZh: '清晰无歧义', nameEn: 'Clear scene',
        statZh: 'ABC 79/100 局零打扰', statEn: '79/100 ABC zero-input',
        tier: 0, budget: '0 / 2',
        noteZh: '视觉与指令清晰时门控完全静默，直接由冻结基座自主完成，绝不打断操作者。',
        noteEn: 'When perception and intent are clear, the gate stays silent and lets the frozen policy finish autonomously.',
        vid: './omni%20harness/demo/Ora.mp4', poster: './omni%20harness/demo/Ora.jpg',
        vTagZh: 'Ora 9B × ABC · 零打扰统计', vTagEn: 'Ora 9B × ABC · Autonomy',
        vCapZh: '100 组配对中 79 局全程 0 外部输入，局均介入仅 0.27 次，却带来 +10 pp 净提升（0 退步）。',
        vCapEn: '79 of 100 paired ABC runs needed zero input (0.27 avg inputs/ep) while lifting success +10 pp with 0 regressions.'
      },
      {
        nameZh: '遮挡 / 抓空受阻', nameEn: 'Occluded / stalled',
        statZh: '本地先自主重试 · 0 问', statEn: 'Auto-retry first · 0 ask',
        tier: 1, budget: '0 / 2',
        noteZh: '遇到臂身遮挡、无效深度或单次抓空时，优先触发收臂重看或避坑换抓，不把能自救的问题抛给人类。',
        noteEn: 'On self-occlusion, invalid depth, or a single miss, local recovery retries first without bothering the operator.',
        vid: './qwen%20harness/demo/R1-Retry.mp4', poster: './qwen%20harness/docs/r1-books.jpg',
        vTagZh: 'Qwen 27B × R1 · 自主脱困实录', vTagEn: 'Qwen 27B × R1 · Local recovery',
        vCapZh: 'carry-310 第 137 帧抓空后零人工介入自动换抓持稳，不消耗提问预算。',
        vCapEn: 'After frame-137 miss in carry-310, the arm recovers and holds autonomously without spending question budget.'
      },
      {
        nameZh: '粉紫双碗真歧义', nameEn: 'True ambiguity',
        statZh: '独立 Sandbox Tape() · 答完即毁', statEn: 'Disposable Sandbox Tape()',
        tier: 2, budget: '1 / 2',
        qZh: '检测到两个有效目标碗，放进哪一个？', qEn: 'Two valid bowls detected—which one?',
        opt1Zh: '1 · 放左碗（粉）', opt1En: '1 · Left bowl (pink)',
        opt2Zh: '2 · 放右碗（紫）', opt2En: '2 · Right bowl (purple)',
        noteZh: '只有靠观测无法消解的偏好歧义才分叉独立沙盒问一句；你点下选项的瞬间沙盒即销毁，主上下文 +0 词元污染。',
        noteEn: 'Only unresolved preference ambiguity forks a disposable Sandbox Tape(); clicking an answer frees the sandbox immediately (+0 main tokens).',
        vid: './omni%20harness/demo/Ora.mp4', poster: './omni%20harness/demo/Ora.jpg',
        vTagZh: 'Ora 9B · 歧义沙盒提问实录', vTagEn: 'Ora 9B · Isolated probe',
        vCapZh: '桌面出现粉紫双碗时独立沙盒仅问一句，确认左碗后立即销毁临时对话并继续执行。',
        vCapEn: 'With two valid bowls, the isolated sandbox asks one concise question and disposes of the dialogue immediately.'
      },
      {
        nameZh: '中文提问评测 19/20', nameEn: 'CN eval 19/20',
        statZh: '准率 19/20 · 精确率 9/9', statEn: '19/20 acc · 9/9 prec',
        tier: 2, budget: '1 / 2',
        qZh: '前方书架通道受阻，选择哪侧绕行靠近？', qEn: 'Shelf aisle occluded—which detour side?',
        opt1Zh: '1 · 左侧绕行', opt1En: '1 · Detour left',
        opt2Zh: '2 · 右侧绕行', opt2En: '2 · Detour right',
        noteZh: '在 20 例独立中文测试场景中，提问时机判断准确率 19/20（95%），发出的 9 次提问全部确有必要（精确率 9/9 = 100%）。',
        noteEn: 'Across 20 held-out Chinese test scenes, ask-vs-act gating scored 19/20 accuracy (95%) and 9/9 precision (100%).',
        vid: './qwen%20harness/demo/R1-Servo.mp4', poster: './qwen%20harness/docs/r1-books.jpg',
        vTagZh: 'Qwen 27B × R1 · 中文门控实录', vTagEn: 'Qwen 27B × R1 · CN gating',
        vCapZh: '过滤无效深度与自身遮挡后，仅在真正需要人工定夺的节点发起极简中文二选一提问。',
        vCapEn: 'After filtering invalid depth and arm occlusion, the gate only prompts when human disambiguation is genuinely required.'
      }
    ];

    const r = regimes[gateState.regime];
    const hasSandbox = r.tier === 2;
    const disposed = hasSandbox && gateState.answered !== null;

    badge.textContent = disposed
      ? tr('沙盒已销毁 gc() · 主上下文 +0 词元', 'Sandbox disposed gc() · +0 main tokens')
      : tr(r.statZh, r.statEn);
    caption.textContent = tr(r.noteZh, r.noteEn);
    setVideo(r.vid, r.poster, tr(r.vTagZh, r.vTagEn), tr(r.vCapZh, r.vCapEn));

    const tiers = [
      { n: '01', t: tr('静默直通自主执行', 'Direct Silent Autonomy'), sub: tr('ABC 79/100 局零外部输入', '79/100 ABC episodes zero-input'), st: r.tier === 0 ? 'active' : 'passed' },
      { n: '02', t: tr('本地自主脱困（收臂重看 / 避坑换抓）', 'Local Autonomous Recovery'), sub: tr('不消耗提问预算 · 优先物理自救', 'Zero question budget · retry first'), st: r.tier === 1 ? 'active' : (r.tier > 1 ? 'passed' : 'standby') },
      { n: '03', t: tr('独立旁路 Sandbox Tape() 发问', 'Disposable Sandbox Tape() Probe'), sub: tr('预算 ≤ 2 问/局 · 答完当场销毁', 'Budget ≤ 2/ep · freed immediately'), st: disposed ? 'disposed' : (r.tier === 2 ? 'warn' : 'standby') }
    ];

    stage.innerHTML = `
      <div class="inno-bar">
        <div class="inno-seg">
          ${regimes.map((item, i) => `
            <button type="button" data-rg="${i}" aria-pressed="${i === gateState.regime}">${tr(item.nameZh, item.nameEn)}</button>
          `).join('')}
        </div>
      </div>

      <div class="gate-stepper">
        ${tiers.map(t => `
          <div class="gs-row gs-${t.st}">
            <span class="gs-num">${t.n}</span>
            <div class="gs-body"><b>${t.t}</b><span>${t.sub}</span></div>
            <span class="v-pill ${t.st === 'active' ? 'active' : t.st === 'warn' ? 'warn' : t.st === 'disposed' ? 'blocked' : 'standby'}">
              ${t.st === 'active' ? tr('当前命中', 'ACTIVE') : t.st === 'warn' ? tr('沙盒挂起', 'OPEN') : t.st === 'disposed' ? tr('已销毁 gc()', 'DISPOSED') : t.st === 'passed' ? tr('已跳过', 'BYPASSED') : tr('休眠', 'IDLE')}
            </span>
          </div>
        `).join('')}
      </div>

      ${hasSandbox ? `
        <div class="sandbox-drawer${disposed ? ' disposed' : ''}">
          <div class="sd-head">
            <code>ISOLATED SANDBOX TAPE() · ${disposed ? 'DESTROYED' : 'LIVE'}</code>
            <span>${tr('主上下文词元变化：+0 tok', 'Main context diff: +0 tok')}</span>
          </div>
          ${!disposed ? `
            <div class="sd-body">
              <p>${tr(r.qZh, r.qEn)}</p>
              <div class="inno-seg">
                <button type="button" class="cta" data-ans="1">${tr(r.opt1Zh, r.opt1En)}</button>
                <button type="button" class="cta" data-ans="2">${tr(r.opt2Zh, r.opt2En)}</button>
              </div>
            </div>
          ` : `
            <div class="sd-body done">
              <p>${tr(`已回传选项 ${gateState.answered} 至冻结策略；临时沙盒对话已彻底释放，主缓存 0 污染。`,
                      `Choice ${gateState.answered} returned to frozen policy; ephemeral sandbox freed with 0 main-KV leakage.`)}</p>
              <button type="button" data-ans="reset">${tr('重新打开沙盒', 'Re-open sandbox')}</button>
            </div>
          `}
        </div>
      ` : `
        <div class="fuse-strip">
          <span>${tr('门控遥测', 'Gate telemetry')}</span>
          <code>questions_used: ${r.budget} &nbsp;|&nbsp; main_context_diff: +0 tok &nbsp;|&nbsp; cn_probing: 19/20 acc · 9/9 prec</code>
        </div>
      `}`;

    stage.querySelectorAll('button[data-rg]').forEach(b => b.onclick = () => {
      gateState.regime = Number(b.dataset.rg);
      gateState.answered = null;
      renderGate();
    });
    stage.querySelectorAll('button[data-ans]').forEach(b => b.onclick = () => {
      gateState.answered = b.dataset.ans === 'reset' ? null : Number(b.dataset.ans);
      renderGate();
    });
  }

  function render() {
    if (tab === 0) renderMemory();
    else if (tab === 1) renderFuse();
    else renderGate();
  }

  choices('#inno-tabs', i => {
    tab = i;
    render();
  });

  document.addEventListener('inspect-point', () => {
    tab = 0;
    const btns = [...root.querySelectorAll('#inno-tabs button')];
    btns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === 0)));
    render();
    root.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  onLanguage(render);
  render();
};
