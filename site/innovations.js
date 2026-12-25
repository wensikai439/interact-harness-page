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

  let tab = 0; // 0: Control-Offset Memory vs Text RAG, 1: Scene Isolation & Auto-Fallback, 2: When to Ask & Isolated Dialogue

  const memState = { trial: 2 };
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

  function renderMemory() {
    const isT2 = memState.trial === 2;

    badge.textContent = isT2
      ? tr('0 交互 T2：Full 75% vs 纯文本 25% · 提速 7.4×', '0-input T2: Full 75% vs Text-Only 25% · 7.4× faster')
      : tr('第 137 帧抓空 → 自动换抓 Q = 3/6', 'Frame 137 miss → auto-retry Q = 3/6');

    caption.textContent = tr(
      '纯文本提示只把教训塞进对话里，机械臂遇到物理漂移照样抓空（RoboDojo 1/4 = 25%）。我们只在起提验稳后把经验编译成 60-D 活体视觉锚点与控制偏置，次轮 0 交互直接翻盘到 75%（6/8），失准物理 L4 快 7.4×、省 78% 词元，B1K 0 交互均分 +46%。',
      'Plain-text advice rarely fixes physical drift (25% on RoboDojo). Compiling lift-verified grasps into 60-D live RGB-D anchors and control offsets lifts zero-input T2 to 75% (+50 pp), runs 7.4× faster on Dirty L4 (-78% tokens), and raises B1K Q by +46%.');

    if (!isT2) {
      setVideo(
        './qwen%20harness/demo/R1-Retry.mp4', './qwen%20harness/docs/r1-books.jpg',
        tr('R1 Pro · carry-310 换抓录像', 'R1 Pro · carry-310 auto-retry'),
        tr('第 137 帧抓空记下避坑偏置后，无需人工再干预，机械臂自己换点抓稳并入箱（Q = 3/6）。',
           'After frame-137 grasp miss saves an avoidance offset, the arm adjusts on its own and holds at 99.85% tracking (Q = 3/6).')
      );
    } else {
      setVideo(
        './qwen%20harness/demo/R1-Memory.mp4', './qwen%20harness/docs/r1-books.jpg',
        tr('R1 Pro · route-310 第 2 轮录像', 'R1 Pro · route-310 trial 2'),
        tr('复用首轮留下的控制偏置：0 次输入、0 次提问，自主抓稳两本书放入箱中（Q = 2/6）。',
           'Reusing trial-1 control offsets with zero human input or questions to place two books (native Q = 2/6).')
      );
    }

    stage.innerHTML = `
      <div class="inno-bar">
        <div class="inno-seg">
          <button type="button" data-t="1" aria-pressed="${!isT2}">${tr('第 1 轮 · 抓空后自动换抓', 'Trial 1 · Auto-retry after miss')}</button>
          <button type="button" data-t="2" aria-pressed="${isT2}">${tr('第 2 轮 · 零输入复用（Q = 2/6）', 'Trial 2 · Zero-input (Q = 2/6)')}</button>
        </div>
        <span class="inno-meta">${tr('同场景对比 · 权重冻结', 'Matched runs · Frozen weights')}</span>
      </div>

      <div class="diff-cols">
        <div class="diff-card muted-card">
          <div class="dc-head">
            <span>${tr('纯文本提示（RAG）', 'Plain-text RAG')}</span>
            <span class="v-pill quarantined">${tr('未改动作', 'NO EFFECT')}</span>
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
            <div class="dm-row"><span>${tr('腕部画面随动检查', 'Wrist tracking check')}</span><b class="bad">11.2%</b></div>
            <div class="dm-track"><i class="bad" style="width:11.2%"></i></div>
          </div>
          <div class="dc-foot bad">${tr('RoboDojo 同库 0 交互仅 1/4 (25%) · Dirty L4 耗 1562s 仍失败', 'RoboDojo 0-input 1/4 (25%) · Dirty L4 failed after 1562s')}</div>
        </div>

        <div class="diff-card active-card">
          <div class="dc-head">
            <span>${tr('可执行视觉锚点 + 控制偏置', 'Visual anchors + control offsets')}</span>
            <span class="v-pill active">${isT2 ? tr('直接生效', 'APPLIED') : tr('换抓重试', 'AUTO-RETRY')}</span>
          </div>
          <div class="dc-prompt ok">
            <small>LEARNING · 60-D RGB-D + kinetic_priors</small>
            <code>{ anchor: "60D_rgbd", mode: "pose_first", ee_bias: [-3.0, +2.0], dz: -1.2 }</code>
          </div>
          <dl class="dc-kv">
            <div class="changed"><dt>Dirty L4 (0 int)</dt><dd>1562s 0/1 → <b>212s 1/1 (−78% tok)</b></dd></div>
            <div class="changed"><dt>Clean L5 (0 int)</dt><dd>97.9k 0/1 → <b>20.2k 1/1 (−79% tok)</b></dd></div>
            <div><dt>BEHAVIOR-1K (0 int)</dt><dd class="ok"><b>Q 0.144 → 0.211 (+46%)</b></dd></div>
          </dl>
          <div class="dc-meter">
            <div class="dm-row"><span>${tr('RoboDojo 0 交互成功率 (T2)', 'RoboDojo 0-input T2 success')}</span><b class="ok">75.0% (6/8)</b></div>
            <div class="dm-track"><i class="ok" style="width:75%"></i></div>
          </div>
          <div class="dc-foot ok">${isT2
            ? tr('视觉重锚定 + 控制偏置直达底层 · 净胜纯文本 +50 pp（B1K route-310 0 输入 Q=2/6）', 'Visual re-anchor + control offsets beat text-only by +50 pp (B1K route-310 0-input Q=2/6)')
            : tr('第 137 帧抓空后立即偏移重抓 · 稳住入箱（Q = 3/6，腕随动 99.85%）', 'Frame-137 miss triggers immediate offset re-grasp (Q = 3/6, 99.85% wrist hold)')}</div>
        </div>
      </div>`;

    stage.querySelectorAll('button[data-t]').forEach(b => b.onclick = () => {
      memState.trial = Number(b.dataset.t);
      renderMemory();
    });
  }

  function renderFuse() {
    const cross = fuseState.task === '306';
    const tripped = cross && fuseState.fails >= 2;

    badge.textContent = !cross
      ? tr('310 同场景 · 站位与偏置均生效（Q = 2/6）', '310 same scene · both tiers active (Q = 2/6)')
      : tripped
        ? tr('306 跨任务 · 站位不串台 · 失效条目连错 2 次已停用', '306 cross-task · isolated · stale card retired (2/2)')
        : tr(`306 跨任务 · 站位不串台 · 失败计数 ${fuseState.fails}/2`, `306 cross-task · isolated · fails ${fuseState.fails}/2`);

    caption.textContent = tr(
      '分场景隔离 + 连错 2 次自动停用已在 RoboDojo 与 R1 Pro 双端实机验证：把失准物理 Dirty L4 库直接带入干净 Clean L4，第 2 步自动熔断错配 ee_bias、AutoDream 清理僵尸条目并 0 交互逆转 1/1；带入 align L8 与 R1 306 均为 0 跨场景泄漏。',
      'Verified live on both RoboDojo and R1 Pro: loading Dirty L4 offsets onto Clean L4 auto-retired stale ee_bias at step 2, AutoDream pruned them, and recovered to 1/1 at zero input; cross-task transfers to align L8 and R1 306 logged zero leaks.');

    if (cross) {
      setVideo(
        './qwen%20harness/demo/R1-Recovery.mp4', './qwen%20harness/docs/r1-books.jpg',
        tr('R1 Pro · fresh-306 自主录像', 'R1 Pro · fresh-306 autonomy'),
        tr('310 → 306 跨任务测试：旧场景站位不串台，错配偏置连错 2 次后自动停用，空库自主完成 1/3。',
           'Cross-task 310 → 306 test: zero scene leakage, misfired offset retires after 2 fails, clean autonomy reaches 1/3.')
      );
    } else {
      setVideo(
        './qwen%20harness/demo/R1-Memory.mp4', './qwen%20harness/docs/r1-books.jpg',
        tr('R1 Pro · route-310 第 2 轮录像', 'R1 Pro · route-310 trial 2'),
        tr('同场景 310 第 2 轮：站位记录和抓取偏置一起生效，零输入完成 2/6。',
           'Same-scene 310 trial 2: scene pose and grasp offset work together for zero-input Q = 2/6.')
      );
    }

    const rows = [
      {
        id: 'desk_pose',
        scope: 'scene:310',
        desc: tr('书桌靠近站位与朝向', 'Desk approach pose & heading'),
        fails: '0 / 2',
        cls: cross ? 'blocked' : 'active',
        st: cross ? tr('已隔离', 'ISOLATED') : tr('已启用', 'ACTIVE')
      },
      {
        id: 'bin_anchor',
        scope: 'scene:310',
        desc: tr('收纳箱投放锚点', 'Bin drop anchor'),
        fails: '0 / 2',
        cls: cross ? 'blocked' : 'active',
        st: cross ? tr('已隔离', 'ISOLATED') : tr('已启用', 'ACTIVE')
      },
      {
        id: 'edge_avoid_137',
        scope: 'global',
        desc: tr('边缘避让偏置 (Δx −3.5 cm)', 'Edge offset (Δx −3.5 cm)'),
        fails: cross ? `${fuseState.fails} / 2` : '0 / 2',
        cls: tripped ? 'quarantined' : (cross && fuseState.fails === 1 ? 'warn' : 'active'),
        st: tripped ? tr('已停用', 'RETIRED') : (cross && fuseState.fails === 1 ? tr('失灵 1 次', '1 FAIL') : tr('试运行', 'TRIAL'))
      },
      {
        id: 'default_policy',
        scope: 'default',
        desc: tr('静态基座默认策略', 'Default static policy'),
        fails: '—',
        cls: tripped ? 'active' : 'standby',
        st: tripped ? tr('回退 · 1/3', 'ACTIVE · 1/3') : tr('待命', 'STANDBY')
      }
    ];

    stage.innerHTML = `
      <div class="inno-bar">
        <div class="inno-seg">
          <button type="button" data-task="310" aria-pressed="${!cross}">${tr('任务 310 · 图书装箱（原场景）', 'Task 310 · Books (origin)')}</button>
          <button type="button" data-task="306" aria-pressed="${cross}">${tr('任务 306 · 捡拾垃圾（跨任务）', 'Task 306 · Trash (cross-task)')}</button>
        </div>
        <div class="inno-seg">
          <button type="button" class="cta" data-fail="1" ${!cross || tripped ? 'disabled' : ''}>${tr(`模拟错配失败 (${fuseState.fails}/2)`, `Log mismatch fail (${fuseState.fails}/2)`)}</button>
          <button type="button" data-fail="0" ${!cross || fuseState.fails === 0 ? 'disabled' : ''}>${tr('重置', 'Reset')}</button>
        </div>
      </div>

      <div class="vault-table-wrap">
        <table class="vault-tbl">
          <thead>
            <tr>
              <th>${tr('记忆条目', 'Card ID')}</th>
              <th>Scope</th>
              <th>${tr('作用', 'Effect')}</th>
              <th class="num">${tr('失败', 'Fails')}</th>
              <th class="num">${tr('状态', 'Status')}</th>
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
        <span>${tr('隔离与停用规则', 'Isolation rule')}</span>
        <code>if card.scope != current_scene → block &nbsp;|&nbsp; if consecutive_fails ≥ 2 → retire() &amp; fallback()</code>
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

  function renderGate() {
    const regimes = [
      {
        nameZh: '目标明确', nameEn: 'Clear scene',
        statZh: 'ABC 79/100 局零输入', statEn: '79/100 ABC zero-input',
        tier: 0, budget: '0 / 2',
        noteZh: '画面和指令都清楚时完全不打断，直接交给冻结策略自己做完。',
        noteEn: 'When perception and intent are clear, stay silent and let the frozen policy finish on its own.',
        vid: './omni%20harness/demo/Ora.mp4', poster: './omni%20harness/demo/Ora.jpg',
        vTagZh: 'Ora 9B × ABC · 自主运行统计', vTagEn: 'Ora 9B × ABC · Autonomy',
        vCapZh: '100 组配对中 79 局全程 0 外部输入，局均介入 0.27 次，净增 10 个百分点且 0 退步。',
        vCapEn: '79 of 100 paired ABC runs needed zero input (0.27 avg inputs/ep) while gaining +10 pp with 0 regressions.'
      },
      {
        nameZh: '遮挡或抓空', nameEn: 'Occluded / miss',
        statZh: '先本地重试 · 0 问', statEn: 'Retry locally · 0 ask',
        tier: 1, budget: '0 / 2',
        noteZh: '遇到机械臂遮挡、深度缺失或单次抓空时，先收臂重看或换点重试，能自己解决就不问人。',
        noteEn: 'On self-occlusion, missing depth, or a single miss, retry locally first instead of interrupting the user.',
        vid: './qwen%20harness/demo/R1-Retry.mp4', poster: './qwen%20harness/docs/r1-books.jpg',
        vTagZh: 'Qwen 27B × R1 · 本地重试录像', vTagEn: 'Qwen 27B × R1 · Local retry',
        vCapZh: 'carry-310 第 137 帧抓空后自主偏移换抓，不消耗提问次数。',
        vCapEn: 'After frame-137 miss in carry-310, the arm adjusts and holds without spending question budget.'
      },
      {
        nameZh: '双碗歧义', nameEn: 'Two-bowl ambiguity',
        statZh: '临时对话 · 答完即清', statEn: 'Temporary dialogue · freed',
        tier: 2, budget: '1 / 2',
        qZh: '桌上有两个符合条件的碗，放进哪一个？', qEn: 'Two valid bowls detected—which one?',
        opt1Zh: '1 · 放左碗（粉）', opt1En: '1 · Left bowl (pink)',
        opt2Zh: '2 · 放右碗（紫）', opt2En: '2 · Right bowl (purple)',
        noteZh: '只有靠画面解不开的偏好歧义，才临时开一段独立对话问一句；收到选项后立刻清掉临时记录，主上下文不增加词元。',
        noteEn: 'Only unresolved preference ambiguity opens a temporary probe; once answered, the dialogue is discarded immediately (+0 main tokens).',
        vid: './omni%20harness/demo/Ora.mp4', poster: './omni%20harness/demo/Ora.jpg',
        vTagZh: 'Ora 9B · 歧义提问录像', vTagEn: 'Ora 9B · Isolated probe',
        vCapZh: '面对粉紫两只碗时仅问一句，确认左碗后立即清掉临时对话并继续抓取。',
        vCapEn: 'With two valid bowls, it asks one brief question, discards the temporary dialogue, and continues.'
      },
      {
        nameZh: '中文提问评测 19/20', nameEn: 'CN eval 19/20',
        statZh: '准确率 19/20 · 精确率 9/9', statEn: '19/20 acc · 9/9 prec',
        tier: 2, budget: '1 / 2',
        qZh: '前方书架通道被挡住，从哪一侧绕过去？', qEn: 'Shelf aisle blocked—which detour side?',
        opt1Zh: '1 · 从左侧绕', opt1En: '1 · Detour left',
        opt2Zh: '2 · 从右侧绕', opt2En: '2 · Detour right',
        noteZh: '在 20 例独立中文场景测试中，该不该问的判断准确率 19/20（95%），问出的 9 次全部确有必要（精确率 9/9）。',
        noteEn: 'Across 20 held-out Chinese test scenes, ask-vs-act gating scored 19/20 accuracy (95%) and 9/9 precision (100%).',
        vid: './qwen%20harness/demo/R1-Servo.mp4', poster: './qwen%20harness/docs/r1-books.jpg',
        vTagZh: 'Qwen 27B × R1 · 中文提问录像', vTagEn: 'Qwen 27B × R1 · CN gating',
        vCapZh: '过滤掉深度异常和臂身遮挡后，只在确实需要人定夺时发起一次简短二选一提问。',
        vCapEn: 'After filtering invalid depth and arm occlusion, it only asks when human choice is genuinely needed.'
      }
    ];

    const r = regimes[gateState.regime];
    const hasSandbox = r.tier === 2;
    const disposed = hasSandbox && gateState.answered !== null;

    badge.textContent = disposed
      ? tr('临时对话已清理 · 主上下文 +0 词元', 'Temporary dialogue freed · +0 main tokens')
      : tr(r.statZh, r.statEn);
    caption.textContent = tr(r.noteZh, r.noteEn);
    setVideo(r.vid, r.poster, tr(r.vTagZh, r.vTagEn), tr(r.vCapZh, r.vCapEn));

    const tiers = [
      { n: '01', t: tr('通用意图编译 → 直接执行', 'Intent compiler → act directly'), sub: tr('semantic.py 编译短英文原子指令 · ABC 79/100 局零输入', 'current_subgoal_en + pending_steps · 79/100 zero-input'), st: r.tier === 0 ? 'active' : 'passed' },
      { n: '02', t: tr('物理停滞自救（微抬退避 + 腕视重看）', 'Stall recovery (lift-back + re-look)'), sub: tr('连续 2 步 stopped 先自救，不消耗提问次数', 'After 2 stopped steps, recover safely before asking'), st: r.tier === 1 ? 'active' : (r.tier > 1 ? 'passed' : 'standby') },
      { n: '03', t: tr('开临时对话轻问一句', 'Ask in a temporary dialogue'), sub: tr('每局最多 2 问，答完当场清理（+0 tok）', 'Budget ≤ 2/ep · freed immediately (+0 tok)'), st: disposed ? 'disposed' : (r.tier === 2 ? 'warn' : 'standby') }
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
              ${t.st === 'active' ? tr('当前命中', 'ACTIVE') : t.st === 'warn' ? tr('等待回答', 'OPEN') : t.st === 'disposed' ? tr('已清理', 'FREED') : t.st === 'passed' ? tr('已跳过', 'BYPASSED') : tr('休眠', 'IDLE')}
            </span>
          </div>
        `).join('')}
      </div>

      ${hasSandbox ? `
        <div class="sandbox-drawer${disposed ? ' disposed' : ''}">
          <div class="sd-head">
            <code>TEMPORARY PROBE · ${disposed ? 'FREED' : 'OPEN'}</code>
            <span>${tr('主上下文增量：+0 tok', 'Main context diff: +0 tok')}</span>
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
              <p>${tr(`已把选项 ${gateState.answered} 交给策略；临时对话记录已清空，不影响主上下文。`,
                      `Choice ${gateState.answered} passed to the policy; temporary dialogue cleared with +0 main tokens.`)}</p>
              <button type="button" data-ans="reset">${tr('再试一次', 'Try again')}</button>
            </div>
          `}
        </div>
      ` : `
        <div class="fuse-strip">
          <span>${tr('运行统计', 'Gate stats')}</span>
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
