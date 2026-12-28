'use strict';
window.createInnovations = function ({ tr, onLanguage }) {
  const images = [...document.querySelectorAll('#innovations img[data-en-alt]')]
    .map(img => [img, img.alt]);
  const translateImages = () => {
    images.forEach(([img, zh]) => { img.alt = tr(zh, img.dataset.enAlt); });
  };
  translateImages();
  onLanguage(translateImages);
  document.querySelectorAll('[data-innovation]').forEach(root => {
    mountInnovation(root, Number(root.dataset.innovation), tr, onLanguage);
  });
};

function mountInnovation(root, mode, tr, onLanguage) {
  const find = role => root.querySelector(`[data-role="${role}"]`);
  const stage = find('inno-stage');
  const vid = find('inno-vid');
  const vidTag = find('inno-vid-tag');
  const vidCap = find('inno-vid-cap');
  const evList = find('inno-ev-list');
  const kpiRow = find('inno-kpi-row');
  const caption = find('inno-caption');
  const badge = find('inno-badge');
  const details = root.querySelector('details');

  const ICO_CHECK = './site/media/icons/check.webp?v=20261225v11';
  const ICO_CROSS = './site/media/icons/cross.webp?v=20261225v11';
  const ICO_SNOW = './site/media/icons/snow.webp?v=20261225v11';

  const probeState = { idx: 0, answered: null };
  const memState = { idx: 0 };
  const throttleState = { idx: 0 };

  function setVideo(src, poster, tag, cap, kpis, bullets) {
    if (vid.getAttribute('src') !== src) {
      vid.pause();
      if (poster) vid.setAttribute('poster', poster); else vid.removeAttribute('poster');
      vid.setAttribute('src', src);
      vid.load();
      vid.play().catch(() => {});
    }
    vidTag.textContent = tag;
    vidCap.textContent = cap;
    if (evList && bullets) {
      evList.innerHTML = bullets.map(([ok, txt]) => `
        <li><img class="micro-ico" src="${ok ? ICO_CHECK : ICO_CROSS}" alt=""><span>${txt}</span></li>
      `).join('');
    }
    if (kpiRow && kpis) {
      kpiRow.innerHTML = kpis.map(([val, lbl]) => `
        <div class="inno-kpi-box"><b>${val}</b><span>${lbl}</span></div>
      `).join('');
    }
  }

  function heroVisual(img, altZh, altEn, items) {
    return `
      <div class="inno-hero-visual">
        <img src="${img}" alt="${tr(altZh, altEn)}" decoding="async">
        <div class="inno-visual-legend">
          ${items.map(([ok, zh, en]) => `
            <div class="ivl-item"><img class="micro-ico" src="${ok ? ICO_CHECK : ICO_CROSS}" alt=""><span>${tr(zh, en)}</span></div>
          `).join('')}
        </div>
      </div>`;
  }

  /* TAB 01: UNIVERSAL QUESTIONING — Causal-VOI Open-Ended Side-Channel Diagnosis */
  function renderProbe() {
    const modes = [
      {
        btnZh: '连续空抓', btnEn: 'Empty Grasp',
        triggerZh: '右腕连续 2 次空抓 · 接触力 0 N · 目标距 0.41 m',
        triggerEn: '2 consecutive right-wrist misses · 0 N · target 0.41 m',
        u: 'u = 0.71',
        task: 'stack_bowls',
        image: './site/media/inno_probe.webp',
        nameZh: '叠碗', nameEn: 'Stack bowls',
        qZh: '两次都从这只粉碗右侧抓空——你是要抓粉碗，还是旁边那只紫碗？',
        qEn: 'Two misses right of the pink bowl—grasp the pink bowl or the purple one next to it?',
        opt1Zh: '1 · 抓粉碗', opt1En: '1 · Pink bowl',
        opt2Zh: '2 · 抓紫碗', opt2En: '2 · Purple bowl'
      },
      {
        btnZh: '持续受阻', btnEn: 'Blocked',
        triggerZh: '放入 2 次受阻 · 瓶身距隔板 1.2 cm · 偏航 34°',
        triggerEn: '2 blocked placements · bottle 1.2 cm from divider · yaw 34°',
        u: 'u = 0.68',
        task: 'put_bottles',
        image: './site/media/inno_probe_bottles.png',
        nameZh: '放瓶子', nameEn: 'Place bottles',
        qZh: '瓶身总碰隔板——你是要把瓶横放进去，还是换到右边的大格？',
        qEn: 'The bottle keeps hitting the divider—lay it sideways or move to the larger slot on the right?',
        opt1Zh: '1 · 横放进格', opt1En: '1 · Lay sideways',
        opt2Zh: '2 · 换右侧大格', opt2En: '2 · Right slot'
      },
      {
        btnZh: '规则歧义', btnEn: 'Rule Ambiguity',
        triggerZh: '接触前 0.4 s · 三条规则同等置信',
        triggerEn: '0.4 s before contact · three rules tied',
        u: 'u = 0.66',
        task: 'press_by_number',
        image: './site/media/inno_probe_buttons.png',
        nameZh: '按数字按钮', nameEn: 'Press numbered buttons',
        qZh: '1 号键和 3 号键挨着——你是要按编号 3，还是按亮灯的那个？',
        qEn: 'Buttons 1 and 3 sit side by side—press number 3 or the one that is lit?',
        opt1Zh: '1 · 按编号 3', opt1En: '1 · Number 3',
        opt2Zh: '2 · 按亮灯的', opt2En: '2 · Lit button'
      }
    ];

    const m = modes[probeState.idx];
    const disposed = probeState.answered !== null;

    badge.textContent = tr('遥测门控 u ≥ 0.65 · 2 消息旁路生问',
      'Telemetry gate u ≥ 0.65 · 2-message side-channel');
    caption.textContent = tr(
      '无需人工编写问题模板：物理遥测过阈（u ≥ 0.65）才开独立 2 消息多模态旁路，现场生成 1 句直击决策缺口的问题，答完即焚、主上下文 +0。',
      'No hand-written question templates: only physical telemetry above u ≥ 0.65 opens an independent 2-message multimodal side-channel, generates one root-cause question, then clears it at +0 main-context cost.'
    );

    setVideo(
      './qwen%20harness/demo/Qwen-Interact-Probe.mp4?v=20261225v11',
      './qwen%20harness/docs/interact-probe.jpg?v=20261225v11',
      tr('Qwen 27B · general_pickup 仿真录像', 'Qwen 27B · general_pickup simulation'),
      tr('清晰时保持静默，过阈时由独立旁路生成一句问题，回答后清除旁路，主上下文 +0 词元。',
        'When the telemetry gate fires, the side-channel asks one question and clears after the answer (+0 main tokens).'),
      [
        ['u ≥ 0.65', tr('物理遥测门控', 'Telemetry gate')],
        [tr('2 消息', '2 msgs'), tr('旁路诊断开销', 'Side-channel')],
        ['11 / 11', tr('测试任务均生成有效问题', 'tested tasks produced useful questions')]
      ],
      [
        [true, tr('按头视、腕视 RGB 与遥测残差现场生成一句根因问题', 'Composes a root-cause question from head and wrist RGB and telemetry residuals')],
        [true, tr('遥测过阈才开启诊断旁路', 'The telemetry gate controls whether the side-channel runs')],
        [true, tr('独立两条消息，答完清除，主上下文 +0', 'Two disposable messages, cleared at +0 main-context cost')]
      ]
    );

    const rows = [
      {
        n: '01', row: 'gs-active', pill: 'active', pillLabel: tr('过阈触发', 'GATED'),
        t: tr('遥测门控', 'Telemetry gate'),
        sub: tr(`${m.triggerZh} · ${m.u}（阈值 0.65）`, `${m.triggerEn} · ${m.u} (threshold 0.65)`)
      },
      {
        n: '02', row: disposed ? 'gs-passed' : 'gs-warn', pill: disposed ? 'standby' : 'warn', pillLabel: disposed ? tr('已清除', 'CLEARED') : tr('旁路诊断', 'PROBE'),
        t: tr('2 消息多模态诊断旁路', '2-message multimodal side-channel'),
        sub: tr('头视 + 腕视 RGB + 遥测残差 → 1 句根因问题 · thinking=0 · limit=180 · new_prefix=true',
          'Head + wrist RGB + telemetry residuals → one root-cause question · thinking=0 · limit=180 · new_prefix=true')
      },
      {
        n: '03', row: disposed ? 'gs-active' : 'gs-passed', pill: disposed ? 'active' : 'standby', pillLabel: disposed ? tr('已焚毁', 'FREED') : tr('待回答', 'IDLE'),
        t: tr('一问一答即焚', 'One question, one answer, then burned'),
        sub: tr('1 键回答后销毁旁路，主上下文 +0 膨胀，只保留 1 行决策结论', 'One-tap answer destroys the probe at +0 main-context growth, keeping one decision line')
      }
    ];

    stage.innerHTML = `
      <figure class="inno-hero-visual probe-illustration">
        <img src="${m.image}" alt="${tr(m.nameZh + '：机器人操作场景示意', m.nameEn + ': illustrated robot task')}">
        <figcaption class="probe-scene-caption" role="status">
          <b>${tr(m.nameZh, m.nameEn)} · ${tr(m.btnZh, m.btnEn)}</b>
          <span>${disposed
            ? tr(`已确认：${(probeState.answered === 1 ? m.opt1Zh : m.opt2Zh).slice(4)}`,
              `Confirmed: ${(probeState.answered === 1 ? m.opt1En : m.opt2En).slice(4)}`)
            : tr('等待确认', 'Awaiting confirmation')}</span>
        </figcaption>
      </figure>

      <div class="inno-bar">
        <div class="inno-seg">
          ${modes.map((item, i) => `
            <button type="button" data-pm="${i}" aria-pressed="${i === probeState.idx}">${tr(item.btnZh, item.btnEn)}</button>
          `).join('')}
        </div>
        <span class="inno-meta">${m.task} · ${m.u}</span>
      </div>

      <div class="gate-stepper">
        ${rows.map(r => `
          <div class="gs-row ${r.row}">
            <span class="gs-num">${r.n}</span>
            <div class="gs-body"><b>${r.t}</b><span>${r.sub}</span></div>
            <span class="v-pill ${r.pill}">${r.pillLabel}</span>
          </div>
        `).join('')}
      </div>

      <div class="sandbox-drawer${disposed ? ' disposed' : ''}">
        <div class="sd-head">
          <code>CAUSAL-VOI SIDE-CHANNEL · ${disposed ? 'CLEARED' : 'OPEN'} · thinking=0 · limit=180 · new_prefix=true</code>
          <span>${tr('主上下文：+0 token', 'Main context: +0 token')}</span>
        </div>
        ${!disposed ? `
          <div class="sd-body">
            <div>
              <p class="sd-telemetry">${tr('遥测：', 'Telemetry: ')}${tr(m.triggerZh, m.triggerEn)}</p>
              <p>${tr(m.qZh, m.qEn)}</p>
            </div>
            <div class="inno-seg">
              <button type="button" class="cta" data-ans="1">${tr(m.opt1Zh, m.opt1En)}</button>
              <button type="button" class="cta" data-ans="2">${tr(m.opt2Zh, m.opt2En)}</button>
            </div>
          </div>
        ` : `
          <div class="sd-body done">
            <p><img class="micro-ico" src="${ICO_CHECK}" alt=""> ${tr(`已采用「${(probeState.answered === 1 ? m.opt1Zh : m.opt2Zh).slice(4)}」。旁路 2 条消息已销毁（主上下文 +0 token），仅留 1 行决策结论。`,
                    `Decision: ${(probeState.answered === 1 ? m.opt1En : m.opt2En).slice(4)}; 2 probe messages cleared (+0 main tokens), leaving one decision line.`)}</p>
            <button type="button" data-ans="reset">${tr('再试一次', 'Retry')}</button>
          </div>
        `}
      </div>

      <div class="fuse-strip">
        <span>${tr('无模板提问覆盖全部 11 个测试任务 · 部分案例', 'Template-free questions in all 11 tested tasks · Selected examples')}</span>
        <code>general_pickup · press_by_number · put_bottles · stack_bowls · hang_mugs · pour_balls_into_vase</code>
      </div>`;

    stage.querySelectorAll('button[data-pm]').forEach(b => b.onclick = () => {
      probeState.idx = Number(b.dataset.pm);
      probeState.answered = null;
      renderProbe();
    });
    stage.querySelectorAll('button[data-ans]').forEach(button => button.onclick = () => {
      if (button.dataset.ans === 'reset') {
        probeState.answered = null;
        renderProbe();
        stage.querySelector('[data-ans="1"]').focus();
        return;
      }

      probeState.answered = Number(button.dataset.ans);
      renderProbe();
      stage.querySelector('[data-ans="reset"]').focus({ preventScroll: true });
    });
  }

  /* TAB 02: UNIVERSAL MEMORY — Dual-Track Executable Memory + AutoDream 2.0 */
  function renderMemory() {
    const rules = [
      ['01 · AVOID', 'avoid_high_empty_close',
        '高位空夹：夹爪还悬在高处就闭合 → 强制先降到目标高度再夹。',
        'High empty close: closing while still above the target → enforce descending before closing.'],
      ['02 · AVOID', 'avoid_ceiling_upward',
        '顶吸上行：触顶后继续向上提 → 截断上行，改走侧向脱离。',
        'Ceiling upward: pulling up after hitting the top → cut the lift and move sideways.'],
      ['03 · AVOID', 'avoid_outer_fast_carry',
        '外沿快运：持物在台沿高速搬运 → 先收回安全带，再降速搬运。',
        'Outer fast carry: high-speed carry along the table edge → retract to the safe band and slow down.'],
      ['04 · AVOID', 'avoid_task_failure',
        '任务失败：同类失败模式 → 记成可执行禁令，不再靠长提示词反复提醒。',
        'Task failure: recurring failure pattern → stored as an executable ban instead of long prompt reminders.']
    ];

    const goodBody = `
      <div class="steer-prim-grid">
        <div class="steer-prim-card is-on">
          <div class="sp-top"><small>01 · LIVE ANCHOR</small><span class="v-pill active">NCC ≥ 0.90</span></div>
          <b><img class="micro-ico" src="${ICO_CHECK}" alt=""> ${tr('60-D RGB-D 活体视觉锚点', '60-D RGB-D live visual anchor')}</b>
          <p>${tr('次轮 NCC ≥ 0.90 匹配 + 活体深度核验 + 0.45 cm 精对准，物体移位仍可重新锁定。', 'Next-round NCC ≥ 0.90 match, live depth check and 0.45 cm fine alignment re-lock shifted objects.')}</p>
        </div>
        <div class="steer-prim-card is-on">
          <div class="sp-top"><small>02 · VISUAL SKILLS</small><span class="v-pill active">0 VLM · 0 TOKEN</span></div>
          <b><img class="micro-ico" src="${ICO_CHECK}" alt=""> ${tr('末端微技能', 'End-effector micro-skills')}</b>
          <p>${tr('固化抓 / 放点与 grasp_z_cm / place_z_cm，底层直接调用，不再让 VLM 逐步重算。', 'Caches grasp and place points plus grasp_z_cm / place_z_cm for direct low-level execution.')}</p>
        </div>
        <div class="steer-prim-card">
          <div class="sp-top"><small>03 · TASK PRIORS</small><span class="v-pill active">OBJECT-AGNOSTIC</span></div>
          <b><img class="micro-ico" src="${ICO_CHECK}" alt=""> ${tr('task_action_priors 物体无关先验', 'task_action_priors, object-agnostic')}</b>
          <p>${tr('动作先验不绑定具体物体或任务，换对象仍可直接迁移，无需按任务手写经验。', 'Action priors are not tied to one object or task, so they transfer without hand-written lessons.')}</p>
        </div>
      </div>
      <div class="dc-prompt ok">
        <small>GOOD-ACTION EXECUTION · ZERO-VLM / ZERO-TOKEN</small>
        <code>${tr('60-D 锚点 · grasp_z_cm / place_z_cm · 0.45 cm 精对准 · 次轮 0 交互直接执行', '60-D anchor · grasp_z_cm / place_z_cm · 0.45 cm fine alignment · 0-input next-round execution')}</code>
      </div>
      <div class="inno-flow inno-execution-chain" tabindex="0">
        ${['approach', 'descend', 'terminal_close', 'lift', 'carry', 'terminal_release'].map((s, i) => `
          ${i ? '<span class="if-arrow">→</span>' : ''}<span class="if-node${i === 5 ? ' is-final' : ''}">${s}</span>
        `).join('')}
      </div>`;

    const badBody = `
      <div class="inno-rule-grid">
        ${rules.map(([k, name, zh, en]) => `
          <div class="steer-prim-card is-on">
            <div class="sp-top"><small>${k}</small><span class="v-pill quarantined">AVOID</span></div>
            <b><img class="micro-ico" src="${ICO_CROSS}" alt=""> <code>${name}</code></b>
            <p>${tr(zh, en)}</p>
          </div>
        `).join('')}
      </div>
      <div class="dc-prompt">
        <small>BAD-ACTION CARD · ≤ 60 TOKEN · TOTAL MEMORY ≤ 200 TOKEN</small>
        <code>${tr('AVOID 高位空夹 · DO 先降 2.5 cm 再夹 · 连错 2 次熔断 → 接力健康技能 · 局末 AutoDream 合并去重', 'AVOID high empty close · DO descend 2.5 cm before close · 2 misses trip the breaker → hand off to a healthy skill · end-of-episode AutoDream merges and dedupes')}</code>
      </div>
      <div class="fuse-strip">
        <span>${tr('护栏执行时机', 'Guardrail timing')}</span>
        <code>${tr('动作前查 AVOID 规则 → 命中则改写为目标动作 → 同一先验或视觉技能连续失败 2 次熔断，接力健康技能', 'Check AVOID rules before motion → rewrite to the target action if hit → 2 consecutive misses trip the breaker and hand off to a healthy skill')}</code>
      </div>`;

    const dreamSteps = [
      { n: '01', row: 'gs-active', pill: 'active', pillLabel: tr('离线扫描', 'SCAN'),
        t: tr('局末离线扫描 events.jsonl', 'End-of-episode offline scan of events.jsonl'),
        sub: tr('AutoDream 2.0 只在局末离线汇总，不占在线推理与上下文', 'AutoDream 2.0 consolidates offline at episode end, costing no online inference or context') },
      { n: '02', row: 'gs-warn', pill: 'warn', pillLabel: tr('合并', 'MERGE'),
        t: tr('合并近重复经历', 'Merge near-duplicate traces'),
        sub: tr('相近的活体锚点与同类护栏规则合并成更短的 DO / AVOID 条目', 'Near-duplicate live anchors and rule families merge into shorter DO / AVOID cards') },
      { n: '03', row: 'gs-passed', pill: 'standby', pillLabel: '≤ 200 TOKEN',
        t: tr('去重清理隔离僵尸', 'Dedupe and prune quarantined skills'),
        sub: tr('清理已隔离 / 失效技能与重复条目，总记忆 ≤ 200 token', 'Removes quarantined or stale skills and duplicates, keeping total memory ≤ 200 token') },
      { n: '04', row: 'gs-passed', pill: 'active', pillLabel: tr('醒来可用', 'READY'),
        t: tr('睡后醒来：更短、更稳', 'Wakes up shorter and steadier'),
        sub: tr('下一局直接调用 ≤ 60 token 坏动作卡与精简 visual_skills', 'Next episode directly uses ≤ 60 token bad-action cards and trimmed visual_skills') }
    ];

    const dreamBody = `
      <div class="gate-stepper">
        ${dreamSteps.map(s => `
          <div class="gs-row ${s.row}">
            <span class="gs-num">${s.n}</span>
            <div class="gs-body"><b>${s.t}</b><span>${s.sub}</span></div>
            <span class="v-pill ${s.pill}">${s.pillLabel}</span>
          </div>
        `).join('')}
      </div>
      <div class="dc-prompt ok">
        <small>AUTODREAM 2.0 · SLEEP CONSOLIDATION</small>
        <code>events.jsonl → merge near-duplicates → prune quarantined → ≤ 200 token total memory</code>
      </div>
      <div class="fuse-strip">
        <span>${tr('局后离线凝结', 'Sleep consolidation')}</span>
        <code>${tr('在线零开销 · 每张 DO/AVOID 卡 ≤ 60 token · 总记忆 ≤ 200 token', 'Zero online cost · ≤ 60 token per DO/AVOID card · ≤ 200 token total memory')}</code>
      </div>`;

    const modes = [
      {
        btnZh: '好动作 → 0-VLM 技能', btnEn: 'Good → 0-VLM Skills',
        badgeZh: '好动作记忆：60-D 活体锚点 + visual_skills · 次轮 0 交互',
        badgeEn: 'Good memory: 60-D live anchor + visual_skills · 0-input reuse',
        img: './site/media/inno_memory.webp?v=20261225v11',
        altZh: '纯文本提示抓偏与 60-D 活体视觉锚点精准锁定对照',
        altEn: 'Plain-text miss compared with a 60-D live visual anchor locking on target',
        legend: [
          [false, '纯文本提示：物体移位或偏置就抓偏', 'Plain text: misses on shifts or bias'],
          [true, '活体锚点 + 微技能：次轮 0 交互复现', 'Live anchor + micro-skills: 0-input reuse']
        ],
        body: goodBody,
        src: './qwen%20harness/demo/R1-Memory.mp4?v=20261225v11',
        poster: './qwen%20harness/docs/r1-books.jpg?v=20261225v11',
        tagZh: 'R1 Pro · route-310 第二轮 0 输入复现',
        tagEn: 'R1 Pro · route-310 2nd-round 0-input reuse',
        capZh: 'route-310 第二轮 0 输入 0 提问复现双件取放入箱：次轮由 60-D 活体锚点 + visual_skills 直接执行（原生 Q = 2/6）。',
        capEn: 'route-310 round 2 replays two pick-and-place cycles with 0 input and 0 questions via live anchors and visual_skills (native Q = 2/6).',
        kpis: [
          ['0 ' + tr('输入', 'inputs'), tr('次轮 0 交互', '0-input reuse')],
          ['0 ' + tr('提问', 'questions'), tr('全程自主', 'Autonomous')],
          ['≥ 0.90', tr('NCC 活体核验', 'NCC live check')]
        ],
        bullets: [
          [true, tr('60-D RGB-D 活体锚点：次轮 NCC ≥ 0.90 + 活体深度核验 + 0.45 cm 精对准', '60-D RGB-D live anchor: next-round NCC ≥ 0.90, live depth check, 0.45 cm alignment')],
          [true, tr('visual_skills 固化抓 / 放点与 grasp_z_cm / place_z_cm，0-VLM / 0-token 执行 6 步末端链', 'visual_skills caches grasp/place points plus grasp_z_cm / place_z_cm for a 0-VLM / 0-token chain')],
          [true, tr('task_action_priors 物体无关先验，换物体仍可直接调用', 'task_action_priors are object-agnostic and still run on new objects')]
        ]
      },
      {
        btnZh: '坏动作 → 护栏卡', btnEn: 'Bad → Guardrails',
        badgeZh: '坏动作记忆：bad_action_rules · ≤ 60 token DO/AVOID · 连错 2 次熔断',
        badgeEn: 'Bad memory: bad_action_rules · ≤ 60 token DO/AVOID · 2-miss breaker',
        img: './site/media/inno_fuse.webp?v=20261225v11',
        altZh: '好动作分箱记忆与坏动作被隔离护栏拦下的双轨示意',
        altEn: 'Dual-track illustration with good actions sorted into bins and bad actions isolated by a guardrail',
        legend: [
          [false, '坏动作不再让 VLM 反复重踩坑', 'Bad actions never get replayed by the VLM'],
          [true, '凝成确定性堰栏卡，局末 AutoDream 去重清理', 'Compiled into deterministic guardrail cards, deduped by AutoDream']
        ],
        body: badBody,
        src: './qwen%20harness/demo/R1-Retry.mp4?v=20261225v11',
        poster: '',
        tagZh: 'R1 Pro · 抓空后自动换抓（carry-310）',
        tagEn: 'R1 Pro · Auto Retry After Miss (carry-310)',
        capZh: '第 137 帧抓空写入避坑卡，零人工介入自动调整接触位与深度并在第 142 帧持稳，随后完成第二件装箱（原生 Q = 3/6）。',
        capEn: 'Frame-137 miss writes an avoid card; contact point and depth self-adjust with zero human input, holding steady at frame 142 (native Q = 3/6).',
        kpis: [
          [tr('第 137 帧', 'Frame 137'), tr('写入避坑卡', 'Avoid card')],
          ['0 ' + tr('人工', 'human'), tr('自动换抓', 'Auto retry')],
          [tr('第 142 帧', 'Frame 142'), tr('持稳通过', 'Steady hold')]
        ],
        bullets: [
          [true, tr('bad_action_rules 四条护栏：avoid_high_empty_close / avoid_ceiling_upward / avoid_outer_fast_carry / avoid_task_failure', 'Four bad_action_rules: avoid_high_empty_close / avoid_ceiling_upward / avoid_outer_fast_carry / avoid_task_failure')],
          [true, tr('坏动作卡 ≤ 60 token DO/AVOID，总记忆 ≤ 200 token，不把整段失败录像塞进上下文', 'Bad-action cards stay ≤ 60 token DO/AVOID and ≤ 200 token total, never dumping failed videos into context')],
          [true, tr('同一先验或视觉技能连续失败 2 次立即熔断，接力健康技能；局末 AutoDream 合并去重', 'Two consecutive misses trip the breaker and hand off to a healthy skill; AutoDream merges and dedupes')]
        ]
      },
      {
        btnZh: 'AutoDream 2.0 · 局后离线凝结', btnEn: 'AutoDream 2.0 · Sleep',
        badgeZh: 'AutoDream 2.0：局末离线扫描 events.jsonl · 合并去重 · 总记忆 ≤ 200 token',
        badgeEn: 'AutoDream 2.0: offline events.jsonl scan · merge & dedupe · ≤ 200 token total',
        img: './site/media/inno_fuse.webp?v=20261225v11',
        altZh: '记忆条目在局末离线合并去重并清出隔离区的示意',
        altEn: 'Memory entries merged and deduped offline at episode end with quarantined items cleared',
        legend: [
          [true, '局末离线扫描 events.jsonl，不占在线推理', 'Offline events.jsonl scan at episode end, zero online cost'],
          [true, '合并近重复锚点与规则，总记忆 ≤ 200 token', 'Near-duplicate anchors and rules merged, total ≤ 200 token']
        ],
        body: dreamBody,
        src: './qwen%20harness/demo/Qwen-Quarantine-L4.mp4?v=20261225v11',
        poster: './qwen%20harness/docs/quarantine-l4.jpg?v=20261225v11',
        tagZh: 'Qwen 27B · 连错熔断与 AutoDream 清理',
        tagEn: 'Qwen 27B · Breaker & AutoDream Cleanup',
        capZh: '错偏置连错 2 步立即熔断停用，局末 AutoDream 2.0 扫描 events.jsonl 合并去重清理，随后自愈 1/1。',
        capEn: 'A wrong bias trips the breaker after 2 misses, AutoDream 2.0 scans events.jsonl to merge and clean up, then recovers to 1/1.',
        kpis: [
          ['2 ' + tr('次', 'misses'), tr('连错即熔断', 'Breaker trip')],
          [tr('离线', 'Offline'), tr('events.jsonl 扫描', 'events.jsonl scan')],
          ['≤ 200 token', tr('总记忆上限', 'Memory budget')]
        ],
        bullets: [
          [true, tr('AutoDream 2.0 只在局末离线扫描 events.jsonl，不占在线步时与上下文', 'AutoDream 2.0 scans events.jsonl offline between episodes, costing no online time or context')],
          [true, tr('合并近重复活体锚点与同类护栏规则，清理隔离僵尸技能后再入库', 'Merges near-duplicate live anchors and rule families, prunes quarantined skills before commit')],
          [true, tr('睡后醒来：更短 DO/AVOID 卡 + 精简 visual_skills，总记忆 ≤ 200 token', 'Wakes up with shorter DO/AVOID cards and trimmed visual_skills under ≤ 200 token')]
        ]
      }
    ];

    const c = modes[memState.idx];
    badge.textContent = tr(c.badgeZh, c.badgeEn);
    caption.textContent = tr(
      '好动作编译为 0-VLM 末端执行技能，坏动作凝结为 ≤60 token 确定性护栏卡；局末 AutoDream 2.0 离线合并去重，总记忆 ≤200 token。',
      'Good actions compile into 0-VLM end-effector skills and bad actions into ≤60 token deterministic guardrails; AutoDream 2.0 merges and dedupes offline, keeping total memory ≤200 token.'
    );
    setVideo(c.src, c.poster, tr(c.tagZh, c.tagEn), tr(c.capZh, c.capEn), c.kpis, c.bullets);

    stage.innerHTML = `
      ${heroVisual(c.img, c.altZh, c.altEn, c.legend)}

      <div class="inno-bar">
        <div class="inno-seg">
          ${modes.map((item, i) => `
            <button type="button" data-mm="${i}" aria-pressed="${i === memState.idx}">${tr(item.btnZh, item.btnEn)}</button>
          `).join('')}
        </div>
        <span class="inno-meta"><img class="micro-ico" src="${ICO_SNOW}" alt=""> ${tr('总记忆 ≤ 200 token', 'Total memory ≤ 200 token')}</span>
      </div>

      ${c.body}`;

    stage.querySelectorAll('button[data-mm]').forEach(b => b.onclick = () => {
      memState.idx = Number(b.dataset.mm);
      renderMemory();
    });
  }

  /* TAB 03: REASONING THROTTLE & GUARDRAILS — Adaptive Thinking Budget, Cycle 9.2, Zero-Privilege Audit */
  function renderThrottle() {
    const tiers = [
      {
        token: '448', pct: 22,
        nmZh: '精伺服', nmEn: 'Fine servo',
        descZh: '末端对准 / 下降 / 松爪：只做短链冲刺，不进入长推理链',
        descEn: 'Alignment, descent and release run as a short servo burst, not a long reasoning chain'
      },
      {
        token: '1024', pct: 50,
        nmZh: '引导态', nmEn: 'Guided',
        descZh: '人类点选 / 短句给出目标，策略在预算内完成结构化拆步',
        descEn: 'Human clicks or short notes set the goal; structured steps fit within the cap'
      },
      {
        token: '2048', pct: 100,
        nmZh: '首次截断后收束', nmEn: 'Post-truncation cap',
        descZh: '首次生成截断后，将后续预算收束到 2048，减少无效思考',
        descEn: 'After the first generation truncation, cap subsequent reasoning at 2048 to reduce wasted compute'
      }
    ];

    const modes = [
      {
        btnZh: '精伺服 448', btnEn: 'Fine Servo 448',
        badgeZh: '精伺服 448 token · 零特权逐帧复演',
        badgeEn: 'Fine servo 448 token · zero-privilege replay',
        src: './qwen%20harness/demo/R1-Servo.mp4?v=20261225v11',
        poster: './qwen%20harness/docs/r1-books.jpg?v=20261225v11',
        tagZh: 'R1 Pro · 精伺服末端执行（正式配对）',
        tagEn: 'R1 Pro · Fine-Servo Execution (paired run)',
        capZh: '图书装箱仿真展示末端对准和放置。逐帧预算需查运行日志。',
        capEn: 'The book-packing simulation illustrates alignment and placement. Check runtime logs for frame-level budgets.',
        kpis: [
          ['448', tr('精伺服思考上限', 'Fine-servo cap')],
          ['0', tr('T0 基线改动', 'T0 changes')],
          ['59.46 s', tr('正式配对实录', 'Paired rollout')]
        ]
      },
      {
        btnZh: '引导态 1024', btnEn: 'Guided 1024',
        badgeZh: '引导态 1024 token · 零特权逐帧复演',
        badgeEn: 'Guided 1024 token · zero-privilege replay',
        src: './qwen%20harness/demo/R1-Interact-T1.mp4?v=20261225v11',
        poster: './qwen%20harness/docs/r1-interact-t1.jpg?v=20261225v11',
        tagZh: 'R1 Pro · 引导态双点配对（B1K T1）',
        tagEn: 'R1 Pro · Guided Paired Pins (B1K T1)',
        capZh: 'B1K 仿真展示双点配对和在途改向。逐帧预算需查运行日志。',
        capEn: 'The B1K simulation illustrates paired pins and mid-motion redirection. Check runtime logs for frame-level budgets.',
        kpis: [
          ['1024', tr('引导态思考上限', 'Guided cap')],
          ['0', tr('T0 基线改动', 'T0 changes')],
          ['Q 0.333', tr('原生任务进度', 'Native Q')]
        ]
      },
      {
        btnZh: '截断后收束 2048', btnEn: 'Post-truncation 2048',
        badgeZh: '首次截断后收束 2048 token · 不动 T0',
        badgeEn: 'Post-truncation 2048 token · T0 untouched',
        src: './qwen%20harness/demo/Qwen-Dirty-L4.mp4?v=20261225v11',
        poster: './qwen%20harness/docs/dirty-l4.jpg?v=20261225v11',
        tagZh: 'Qwen 27B · Dirty L4 记忆消融（仿真）',
        tagEn: 'Qwen 27B · Dirty L4 memory ablation (simulation)',
        capZh: 'Dirty L4 录像展示纯文本记忆与可执行记忆的对照。2048 是独立的截断后预算规则。',
        capEn: 'The Dirty L4 footage compares text and executable memory. The 2048 post-truncation rule is a separate mechanism.',
        kpis: [
          ['2048', tr('截断后预算上限', 'Post-truncation cap')],
          ['0', tr('T0 基线改动', 'T0 changes')],
          ['7.4×', tr('记忆消融提速', 'Memory ablation speedup')]
        ]
      }
    ];

    const m = modes[throttleState.idx];

    badge.textContent = tr(m.badgeZh, m.badgeEn);
    caption.textContent = tr(
      '推理只在 harness 侧节流：精伺服 448 / 引导态 1024 / 首次截断后收束 2048，预算收束减少无效思考，保持 T0；外部 Astra High 零特权，report.inspect() 逐帧复演核验。',
      'Thinking is throttled only on the harness side: 448 fine servo, 1024 guided, 2048 post-truncation cap, to reduce wasted reasoning while preserving T0; external Astra High is zero-privilege and report.inspect() replays every frame.'
    );
    setVideo(
      m.src, m.poster, tr(m.tagZh, m.tagEn), tr(m.capZh, m.capEn), m.kpis,
      [
        [true, tr('自适应思考预算：精伺服 448 / 引导态 1024 / 截断后收束 2048，只在 harness 侧扣减，不动 T0', 'Adaptive budget: 448 fine servo / 1024 guided / 2048 post-truncation cap, deducted only on the harness side, T0 untouched')],
        [true, tr('首次生成截断后收束预算，减少无效思考', 'Cap reasoning after the first generation truncation to reduce wasted compute')],
        [true, tr('零特权可审计：外部 Astra High 只看公开 RGB-D 与遥测，report.inspect() 逐帧复演核验', 'Zero-privilege audit: external Astra High sees only public RGB-D and telemetry; report.inspect() replays frame by frame')]
      ]
    );

    stage.innerHTML = `
      <div class="inno-bar">
        <div class="inno-seg">
          ${modes.map((item, i) => `
            <button type="button" data-tm="${i}" aria-pressed="${i === throttleState.idx}">${tr(item.btnZh, item.btnEn)}</button>
          `).join('')}
        </div>
        <span class="inno-meta"><img class="micro-ico" src="${ICO_SNOW}" alt=""> ${tr('不动 T0 · 零特权', 'T0 untouched · zero privilege')}</span>
      </div>

      <div class="gate-stepper">
        ${tiers.map((t, i) => `
          <div class="gs-row ${i === throttleState.idx ? 'gs-active' : 'gs-passed'}">
            <span class="gs-num gs-num-wide">${t.token}</span>
            <div class="gs-body">
              <b>${tr(t.nmZh, t.nmEn)} · ${t.token} token</b>
              <span>${tr(t.descZh, t.descEn)}</span>
              <div class="dm-track" style="margin-top:5px"><i class="${i === throttleState.idx ? 'ok' : 'bad'}" style="width:${t.pct}%;background:${i === throttleState.idx ? 'var(--leaf)' : 'var(--grid)'}"></i></div>
            </div>
            <span class="v-pill ${i === throttleState.idx ? 'active' : 'standby'}">${i === throttleState.idx ? tr('当前档', 'ACTIVE') : t.token + ' token'}</span>
          </div>
        `).join('')}
        <div class="gs-row gs-passed">
          <span class="gs-num">T0</span>
          <div class="gs-body"><b>${tr('原始基线：不节流', 'Original baseline: untouched')}</b><span>${tr('所有预算扣减只在 harness 侧发生，T0 按原策略原预算运行', 'All budget deductions stay on the harness side; T0 runs with its original budget')}</span></div>
          <span class="v-pill standby">${tr('不动 T0', 'UNTOUCHED')}</span>
        </div>
      </div>

      <div class="fuse-strip">
        <b>${tr('截断后收束', 'Post-truncation cap')}</b><small>${tr('内部实现名称：Cycle 9.2', 'Internal implementation name: Cycle 9.2')}</small>
        <code>448 → 1024 → 2048 · ${tr('首次生成截断后收束', 'cap reasoning after the first generation truncation')}</code>
        <span class="v-pill warn">${tr('防过思', 'THROTTLED')}</span>
      </div>

      <div class="steer-prim-grid">
        <div class="steer-prim-card is-on">
          <div class="sp-top"><small>ZERO PRIVILEGE</small><span class="v-pill active">${tr('仅公开信息', 'PUBLIC ONLY')}</span></div>
          <b><img class="micro-ico" src="${ICO_CHECK}" alt=""> ${tr('外部 Astra High 零特权', 'External Astra High, zero privilege')}</b>
          <p>${tr('只读公开 RGB-D 与遥测，不接触仿真器 GT 或内部状态特权。', 'Reads only public RGB-D and telemetry, with no simulator GT or privileged state.')}</p>
        </div>
        <div class="steer-prim-card">
          <div class="sp-top"><small>GUARDRAIL REWRITE</small><span class="v-pill warn">${tr('显式记录', 'LOGGED')}</span></div>
          <b><img class="micro-ico" src="${ICO_CHECK}" alt=""> ${tr('宏执行与护栏改写', 'Macro execution & guardrail rewrites')}</b>
          <p>${tr('每次护栏改写都显式记录并保留在可复演日志中，不静默改动作。', 'Every guardrail rewrite is explicit and journaled for replay, never silent.')}</p>
        </div>
        <div class="steer-prim-card is-on">
          <div class="sp-top"><small>FRAME-BY-FRAME AUDIT</small><span class="v-pill active">report.inspect()</span></div>
          <b><img class="micro-ico" src="${ICO_CHECK}" alt=""> ${tr('预算扣减逐帧复演', 'Budget deductions replayed frame by frame')}</b>
          <p>${tr('宏执行、护栏改写、预算扣减均由 report.inspect() 逐帧复演核验。', 'Macro execution, guardrail rewrites and budget deductions are all replayed frame by frame by report.inspect().')}</p>
        </div>
      </div>`;

    stage.querySelectorAll('button[data-tm]').forEach(b => b.onclick = () => {
      throttleState.idx = Number(b.dataset.tm);
      renderThrottle();
    });
  }

  const render = [renderProbe, renderMemory, renderThrottle][mode];
  details.addEventListener('toggle', () => {
    if (details.open) render();
    else vid.pause();
  });
  if (mode === 0) {
    document.addEventListener('inspect-point', () => {
      details.open = true;
      root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
  onLanguage(() => { if (details.open) render(); });
}
