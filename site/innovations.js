'use strict';
window.createInnovations = function ({ $, tr, onLanguage, choices }) {
  const root = $('#inno-lab');
  if (!root) return;

  const stage = $('#inno-stage');
  const vid = $('#inno-vid');
  const vidTag = $('#inno-vid-tag');
  const vidCap = $('#inno-vid-cap');
  const evList = $('#inno-ev-list');
  const kpiRow = $('#inno-kpi-row');
  const caption = $('#inno-caption');
  const badge = $('#inno-badge');

  const ICO_CHECK = './site/media/icons/check.webp?v=20261225v10';
  const ICO_CROSS = './site/media/icons/cross.webp?v=20261225v10';
  const ICO_SNOW = './site/media/icons/snow.webp?v=20261225v10';

  let tab = 0; // 0: Two-Tier Executable Memory, 1: Scene Isolation & 2-Miss Auto-Fuse, 2: Mid-Run Steering & Self-Rescue Probing
  const memState = { idx: 0 };
  const fuseState = { mode: 'dirty2clean', fails: 2 };
  const gateState = { idx: 0, answered: null };

  function setVideo(src, poster, tag, cap, kpis, bullets) {
    if (vid.getAttribute('src') !== src) {
      vid.pause();
      vid.setAttribute('poster', poster);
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

  function renderMemory() {
    const cases = [
      {
        btnZh: '失准物理 L4 · 7.4×', btnEn: 'Dirty L4 · 7.4×',
        badgeZh: '0 交互 T2：Full 75% vs 纯文本 25% · 快 7.4×',
        badgeEn: '0-input T2: Full 75% vs Text 25% · 7.4× faster',
        src: './qwen%20harness/demo/Qwen-Dirty-L4.mp4?v=20261225v10',
        poster: './qwen%20harness/docs/dirty-l4.jpg?v=20261225v10',
        tagZh: 'Qwen 27B · 失准物理 L4 同库消融', tagEn: 'Qwen 27B · Dirty L4 ablation',
        capZh: '同库、同锁定 0 交互分屏对比（末端外加 [+3, -2] cm 物理偏置）：纯文本记忆反复抓偏耗时 1562 s 仍失败；编译为视觉锚点 + 控制偏置后 211.7 s 一次成功。',
        capEn: 'Same DB, strict 0-input under [+3, -2] cm bias: plain-text memory fails at 1562 s (0/1), while compiled visual anchors + control offsets finish in 211.7 s (1/1).',
        kpis: [
          ['7.4×', tr('失准物理提速', 'Dirty L4 speedup')],
          ['−78%', tr('词元消耗下降', 'Token reduction')],
          ['+50 pp', tr('净胜纯文本记忆', 'Over text-only')]
        ],
        ragPromptZh: '“上次在蓝车右侧抓偏了，请补偿一点再抓。”',
        ragPromptEn: '"Last run drifted right on the blue car—compensate carefully."',
        ragKv: [
          ['ee_bias_applied', '0.00 cm'],
          ['Dirty L4 (0 int)', '1562s · 0/1'],
          ['tokens', '126.7k tok']
        ],
        ragMeter: 11.2,
        ragFootZh: '话塞进提示词，底层动作坐标纹丝不动，照样抓偏。',
        ragFootEn: 'Advice stays in text while actuator coordinates stay uncalibrated.',
        fullCode: '{ anchor: "60D_rgbd", ee_bias: [+3.0, -2.0], dz: -1.2, pose_first: true }',
        fullKv: [
          ['Dirty L4 (0 int)', '211.7s · 1/1'],
          ['tokens', '27.8k (−78%)'],
          ['RoboDojo T2', '75.0% (6/8)']
        ],
        fullMeter: 75.0,
        fullFootZh: '视觉重锚定 + 偏置直达控制器，0 交互一次抓稳（7 动作）。',
        fullFootEn: 'Live visual re-anchor + direct controller offset hits 1/1 in 7 moves.'
      },
      {
        btnZh: '闹钟拾取 L5 · 7.6×', btnEn: 'Pickup L5 · 7.6×',
        badgeZh: '同库 0 交互：20.2k 词元 1/1 vs 纯文本 97.9k 0/1',
        badgeEn: 'Same DB 0-input: 20.2k tok 1/1 vs Text 97.9k 0/1',
        src: './qwen%20harness/demo/Qwen-Pickup-L5.mp4?v=20261225v10',
        poster: './qwen%20harness/docs/pickup-l5.jpg?v=20261225v10',
        tagZh: 'Qwen 27B · 闹钟拾取 L5 同库消融', tagEn: 'Qwen 27B · Pickup L5 ablation',
        capZh: 'Clean general_pickup L5 同库 0 交互对比：纯文本提示卡壳 1062.6 s 仍 0/1；活体视觉锚点 + 腕视验收 139.1 s 稳健起提 1/1。',
        capEn: 'Clean general_pickup L5 at 0 input: text-only stalls for 1062.6 s (0/1), while live visual anchoring + wrist check completes cleanly in 139.1 s (1/1).',
        kpis: [
          ['7.6×', tr('执行耗时提速', 'Wall-time speedup')],
          ['−79%', tr('词元直降', 'Token drop')],
          ['100%', tr('Clean 拾取 T2', 'Clean Pickup T2')]
        ],
        ragPromptZh: '“上次碰到闹钟顶边，这次先对齐窄边再往下抓。”',
        ragPromptEn: '"Hit the alarm clock top last time—align narrow side first."',
        ragKv: [
          ['contact_z_bias', '0.00 cm'],
          ['Clean L5 (0 int)', '1062.6s · 0/1'],
          ['tokens', '97.9k tok']
        ],
        ragMeter: 18.0,
        ragFootZh: '纯靠语言描述空间偏移，多次重复碰顶夹空。',
        ragFootEn: 'Verbal hints fail to keep yaw and descent depth consistent.',
        fullCode: '{ anchor: "60D_rgbd", pose_before_descend: true, dz: -0.6, decouple: true }',
        fullKv: [
          ['Clean L5 (0 int)', '139.1s · 1/1'],
          ['tokens', '20.2k (−79%)'],
          ['thinking_cap', '1024/2048']
        ],
        fullMeter: 100.0,
        fullFootZh: '先旋腕对正再深降包夹，并自动收紧思考预算提速。',
        fullFootEn: 'Enforces pose-before-descend and tightens thinking cap automatically.'
      },
      {
        btnZh: '多物接力对齐 L12', btnEn: '3-Block Align L12',
        badgeZh: '多物体实时重锚定：3 块沿尺对齐 · 词元 −38.6%',
        badgeEn: 'Multi-object re-anchor: 3 blocks aligned · -38.6% tok',
        src: './qwen%20harness/demo/Qwen-Align-L12.mp4?v=20261225v10',
        poster: './qwen%20harness/docs/align-l12.jpg?v=20261225v10',
        tagZh: 'Qwen 27B · 三块积木沿尺排列（L12）', tagEn: 'Qwen 27B · 3-Block Align (L12)',
        capZh: '0 人工输入下用 60-D 活体 RGB-D 锚点配合邻域排除，连续重定位并依次对齐三块紫色积木（21 动作 / 126 步，1/1）。',
        capEn: 'Zero-input multi-object chaining: 60-D live RGB-D anchors with neighborhood exclusion re-lock and align all three purple blocks (21 moves, 1/1).',
        kpis: [
          ['3/3', tr('多物连续重锚定', 'Objects re-anchored')],
          ['−38.6%', tr('较基线省词元', 'Tokens vs baseline')],
          ['0', tr('全程人工输入', 'Human inputs')]
        ],
        ragPromptZh: '“按顺序把三块紫积木沿尺子排齐，别抓重了。”',
        ragPromptEn: '"Align all three purple blocks along the ruler without repeats."',
        ragKv: [
          ['re_anchor_mode', 'static coords'],
          ['baseline_tok', '101.5k tok'],
          ['multi_obj_lock', 'none']
        ],
        ragMeter: 33.3,
        ragFootZh: '死记旧像素坐标一旦移位或换块就反复抓空旧位置。',
        ragFootEn: 'Replaying static coordinates breaks the moment objects move.',
        fullCode: '{ anchor: "60D_rgbd", refine: "2px", exclude_radius: "4cm", multi_obj: true }',
        fullKv: [
          ['Clean L12 (0 int)', '21 mv · 1/1'],
          ['tokens', '62.3k (−38.6%)'],
          ['B1K 3-Task Q', '0.033 → 0.211']
        ],
        fullMeter: 83.3,
        fullFootZh: '每块实时匹配 60-D 视觉特征并自动排除已放区域。',
        fullFootEn: 'Matches 60-D RGB-D features live while excluding finished zones.'
      }
    ];

    const c = cases[memState.idx];
    badge.textContent = tr(c.badgeZh, c.badgeEn);
    caption.textContent = tr(
      '纯文本记忆只把教训写进提示词，面对物体移位或物理偏置仍容易抓偏（RoboDojo 仅 25%）。我们只在物理起提验稳后把经验编译为 60-D 活体视觉锚点 + 底层控制偏置，次轮严格 0 交互直接提至 75%（+50 pp）。',
      'Text-only memory sits in the prompt and misses whenever objects move or physics drift (25% on RoboDojo). Compiling lift-verified holds into 60-D live RGB-D anchors and controller offsets jumps strict 0-input T2 to 75% (+50 pp).'
    );
    setVideo(c.src, c.poster, tr(c.tagZh, c.tagEn), tr(c.capZh, c.capEn), c.kpis, [
      [true, tr('60-D 活体 RGB-D 锚点实时重定位，物体移位不失效', '60-D live RGB-D anchor re-locks even when objects move')],
      [true, tr('偏差直接编译进控制器（ee_bias / dz / Pose-First），不靠长提示词', 'Compiles offsets directly into control (ee_bias / dz / Pose-First)')],
      [false, tr('同库纯文本 RAG 无法改动落爪坐标，RoboDojo 0 交互仅 25%', 'Text-only RAG leaves coordinates unchanged (25% on RoboDojo)')]
    ]);

    stage.innerHTML = `
      <div class="inno-hero-visual">
        <img src="./site/media/inno_memory.webp?v=20261225v10" alt="${tr('纯文本提示抓偏 vs 活体视觉锚点与控制偏置精准锁定', 'Plain-text prompt miss vs live visual anchor and control offset lock')}" loading="lazy">
        <div class="inno-visual-legend">
          <div class="ivl-item"><img class="micro-ico" src="${ICO_CROSS}" alt=""><span>${tr('纯文本提示：物体微移或物理偏置照样抓空', 'Plain-text prompt: misses when shifted or biased')}</span></div>
          <div class="ivl-item"><img class="micro-ico" src="${ICO_CHECK}" alt=""><span>${tr('活体锚点 + 偏置：实时重定位并补偿落点', 'Live anchor + offset: re-locks & corrects motion')}</span></div>
        </div>
      </div>

      <div class="inno-bar">
        <div class="inno-seg">
          ${cases.map((item, i) => `
            <button type="button" data-mc="${i}" aria-pressed="${i === memState.idx}">${tr(item.btnZh, item.btnEn)}</button>
          `).join('')}
        </div>
        <span class="inno-meta"><img class="micro-ico" src="${ICO_SNOW}" alt=""> ${tr('同库 0 交互 · 权重冻结', 'Same DB · 0-input · Frozen')}</span>
      </div>

      <div class="diff-cols">
        <div class="diff-card muted-card">
          <div class="dc-head">
            <span class="dc-head-l"><img class="micro-ico" src="${ICO_CROSS}" alt="">${tr('纯文本记忆（RAG）', 'Text-Only RAG')}</span>
            <span class="v-pill quarantined">${tr('不改动作', 'PROMPT ONLY')}</span>
          </div>
          <div class="dc-prompt">
            <small>TEXT PROMPT</small>
            <code>${tr(c.ragPromptZh, c.ragPromptEn)}</code>
          </div>
          <dl class="dc-kv">
            ${c.ragKv.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}
          </dl>
          <div class="dc-meter">
            <div class="dm-row"><span>${tr('实测表现', 'Measured')}</span><b class="bad">${c.ragMeter}%</b></div>
            <div class="dm-track"><i class="bad" style="width:${c.ragMeter}%"></i></div>
          </div>
          <div class="dc-foot bad">${tr(c.ragFootZh, c.ragFootEn)}</div>
        </div>

        <div class="diff-card active-card">
          <div class="dc-head">
            <span class="dc-head-l"><img class="micro-ico" src="${ICO_CHECK}" alt="">${tr('可执行双层记忆', 'Executable Memory')}</span>
            <span class="v-pill active">${tr('直达控制层', 'COMPILED')}</span>
          </div>
          <div class="dc-prompt ok">
            <small>60-D VISUAL ANCHOR + KINETIC PRIOR</small>
            <code>${c.fullCode}</code>
          </div>
          <dl class="dc-kv">
            ${c.fullKv.map(([k, v], idx) => `<div class="${idx < 2 ? 'changed' : ''}"><dt>${k}</dt><dd class="ok"><b>${v}</b></dd></div>`).join('')}
          </dl>
          <div class="dc-meter">
            <div class="dm-row"><span>${tr('同库 0 交互表现', 'Same-DB 0-input')}</span><b class="ok">${c.fullMeter}%</b></div>
            <div class="dm-track"><i class="ok" style="width:${c.fullMeter}%"></i></div>
          </div>
          <div class="dc-foot ok">${tr(c.fullFootZh, c.fullFootEn)}</div>
        </div>
      </div>`;

    stage.querySelectorAll('button[data-mc]').forEach(b => b.onclick = () => {
      memState.idx = Number(b.dataset.mc);
      renderMemory();
    });
  }

  function renderFuse() {
    const isDirty = fuseState.mode === 'dirty2clean';
    const tripped = fuseState.fails >= 2;

    badge.textContent = isDirty
      ? (tripped
          ? tr('错二即废已触发：第 2 步停用错偏置 · 0 交互逆转 1/1', '2-miss fuse tripped: retired at step 2 · 0-input 1/1')
          : tr(`注入失准旧库 · 失配计数 ${fuseState.fails}/2`, `Stale DB loaded · mismatch ${fuseState.fails}/2`))
      : tr('310 → 306 跨任务：0 跨场景串台 · 空库自主 1/3', '310 → 306 cross-task: 0 leaks · clean autonomy 1/3');

    caption.textContent = tr(
      '真实家庭里环境与物理会变：记忆如果不分场景、不懂淘汰，越存越坏。我们按房间与任务严格隔离记忆，并在新环境下给偏置设“连错 2 步自动熔断 + 局间 AutoDream 清理”，实测带错库进 Clean L4 当场自愈 1/1。',
      'Homes change over time—unscoped or stale memories silently degrade policies. We isolate cards per scene with zero bleed, auto-retire any offset after 2 consecutive mismatches, and prune zombies via AutoDream (recovering live to 1/1 on Clean L4).'
    );

    if (isDirty) {
      setVideo(
        './qwen%20harness/demo/Qwen-Quarantine-L4.mp4?v=20261225v10',
        './qwen%20harness/docs/quarantine-l4.jpg?v=20261225v10',
        tr('Qwen 27B · 错偏置 2 步熔断实录（Clean L4）', 'Qwen 27B · Stale-Bias 2-Step Fuse'),
        tr('把失准物理的旧偏置库刻意注入干净 Clean L4 且锁定 0 交互：第 2 步自动停用错配 ee_bias，当场找回准星完成 1/1，局末 AutoDream 清除 2 条僵尸记录。',
           'Deliberately injecting Dirty L4 offsets into Clean L4 at 0 input: step 2 auto-retires stale ee_bias, recovers live to 1/1, and AutoDream prunes 2 dead rows.'),
        [
          ['seq = 2', tr('连错 2 步熔断', 'Auto-fuse trigger')],
          ['1/1', tr('0 交互当场自愈', '0-input recovery')],
          ['0', tr('跨场景串台泄漏', 'Cross-scene leaks')]
        ],
        [
          [true, tr('按场景与任务键严格隔离，跨任务 0 串台加载', 'Strictly keyed per scene & task with 0 cross-room bleed')],
          [false, tr('故意注入失准环境旧偏置，第 2 步连续失配立刻停用', 'Injected stale dirty-physics bias auto-retires at step 2')],
          [true, tr('当场无人工干预逆转 1/1，局末 AutoDream 清除僵尸行', 'Recovers live to 1/1; AutoDream prunes zombie rows post-run')]
        ]
      );
    } else {
      setVideo(
        './qwen%20harness/demo/R1-Recovery.mp4',
        './qwen%20harness/docs/r1-books.jpg',
        tr('R1 Pro · 310 → 306 跨任务隔离实录', 'R1 Pro · 310 → 306 Cross-Task Isolation'),
        tr('带着图书装箱（310）记忆进入捡垃圾（306）：原房间站位与锚点被隔离不串台，边缘偏置失灵 2 次自动停用，安全回退自主完成 1/3。',
           'Carrying Task 310 memory into Task 306: room poses stay isolated with zero leak, mismatched offsets retire after 2 fails, falling back cleanly to 1/3.'),
        [
          ['0 leak', tr('书房/客厅严格隔离', 'Strict room scope')],
          ['2 / 2', tr('旧偏置自动停用', 'Stale card retired')],
          ['AutoDream', tr('局间自动清理', 'Idle DB pruning')]
        ],
        [
          [true, tr('书房站位与投箱锚点严格隔离，不带入客厅垃圾任务', 'Desk poses and bin anchors stay isolated from living-room trash')],
          [false, tr('跨任务试运行的旧避让偏置连错 2 次自动作废', 'Global edge offset retires automatically after 2 mismatches')],
          [true, tr('回退至无污染基座策略，零人工输入自主完成 1/3', 'Clean base policy takes over safely for 0-input 1/3')]
        ]
      );
    }

    const rows = isDirty ? [
      {
        id: 'ee_bias_x (+3.0)',
        scope: 'dirty_l4',
        desc: tr('失准环境旧偏置（与干净场景冲突）', 'Stale X offset from dirty physics'),
        fails: `${fuseState.fails} / 2`,
        cls: tripped ? 'quarantined' : (fuseState.fails === 1 ? 'warn' : 'active'),
        st: tripped ? tr('已熔断', 'RETIRED') : (fuseState.fails === 1 ? tr('预警 1/2', 'WARN 1/2') : tr('试运行', 'TRIAL')),
        ok: !tripped
      },
      {
        id: 'ee_bias_y (-2.0)',
        scope: 'dirty_l4',
        desc: tr('失准环境旧偏置（连错 2 步自动作废）', 'Stale Y offset (retires at 2 misses)'),
        fails: `${fuseState.fails} / 2`,
        cls: tripped ? 'quarantined' : (fuseState.fails === 1 ? 'warn' : 'active'),
        st: tripped ? tr('已熔断', 'RETIRED') : (fuseState.fails === 1 ? tr('预警 1/2', 'WARN 1/2') : tr('试运行', 'TRIAL')),
        ok: !tripped
      },
      {
        id: 'align_l8_anchor',
        scope: 'scene:align',
        desc: tr('其他任务视觉锚点（严格隔离不加载）', 'Other-task visual card (blocked)'),
        fails: '0 / 2',
        cls: 'blocked',
        st: tr('各屋隔离', 'ISOLATED'),
        ok: true
      },
      {
        id: 'autodream_sweep',
        scope: 'post_run',
        desc: tr('局间整理：删除已停用僵尸偏置，防库膨胀', 'Post-run sweep prunes retired zombies'),
        fails: '—',
        cls: tripped ? 'active' : 'standby',
        st: tripped ? tr('已清理 2 条', 'PRUNED 2') : tr('待命', 'STANDBY'),
        ok: true
      }
    ] : [
      {
        id: 'desk_pose_310',
        scope: 'scene:310',
        desc: tr('书桌靠近站位与朝向（不带入 306）', 'Desk approach pose (blocked in 306)'),
        fails: '0 / 2',
        cls: 'blocked',
        st: tr('各屋隔离', 'ISOLATED'),
        ok: true
      },
      {
        id: 'bin_anchor_310',
        scope: 'scene:310',
        desc: tr('图书收纳箱投放锚点（零串台）', 'Book bin anchor (zero bleed)'),
        fails: '0 / 2',
        cls: 'blocked',
        st: tr('各屋隔离', 'ISOLATED'),
        ok: true
      },
      {
        id: 'edge_avoid_137',
        scope: 'global',
        desc: tr('旧避让偏置 (Δx −3.5 cm)', 'Old avoidance offset (Δx −3.5 cm)'),
        fails: `${fuseState.fails} / 2`,
        cls: tripped ? 'quarantined' : (fuseState.fails === 1 ? 'warn' : 'active'),
        st: tripped ? tr('已熔断', 'RETIRED') : (fuseState.fails === 1 ? tr('预警 1/2', 'WARN 1/2') : tr('试运行', 'TRIAL')),
        ok: !tripped
      },
      {
        id: 'clean_fallback',
        scope: 'default',
        desc: tr('无污染基座策略安全接管（1/3）', 'Clean base policy fallback (1/3)'),
        fails: '—',
        cls: tripped ? 'active' : 'standby',
        st: tripped ? tr('接管生效', 'ACTIVE') : tr('待命', 'STANDBY'),
        ok: true
      }
    ];

    stage.innerHTML = `
      <div class="inno-hero-visual">
        <img src="./site/media/inno_fuse.webp?v=20261225v10" alt="${tr('各屋各记场景隔离与错二即废自动熔断示意', 'Scene-scoped isolation trays and 2-miss automatic breaker fuse')}" loading="lazy">
        <div class="inno-visual-legend">
          <div class="ivl-item"><img class="micro-ico" src="${ICO_CHECK}" alt=""><span>${tr('各屋各记：不同房间与任务严隔零串台', 'Scene-scoped: kitchen & desk cards never mix')}</span></div>
          <div class="ivl-item"><img class="micro-ico" src="${ICO_CROSS}" alt=""><span>${tr('错二即废：旧偏置连错 2 步熔断并局间清理', 'Auto-fuse: stale card ejected at 2 misses')}</span></div>
        </div>
      </div>

      <div class="inno-bar">
        <div class="inno-seg">
          <button type="button" data-fm="dirty2clean" aria-pressed="${isDirty}">${tr('RoboDojo · 失准库 → 干净场', 'RoboDojo · Dirty DB → Clean')}</button>
          <button type="button" data-fm="b1k306" aria-pressed="${!isDirty}">${tr('R1 Pro · 310 → 306 跨任务', 'R1 Pro · 310 → 306 Cross-Task')}</button>
        </div>
        <div class="inno-seg">
          <button type="button" class="cta" data-fail="1" ${tripped ? 'disabled' : ''}>${tr(`触发失配 (${fuseState.fails}/2)`, `Log mismatch (${fuseState.fails}/2)`)}</button>
          <button type="button" data-fail="0" ${fuseState.fails === 0 ? 'disabled' : ''}>${tr('重置', 'Reset')}</button>
        </div>
      </div>

      <div class="vault-table-wrap">
        <table class="vault-tbl">
          <thead>
            <tr>
              <th>${tr('记忆条目', 'Memory Card')}</th>
              <th>Scope</th>
              <th>${tr('机制动作', 'Behavior')}</th>
              <th class="num">${tr('连错', 'Misses')}</th>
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
                <td class="num"><span class="v-pill ${r.cls}"><img class="micro-ico" src="${r.cls === 'quarantined' ? ICO_CROSS : ICO_CHECK}" alt=""> ${r.st}</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>`;

    stage.querySelectorAll('button[data-fm]').forEach(b => b.onclick = () => {
      fuseState.mode = b.dataset.fm;
      fuseState.fails = 2;
      renderFuse();
    });
    stage.querySelectorAll('button[data-fail]').forEach(b => b.onclick = () => {
      if (b.dataset.fail === '1' && fuseState.fails < 2) fuseState.fails++;
      else if (b.dataset.fail === '0') fuseState.fails = 0;
      renderFuse();
    });
  }

  function renderGate() {
    const modes = [
      {
        btnZh: '点选反问标定 (Dojo T1)', btnEn: 'Point & Probe (Dojo T1)',
        statZh: '3 次真实交互 → 标定偏置 + 写入锚点 (1/1)', statEn: '3 real inputs → bias calibrated + anchor saved (1/1)',
        tier: 2, budget: '2 / 2', interactive: false,
        noteZh: '失准蓝车 T1 实录：先中途打断点选，遇到连停与腕视未确认时触发 A/B/C 不确定性轻问（U=1.00 / 0.66），实时标定 ee_bias 并经起提 +9.9 cm 验稳入库。',
        noteEn: 'Dirty L4 T1 rollout: mid-run interrupt + RGB-D click, then uncertainty-gated A/B/C probes (U=1.00 / 0.66) calibrate ee_bias and commit a lift-verified (+9.9 cm) visual anchor.',
        src: './qwen%20harness/demo/Qwen-Interact-Steer.mp4?v=20261225v10',
        poster: './qwen%20harness/docs/interact-steer.jpg?v=20261225v10',
        tagZh: 'Qwen 27B · 蓝车在线点选与反问（T1 Guided）', tagEn: 'Qwen 27B · Online Steering & Probing (T1)',
        capZh: '3 次真实交互（1 次中途打断点选 + 2 次视觉 A/B/C 轻问）17 动作通关 1/1，直接生成次轮 0 交互 7 动作快 7.4× 的双层记忆库。',
        capEn: '3 real interactions (1 mid-run click + 2 visual A/B/C probes) reach 1/1 and compile the exact DB that runs 7.4× faster at 0 input next episode.',
        kpis: [
          ['3 次', tr('真实人机交互', 'Real interactions')],
          ['+9.9 cm', tr('物理起提验稳', 'Verified lift')],
          ['1/1', tr('次轮 0 交互复用', 'Reused at 0-input')]
        ]
      },
      {
        btnZh: '先自救再轻问 (Clean T1)', btnEn: 'Self-Rescue First (Clean T1)',
        statZh: 'seq 5 先微抬自救 → seq 7 才轻问 → 1/1', statEn: 'seq 5 self-rescue → seq 7 single probe → 1/1',
        tier: 1, budget: '1 / 2', interactive: false,
        noteZh: '闹钟拾取 Clean L5 T1 实录：第 5 步抓空先触发自主微抬自救（dz +3 cm 重看），确认仍需纠偏才在第 7 步弹出 A/B/C 候选轻问，人点一下立刻深降夹稳通关。',
        noteEn: 'Clean Pickup L5 T1: on a frame-5 grasp miss, the arm runs autonomous micro-lift self-rescue first, only popping a single A/B/C probe at step 7 before completing 1/1.',
        src: './qwen%20harness/demo/Qwen-Interact-Probe.mp4?v=20261225v10',
        poster: './qwen%20harness/docs/interact-probe.jpg?v=20261225v10',
        tagZh: 'Qwen 27B · 先自救再轻问（Clean L5 T1）', tagEn: 'Qwen 27B · Self-Rescue Then Probe (L5 T1)',
        capZh: '1 次自主微抬自救 + 1 次门控轻问（u=0.66）+ 2 次深度核验标点，96 步 1/1 成功并写入视觉技能 #1 与 3 条动力学先验。',
        capEn: '1 autonomous self-rescue + 1 uncertainty probe (u=0.66) + 2 depth-verified clicks finish 1/1 in 96 steps and commit visual skill #1 + 3 kinetic priors.',
        kpis: [
          ['1 次', tr('先微抬自主自救', 'Auto self-rescue')],
          ['u=0.66', tr('超阈值才轻问', 'Uncertainty gate')],
          ['19/20', tr('中文提问准确率', 'CN probing acc')]
        ]
      },
      {
        btnZh: 'R1 移动交互 (B1K T1)', btnEn: 'R1 Mobile T1 (B1K)',
        statZh: '双点配对 + 在线打断改向 · 物理试提晋升', statEn: 'Dual-pin pair + mid-run redirect · lift-promoted',
        tier: 2, budget: '2 / 2', interactive: false,
        noteZh: 'BEHAVIOR-1K R1 Pro L1 T1 实录：遮挡反问触发一键双点配对（蓝罐→垃圾桶），抓罐后物理试提 held 正式晋升记忆 #6，中途打断标点改向精准落桶（Q=0.333）。',
        noteEn: 'BEHAVIOR-1K R1 Pro L1 T1: occlusion probe takes a paired click (can → bin), test_lift held promotes visual skill #6, and a mid-run interrupt redirects drop into the bin (Q=0.333).',
        src: './qwen%20harness/demo/R1-Interact-T1.mp4?v=20261225v10',
        poster: './qwen%20harness/docs/r1-interact-t1.jpg?v=20261225v10',
        tagZh: 'R1 Pro · 移动双臂在线交互（L1 T1）', tagEn: 'R1 Pro · Mobile Manipulation T1',
        capZh: '3 次真实交互（2 次反问 + 1 次中途打断）、4 个深度标点；未验稳条目 #7 自动拦截，验稳技能 #6 落盘供后续 0 交互复用。',
        capEn: '3 real inputs (2 probes + 1 mid-run interrupt) and 4 depth pins; unverified card #7 is auto-rejected while lift-verified skill #6 commits for 0-input reuse.',
        kpis: [
          ['4 标点', tr('双点配对 + 改向', 'Paired pins + steer')],
          ['Q 0.333', tr('实测完成度', 'Native Q-score')],
          ['1 拦截', tr('脏记忆自动挡下', 'Unverified blocked')]
        ]
      },
      {
        btnZh: '试答 1 键轻问 (+0 tok)', btnEn: 'Try 1-Click Probe (+0 tok)',
        statZh: '临时旁路轻问 · 答完即焚 +0 词元', statEn: 'Disposable probe · freed at +0 tokens',
        tier: 2, budget: '1 / 2', interactive: true,
        qZh: '桌上有粉、紫两只都符合条件的碗，放哪一只？', qEn: 'Both pink and purple bowls match—which one?',
        opt1Zh: '1 · 放左碗（粉）', opt1En: '1 · Left bowl (pink)',
        opt2Zh: '2 · 放右碗（紫）', opt2En: '2 · Right bowl (purple)',
        noteZh: '只有靠画面解不开的偏好歧义，才在用完即焚的独立旁路 Tape() 里轻问一句；收到选项后立刻销毁临时对话，主上下文增量严格为 +0 词元（ABC 79/100 局零输入）。',
        noteEn: 'Only unresolved preference ambiguity opens a disposable Tape() side-bubble; once tapped, it disappears with +0 main-context tokens (79/100 ABC runs needed zero input).',
        src: './omni%20harness/demo/Ora.mp4',
        poster: './omni%20harness/demo/Ora.jpg',
        tagZh: 'Ora 9B · 不确定性旁路轻问录像', tagEn: 'Ora 9B · Disposable Probe Rollout',
        capZh: '面对粉紫双碗仅问一句确认偏好，答完立即销毁临时上下文并记住左碗选择，ABC 100 局中 79 局全程零输入。',
        capEn: 'Asks once on two-bowl ambiguity, discards the temporary probe immediately, and saves the preference (79/100 ABC runs required zero input).',
        kpis: [
          ['+0 tok', tr('主上下文零增长', 'Main context diff')],
          ['79/100', tr('ABC 全程零输入', 'ABC zero-input')],
          ['864 ms', tr('在途改向响应', 'Mid-run redirect')]
        ]
      }
    ];

    const m = modes[gateState.idx];
    const disposed = m.interactive && gateState.answered !== null;

    badge.textContent = disposed
      ? tr('临时旁路已销毁 · 主上下文 +0 词元', 'Side-probe cleared · +0 main tokens')
      : tr(m.statZh, m.statEn);
    caption.textContent = tr(m.noteZh, m.noteEn);
    setVideo(m.src, m.poster, tr(m.tagZh, m.tagEn), tr(m.capZh, m.capEn), m.kpis, [
      [true, tr('点选与框选经当前帧 RGB-D 深度核验，剔除手臂遮挡与空桌面', 'Clicks & boxes grounded via live RGB-D depth to filter occlusion')],
      [true, tr('遇到停滞先微抬自救重看，仅不确定度超阈值才弹 A/B/C 轻问', 'Micro-lift self-rescue runs first; asks only past uncertainty gate')],
      [true, tr('临时旁路答完即焚，主上下文严格 +0 词元膨胀', 'Disposable side-probe clears immediately with +0 main-context bloat')]
    ]);

    const steps = [
      {
        n: '01',
        t: tr('清晰则静默 · 中途 8 ms 可随时打断改向', 'Silent when clear · 8 ms mid-run redirect'),
        sub: tr('长句自动拆原子步骤 + 活体 RGB-D 深度核验（ABC 79/100 零输入）', 'Auto-splits notes into depth-verified atomic steps (79/100 ABC zero-input)'),
        st: m.tier === 0 ? 'active' : 'passed'
      },
      {
        n: '02',
        t: tr('连停先微抬自救 · 能自己脱困绝不打扰人', 'Autonomous micro-lift self-rescue first'),
        sub: tr('连续 2 步停滞先微抬 + 腕视重看，不消耗单局提问预算', 'Lifts back & re-checks with wrist cam before spending any question budget'),
        st: m.tier === 1 ? 'active' : (m.tier > 1 ? 'passed' : 'standby')
      },
      {
        n: '03',
        t: tr('超阈值才启独立旁路轻问 · 答完即焚 +0 词元', 'Uncertainty-gated disposable probe (+0 tok)'),
        sub: tr('A/B/C 视觉候选项 1 键解决，中文提问 19/20 准确、9/9 精确', 'Visual A/B/C one-tap choices · 19/20 CN accuracy · 9/9 precision'),
        st: disposed ? 'disposed' : (m.tier === 2 ? 'warn' : 'standby')
      }
    ];

    stage.innerHTML = `
      <div class="inno-hero-visual">
        <img src="./site/media/inno_probe.webp?v=20261225v10" alt="${tr('先深度自查再弹出独立轻问气泡且记忆零膨胀示意', 'Robot scanning first, detached disposable 2-choice bubble above compact memory stack')}" loading="lazy">
        <div class="inno-visual-legend">
          <div class="ivl-item"><img class="micro-ico" src="${ICO_CHECK}" alt=""><span>${tr('先深度扫描与微抬自救，真歧义才弹 1 键选项', 'Scans & self-rescues first; asks only on real ties')}</span></div>
          <div class="ivl-item"><img class="micro-ico" src="${ICO_CHECK}" alt=""><span>${tr('独立悬浮旁路答完即清，下方主记忆条零膨胀', 'Detached bubble clears cleanly with +0 context bloat')}</span></div>
        </div>
      </div>

      <div class="inno-bar">
        <div class="inno-seg">
          ${modes.map((item, i) => `
            <button type="button" data-rg="${i}" aria-pressed="${i === gateState.idx}">${tr(item.btnZh, item.btnEn)}</button>
          `).join('')}
        </div>
      </div>

      <div class="gate-stepper">
        ${steps.map(t => `
          <div class="gs-row gs-${t.st}">
            <span class="gs-num">${t.n}</span>
            <div class="gs-body"><b>${t.t}</b><span>${t.sub}</span></div>
            <span class="v-pill ${t.st === 'active' ? 'active' : t.st === 'warn' ? 'warn' : t.st === 'disposed' ? 'blocked' : 'standby'}">
              ${t.st === 'active' ? tr('本例触发', 'ACTIVE') : t.st === 'warn' ? tr('旁路轻问', 'PROBE') : t.st === 'disposed' ? tr('已销毁', 'FREED') : t.st === 'passed' ? tr('已通过', 'PASSED') : tr('休眠', 'IDLE')}
            </span>
          </div>
        `).join('')}
      </div>

      ${m.interactive ? `
        <div class="sandbox-drawer${disposed ? ' disposed' : ''}">
          <div class="sd-head">
            <code>DISPOSABLE TAPE() · ${disposed ? 'CLEARED' : 'OPEN'}</code>
            <span>${tr('主上下文增量：+0 tok', 'Main context diff: +0 tok')}</span>
          </div>
          ${!disposed ? `
            <div class="sd-body">
              <p>${tr(m.qZh, m.qEn)}</p>
              <div class="inno-seg">
                <button type="button" class="cta" data-ans="1">${tr(m.opt1Zh, m.opt1En)}</button>
                <button type="button" class="cta" data-ans="2">${tr(m.opt2Zh, m.opt2En)}</button>
              </div>
            </div>
          ` : `
            <div class="sd-body done">
              <p><img class="micro-ico" src="${ICO_CHECK}" alt=""> ${tr(`已把选项 ${gateState.answered} 下发至执行层；临时旁路已当场销毁，主上下文 +0 词元。`,
                      `Choice ${gateState.answered} dispatched; temporary probe destroyed with +0 main tokens.`)}</p>
              <button type="button" data-ans="reset">${tr('再试一次', 'Try again')}</button>
            </div>
          `}
        </div>
      ` : ''}`;

    stage.querySelectorAll('button[data-rg]').forEach(b => b.onclick = () => {
      gateState.idx = Number(b.dataset.rg);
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
