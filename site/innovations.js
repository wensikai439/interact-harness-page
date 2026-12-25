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

  const ICO_CHECK = './site/media/icons/check.webp?v=20261225v11';
  const ICO_CROSS = './site/media/icons/cross.webp?v=20261225v11';
  const ICO_SNOW = './site/media/icons/snow.webp?v=20261225v11';

  let tab = 0; // 0: Spatial Steering & Mid-Run Redirect, 1: Self-Rescue & Disposable Probing, 2: Two-Tier Executable Memory
  const steerState = { idx: 0 };
  const gateState = { idx: 0, answered: null };
  const memState = { idx: 0 };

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

  /* TAB 01: INTERACTION MODALITY — Spatial Steering, Depth Grounding & Mid-Run Redirect */
  function renderSteering() {
    const modes = [
      {
        btnZh: '点选 + 长句拆步 (Dojo T1)', btnEn: 'Point + Step Split (Dojo T1)',
        badgeZh: '点选/短句 → RGB-D 深度核验 → 3 次交互标定 1/1',
        badgeEn: 'Click/Note → RGB-D depth check → 3 inputs 1/1',
        src: './qwen%20harness/demo/Qwen-Interact-Steer.mp4?v=20261225v11',
        poster: './qwen%20harness/docs/interact-steer.jpg?v=20261225v11',
        tagZh: 'Qwen 27B · 在线点选与短句拆步（Dirty L4 T1）',
        tagEn: 'Qwen 27B · Online Pointing & Step Split (L4 T1)',
        capZh: '操作者中途打断、在画面点选蓝车（d = 0.561 m）并输入自由中文长句，运行层立刻拆成“对齐→低位夹稳→直提”原子步，在线校准 [+3, -2] cm 偏移并起提 +9.9 cm 验稳入库。',
        capEn: 'Operator interrupts mid-run, clicks the blue car (d = 0.561 m), and adds a free-form note—compiled immediately into atomic steps and live [+3, -2] cm calibration to 1/1.',
        kpis: [
          ['0.561 m', tr('活体深度核验', 'Live RGB-D depth')],
          [tr('3 次', '3'), tr('真实交互通关', 'Real inputs to 1/1')],
          ['+9.9 cm', tr('物理起提验稳', 'Verified lift')]
        ],
        bullets: [
          [true, tr('自由中英文长句自动拆成原子步骤，拒绝让用户背命令格式', 'Splits free CN/EN notes into atomic subgoals—zero syntax burden')],
          [true, tr('每次点选/框选经当前帧 RGB-D 深度核验，剔除手臂遮挡与空桌面', 'Every click/box is depth-checked on live RGB-D to filter occlusion')],
          [false, tr('传统纯对话式引导无法指明精确三维落点，也无法中途无损打断', 'Plain chat bots lack 3D spatial precision and break on mid-run stops')]
        ],
        cards: [
          {
            active: true,
            k: 'PRIMITIVE 01 · POINT & BOX',
            tZh: '点选 / 框选 + 活体 RGB-D 核验', tEn: 'Point / Box + Live RGB-D Grounding',
            dZh: '2D 点击直译 3D 坐标 [26.2, -27.3, 2.4] cm，过滤臂遮挡，零真值泄漏。',
            dEn: 'Maps 2D taps to depth-verified 3D targets while filtering self-occlusion.',
            tag: 'd = 0.561 m'
          },
          {
            active: false,
            k: 'PRIMITIVE 02 · PAIRED PINS',
            tZh: '一键双点配对（pin → destination）', tEn: 'One-Shot Paired Pins (pin → dest)',
            dZh: '一次点击同时指明“抓什么”与“放哪儿”，省去多轮来回对话。',
            dEn: 'Specify both pick target and drop bin in one gesture without extra turns.',
            tag: '2 pins / 1 turn'
          },
          {
            active: false,
            k: 'PRIMITIVE 03 · MID-RUN REDIRECT',
            tZh: '在途无损截停与改向', tEn: 'Lossless Mid-Motion Redirect',
            dZh: '保留当前进度与视觉上下文，8 ms 撤回旧动作队列，实测 864 ms 转向。',
            dEn: 'Keeps current context intact; flushes queued chunks in 8 ms (864 ms turn).',
            tag: '8 ms / 864 ms'
          }
        ]
      },
      {
        btnZh: '双点配对 + 持物改向 (R1 T1)', btnEn: 'Paired Pins + Redirect (R1 T1)',
        badgeZh: '一键双点配对 + 持罐半路改向 · 原生 Q = 0.333',
        badgeEn: 'Paired pins + mid-carry redirect · Q = 0.333',
        src: './qwen%20harness/demo/R1-Interact-T1.mp4?v=20261225v11',
        poster: './qwen%20harness/docs/r1-interact-t1.jpg?v=20261225v11',
        tagZh: 'R1 Pro · 双点配对与在途改向（BEHAVIOR-1K T1）',
        tagEn: 'R1 Pro · Paired Pins & Redirect (B1K T1)',
        capZh: 'seq 7 一次性提交“蓝罐 (2.33m) → 垃圾桶 (2.45m)”双点配对；抓稳后 seq 36 在线打断并重标垃圾桶中心 (1.35m)，无需重启回合直接精准落桶。',
        capEn: 'At seq 7, one paired tap links can (2.33 m) → bin (2.45 m); after grasping, a seq 36 mid-run interrupt redirects the drop straight into the trash can (1.35 m).',
        kpis: [
          [tr('4 标点', '4 pins'), tr('双点配对 + 改向', 'Paired pins + steer')],
          ['1.35 m', tr('改向目标测距', 'Redirect depth')],
          ['Q 0.333', tr('实时落桶核验', 'Verified native Q')]
        ],
        bullets: [
          [true, tr('单次交互同时提交抓取点与投放点，减少移动场景来回确认', 'Pairs pick and drop targets in one interaction for mobile manipulation')],
          [true, tr('持物行进中支持无损 stop 打断，叠加新标点原地改向落桶', 'Supports mid-carry interrupt to re-target drop without restarting')],
          [true, tr('物理试提 held 才正式晋升视觉技能 #6，未验稳条目 #7 自动挡下', 'Only lift-verified skill #6 commits; unverified card #7 is blocked')]
        ],
        cards: [
          {
            active: false,
            k: 'PRIMITIVE 01 · POINT & BOX',
            tZh: '点选 / 框选 + 活体 RGB-D 核验', tEn: 'Point / Box + Live RGB-D Grounding',
            dZh: '头视与双腕视角统一深度核验，远距离 2.33 m 与近距 0.75 m 均精准。',
            dEn: 'Depth-checks both head and wrist views cleanly from 0.75 m to 2.45 m.',
            tag: 'depth_verified'
          },
          {
            active: true,
            k: 'PRIMITIVE 02 · PAIRED PINS',
            tZh: '一键双点配对（蓝罐 → 垃圾桶）', tEn: 'One-Shot Paired Pins (Can → Bin)',
            dZh: '红→绿虚线配对一次绑定源目标与落点，直接指导跨区搬运。',
            dEn: 'Binds source object and drop destination in one paired gesture.',
            tag: '2.33m → 2.45m'
          },
          {
            active: true,
            k: 'PRIMITIVE 03 · MID-RUN REDIRECT',
            tZh: '持罐中途打断 · 实时标点改向', tEn: 'Mid-Carry Interrupt & Redirect',
            dZh: 'seq 36 截停旧规划并接收新目标 (1.35 m)，保持持物直落桶心。',
            dEn: 'Seq 36 halts stale plan and redirects carry straight over the bin.',
            tag: 'seq 36 stop'
          }
        ]
      },
      {
        btnZh: '8 ms 清队 · 864 ms 改向 (Ora)', btnEn: '8 ms Flush · 864 ms Turn (Ora)',
        badgeZh: '30 Hz 连续策略：8 ms 清空动作块 · 864 ms 丝滑改向',
        badgeEn: '30 Hz policy: 8 ms chunk flush · 864 ms redirect',
        src: './omni%20harness/demo/Point.mp4',
        poster: './omni%20harness/demo/Ora.jpg',
        tagZh: 'Ora 9B × ABC · 在途 864 ms 实时改向录像',
        tagEn: 'Ora 9B × ABC · 864 ms Mid-Motion Redirect',
        capZh: '30 Hz 连续动作块策略飞向紫碗、夹爪尚未松开的瞬间，操作者点击粉碗：运行层 8 ms 撤回待发动作队列并原地重规划，原速实测 864 ms 内平滑改向落放。',
        capEn: 'While a 30 Hz action-chunk policy hovers above the purple bowl, one tap on the pink bowl flushes queued actions in 8 ms and redirects smoothly within 864 ms.',
        kpis: [
          ['8 ms', tr('动作队列撤回', 'Queue flush')],
          ['864 ms', tr('1× 原速改向耗时', '1× redirect time')],
          ['+10 pp', tr('ABC 100 局净升', 'ABC 100-run gain')]
        ],
        bullets: [
          [true, tr('8 ms 毫秒级清空未执行动作块，避免“点完还要飞完旧轨迹”的迟钝感', 'Flushes pending action chunks in 8 ms so the arm never finishes a wrong arc')],
          [true, tr('冻结基座权重直接响应新视觉目标，无需重训或重启整局', 'Frozen 30 Hz policy pivots live with zero retraining or episode reset')],
          [true, tr('ABC 100 组配对净升 +10 个百分点（72% → 82%）且 0 退步', 'Lifts 100 paired ABC runs 72% → 82% with 0 regressions')]
        ],
        cards: [
          {
            active: false,
            k: 'PRIMITIVE 01 · POINT & BOX',
            tZh: '点选目标直达视觉条件', tEn: 'Direct Tap-to-Target Conditioning',
            dZh: '画面轻点粉碗即生成干净目标裁切与空间锚点。',
            dEn: 'One click on the pink bowl produces a clean target anchor immediately.',
            tag: '1 click'
          },
          {
            active: false,
            k: 'PRIMITIVE 02 · PAIRED PINS',
            tZh: '零代码、零打字直觉交互', tEn: 'Zero-Typing Spatial Gesture',
            dZh: '用手指位置代替冗长方位词，人机带宽比纯文字高一个量级。',
            dEn: 'Replaces verbose spatial wording with direct visual selection.',
            tag: '0 typing'
          },
          {
            active: true,
            k: 'PRIMITIVE 03 · MID-RUN REDIRECT',
            tZh: '8 ms 清空队列 · 864 ms 平滑改向', tEn: '8 ms Flush · 864 ms Smooth Turn',
            dZh: '未松爪前秒级切换落点，兼顾高频控制流畅度与实时可控性。',
            dEn: 'Switches drop target mid-flight while preserving smooth 30 Hz control.',
            tag: '8 ms / 864 ms'
          }
        ]
      }
    ];

    const m = modes[steerState.idx];
    badge.textContent = tr(m.badgeZh, m.badgeEn);
    caption.textContent = tr(
      '把人机交互做成直接作用在执行层的“空间转向原语”：支持单点、框选、一键双点配对与自由长句拆步，经当前帧 RGB-D 深度核验落成 3D 目标，并在动作走偏时 8 ms 撤回队列无损改向（实测 864 ms）。',
      'Human input becomes a live spatial-steering primitive rather than a chat box: single clicks, boxes, paired pick→drop pins, and free-form notes are depth-verified on live RGB-D and redirect motion cleanly in 8 ms (864 ms measured).'
    );
    setVideo(m.src, m.poster, tr(m.tagZh, m.tagEn), tr(m.capZh, m.capEn), m.kpis, m.bullets);

    stage.innerHTML = `
      <div class="inno-hero-visual">
        <img src="./site/media/inno_steer.webp?v=20261225v11" alt="${tr('在途截停旧轨迹、点选粉碗深度核验并平滑改向落放示意', 'Cancelling old trajectory mid-air, depth-verifying tapped pink bowl, and smoothly redirecting')}" loading="lazy">
        <div class="inno-visual-legend">
          <div class="ivl-item"><img class="micro-ico" src="${ICO_CROSS}" alt=""><span>${tr('8 ms 在途截停旧轨迹，不走完错误弧线、不重启回合', '8 ms mid-air cancel—no wasted arc, no episode reset')}</span></div>
          <div class="ivl-item"><img class="micro-ico" src="${ICO_CHECK}" alt=""><span>${tr('点选/双点配对 + RGB-D 深度核验，丝滑改向直落目标', 'Click / paired pins + RGB-D depth check redirects smoothly')}</span></div>
        </div>
      </div>

      <div class="inno-bar">
        <div class="inno-seg">
          ${modes.map((item, i) => `
            <button type="button" data-st="${i}" aria-pressed="${i === steerState.idx}">${tr(item.btnZh, item.btnEn)}</button>
          `).join('')}
        </div>
        <span class="inno-meta"><img class="micro-ico" src="${ICO_SNOW}" alt=""> ${tr('零特权真值 · 权重冻结', 'Zero GT · Frozen weights')}</span>
      </div>

      <div class="steer-prim-grid">
        ${m.cards.map(c => `
          <div class="steer-prim-card${c.active ? ' is-on' : ''}">
            <div class="sp-top">
              <small>${c.k}</small>
              <span class="v-pill ${c.active ? 'active' : 'standby'}">${c.tag}</span>
            </div>
            <b><img class="micro-ico" src="${ICO_CHECK}" alt=""> ${tr(c.tZh, c.tEn)}</b>
            <p>${tr(c.dZh, c.dEn)}</p>
          </div>
        `).join('')}
      </div>`;

    stage.querySelectorAll('button[data-st]').forEach(b => b.onclick = () => {
      steerState.idx = Number(b.dataset.st);
      renderSteering();
    });
  }

  /* TAB 02: RESTRAINT PROBING — Self-Rescue First & Disposable Zero-Bloat Side Probe */
  function renderGate() {
    const modes = [
      {
        btnZh: '先自救再轻问 (Clean T1)', btnEn: 'Self-Rescue First (Clean T1)',
        statZh: 'seq 5 先微抬自救 → seq 7 才轻问 → 1/1', statEn: 'seq 5 self-rescue → seq 7 single probe → 1/1',
        tier: 1, interactive: false,
        noteZh: '闹钟拾取 Clean L5 T1 实录：第 5 步抓空先触发自主微抬自救（dz +3 cm 重看），确认仍需纠偏才在第 7 步弹出 A/B/C 候选轻问，人点一下立刻深降夹稳通关。',
        noteEn: 'Clean Pickup L5 T1: on a frame-5 grasp miss, the arm runs autonomous micro-lift self-rescue first, only popping a single A/B/C probe at step 7 before completing 1/1.',
        src: './qwen%20harness/demo/Qwen-Interact-Probe.mp4?v=20261225v11',
        poster: './qwen%20harness/docs/interact-probe.jpg?v=20261225v11',
        tagZh: 'Qwen 27B · 先自救再轻问（Clean L5 T1）', tagEn: 'Qwen 27B · Self-Rescue Then Probe (L5 T1)',
        capZh: '1 次自主微抬自救 + 1 次门控轻问（u=0.66）+ 2 次深度核验标点，96 步 1/1 成功并写入视觉技能 #1 与 3 条动力学先验。',
        capEn: '1 autonomous self-rescue + 1 uncertainty probe (u=0.66) + 2 depth-verified clicks finish 1/1 in 96 steps and commit visual skill #1 + 3 kinetic priors.',
        kpis: [
          [tr('1 次', '1'), tr('先微抬自主自救', 'Auto self-rescue')],
          ['u = 0.66', tr('超阈值才轻问', 'Uncertainty gate')],
          ['19/20', tr('中文提问准确率', 'CN probing acc')]
        ]
      },
      {
        btnZh: '双碗歧义 · 试答 1 键轻问', btnEn: 'Try 1-Click Probe (+0 tok)',
        statZh: '临时旁路轻问 · 答完即焚 +0 词元', statEn: 'Disposable probe · freed at +0 tokens',
        tier: 2, interactive: true,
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
          ['9 / 9', tr('中文提问精确率', 'CN probing prec')]
        ]
      },
      {
        btnZh: 'R1 遮挡反问 (B1K T1)', btnEn: 'R1 Occlusion Probe (B1K)',
        statZh: '遮挡触发视觉反问 → 1 次双点解围', statEn: 'Occlusion probe → resolved in 1 paired tap',
        tier: 2, interactive: false,
        noteZh: 'BEHAVIOR-1K R1 Pro 实录：深度遮挡触发轻问，操作者一键标出蓝罐与垃圾桶即恢复自主执行，单局提问次数严格封顶（≤ 2 次）。',
        noteEn: 'BEHAVIOR-1K R1 Pro: depth occlusion triggers a single concise probe; one paired click restores autonomy with hard per-episode budget (≤ 2 asks).',
        src: './qwen%20harness/demo/R1-Interact-T1.mp4?v=20261225v11',
        poster: './qwen%20harness/docs/r1-interact-t1.jpg?v=20261225v11',
        tagZh: 'R1 Pro · 遮挡轻问与自主续跑（L1 T1）', tagEn: 'R1 Pro · Occlusion Probe & Resume (L1)',
        capZh: '2 次高价值主动反问 + 1 次在线改向，用极少交互完成移动取罐并落桶（Q = 0.333），全程无无效追问。',
        capEn: '2 high-value probes + 1 mid-run redirect complete mobile can disposal (Q = 0.333) with zero redundant follow-ups.',
        kpis: [
          [tr('≤ 2 问', '≤ 2'), tr('单局提问硬上限', 'Hard ask budget')],
          ['Q 0.333', tr('原生任务进度', 'Native Q-score')],
          ['+0 tok', tr('旁路答完即清', 'Zero bloat')]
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
      [true, tr('画面与指令清晰时保持静默，ABC 100 局中 79 局全程零输入', 'Stays silent when clear—79/100 ABC runs needed zero input')],
      [true, tr('连续停滞先触发自主微抬退避与腕视重看，能自救绝不打扰人', 'Autonomous micro-lift & wrist re-check runs before asking humans')],
      [true, tr('仅真歧义或超阈值才开独立 Tape() 轻问，答完即焚 +0 词元', 'Opens disposable Tape() only past gate; clears cleanly (+0 tok)')]
    ]);

    const steps = [
      {
        n: '01',
        t: tr('清晰则静默 · 不打断基座自主执行', 'Silent when clear · zero interruption'),
        sub: tr('ABC 79/100 局零输入，局均人工介入仅 0.27 次', '79/100 ABC runs zero-input · 0.27 avg inputs/episode'),
        st: m.tier === 0 ? 'active' : 'passed'
      },
      {
        n: '02',
        t: tr('连停先微抬自救 · 腕部重看尝试脱困', 'Autonomous micro-lift self-rescue first'),
        sub: tr('连续 2 步停滞自动微抬 +3 cm 并张爪重看，不耗提问额度', 'Lifts +3 cm & re-checks with wrist cam before spending ask budget'),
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
        <img src="./site/media/inno_probe.webp?v=20261225v11" alt="${tr('先深度自查再弹出独立轻问气泡且记忆零膨胀示意', 'Robot scanning first, detached disposable 2-choice bubble above compact memory stack')}" loading="lazy">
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

  /* TAB 03: EXECUTABLE MEMORY — 60-D Live Visual Anchors + Kinetic Control Priors */
  function renderMemory() {
    const cases = [
      {
        btnZh: '失准物理 L4 · 7.4×', btnEn: 'Dirty L4 · 7.4×',
        badgeZh: '0 交互 T2：Full 75% vs 纯文本 25% · 快 7.4×',
        badgeEn: '0-input T2: Full 75% vs Text 25% · 7.4× faster',
        src: './qwen%20harness/demo/Qwen-Dirty-L4.mp4?v=20261225v11',
        poster: './qwen%20harness/docs/dirty-l4.jpg?v=20261225v11',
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
        src: './qwen%20harness/demo/Qwen-Pickup-L5.mp4?v=20261225v11',
        poster: './qwen%20harness/docs/pickup-l5.jpg?v=20261225v11',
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
        src: './qwen%20harness/demo/Qwen-Align-L12.mp4?v=20261225v11',
        poster: './qwen%20harness/docs/align-l12.jpg?v=20261225v11',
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
        <img src="./site/media/inno_memory.webp?v=20261225v11" alt="${tr('纯文本提示抓偏 vs 活体视觉锚点与控制偏置精准锁定', 'Plain-text prompt miss vs live visual anchor and control offset lock')}" loading="lazy">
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

  function render() {
    if (tab === 0) renderSteering();
    else if (tab === 1) renderGate();
    else renderMemory();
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
