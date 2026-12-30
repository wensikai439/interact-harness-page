'use strict';
(() => {
  const mount = document.getElementById('eval-overview');
  if (!mount) return;

  const colors = {t0: '#687b83', t1: '#b38336', text: '#8b6a94', full: '#327e70'};
  const pilot = [
    {key: 't0', label: 'T0 Baseline', wins: 3, tokens: 100.1, seconds: 2377, lan: 0, object: 1, audit: '48/48'},
    {key: 't1', label: 'T1 Guided', wins: 3, tokens: 60.8, seconds: 1149, lan: 1, object: 1, audit: '16/16'},
    {key: 'text', label: 'T2 Text-Only', wins: 1, tokens: 88.6, seconds: 1947, lan: 0, object: 0, audit: '16/16'},
    {key: 'full', label: 'T2-Full', wins: 4, tokens: 71.4, seconds: 1495, lan: 2, object: 3, audit: '16/16'}
  ];
  const text = (zh, en, isEnglish) => isEnglish ? en : zh;

  function radar(isEnglish) {
    const cx = 195, cy = 178, radius = 105;
    const angle = i => -Math.PI / 2 + i * Math.PI / 3;
    const point = (i, value) => [cx + Math.cos(angle(i)) * radius * value / 100,
      cy + Math.sin(angle(i)) * radius * value / 100];
    const xy = (i, value) => point(i, value).map(n => n.toFixed(1)).join(',');
    const axes = isEnglish
      ? ['Win rate', 'Token eff.', 'Time eff.', 'Audit rate', 'Object suite', 'Language OOD']
      : ['总胜率', '词元效率', '时间效率', '审计通过率', '物体套件胜率', '语言扰动胜率'];
    const labelPositions = [
      [195, 35, 'middle'], [316, 93, 'start'], [316, 267, 'start'],
      [195, 333, 'middle'], [100, 267, 'end'], [100, 93, 'end']
    ];
    const rings = [25, 50, 75, 100].map(v =>
      `<polygon class="evf-radar-ring" points="${Array.from({length: 6}, (_, i) => xy(i, v)).join(' ')}"/>`).join('');
    const spokes = Array.from({length: 6}, (_, i) =>
      `<line class="evf-radar-spoke" x1="${cx}" y1="${cy}" x2="${point(i, 100)[0].toFixed(1)}" y2="${point(i, 100)[1].toFixed(1)}"/>`).join('');
    const paths = pilot.map(arm => {
      const values = [arm.wins / 16 * 100, 60.8 / arm.tokens * 100,
        1149 / arm.seconds * 100, 100, arm.object / 4 * 100, arm.lan / 4 * 100];
      return `<polygon class="evf-radar-series evf-radar-${arm.key}" style="--arm:${colors[arm.key]}" points="${values.map((v, i) => xy(i, v)).join(' ')}"/>`;
    }).join('');
    const labels = axes.map((label, i) => {
      const [x, y, anchor] = labelPositions[i];
      return `<text class="evf-radar-label" x="${x}" y="${y}" text-anchor="${anchor}">${label}</text>`;
    }).join('');
    const description = text(
      'LIBERO-Pro Pilot-16 六轴雷达图：四臂分别显示总胜率、词元效率、时间效率、审计通过率、libero_object 套件胜率和语言扰动胜率。',
      'LIBERO-Pro Pilot-16 radar chart: four arms on win rate, token efficiency, time efficiency, audit pass rate, libero_object suite win rate and language OOD win rate.', isEnglish);
    return `<svg class="evf-radar-svg" viewBox="0 0 390 360" role="img" aria-label="${description}">
      ${rings}${spokes}${paths}${labels}<text class="evf-radar-tick" x="200" y="69">100</text>
    </svg>`;
  }

  function vbar(key, display, pct) {
    return `<div class="evf-vbar-slot" style="--pct:${pct}%;--arm:${colors[key]}"><span class="evf-vbar-value">${display}</span>
      <span class="evf-vbar evf-${key}"></span></div>`;
  }

  function headline(isEnglish) {
    const subtitle = text('RoboDojo 1/5 → 5/5（T1 成功子集）· LIBERO-Pro 3/16 → 4/16',
      'RoboDojo 1/5 → 5/5 (T1-passed subset) · LIBERO-Pro 3/16 → 4/16', isEnglish);
    return `<section class="evf-headline" aria-labelledby="evf-headline-title">
      <header class="evf-heading"><div><p class="evf-eyebrow">01 · ${text('核心对比', 'Core comparison', isEnglish)}</p>
        <h3 id="evf-headline-title">${text('Baseline 与 T2-Full', 'Baseline versus T2-Full', isEnglish)}</h3>
        <p>${subtitle}</p></div><div class="evf-legend evf-legend-compact"><span><i style="--arm:${colors.t0}"></i>T0 Baseline</span><span><i style="--arm:${colors.full}"></i>T2-Full</span></div></header>
      <div class="evf-headline-grid">
        <div class="evf-headline-success"><h4>${text('任务成功率', 'Task success rate', isEnglish)} <small>0–100%</small></h4>
          <div class="evf-success-plot"><div class="evf-y-ticks"><span>100%</span><span>50%</span><span>0</span></div>
            <div class="evf-success-inner"><div class="evf-success-bars">
              <div class="evf-success-group"><div class="evf-pair">${vbar('t0', '1/5', 20)}${vbar('full', '5/5', 100)}</div><b>RoboDojo</b><small>${text('T1 成功的 5 类任务', 'Five task types passed by T1', isEnglish)}</small></div>
              <div class="evf-success-group"><div class="evf-pair">${vbar('t0', '3/16', 18.75)}${vbar('full', '4/16', 25)}</div><b>LIBERO-Pro</b><small>Pilot-16</small></div>
            </div></div></div></div>
        <div class="evf-headline-q"><h4>BEHAVIOR-1K <small>${text('原生 BDDL Q · 0–1', 'Native BDDL Q · 0–1', isEnglish)}</small></h4>
          <div class="evf-q-plot"><div class="evf-q-ticks"><span>1.0</span><span>0.5</span><span>0</span></div><div class="evf-q-values">
            <div class="evf-q-zero"><b>0.000</b><i></i><span>T0 Baseline</span></div>
            <div class="evf-q-missing"><strong>${text('总均值未公布', 'Overall mean unpublished', isEnglish)}</strong><span>T2-Full</span></div>
          </div></div><p>${text('六套指定任务；0.000 为实测零值。', 'Six selected cases; 0.000 is a measured zero.', isEnglish)}</p></div>
        <div class="evf-headline-rde"><h4>Robot Daily Exam <small>RDE</small></h4><div class="evf-rde-blank">
          <div class="evf-empty-bar">R0</div><div class="evf-empty-bar">R2</div>
          <strong>${text('千问成绩待核实', 'Qwen results pending verification', isEnglish)}</strong></div></div>
      </div>
      <p class="evf-figure-note">${text('RoboDojo 仅统计 T1 成功的 5 类配对任务；LIBERO-Pro 为独立的 Pilot-16。BEHAVIOR-1K 的 T2-Full 总均值未由 README 公布；空白表示缺失结果，不表示零分。来源：仓库 cbe33cf README。',
        'RoboDojo covers only the five paired task types passed by T1; LIBERO-Pro uses the separate Pilot-16 cohort. The README publishes no overall BEHAVIOR-1K T2-Full mean. Empty slots indicate missing results, not zero. Source: repository README at cbe33cf.', isEnglish)}</p>
    </section>`;
  }

  function miniRow(key, label, display, value, missing, isEnglish) {
    const track = missing ? `<span class="evf-mini-track evf-missing-track">${text('未公布', 'Unpublished', isEnglish)}</span>`
      : `<span class="evf-mini-track"><i class="evf-mini-fill" style="--pct:${value}%;--arm:${colors[key]}"></i>${value === 0 ? '<i class="evf-zero-dot"></i>' : ''}</span>`;
    return `<div class="evf-mini-row"><span class="evf-mini-label">${label}</span>${track}<strong>${missing ? '—' : display}</strong></div>`;
  }

  function miniCard(title, subtitle, rows, note, isEnglish) {
    return `<section class="evf-mini-card"><h4>${title}</h4><p class="evf-mini-sub">${subtitle}</p>
      <div class="evf-mini-rows">${rows.join('')}</div><p class="evf-mini-note">${note}</p></section>`;
  }

  function fullOverview(isEnglish) {
    const armLabels = ['T0 Baseline', 'T1 Guided', 'T2 Text-Only', 'T2-Full'];
    const legend = pilot.map((arm, i) => `<span><i class="evf-legend-line evf-line-${arm.key}" style="--arm:${colors[arm.key]}"></i>${armLabels[i]}</span>`).join('');
    const costs = pilot.map(arm => `<span><b>${arm.label}</b> · ${arm.tokens.toFixed(1)}k token · ${arm.seconds}s</span>`).join('');
    const robo = miniCard('RoboDojo', text('五类 T1 成功任务 · 整局成功率 · n=5', 'Five task types passed by T1 · episode success · n=5', isEnglish), [
      miniRow('t0', armLabels[0], '1/5', 20, false, isEnglish),
      miniRow('t1', armLabels[1], '5/5', 100, false, isEnglish),
      miniRow('text', armLabels[2], '1/5', 20, false, isEnglish),
      miniRow('full', armLabels[3], '5/5', 100, false, isEnglish)
    ], text('仅为入选的五类配对任务；不代表全 33 类结果。', 'Selected five-case paired cohort only; not the full 33-task result.', isEnglish), isEnglish);
    const behavior = miniCard('BEHAVIOR-1K', text('六套指定任务 · 平均原生 BDDL Q · 0–1', 'Six selected cases · mean native BDDL Q · 0–1', isEnglish), [
      miniRow('t0', armLabels[0], '0.000', 0, false, isEnglish),
      miniRow('t1', armLabels[1], '0.128', 12.8, false, isEnglish),
      miniRow('text', armLabels[2], '', 0, true, isEnglish),
      miniRow('full', armLabels[3], '', 0, true, isEnglish)
    ], text('0.000 是实测值；两种 T2 总均值未公布。', '0.000 is measured; both T2 overall means are unpublished.', isEnglish), isEnglish);
    const libero = miniCard('LIBERO-Pro', text('Pilot-16 配对任务 · 成功率 · n=16', 'Pilot-16 paired cases · success rate · n=16', isEnglish), [
      miniRow('t0', armLabels[0], '3/16', 18.75, false, isEnglish),
      miniRow('t1', armLabels[1], '3/16', 18.75, false, isEnglish),
      miniRow('text', armLabels[2], '1/16', 6.25, false, isEnglish),
      miniRow('full', armLabels[3], '4/16', 25, false, isEnglish)
    ], text('Scale-48 的 T0 9/48 是独立覆盖实验。', 'Scale-48 T0 9/48 is a separate coverage run.', isEnglish), isEnglish);
    const rdeRows = [`<div class="evf-mini-row evf-rde-row"><span class="evf-mini-label">R0 Stock</span><span class="evf-mini-track evf-missing-track"></span><strong>—</strong></div>`,
      `<div class="evf-mini-row evf-rde-row"><span class="evf-mini-label">R2 + Harness</span><span class="evf-mini-track evf-missing-track"></span><strong>—</strong></div>`];
    const rde = miniCard('Robot Daily Exam', text('千问 RDE · 指标与同批次结果待核实', 'Qwen RDE · metric and paired results pending verification', isEnglish), rdeRows,
      text('此处不使用旧版 Codex 数值充当千问成绩。', 'Historical Codex values are not presented as Qwen scores.', isEnglish), isEnglish);
    return `<section class="evf-overview" aria-labelledby="evf-overview-title"><header class="evf-heading"><div>
      <p class="evf-eyebrow">02 · ${text('完整总览', 'Full overview', isEnglish)}</p><h3 id="evf-overview-title">${text('四项评测 · 各自口径', 'Four evaluations · separate metrics', isEnglish)}</h3>
      <p>${text('左侧展开 LIBERO-Pro Pilot-16 的六项指标；右侧按基准分别显示已公布的四臂结果。',
        'The radar shows six LIBERO-Pro Pilot-16 metrics; the four panels keep each benchmark’s published arms and scale separate.', isEnglish)}</p></div></header>
      <div class="evf-overview-grid"><figure class="evf-radar-card"><figcaption><h4>LIBERO-Pro · Pilot-16</h4><p>${text('六指标雷达图 · 各轴 0–100，越高越好', 'Six-metric radar · each axis 0–100, higher is better', isEnglish)}</p></figcaption>
        <div class="evf-radar-scroll">${radar(isEnglish)}</div><small class="evf-radar-swipe">${text('左右滑动查看六轴图', 'Swipe sideways to inspect all six axes', isEnglish)}</small><div class="evf-legend">${legend}</div>
        <p class="evf-radar-note">${text('词元效率和时间效率 = 本批最低开销 ÷ 该组开销 × 100。总胜率、语言扰动胜率、libero_object 套件胜率和审计通过率使用原始百分比。T0 审计 48/48 含 Scale-48；其余各 16/16。',
          'Token and time efficiency = lowest cost in this cohort ÷ arm cost × 100. Win, language OOD, libero_object suite and audit rates use original percentages. T0 audit 48/48 includes Scale-48; the other arms are 16/16 each.', isEnglish)}</p>
        <div class="evf-costs" aria-label="${text('各实验臂原始开销', 'Raw cost by arm', isEnglish)}">${costs}</div></figure>
        <div class="evf-mini-grid">${robo}${behavior}${libero}${rde}</div></div>
      <p class="evf-figure-note">${text('来源：仓库 cbe33cf README 的 RoboDojo 五套配对、BEHAVIOR-1K 六套指定任务和 LIBERO-Pro Pilot-16 汇总表。各图使用自身指标与样本；单批记录未给出不确定性区间。千问 RDE 的同批次记录待核实。',
        'Source: repository README at cbe33cf, RoboDojo five-case paired table, BEHAVIOR-1K six selected cases and LIBERO-Pro Pilot-16 summary. Each panel uses its own metric and cohort; no uncertainty interval is reported for these cohorts. Paired Qwen RDE records remain unverified.', isEnglish)}</p></section>`;
  }

  function render() {
    const isEnglish = document.documentElement.lang === 'en';
    mount.innerHTML = headline(isEnglish) + fullOverview(isEnglish);
  }
  document.addEventListener('DOMContentLoaded', () => {
    render();
    new MutationObserver(records => {
      if (records.some(record => record.attributeName === 'lang')) render();
    }).observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
  });
})();
