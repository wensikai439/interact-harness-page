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
        btnZh: '点选拆步 (Dojo)', btnEn: 'Point Split (Dojo)',
        badgeZh: '点选 + RGB-D 核验 · 3 次交互标定 1/1',
        badgeEn: 'Click + RGB-D check · 3 inputs 1/1',
        src: './qwen%20harness/demo/Qwen-Interact-Steer.mp4?v=20261225v11',
        poster: './qwen%20harness/docs/interact-steer.jpg?v=20261225v11',
        tagZh: 'Qwen 27B · 点选与短句拆步（Dirty L4）',
        tagEn: 'Qwen 27B · Pointing & Split (L4 T1)',
        capZh: '中途点选蓝车（d = 0.561 m）并附短句，立刻拆步并校准 [+3, -2] cm 偏移，起提 +9.9 cm 入库。',
        capEn: 'Mid-run click (d = 0.561 m) + short note splits steps, calibrates [+3, -2] cm, and commits on +9.9 cm lift.',
        kpis: [
          ['0.561 m', tr('活体深度核验', 'Live RGB-D')],
          [tr('3 次', '3'), tr('真实交互通关', 'Real inputs')],
          ['+9.9 cm', tr('物理起提验稳', 'Verified lift')]
        ],
        bullets: [
          [true, tr('中英文长句自动拆成原子步骤，无需背命令', 'Auto-splits CN/EN notes into atomic steps')],
          [true, tr('点选框选经当前帧 RGB-D 核验，剔除遮挡', 'Live RGB-D depth check filters occlusion')],
          [false, tr('纯文字对话难指精确落点，也不能无损打断', 'Plain chat lacks 3D precision & mid-run stops')]
        ],
        cards: [
          {
            active: true,
            k: '01 · POINT',
            tZh: '点选 + 深度核验', tEn: 'Point + RGB-D',
            dZh: '2D 点击直译 3D 坐标，剔除手臂遮挡。',
            dEn: 'Maps 2D clicks to depth-verified 3D.',
            tag: '0.561 m'
          },
          {
            active: false,
            k: '02 · PAIR',
            tZh: '一键双点配对', tEn: 'Paired Pins',
            dZh: '一次标定抓取与落点，免多轮对话。',
            dEn: 'Links pick & drop in one gesture.',
            tag: '2 pins'
          },
          {
            active: false,
            k: '03 · REDIRECT',
            tZh: '在途无损改向', tEn: 'Mid-Run Turn',
            dZh: '8 ms 清空旧队列，864 ms 原地转向。',
            dEn: 'Flushes chunks in 8 ms (864 ms turn).',
            tag: '8 ms'
          }
        ]
      },
      {
        btnZh: '双点改向 (R1)', btnEn: 'Paired Pins (R1)',
        badgeZh: '双点配对 + 持罐改向 · 原生 Q = 0.333',
        badgeEn: 'Paired pins + carry redirect · Q = 0.333',
        src: './qwen%20harness/demo/R1-Interact-T1.mp4?v=20261225v11',
        poster: './qwen%20harness/docs/r1-interact-t1.jpg?v=20261225v11',
        tagZh: 'R1 Pro · 双点配对与改向（B1K T1）',
        tagEn: 'R1 Pro · Paired Pins & Redirect (B1K)',
        capZh: '一键配对蓝罐→垃圾桶；持罐后 seq 36 在线打断重标桶心 (1.35 m)，不重启精准落桶。',
        capEn: 'One paired click links can → bin; seq 36 interrupt redirects carry straight into the bin (1.35 m).',
        kpis: [
          [tr('4 标点', '4 pins'), tr('双点配对 + 改向', 'Pins + steer')],
          ['1.35 m', tr('改向目标测距', 'Target depth')],
          ['Q 0.333', tr('实时落桶核验', 'Native Q')]
        ],
        bullets: [
          [true, tr('一次交互绑定源物与落点，减少来回确认', 'Binds pick & drop in one gesture')],
          [true, tr('持物中途无损 stop，叠加新点原地改向', 'Mid-carry stop redirects without reset')],
          [true, tr('试提 held 才晋升技能 #6，未验稳 #7 拦下', 'Lift-verified #6 commits; #7 blocked')]
        ],
        cards: [
          {
            active: false,
            k: '01 · POINT',
            tZh: '点选 + 深度核验', tEn: 'Point + RGB-D',
            dZh: '头腕三视角统一测距（0.75–2.45 m）。',
            dEn: 'Unified head & wrist depth (0.75–2.45 m).',
            tag: 'RGB-D'
          },
          {
            active: true,
            k: '02 · PAIR',
            tZh: '蓝罐 → 垃圾桶', tEn: 'Can → Bin Pair',
            dZh: '单次双点绑定搬运起止，直驱移动操作。',
            dEn: 'Pairs source and target for mobile carry.',
            tag: '2.33→2.45m'
          },
          {
            active: true,
            k: '03 · REDIRECT',
            tZh: '持罐中途改向', tEn: 'Carry Redirect',
            dZh: 'seq 36 截停旧规划，保持持物直落桶心。',
            dEn: 'Seq 36 re-targets drop mid-carry.',
            tag: 'seq 36'
          }
        ]
      },
      {
        btnZh: '864ms 改向 (Ora)', btnEn: '864ms Turn (Ora)',
        badgeZh: '30 Hz 策略：8 ms 清队 · 864 ms 丝滑改向',
        badgeEn: '30 Hz policy: 8 ms flush · 864 ms turn',
        src: './omni%20harness/demo/Point.mp4',
        poster: './omni%20harness/demo/Ora.jpg',
        tagZh: 'Ora 9B × ABC · 在途 864 ms 改向录像',
        tagEn: 'Ora 9B × ABC · 864 ms Redirect',
        capZh: '夹爪飞向紫碗未松开时轻点粉碗：8 ms 撤回动作队列，1× 原速 864 ms 平滑转向落放。',
        capEn: 'One tap on the pink bowl mid-flight flushes queued chunks in 8 ms and redirects in 864 ms.',
        kpis: [
          ['8 ms', tr('动作队列撤回', 'Queue flush')],
          ['864 ms', tr('1× 原速改向', '1× redirect')],
          ['+10 pp', tr('ABC 100 局净升', 'ABC gain')]
        ],
        bullets: [
          [true, tr('8 ms 清空待发动作块，拒绝飞完错误弧线', 'Flushes queued chunks in 8 ms mid-air')],
          [true, tr('冻结权重即时响应新点击，零重训不重启', 'Frozen 30 Hz policy pivots live')],
          [true, tr('ABC 100 组 72% → 82%，全程 0 退步', 'ABC 72% → 82% with 0 regressions')]
        ],
        cards: [
          {
            active: false,
            k: '01 · POINT',
            tZh: '轻点直达目标', tEn: 'Direct Tap',
            dZh: '点选粉碗即生成干净目标裁切与锚点。',
            dEn: 'One tap sets the live target anchor.',
            tag: '1 click'
          },
          {
            active: false,
            k: '02 · PAIR',
            tZh: '零打字直觉交互', tEn: 'Zero Typing',
            dZh: '用位置替代方位描述，交互带宽更高。',
            dEn: 'Direct visual cues replace verbose text.',
            tag: '0 text'
          },
          {
            active: true,
            k: '03 · REDIRECT',
            tZh: '8 ms 清队改向', tEn: '8 ms Redirect',
            dZh: '未松爪秒切落点，兼顾丝滑与实时可控。',
            dEn: 'Pivots mid-flight at full 30 Hz smoothness.',
            tag: '864 ms'
          }
        ]
      }
    ];

    const m = modes[steerState.idx];
    badge.textContent = tr(m.badgeZh, m.badgeEn);
    caption.textContent = tr(
      '点选、双点配对与长句拆步经 RGB-D 核验落成 3D 目标，动作走偏 8 ms 清队无损改向。',
      'Clicks, paired pins & notes ground via RGB-D and redirect motion cleanly in 8 ms (864 ms measured).'
    );
    setVideo(m.src, m.poster, tr(m.tagZh, m.tagEn), tr(m.capZh, m.capEn), m.kpis, m.bullets);

    stage.innerHTML = `
      <div class="inno-hero-visual">
        <img src="./site/media/inno_steer.webp?v=20261225v11" alt="${tr('在途截停旧轨迹、点选粉碗深度核验并平滑改向落放示意', 'Cancelling old path mid-air, depth-verifying tapped pink bowl, and smoothly redirecting')}" loading="lazy">
        <div class="inno-visual-legend">
          <div class="ivl-item"><img class="micro-ico" src="${ICO_CROSS}" alt=""><span>${tr('8 ms 在途截停旧轨，不重启回合', '8 ms mid-air cancel, zero reset')}</span></div>
          <div class="ivl-item"><img class="micro-ico" src="${ICO_CHECK}" alt=""><span>${tr('点选 + 深度核验，丝滑改向直落', 'Click + RGB-D check redirects cleanly')}</span></div>
        </div>
      </div>

      <div class="inno-bar">
        <div class="inno-seg">
          ${modes.map((item, i) => `
            <button type="button" data-st="${i}" aria-pressed="${i === steerState.idx}">${tr(item.btnZh, item.btnEn)}</button>
          `).join('')}
        </div>
        <span class="inno-meta"><img class="micro-ico" src="${ICO_SNOW}" alt=""> ${tr('零真值 · 权重冻结', 'Zero GT · Frozen')}</span>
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
        btnZh: '先自救轻问 (Clean)', btnEn: 'Self-Rescue (Clean)',
        statZh: 'seq 5 先微抬自救 → seq 7 才轻问 → 1/1', statEn: 'seq 5 rescue → seq 7 single probe → 1/1',
        tier: 1, interactive: false,
        src: './qwen%20harness/demo/Qwen-Interact-Probe.mp4?v=20261225v11',
        poster: './qwen%20harness/docs/interact-probe.jpg?v=20261225v11',
        tagZh: 'Qwen 27B · 先自救再轻问（Clean L5）', tagEn: 'Qwen 27B · Self-Rescue Then Probe',
        capZh: '第 5 步抓空先自主微抬 +3 cm 重看，仍未稳才在第 7 步轻问（u=0.66），重标一次即通关 1/1。',
        capEn: 'Frame-5 miss triggers +3 cm self-rescue first; one u=0.66 probe at step 7 finishes 1/1.',
        kpis: [
          [tr('1 次', '1'), tr('微抬自主自救', 'Self-rescue')],
          ['u = 0.66', tr('超阈值才轻问', 'Gate score')],
          ['19/20', tr('中文提问准确', 'CN accuracy')]
        ]
      },
      {
        btnZh: '试答 1 键问 (+0)', btnEn: 'Try 1-Click (+0 tok)',
        statZh: '独立旁路轻问 · 答完即焚 +0 词元', statEn: 'Disposable probe · freed at +0 tokens',
        tier: 2, interactive: true,
        qZh: '桌上有粉、紫两只碗，放哪一只？', qEn: 'Pink or purple bowl—which one?',
        opt1Zh: '1 · 左碗（粉）', opt1En: '1 · Left (pink)',
        opt2Zh: '2 · 右碗（紫）', opt2En: '2 · Right (purple)',
        src: './omni%20harness/demo/Ora.mp4',
        poster: './omni%20harness/demo/Ora.jpg',
        tagZh: 'Ora 9B · 不确定性旁路轻问录像', tagEn: 'Ora 9B · Disposable Probe',
        capZh: '仅在双碗歧义时轻问一句，答完销毁临时对话并记住偏好，ABC 79/100 局零输入。',
        capEn: 'Asks once on two-bowl ties, clears the probe at +0 tokens (79/100 ABC zero-input).',
        kpis: [
          ['+0 tok', tr('主上下文零增长', 'Context diff')],
          ['79/100', tr('ABC 零输入', 'ABC 0-input')],
          ['9 / 9', tr('中文提问精确', 'CN precision')]
        ]
      },
      {
        btnZh: '遮挡反问 (R1)', btnEn: 'Occlusion Probe (R1)',
        statZh: '遮挡触发轻问 → 1 次双点即解围', statEn: 'Occlusion probe → 1 paired tap resolves',
        tier: 2, interactive: false,
        src: './qwen%20harness/demo/R1-Interact-T1.mp4?v=20261225v11',
        poster: './qwen%20harness/docs/r1-interact-t1.jpg?v=20261225v11',
        tagZh: 'R1 Pro · 遮挡轻问与续跑（L1）', tagEn: 'R1 Pro · Occlusion Probe (L1)',
        capZh: '深度遮挡触发高价值轻问，一键标出蓝罐与垃圾桶即恢复自主落桶（Q = 0.333）。',
        capEn: 'Depth occlusion fires a concise probe; one paired click restores autonomy (Q = 0.333).',
        kpis: [
          [tr('≤ 2 问', '≤ 2'), tr('单局提问上限', 'Ask budget')],
          ['Q 0.333', tr('原生任务进度', 'Native Q')],
          ['+0 tok', tr('旁路答完即清', 'Zero bloat')]
        ]
      }
    ];

    const m = modes[gateState.idx];
    const disposed = m.interactive && gateState.answered !== null;

    badge.textContent = disposed
      ? tr('临时旁路已销毁 · 主上下文 +0 词元', 'Side-probe cleared · +0 main tokens')
      : tr(m.statZh, m.statEn);
    caption.textContent = tr(
      '清晰静默、连停先微抬自救，仅遇真歧义才开独立旁路 1 键轻问，答完即焚 +0 词元。',
      'Silent when clear, self-rescues on stalls, and asks once in a disposable bubble (+0 tokens).'
    );
    setVideo(m.src, m.poster, tr(m.tagZh, m.tagEn), tr(m.capZh, m.capEn), m.kpis, [
      [true, tr('清晰时完全静默，ABC 79/100 局零输入', 'Silent when clear—79/100 ABC zero-input')],
      [true, tr('连停先微抬重看自救，能解决绝不打扰人', 'Micro-lift self-rescue runs before asking')],
      [true, tr('独立 Tape() 答完即焚，主上下文 +0 词元', 'Disposable Tape() clears with +0 tokens')]
    ]);

    const steps = [
      {
        n: '01',
        t: tr('清晰则静默执行', 'Silent when clear'),
        sub: tr('ABC 79/100 局零输入 · 局均介入 0.27 次', '79/100 ABC zero-input · 0.27 avg inputs'),
        st: m.tier === 0 ? 'active' : 'passed'
      },
      {
        n: '02',
        t: tr('连停先微抬自救', 'Micro-lift self-rescue first'),
        sub: tr('连停 2 步自动微抬 +3 cm 重看，不耗提问额度', 'Auto-lifts +3 cm & re-looks without asking'),
        st: m.tier === 1 ? 'active' : (m.tier > 1 ? 'passed' : 'standby')
      },
      {
        n: '03',
        t: tr('超阈值独立旁路轻问', 'Uncertainty-gated side probe'),
        sub: tr('A/B/C 1 键解决 · 答完即焚 +0 tok（19/20 准）', 'One-tap A/B/C · freed at +0 tok (19/20 acc)'),
        st: disposed ? 'disposed' : (m.tier === 2 ? 'warn' : 'standby')
      }
    ];

    stage.innerHTML = `
      <div class="inno-hero-visual">
        <img src="./site/media/inno_probe.webp?v=20261225v11" alt="${tr('先深度自查再弹出独立轻问气泡且记忆零膨胀示意', 'Robot scanning first, detached 2-choice bubble above compact memory stack')}" loading="lazy">
        <div class="inno-visual-legend">
          <div class="ivl-item"><img class="micro-ico" src="${ICO_CHECK}" alt=""><span>${tr('先微抬自救，真歧义才弹 1 键问', 'Self-rescues first; asks only on ties')}</span></div>
          <div class="ivl-item"><img class="micro-ico" src="${ICO_CHECK}" alt=""><span>${tr('悬浮旁路答完即清，主记忆零膨胀', 'Detached bubble clears at +0 bloat')}</span></div>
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
            <span>${tr('主上下文：+0 tok', 'Context: +0 tok')}</span>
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
              <p><img class="micro-ico" src="${ICO_CHECK}" alt=""> ${tr(`已执行选项 ${gateState.answered}；临时旁路已销毁（+0 tok）。`,
                      `Dispatched option ${gateState.answered}; probe cleared (+0 tok).`)}</p>
              <button type="button" data-ans="reset">${tr('再试一次', 'Retry')}</button>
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
        btnZh: '失准 L4 · 7.4×', btnEn: 'Dirty L4 · 7.4×',
        badgeZh: '0 交互 T2：75% vs 纯文本 25% · 快 7.4×',
        badgeEn: '0-input T2: 75% vs Text 25% · 7.4× faster',
        src: './qwen%20harness/demo/Qwen-Dirty-L4.mp4?v=20261225v11',
        poster: './qwen%20harness/docs/dirty-l4.jpg?v=20261225v11',
        tagZh: 'Qwen 27B · 失准物理 L4 同库消融', tagEn: 'Qwen 27B · Dirty L4 Ablation',
        capZh: '同库 0 交互（偏置 [+3, -2] cm）：纯文本 1562 s 失败，双层记忆 211.7 s 一次成功。',
        capEn: 'Same DB at 0 input ([+3, -2] cm): text fails at 1562 s, two-tier hits 1/1 in 211.7 s.',
        kpis: [
          ['7.4×', tr('失准物理提速', 'L4 speedup')],
          ['−78%', tr('词元消耗下降', 'Token drop')],
          ['+50 pp', tr('净胜纯文本', 'vs text-only')]
        ],
        ragPromptZh: '“上次在蓝车右侧抓偏，请补偿再抓。”',
        ragPromptEn: '"Drifted right last time—compensate."',
        ragKv: [
          ['ee_bias', '0.00 cm'],
          ['Dirty L4', '1562s · 0/1'],
          ['tokens', '126.7k tok']
        ],
        ragMeter: 11.2,
        ragFootZh: '只改提示词不动底层坐标，照样抓偏。',
        ragFootEn: 'Prompt-only advice leaves drift unfixed.',
        fullCode: '{ anchor: "60D_rgbd", ee_bias: [+3,-2], dz: -1.2 }',
        fullKv: [
          ['Dirty L4', '211.7s · 1/1'],
          ['tokens', '27.8k (−78%)'],
          ['Dojo T2', '75.0% (6/8)']
        ],
        fullMeter: 75.0,
        fullFootZh: '视觉锚点 + 偏置直达控制器，7 动作抓稳。',
        fullFootEn: 'Anchor + offset hits 1/1 in 7 moves.'
      },
      {
        btnZh: '闹钟 L5 · 7.6×', btnEn: 'Pickup L5 · 7.6×',
        badgeZh: '同库 0 交互：20.2k 1/1 vs 纯文本 97.9k 0/1',
        badgeEn: '0-input: 20.2k 1/1 vs Text 97.9k 0/1',
        src: './qwen%20harness/demo/Qwen-Pickup-L5.mp4?v=20261225v11',
        poster: './qwen%20harness/docs/pickup-l5.jpg?v=20261225v11',
        tagZh: 'Qwen 27B · 闹钟拾取 L5 同库消融', tagEn: 'Qwen 27B · Pickup L5 Ablation',
        capZh: 'Clean L5 同库 0 交互：纯文本 1062.6 s 仍 0/1，活体锚点 + 腕视验收 139.1 s 完成。',
        capEn: 'Clean L5 at 0 input: text stalls 1062.6 s (0/1), live anchor + wrist check finishes in 139.1 s.',
        kpis: [
          ['7.6×', tr('执行耗时提速', 'Speedup')],
          ['−79%', tr('词元直降', 'Token drop')],
          ['100%', tr('Clean 拾取 T2', 'Pickup T2')]
        ],
        ragPromptZh: '“上次碰闹钟顶边，先对齐窄边再抓。”',
        ragPromptEn: '"Hit top rim—align narrow side first."',
        ragKv: [
          ['z_bias', '0.00 cm'],
          ['Clean L5', '1062.6s · 0/1'],
          ['tokens', '97.9k tok']
        ],
        ragMeter: 18.0,
        ragFootZh: '语言难锁空间深度，反复碰顶夹空。',
        ragFootEn: 'Verbal hints fail to lock grasp depth.',
        fullCode: '{ anchor: "60D_rgbd", pose_first: true, dz: -0.6 }',
        fullKv: [
          ['Clean L5', '139.1s · 1/1'],
          ['tokens', '20.2k (−79%)'],
          ['think_cap', '1024/2048']
        ],
        fullMeter: 100.0,
        fullFootZh: '先旋腕对正再深降，思考预算自动收紧。',
        fullFootEn: 'Pose-first descent + tighter think cap.'
      },
      {
        btnZh: '对齐 L12', btnEn: 'Align L12',
        badgeZh: '多物实时重锚定：3 块沿尺对齐 · 省 38.6%',
        badgeEn: 'Multi-object anchor: 3 blocks · -38.6% tok',
        src: './qwen%20harness/demo/Qwen-Align-L12.mp4?v=20261225v11',
        poster: './qwen%20harness/docs/align-l12.jpg?v=20261225v11',
        tagZh: 'Qwen 27B · 三块积木沿尺排列（L12）', tagEn: 'Qwen 27B · 3-Block Align (L12)',
        capZh: '0 输入下 60-D 锚点配合邻域排除，连续重定位并对齐三块紫积木（21 动作，1/1）。',
        capEn: '0-input 60-D anchors with zone exclusion align all 3 purple blocks (21 moves, 1/1).',
        kpis: [
          ['3/3', tr('多物连续重锚', 'Re-anchored')],
          ['−38.6%', tr('较基线省词元', 'Tokens saved')],
          ['0', tr('全程人工输入', 'Human inputs')]
        ],
        ragPromptZh: '“把三块紫积木沿尺排齐，别抓重了。”',
        ragPromptEn: '"Align all 3 blocks without repeats."',
        ragKv: [
          ['re_anchor', 'static coords'],
          ['baseline', '101.5k tok'],
          ['multi_obj', 'none']
        ],
        ragMeter: 33.3,
        ragFootZh: '死记旧坐标一旦移位就反复抓空。',
        ragFootEn: 'Static coordinates break once moved.',
        fullCode: '{ anchor: "60D_rgbd", refine: "2px", excl: "4cm" }',
        fullKv: [
          ['Clean L12', '21 mv · 1/1'],
          ['tokens', '62.3k (−38.6%)'],
          ['B1K Q', '0.033 → 0.211']
        ],
        fullMeter: 83.3,
        fullFootZh: '逐块匹配 60-D 特征并自动排除已放区。',
        fullFootEn: 'Matches 60-D features & excludes done zones.'
      }
    ];

    const c = cases[memState.idx];
    badge.textContent = tr(c.badgeZh, c.badgeEn);
    caption.textContent = tr(
      '物理起提验稳后编译为 60-D 活体锚点 + 底层偏置，次轮 0 交互净胜纯文本 +50 pp。',
      'Lift-verified holds compile into 60-D anchors + control offsets, beating text by +50 pp at 0 input.'
    );
    setVideo(c.src, c.poster, tr(c.tagZh, c.tagEn), tr(c.capZh, c.capEn), c.kpis, [
      [true, tr('60-D 活体锚点实时重定位，物体移位不失效', '60-D live anchor survives object shifts')],
      [true, tr('偏差直写控制器，不靠长提示词碰运气', 'Offsets write straight into motion control')],
      [false, tr('同库纯文本不动落爪坐标，Dojo 仅 25%', 'Text-only leaves drift unfixed (25% Dojo)')]
    ]);

    stage.innerHTML = `
      <div class="inno-hero-visual">
        <img src="./site/media/inno_memory.webp?v=20261225v11" alt="${tr('纯文本提示抓偏 vs 活体视觉锚点与控制偏置精准锁定', 'Plain-text miss vs live visual anchor and offset lock')}" loading="lazy">
        <div class="inno-visual-legend">
          <div class="ivl-item"><img class="micro-ico" src="${ICO_CROSS}" alt=""><span>${tr('纯文本提示：移位或偏置照样抓偏', 'Plain text: misses on shifts or bias')}</span></div>
          <div class="ivl-item"><img class="micro-ico" src="${ICO_CHECK}" alt=""><span>${tr('活体锚点 + 偏置：实时重锁落点', 'Live anchor + offset: locks onto target')}</span></div>
        </div>
      </div>

      <div class="inno-bar">
        <div class="inno-seg">
          ${cases.map((item, i) => `
            <button type="button" data-mc="${i}" aria-pressed="${i === memState.idx}">${tr(item.btnZh, item.btnEn)}</button>
          `).join('')}
        </div>
        <span class="inno-meta"><img class="micro-ico" src="${ICO_SNOW}" alt=""> ${tr('同库 0 交互 · 冻结', 'Same DB · 0-int')}</span>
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
            <small>60-D ANCHOR + KINETIC PRIOR</small>
            <code>${c.fullCode}</code>
          </div>
          <dl class="dc-kv">
            ${c.fullKv.map(([k, v], idx) => `<div class="${idx < 2 ? 'changed' : ''}"><dt>${k}</dt><dd class="ok"><b>${v}</b></dd></div>`).join('')}
          </dl>
          <div class="dc-meter">
            <div class="dm-row"><span>${tr('0 交互表现', '0-input')}</span><b class="ok">${c.fullMeter}%</b></div>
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
