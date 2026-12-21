'use strict';
/* Editorial schematics, drawer 6-moment case study, and 15-trial ABC timing scrubber. */
window.createStudy = function createStudy({ $, tr, onLanguage }) {
  const isDark = () => document.documentElement.dataset.theme === 'dark';

  function pal() {
    const dark = isDark();
    return {
      ink: dark ? '#F4F2ED' : '#141413',
      muted: dark ? '#938E84' : '#6E6A63',
      card: dark ? '#1A1917' : '#FFFFFF',
      box: dark ? '#24221F' : '#F1EFEA',
      line: dark ? '#403D37' : '#D2CEC4',
      steer: dark ? '#ECE9E2' : '#181715',
      steerSoft: dark ? 'rgba(236,233,226,0.12)' : 'rgba(24,23,21,0.07)',
      probe: dark ? '#7AB09C' : '#365C4E',
      probeSoft: dark ? 'rgba(122,176,156,0.16)' : 'rgba(54,92,78,0.10)',
      mem: dark ? '#7AB09C' : '#365C4E',
      memSoft: dark ? 'rgba(122,176,156,0.16)' : 'rgba(54,92,78,0.10)',
      sofa: dark ? '#625D56' : '#CFCBC2',
      oak: dark ? '#7C6149' : '#A68768',
      oakLight: dark ? '#987B60' : '#D6C0A6',
    };
  }

  /* ---------- 1. BEHAVIOR-1K Coffee Station Illustration ---------- */
  function renderCoffee() {
    const p = pal();
    $('#coffee-line').innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 205" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="224" cy="108" r="84" fill="${p.steerSoft}" stroke="none"/>
      <path d="M44 176H396M126 191h188" stroke="${p.line}" stroke-width="1.3" fill="none"/>
      <!-- Saucer & cup -->
      <ellipse cx="222" cy="172" rx="88" ry="12" fill="${p.card}" stroke="${p.ink}" stroke-width="1.8"/>
      <ellipse cx="222" cy="172" rx="54" ry="7" fill="none" stroke="${p.line}" stroke-width="1.3"/>
      <path d="M188 106h68c-2 36-7 54-16 60-6 4-30 4-36 0-9-6-14-24-16-60Z" fill="${p.card}" stroke="${p.ink}" stroke-width="1.9"/>
      <path d="M254 118c22-4 22 34-2 30" fill="none" stroke="${p.ink}" stroke-width="2.4"/>
      <ellipse cx="222" cy="106" rx="34" ry="7" fill="${p.box}" stroke="${p.ink}" stroke-width="1.8"/>
      <!-- Left robotic arm approaching -->
      <g stroke="${p.ink}" stroke-width="2">
        <path d="M56 32 L106 94 L164 116" fill="none" stroke="${p.ink}" stroke-width="24"/>
        <path d="M56 32 L106 94 L164 116" fill="none" stroke="${p.card}" stroke-width="19"/>
        <circle cx="56" cy="32" r="14" fill="${p.box}"/>
        <circle cx="56" cy="32" r="6" fill="${p.probe}"/>
        <circle cx="106" cy="94" r="14" fill="${p.box}"/>
        <circle cx="106" cy="94" r="6" fill="${p.probe}"/>
        <rect x="156" y="102" width="22" height="28" rx="6" fill="${p.steer}"/>
        <path d="M178 109 L194 103 M178 123 L194 129" fill="none" stroke="${p.ink}" stroke-width="3.2"/>
      </g>
      <!-- Preference memory badge -->
      <g transform="translate(282 32)">
        <rect width="124" height="54" rx="10" fill="${p.card}" stroke="${p.steer}" stroke-width="1.6"/>
        <circle cx="18" cy="20" r="5" fill="${p.steer}"/>
        <text x="30" y="24" font-size="12" font-weight="650" fill="${p.ink}" font-family="var(--font-sans)">${tr('左手优先', 'Left-hand first')}</text>
        <text x="14" y="42" font-size="11" fill="${p.muted}" font-family="var(--font-mono)">301 → 302 (×31)</text>
      </g>
      <path d="M312 90 V132" stroke="${p.steer}" stroke-width="1.8" stroke-dasharray="4 4" fill="none"/>
      <path d="M306 125 L312 133 L318 125" stroke="${p.steer}" stroke-width="1.8" fill="none"/>
    </svg>`;
  }

  /* ---------- 2. Ora 9B x ABC 6-Moment Drawer Case ---------- */
  const moments = [
    ['00:05', '看见土豆', 'Potato spotted', '第 135 步，Ora 从左上格的局部画面中认出一盒红色包装的物品和一颗土豆。', 'At step 135, Ora recognizes a red box and a potato in a crop of the top-left drawer.'],
    ['00:14', '关抽屉前复看', 'One more look', 'Ora 准备关上右上格。复看时认出番茄，系统询问要不要先取，操作者确认。', 'Ora is about to close the top-right drawer when a second look reveals a tomato. The operator confirms it should be picked first.'],
    ['00:20', '重新指向把手', 'A new point', '抓取时抽屉被推回去。操作者重新指向把手，让 Ora 再拉开一次。', 'The drawer slides shut during the grasp. The operator points at the handle again to reopen it.'],
    ['00:43', '调回旧画面', 'Earlier view recalled', '第 1,340 步，目标换成土豆。调回的画面和第 135 步保存的那张一致，相隔 1,205 个控制步。', 'At step 1,340 the target changes to the potato. The retrieved image matches the one saved 1,205 control steps earlier.'],
    ['00:48', '从右上改去左上', 'Right to left', '原计划指向右上格，和旧画面冲突。操作者按回车继续，Ora 转向左上格。', 'The plan points to the top right, contradicting the earlier view. The operator presses Enter. Ora opens the top-left drawer.'],
    ['01:07', '取出最后一件', 'The last item', '操作者框出中间柜的把手。Ora 拉开抽屉，取出最后的盒装饮料。', 'The operator boxes a handle on the middle cabinet. Ora opens the drawer and takes out the last drink carton.'],
  ];

  function drawerSvg(index) {
    const p = pal();
    const d = p.ink, teal = p.probe, red = '#7D5446', accent = p.probe;
    const left = index === 0 || index === 3 || index === 4, mid = index === 5, right = index === 1 || index === 2;
    const active = left ? 0 : mid ? 1 : 2, x0 = 146, y0 = 102, w = 123;
    const path = (pts, fill, stroke = d, weight = 1.6, attrs = '') => `<path d="${pts}" stroke="${stroke}" fill="${fill}" stroke-width="${weight}" ${attrs}/>`;
    const box = (x, y, wi, hi, r, fill, stroke = d, sw = 1.6, attrs = '') => `<rect x="${x}" y="${y}" width="${wi}" height="${hi}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${attrs}/>`;
    const circle = (x, y, r, fill, stroke = d, wi = 1.6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${wi}"/>`;
    const text = (x, y, s, c, size = 16) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="600" text-anchor="middle" fill="${c}" font-family="var(--font-sans)">${s}</text>`;
    const joint = (x, y) => circle(x, y, 16, p.card) + circle(x, y, 10, p.box) + circle(x, y, 5, accent, 'none');
    const arm = (x, y, flip = false, on = false) => {
      const a = flip ? 680 - x : x;
      const pts = `M32 268 L47 141 L${a - 34} ${y - 24}`;
      return `<g transform="${flip ? 'translate(680 0) scale(-1 1)' : ''}" opacity="${on ? 1 : 0.55}">` +
        box(3, 265, 66, 30, 5, p.box) +
        path(pts, 'none', d, 26) + path(pts, 'none', p.card, 21) +
        joint(32, 247) + joint(47, 141) +
        `<g transform="translate(${a - 33} ${y - 24}) rotate(32)">` +
        box(-7, -14, 29, 27, 4, p.box) + box(10, -13, 13, 25, 3, on ? p.steer : p.line) +
        path('M24 -8 L34 -13 H43 V-6 M24 7 L34 12 H43 V5', 'none', d, 4) +
        '</g>' + joint(a - 34, y - 24) + '</g>';
    };
    function item(type) {
      if (type === 0) return box(21, 5, 28, 19, 2, '#7D5446') + box(26, 9, 17, 5, 1, '#F2E7D3', 'none') +
        path('M71 17C63 10 75 2 79 1S92 -3 100 3Q115 16 98 20L85 22Z', '#C4A56E');
      if (type === 1) return box(45, -12, 25, 35, 2, '#F4F1EA') + circle(57, 5, 8, p.steer);
      return circle(64, 7, 14, '#8F584A') + path('M61 -4L52 -8L65 -14L76 -8L64 -1Z', '#4A6B56');
    }
    function drawer(i, j, open) {
      let x = x0 + i * w + 2, y = y0 + j * 55 + 4;
      const focus = i === active && j === 0;
      const wood = focus ? (index === 3 ? p.memSoft : p.oakLight) : p.oak;
      let r = '';
      if (open) {
        r += box(x, y, 119, 53, 1, '#473D35');
        r += path(`M${x} ${y + 2} h119l-28 37H${x - 28}Z`, '#9C7552');
        r += path(`M${x + 119} ${y + 2} l-28 37v49l28 -35Z`, '#B08358');
        r += `<g transform="translate(${x - 18} ${y + 13})">${item(i)}</g>`;
        x -= 28; y += 36;
      }
      r += box(x, y, 119, 51, 3, wood, focus ? teal : d, focus ? 2.6 : 1.4);
      r += box(x + 34, y + 17, 49, 8, 3, focus ? teal : p.muted);
      return r;
    }
    let drawers = '';
    for (let j = 2; j >= 0; j--) for (let i = 2; i >= 0; i--) drawers += drawer(i, j, false);
    if (index !== 2 && index !== 3) drawers += drawer(active, 0, true);
    const topX = x0 + active * w + 60;
    const note = index === 0 ? tr('左上 · 土豆', 'Top left · Potato')
      : index === 1 ? tr('右上 · 番茄', 'Top right · Tomato')
      : index === 2 ? tr('重新指认', 'Point again')
      : index === 3 ? tr('第 135 步的画面', 'View from step 135')
      : index === 4 ? tr('实际打开', 'Opened')
      : tr('框选中间柜', 'Middle cabinet');
    const rightLabel = index === 4 ? tr('原计划', 'First plan') : tr('当前目标 · 土豆', 'Goal · Potato');
    let marks = path(`M${topX} 43 V${index === 3 || index === 2 ? 70 : 55}l${index === 3 || index === 2 ? 0 : -17} 46`, 'none', teal, 2.4, 'stroke-dasharray="4 5"') +
      text(topX, 34, note, teal, 17) + circle(topX - (index === 3 || index === 2 ? 0 : 17), index === 3 || index === 2 ? 116 : 101, 5, accent, teal);
    if (index === 3 || index === 4) {
      marks += text(453, 34, rightLabel, index === 4 ? red : d, 17);
      if (index === 4) {
        marks += path('M453 44 V101', 'none', red, 2.4, 'stroke-dasharray="4 5"') +
          box(397, 106, 116, 51, 3, 'none', red, 2.4, 'stroke-dasharray="6 5"') +
          path('M387 50 Q330 22 264 50 M273 37 L264 50 L279 54', 'none', teal, 2.8);
      } else {
        marks += box(139, 86, 132, 76, 6, p.card, teal, 2.4, 'stroke-dasharray="6 3"') +
          `<g transform="translate(146 116)">${item(0)}</g>`;
      }
    }
    if (index === 2) marks += circle(454, 126, 15, 'none', teal, 2) + circle(454, 126, 6, accent, teal);
    if (mid) marks += box(267, 145, 76, 32, 2, 'none', teal, 2, 'stroke-dasharray="5 4"');
    return `<svg viewBox="0 0 680 320" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${tr(moments[index][1], moments[index][2])}" stroke-linejoin="round" stroke-linecap="round">
      <ellipse cx="340" cy="285" rx="260" ry="18" fill="${d}" opacity=".07"/>
      <path d="M10 294H670" stroke="${p.line}" fill="none"/>
      <g>${box(140, 93, 382, 183, 4, p.oak)}
        <path d="M522 93l38 -38v180l-38 41Z" fill="#9A724F" stroke="${d}" stroke-width="1.6"/>
        <path d="M134 94l38 -39h392l-38 39Z" fill="${p.oakLight}" stroke="${d}" stroke-width="1.6"/>
        ${drawers}</g>${arm(left ? 154 : 113, index === 4 ? 162 : 206, false, left)}${arm(right ? 482 : 569, right ? 159 : 211, true, right)}${marks}
    </svg>`;
  }

  const story = $('#moments'), play = $('#story-play');
  let step = 4, playing = 0, firstPlay = true;
  function renderStory() {
    const m = moments[step];
    $('#cabinet').innerHTML = drawerSvg(step);
    $('#narration').textContent = tr(m[3], m[4]);
    $('#stamp').textContent = m[0];
    $('.story-track div').style.width = (100 * (step + 1) / moments.length) + '%';
    [...story.children].forEach((el, i) => {
      el.setAttribute('aria-pressed', String(step === i));
      el.lastElementChild.textContent = tr(moments[i][1], moments[i][2]);
    });
    $('use', play).setAttribute('href', playing ? '#pause' : '#play');
    $('span', play).textContent = playing ? tr('暂停', 'Pause') : tr('播放过程', 'Play sequence');
  }
  function stopStory() { clearInterval(playing); playing = 0; }
  moments.forEach(([time], i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<time>${time}</time><span></span>`;
    b.addEventListener('click', () => { stopStory(); step = i; firstPlay = false; renderStory(); });
    story.append(b);
  });
  play.addEventListener('click', () => {
    if (playing) stopStory();
    else {
      if (firstPlay || step === moments.length - 1) step = 0;
      firstPlay = false;
      playing = setInterval(() => { step++; if (step === moments.length - 1) stopStory(); renderStory(); }, 3500);
    }
    renderStory();
  });
  $('#drawers').addEventListener('toggle', () => { if (!$('#drawers').open) { stopStory(); renderStory(); } });

  /* ---------- 3. Two Ways to Interact (Clean Editorial SVG Schematics) ---------- */
  function steeringSvg(keep) {
    const p = pal();
    const nextToShelf = !!keep;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 156" stroke-linecap="round" stroke-linejoin="round">
      <!-- Left Card: This Visit -->
      <rect x="6" y="8" width="186" height="140" rx="10" fill="${p.card}" stroke="${p.line}" stroke-width="1.3"/>
      <text x="18" y="28" font-size="11.5" font-weight="600" fill="${p.muted}" font-family="var(--font-mono)">${tr('这次打扫', 'THIS VISIT')}</text>
      <!-- Mini Sofa (left) -->
      <rect x="22" y="76" width="54" height="30" rx="6" fill="${p.sofa}" opacity=".85"/>
      <rect x="18" y="84" width="10" height="22" rx="4" fill="${p.sofa}"/>
      <rect x="70" y="84" width="10" height="22" rx="4" fill="${p.sofa}"/>
      <circle cx="49" cy="64" r="10" fill="${p.steerSoft}" stroke="${p.steer}" stroke-width="1.6"/>
      <path d="M44 59l10 10m0-10l-10 10" stroke="${p.steer}" stroke-width="1.8"/>
      <!-- Mini Bookshelf (right) -->
      <rect x="128" y="54" width="48" height="54" rx="4" fill="${p.oak}" stroke="${p.ink}" stroke-width="1.3"/>
      <line x1="128" y1="73" x2="176" y2="73" stroke="${p.ink}" stroke-width="1.2"/>
      <line x1="128" y1="91" x2="176" y2="91" stroke="${p.ink}" stroke-width="1.2"/>
      <rect x="135" y="58" width="11" height="14" rx="1.5" fill="${p.steer}"/>
      <!-- Redirect Arc -->
      <path d="M62 60 Q95 36 126 60" fill="none" stroke="${p.steer}" stroke-width="2" stroke-dasharray="4 3"/>
      <path d="M120 53 L127 60 L118 63" fill="none" stroke="${p.steer}" stroke-width="2"/>
      <text x="99" y="132" text-anchor="middle" font-size="11.5" font-weight="600" fill="${p.ink}" font-family="var(--font-sans)">${tr('书本改放书架', 'Book → Bookshelf')}</text>

      <!-- Transition Arrow -->
      <path d="M198 78 H220 M214 72 L221 78 L214 84" fill="none" stroke="${nextToShelf ? p.mem : p.muted}" stroke-width="2.2"/>

      <!-- Right Card: Next Visit -->
      <rect x="228" y="8" width="186" height="140" rx="10" fill="${p.card}" stroke="${nextToShelf ? p.mem : p.line}" stroke-width="${nextToShelf ? 1.8 : 1.3}"/>
      <text x="240" y="28" font-size="11.5" font-weight="600" fill="${nextToShelf ? p.mem : p.muted}" font-family="var(--font-mono)">${tr('下次打扫', 'NEXT VISIT')}</text>
      <!-- Scope Pill -->
      <rect x="334" y="16" width="70" height="18" rx="9" fill="${nextToShelf ? p.memSoft : p.box}"/>
      <text x="369" y="28.5" text-anchor="middle" font-size="10" font-weight="650" fill="${nextToShelf ? p.mem : p.muted}" font-family="var(--font-sans)">${nextToShelf ? tr('偏好生效', 'Saved') : tr('恢复默认', 'Default')}</text>
      <!-- Mini Sofa -->
      <rect x="244" y="76" width="54" height="30" rx="6" fill="${p.sofa}" opacity=".85"/>
      <rect x="240" y="84" width="10" height="22" rx="4" fill="${p.sofa}"/>
      <rect x="292" y="84" width="10" height="22" rx="4" fill="${p.sofa}"/>
      ${nextToShelf ? '' : `<rect x="260" y="65" width="22" height="10" rx="2" fill="${p.probe}" stroke="${p.ink}" stroke-width="1.2"/>`}
      <!-- Mini Bookshelf -->
      <rect x="350" y="54" width="48" height="54" rx="4" fill="${p.oak}" stroke="${p.ink}" stroke-width="1.3"/>
      <line x1="350" y1="73" x2="398" y2="73" stroke="${p.ink}" stroke-width="1.2"/>
      <line x1="350" y1="91" x2="398" y2="91" stroke="${p.ink}" stroke-width="1.2"/>
      ${nextToShelf ? `<rect x="358" y="58" width="11" height="14" rx="1.5" fill="${p.probe}"/><circle cx="384" cy="44" r="9" fill="${p.memSoft}" stroke="${p.mem}" stroke-width="1.6"/><path d="M380 44l3 3 6-6" fill="none" stroke="${p.mem}" stroke-width="1.8"/>` : ''}
      <text x="321" y="132" text-anchor="middle" font-size="11.5" font-weight="600" fill="${nextToShelf ? p.mem : p.muted}" font-family="var(--font-sans)">${nextToShelf ? tr('新书直接归架 · 无需再问', 'Auto-shelved · 0 prompts') : tr('新书照常暂放沙发', 'Reverts to sofa default')}</text>
    </svg>`;
  }

  function askSvg(mode) {
    const p = pal();
    if (mode === 0) {
      // Self-check: obvious chore -> do it without raising hand
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 156" stroke-linecap="round" stroke-linejoin="round">
        <rect x="10" y="10" width="400" height="136" rx="10" fill="${p.card}" stroke="${p.line}" stroke-width="1.3"/>
        <text x="24" y="30" font-size="11" font-weight="600" fill="${p.mem}" font-family="var(--font-mono)">SELF-CHECK · NO HAND RAISE</text>
        <!-- Crumbs on table -->
        <rect x="34" y="88" width="108" height="18" rx="5" fill="${p.oak}"/>
        <circle cx="66" cy="83" r="3.5" fill="${p.steer}"/><circle cx="88" cy="82" r="3" fill="${p.steer}"/><circle cx="110" cy="83" r="3.5" fill="${p.steer}"/>
        <path d="M158 84 H196 M189 78 L197 84 L189 90" fill="none" stroke="${p.mem}" stroke-width="2.2"/>
        <!-- Check badge -->
        <rect x="212" y="48" width="176" height="72" rx="10" fill="${p.memSoft}" stroke="${p.mem}" stroke-width="1.5"/>
        <circle cx="242" cy="84" r="14" fill="${p.card}" stroke="${p.mem}" stroke-width="2"/>
        <path d="M236 84 l4 4 9-9" fill="none" stroke="${p.mem}" stroke-width="2.2"/>
        <text x="268" y="80" font-size="13.5" font-weight="650" fill="${p.ink}" font-family="var(--font-sans)">${tr('直接清理完成', 'Handle directly')}</text>
        <text x="268" y="100" font-size="11.5" fill="${p.muted}" font-family="var(--font-sans)">${tr('不打扰主人', 'Zero interruptions')}</text>
      </svg>`;
    }
    if (mode === 1) {
      // Stuck / empty grasp -> raise hand & ask for a point
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 156" stroke-linecap="round" stroke-linejoin="round">
        <rect x="10" y="10" width="400" height="136" rx="10" fill="${p.card}" stroke="${p.line}" stroke-width="1.3"/>
        <text x="24" y="30" font-size="11" font-weight="600" fill="${p.steer}" font-family="var(--font-mono)">RECOVERY · RAISE HAND</text>
        <!-- Dot raising hand with '?' -->
        <g transform="translate(36 52)">
          <line x1="36" y1="14" x2="36" y2="2" stroke="${p.muted}" stroke-width="2"/>
          <circle cx="36" cy="-4" r="10" fill="${p.steerSoft}" stroke="${p.steer}" stroke-width="1.6"/>
          <text x="36" y="0" text-anchor="middle" font-size="13" font-weight="750" fill="${p.steer}" font-family="var(--font-mono)">?</text>
          <rect x="6" y="14" width="60" height="42" rx="13" fill="${p.box}" stroke="${p.ink}" stroke-width="1.8"/>
          <rect x="14" y="21" width="44" height="26" rx="7" fill="#171516"/>
          <rect x="23" y="29" width="6" height="8" rx="1.5" fill="#8BE6CE"/>
          <rect x="43" y="29" width="6" height="8" rx="1.5" fill="#8BE6CE"/>
          <!-- Raised right arm -->
          <path d="M68 42 Q84 36 86 8" fill="none" stroke="${p.ink}" stroke-width="6"/>
          <path d="M68 42 Q84 36 86 8" fill="none" stroke="${p.card}" stroke-width="3.2"/>
          <circle cx="86" cy="6" r="5" fill="${p.steer}"/>
        </g>
        <!-- Target handle point -->
        <path d="M144 82 H184 M177 76 L185 82 L177 88" fill="none" stroke="${p.steer}" stroke-width="2" stroke-dasharray="4 3"/>
        <rect x="198" y="48" width="192" height="72" rx="10" fill="${p.steerSoft}" stroke="${p.steer}" stroke-width="1.5"/>
        <circle cx="232" cy="84" r="16" fill="none" stroke="${p.steer}" stroke-width="1.8" stroke-dasharray="4 3"/>
        <circle cx="232" cy="84" r="5" fill="${p.steer}"/>
        <text x="260" y="80" font-size="13" font-weight="650" fill="${p.ink}" font-family="var(--font-sans)">${tr('举手请你指一下', 'Ask for a point')}</text>
        <text x="260" y="100" font-size="11.5" fill="${p.muted}" font-family="var(--font-sans)">${tr('抓空或抽屉受阻时', 'On miss or stall')}</text>
      </svg>`;
    }
    // Preference ambiguity -> raise hand & save answer
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 156" stroke-linecap="round" stroke-linejoin="round">
      <rect x="10" y="10" width="400" height="136" rx="10" fill="${p.card}" stroke="${p.line}" stroke-width="1.3"/>
      <text x="24" y="30" font-size="11" font-weight="600" fill="${p.steer}" font-family="var(--font-mono)">PREFERENCE · RAISE HAND ONCE</text>
      <g transform="translate(30 52)">
        <line x1="34" y1="14" x2="34" y2="2" stroke="${p.muted}" stroke-width="2"/>
        <circle cx="34" cy="-4" r="10" fill="${p.steerSoft}" stroke="${p.steer}" stroke-width="1.6"/>
        <text x="34" y="0" text-anchor="middle" font-size="13" font-weight="750" fill="${p.steer}" font-family="var(--font-mono)">?</text>
        <rect x="4" y="14" width="60" height="42" rx="13" fill="${p.box}" stroke="${p.ink}" stroke-width="1.8"/>
        <rect x="12" y="21" width="44" height="26" rx="7" fill="#171516"/>
        <rect x="21" y="29" width="6" height="8" rx="1.5" fill="#8BE6CE"/>
        <rect x="41" y="29" width="6" height="8" rx="1.5" fill="#8BE6CE"/>
        <path d="M66 42 Q80 34 82 8" fill="none" stroke="${p.ink}" stroke-width="6"/>
        <path d="M66 42 Q80 34 82 8" fill="none" stroke="${p.card}" stroke-width="3.2"/>
        <circle cx="82" cy="6" r="5" fill="${p.steer}"/>
      </g>
      <path d="M132 86 C164 86 164 56 196 56" fill="none" stroke="${p.steer}" stroke-width="1.8" stroke-dasharray="4 3"/>
      <path d="M132 86 C164 86 164 112 196 112" fill="none" stroke="${p.mem}" stroke-width="1.8"/>
      <rect x="200" y="38" width="192" height="36" rx="8" fill="${p.steerSoft}" stroke="${p.steer}" stroke-width="1.4"/>
      <text x="214" y="60" font-size="12.5" font-weight="600" fill="${p.ink}" font-family="var(--font-sans)">${tr('留沙发（方便继续读）', 'Leave on sofa')}</text>
      <rect x="200" y="94" width="192" height="36" rx="8" fill="${p.memSoft}" stroke="${p.mem}" stroke-width="1.4"/>
      <text x="214" y="116" font-size="12.5" font-weight="600" fill="${p.ink}" font-family="var(--font-sans)">${tr('归书架（以后照做）', 'Put on shelf & save')}</text>
    </svg>`;
  }

  let steerIdx = 0, probeIdx = 0;
  function wireSeg(selector, onChange) {
    const btns = [...$(selector).children];
    btns.forEach((b, i) => b.addEventListener('click', () => {
      btns.forEach((x, j) => x.setAttribute('aria-pressed', String(j === i)));
      onChange(i);
    }));
  }
  function renderInteraction() {
    $('#steering-diagram').innerHTML = steeringSvg(steerIdx);
    $('#steering-feedback').textContent = steerIdx
      ? tr('“记住了，以后书都不放沙发上。下次遇到新书直接归架。”', '“Saved—keep books off the sofa from now on. Next visit goes straight to the shelf.”')
      : tr('“明白，这次先收书架。下次仍按默认习惯留沙发。”', '“Got it—onto the shelf just this time. Next visit reverts to default.”');
    $('#probing-diagram').innerHTML = askSvg(probeIdx);
    $('#probing-feedback').textContent = [
      tr('“茶几碎屑自己能看清，直接擦干净，不举手打扰你。”', '“Crumbs are obvious—I wipe them right away without bothering you.”'),
      tr('“连续抓空或抽屉卡住时，我举手亮 ?，请你点一下把手位置。”', '“After repeated misses or a jam, I raise a hand and ask you to point at the handle.”'),
      tr('“夹着书签的书取决于你的习惯——我举手问一次，答完以后就记住。”', '“A bookmarked book depends on your habit—I raise a hand once and remember next time.”'),
    ][probeIdx];
  }
  wireSeg('#steering-choices', i => { steerIdx = i; renderInteraction(); });
  wireSeg('#probing-choices', i => { probeIdx = i; renderInteraction(); });

  /* ---------- 4. 15-Trial Ora x ABC Real Latency Timeline ---------- */
  const trials = ABC_PAIRS.flatMap(row => row.inputs.filter(e => e[0] === 'point').map(e => ({
    seed: row.seed, row: row.row, camera: e[1], chunk: e[2], proposal: e[3], arrival: e[4],
  })));
  const trial = $('#trial'), elapsed = $('#elapsed'), walk = $('#walk'), jump = $('#jump');
  let active = trials.length - 1, playback = 0, lastPhase = -1;

  function methodSvg(i) {
    const p = pal();
    if (i === 0) {
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 170 112" stroke-linecap="round" stroke-linejoin="round">
        <rect x="14" y="14" width="128" height="78" rx="8" fill="${p.box}" stroke="${p.line}" stroke-width="1.5"/>
        <rect x="24" y="22" width="128" height="78" rx="8" fill="${p.card}" stroke="${p.ink}" stroke-width="1.6"/>
        <circle cx="64" cy="60" r="14" fill="${p.memSoft}" stroke="${p.mem}" stroke-width="1.8"/>
        <rect x="94" y="45" width="28" height="30" rx="5" fill="${p.steerSoft}" stroke="${p.steer}" stroke-width="1.8"/>
        <circle cx="108" cy="60" r="22" fill="none" stroke="${p.steer}" stroke-width="1.6" stroke-dasharray="4 4"/>
        <path d="M108 60l6 24 4-8 9-2Z" fill="${p.ink}"/>
      </svg>`;
    }
    if (i === 1) {
      const blocks = Array.from({ length: 5 }, (_, k) =>
        `<rect x="${10 + k * 31}" y="22" width="24" height="24" rx="5" fill="${p.steerSoft}" stroke="${p.steer}" stroke-width="1.4"/>` +
        `<rect x="${10 + k * 31}" y="66" width="24" height="24" rx="5" fill="${p.probeSoft}" stroke="${p.probe}" stroke-width="1.4"/>`
      ).join('');
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 170 112" stroke-linecap="round" stroke-linejoin="round">
        ${blocks}<path d="M12 18 L156 50 M12 50 L156 18" stroke="${p.steer}" stroke-width="3"/>
      </svg>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 170 112" stroke-linecap="round" stroke-linejoin="round">
      <rect x="24" y="12" width="122" height="84" rx="10" fill="${p.card}" stroke="${p.ink}" stroke-width="1.6"/>
      <path d="M85 12v24" stroke="${p.ink}" stroke-width="6"/>
      <path d="M64 58v-8l10-13h22l10 13v8" fill="none" stroke="${p.probe}" stroke-width="5"/>
      <rect x="73" y="59" width="24" height="22" rx="4" fill="${p.steer}"/>
      <path d="M108 69l8 8 24-30" fill="none" stroke="${p.mem}" stroke-width="4"/>
    </svg>`;
  }

  function updateClock() {
    const t = trials[active], ms = +elapsed.value;
    const i = ms >= t.arrival ? 2 : ms >= t.proposal ? 1 : 0;
    $('#clock').textContent = ms.toFixed(2) + ' ms';
    elapsed.setAttribute('aria-valuetext', ms.toFixed(2) + tr(' 毫秒', ' milliseconds'));
    $('#playhead').style.left = (ms / t.arrival * 100) + '%';
    jump.textContent = i === 2 ? tr('回到起点', 'Restart') : tr('下一步', 'Next event');
    if (lastPhase === i) return;
    lastPhase = i;
    $('#method-diagram').innerHTML = methodSvg(i);
    const heading = [
      tr('旧指令失效', 'Cancel pending commands'),
      tr('新动作已算出', 'New action ready'),
      tr('新命令抵达仿真器', 'Simulator receives command'),
    ];
    const detail = [
      tr('控制器收到点选，立即作废还没执行的旧指令。所指像素、对应帧号和相机视角一起保留。', 'The controller discards queued commands. The clicked pixel remains bound to its exact frame and camera.'),
      tr('模型已结合打标画面算出新动作。此时命令尚未进入仿真器执行队列。', 'The model has proposed a new action from the marked observation, prior to simulator receipt.'),
      tr('ABC 收到第一条新命令，此处计时结束。机械臂物理到位仍需后续控制步。', 'ABC receives the first new command and timing stops here; physical gripper travel follows.'),
    ];
    $('#event-name').textContent = heading[i];
    $('#event-detail').textContent = detail[i];
  }
  function stopPlayback() {
    clearInterval(playback); playback = 0;
    $('use', walk).setAttribute('href', '#play');
    $('span', walk).textContent = tr('分步演示', 'Step through');
  }
  function setTiming(resetTime = true) {
    const t = trials[active]; lastPhase = -1;
    if (resetTime) { stopPlayback(); elapsed.value = 0; }
    if (!playback) stopPlayback();
    else $('span', walk).textContent = tr('暂停', 'Pause');
    const names = { head: tr('头部', 'Head'), left: tr('左腕', 'Left wrist'), right: tr('右腕', 'Right wrist') };
    trial.replaceChildren(...trials.map((p, i) => new Option('#' + p.row + ' · ' + names[p.camera] + ' · ' + tr('动作块 ', 'Chunk ') + p.chunk, i, false, i === active)));
    $('#planned').textContent = t.proposal.toFixed(2) + ' ms';
    $('#issued').textContent = t.arrival.toFixed(2) + ' ms';
    $('.timeline-area').style.setProperty('--split', (t.proposal / t.arrival * 100) + '%');
    elapsed.max = t.arrival;
    updateClock();
  }
  function nextEvent() {
    const t = trials[active], v = +elapsed.value;
    elapsed.value = v >= t.arrival ? 0 : v >= t.proposal ? t.arrival : t.proposal;
    updateClock();
  }
  trial.addEventListener('change', () => { active = +trial.value; setTiming(); });
  document.addEventListener('inspect-point', event => {
    const id = trials.findIndex(t => t.row === event.detail);
    if (id < 0) return;
    active = id; setTiming();
    trial.focus({ preventScroll: true });
    $('.signal').scrollIntoView({ block: 'start' });
  });
  $('.back-pair').addEventListener('click', () => {
    document.dispatchEvent(new CustomEvent('inspect-pair', { detail: trials[active].row }));
  });
  elapsed.addEventListener('input', () => { stopPlayback(); updateClock(); });
  jump.addEventListener('click', () => { stopPlayback(); nextEvent(); });
  walk.addEventListener('click', () => {
    if (playback) { stopPlayback(); return; }
    if (+elapsed.value === trials[active].arrival) { elapsed.value = 0; updateClock(); }
    $('use', walk).setAttribute('href', '#pause');
    $('span', walk).textContent = tr('暂停', 'Pause');
    playback = setInterval(() => { nextEvent(); if (+elapsed.value >= trials[active].arrival) stopPlayback(); }, 1600);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { stopPlayback(); stopStory(); renderStory(); } });

  function renderAll() {
    renderCoffee();
    renderStory();
    renderInteraction();
    lastPhase = -1;
    updateClock();
  }
  document.addEventListener('themechange', renderAll);
  setTiming();
  renderAll();
  onLanguage(() => { setTiming(false); renderAll(); });
};
