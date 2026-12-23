'use strict';
(() => {
  window.initEasterEggs = function initEasterEggs(env) {
    const stage = env.$('#scene');
    const brand = env.$('.topbar .brand');
    const closing = env.$('.closing');
    if (!stage) return;

    const found = new Set();
    const TOTAL_EGGS = 5;

    // Discreet auto-fading toast at bottom-right
    const toast = document.createElement('div');
    toast.className = 'egg-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(toast);
    let toastTimer = 0;

    function showToast(msg, duration = 3200) {
      toast.textContent = msg;
      toast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('show'), duration);
    }

    function unlockEgg(id, labelZh, labelEn, customToastZh, customToastEn) {
      const isNew = !found.has(id);
      found.add(id);
      if (customToastZh) {
        const suffix = isNew ? env.tr(` · 彩蛋 ${found.size}/${TOTAL_EGGS}`, ` · Egg ${found.size}/${TOTAL_EGGS}`) : '';
        showToast(env.tr(customToastZh, customToastEn) + suffix, 3400);
      } else if (isNew) {
        showToast(env.tr(`✨ 发现彩蛋 ${found.size}/${TOTAL_EGGS} · ${labelZh}`, `✨ Egg ${found.size}/${TOTAL_EGGS} · ${labelEn}`), 3200);
      }
      if (isNew && found.size === TOTAL_EGGS) {
        setTimeout(() => {
          showToast(env.tr('🎉 满分屋主！5/5 隐藏彩蛋全部找到啦～', '🎉 All 5/5 hidden Easter eggs found!'), 4800);
          spawnSparkles(window.innerWidth * 0.5, window.innerHeight * 0.45, ['✨', '🦊', '★', '🍎', '🌙'], 18);
        }, 1200);
      }
    }

    // Floating lightweight particle burst (fixed viewport coords)
    function spawnSparkles(x, y, glyphs = ['✦', '✨', '•'], count = 6) {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      for (let i = 0; i < count; i++) {
        const p = document.createElement('span');
        p.className = 'egg-sparkle';
        p.textContent = glyphs[i % glyphs.length];
        const angle = (-Math.PI / 2) + (Math.random() - 0.5) * 1.9;
        const dist = 34 + Math.random() * 54;
        p.style.left = x + 'px';
        p.style.top = y + 'px';
        p.style.setProperty('--dx', (Math.cos(angle) * dist).toFixed(1) + 'px');
        p.style.setProperty('--dy', (Math.sin(angle) * dist - 14).toFixed(1) + 'px');
        p.style.setProperty('--rot', ((Math.random() - 0.5) * 40).toFixed(0) + 'deg');
        document.body.appendChild(p);
        setTimeout(() => p.remove(), 950);
      }
    }

    // Cute comic bubble inside #scene
    const bubble = document.createElement('div');
    bubble.className = 'egg-bubble';
    stage.appendChild(bubble);
    let bubbleTimer = 0;

    function popBubble(pctX, pctY, text) {
      bubble.textContent = text;
      bubble.style.left = pctX + '%';
      bubble.style.top = pctY + '%';
      bubble.classList.remove('show');
      void bubble.offsetWidth;
      bubble.classList.add('show');
      clearTimeout(bubbleTimer);
      bubbleTimer = setTimeout(() => bubble.classList.remove('show'), 2600);
    }

    /* =========================================================
       EGG #1: Invisible Interactive Kitchen Hotspots in #scene
       (Click Fox, Robot, Window Sun/Sky, or Apple Bowls!)
    ========================================================= */
    const foxLines = [
      ['哼哼，教一次它就记住啦～', 'Heh, show it once and it remembers~'],
      ['我这条红领巾今天超配厨房吧！', 'Does my red scarf match the kitchen?'],
      ['尾巴摸起来很蓬松哦～', 'Careful—super fluffy tail!'],
      ['第二天我就负责叉腰监工啦 ✨', 'Day 2 job: hands on hips, supervising ✨']
    ];
    const botLines = [
      ['^ ^ 权重没动，但我记住啦！', '^ ^ Frozen weights, fresh memory!'],
      ['864 ms 随时听你中途改向～', '864 ms mid-flight redirect ready~'],
      ['今天也零输入一次搞定！', 'Zero-input Day 2 mode engaged!'],
      ['滴——已把小狐狸的示范记进小本本', 'Beep—Fox’s demo saved to memory!']
    ];
    let foxIdx = 0, botIdx = 0;

    const hotspotsWrap = document.createElement('div');
    hotspotsWrap.className = 'egg-hotspots';
    hotspotsWrap.innerHTML = `
      <button type="button" class="egg-zone zone-window" aria-label="偷看窗外星空" data-en-label="Peek at starry night"></button>
      <button type="button" class="egg-zone zone-fox" aria-label="轻拍小狐狸" data-en-label="Pat the little fox"></button>
      <button type="button" class="egg-zone zone-apple" aria-label="点一下红苹果" data-en-label="Tap the red apple"></button>
      <button type="button" class="egg-zone zone-robot" aria-label="和机器人打招呼" data-en-label="Say hi to the robot"></button>
    `;
    stage.appendChild(hotspotsWrap);

    hotspotsWrap.querySelector('.zone-fox').addEventListener('click', (e) => {
      const line = foxLines[foxIdx++ % foxLines.length];
      popBubble(25, 30, env.tr(line[0], line[1]));
      spawnSparkles(e.clientX, e.clientY, ['✨', '🦊', '✦', '💛'], 6);
      unlockEgg('fox', '摸摸小狐狸', 'Patted the Fox');
    });

    hotspotsWrap.querySelector('.zone-robot').addEventListener('click', (e) => {
      const line = botLines[botIdx++ % botLines.length];
      popBubble(72, 24, env.tr(line[0], line[1]));
      spawnSparkles(e.clientX, e.clientY, ['✦', '💚', '✨'], 6);
      unlockEgg('fox', '和伙伴互动', 'Kitchen Buddy');
    });

    hotspotsWrap.querySelector('.zone-window').addEventListener('click', (e) => {
      if (window.__heroCinema) window.__heroCinema.peekNight();
      popBubble(28, 22, env.tr('🌙 跳过白天，偷看窗外星空！', '🌙 Skipping ahead to starry night!'));
      spawnSparkles(e.clientX, e.clientY, ['🌙', '✨', '★'], 7);
      unlockEgg('window', '偷看窗外星空', 'Starry Night Peek');
    });

    hotspotsWrap.querySelector('.zone-apple').addEventListener('click', (e) => {
      if (window.__heroCinema) window.__heroCinema.loadEpisode(2);
      popBubble(54, 41, env.tr('🍎 记住啦：苹果放粉碗！', '🍎 Remembered: pink bowl!'));
      spawnSparkles(e.clientX, e.clientY, ['🍎', '✨', '🩷'], 6);
      unlockEgg('fox', '厨房小机关互动', 'Kitchen Secret');
    });

    /* =========================================================
       EGG #2: 5-Click Brand Logo -> "小狐狸的记忆小本本" Card
    ========================================================= */
    let logoClicks = 0, logoTimer = 0;
    const notebook = document.createElement('div');
    notebook.className = 'egg-notebook';
    notebook.hidden = true;
    notebook.innerHTML = `
      <div class="en-head">
        <span class="en-title"></span>
        <button type="button" class="en-close" aria-label="Close">×</button>
      </div>
      <ul class="en-list"></ul>
      <div class="en-foot"></div>
    `;
    document.body.appendChild(notebook);
    notebook.querySelector('.en-close').addEventListener('click', () => { notebook.hidden = true; });

    function renderNotebook() {
      notebook.querySelector('.en-title').textContent = env.tr('🦊 小狐狸的厨房记忆本', '🦊 Fox’s Kitchen Memory Note');
      notebook.querySelector('.en-list').innerHTML = [
        env.tr('✓ 假抽屉暗门：抠住顶沿凹槽向下翻 68°', '✓ Flip door: hook top recess & tilt down 68°'),
        env.tr('✓ 复古咖啡罐：先拨开右侧黄铜扣再掀盖', '✓ Coffee jar: flick brass side latch first'),
        env.tr('✓ 水果碗偏好：红苹果放进粉碗，不用再问', '✓ Bowl habit: red apple goes in the pink bowl')
      ].map(s => `<li>${s}</li>`).join('');
      notebook.querySelector('.en-foot').textContent = env.tr('状态：冻结权重 · 第 2 天全部零输入命中', 'Status: frozen weights · Day 2 all zero-input');
    }

    if (brand) {
      brand.addEventListener('click', (e) => {
        logoClicks++;
        clearTimeout(logoTimer);
        logoTimer = setTimeout(() => { logoClicks = 0; }, 1600);
        if (logoClicks >= 5) {
          e.preventDefault();
          logoClicks = 0;
          const svg = brand.querySelector('.brand-mark');
          if (svg) {
            svg.classList.remove('egg-spin');
            void svg.offsetWidth;
            svg.classList.add('egg-spin');
          }
          renderNotebook();
          notebook.hidden = false;
          spawnSparkles(e.clientX + 24, e.clientY + 12, ['📒', '✨', '🦊', '✦'], 8);
          unlockEgg('logo', '翻开记忆小本本', 'Memory Notebook');
        }
      });
    }

    /* =========================================================
       EGG #3: Click Closing Headline ("Interact with you. Act for you.")
    ========================================================= */
    const closingNotes = [
      ['你教一次，它记很久。', 'Show it once. It remembers.'],
      ['权重冻结，心意不冻。', 'Frozen weights, warm memory.'],
      ['小狐狸和机器人都在厨房等你下次回来～', 'Fox & Robot are waiting in the kitchen~']
    ];
    let closeIdx = 0;
    if (closing) {
      closing.classList.add('egg-closing');
      const noteEl = document.createElement('span');
      noteEl.className = 'egg-closing-note';
      closing.appendChild(noteEl);
      closing.addEventListener('click', (e) => {
        const line = closingNotes[closeIdx++ % closingNotes.length];
        noteEl.textContent = env.tr(line[0], line[1]);
        noteEl.classList.add('show');
        spawnSparkles(e.clientX, e.clientY, ['✨', '★', '🌿', '🦊', '💛'], 12);
        unlockEgg('closing', '点亮尾声寄语', 'Closing Sparkle');
      });
    }

    /* =========================================================
       EGG #4: Keyboard Secret ("fox" + shortcuts 1/2/3 & N)
    ========================================================= */
    let keyBuf = '';
    let shortcutsUnlocked = false;
    document.addEventListener('keydown', (e) => {
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k.length === 1 && /[a-z]/.test(k)) {
        keyBuf = (keyBuf + k).slice(-8);
        if (keyBuf.endsWith('fox')) {
          shortcutsUnlocked = true;
          keyBuf = '';
          spawnSparkles(window.innerWidth * 0.5, window.innerHeight * 0.35, ['🦊', '✨', '★', '🌙'], 14);
          unlockEgg('foxkey', '暗号 fox', 'Secret code "fox"',
            '🦊 暗号 fox 命中！快捷键已解锁：按 1/2/3 切场景，按 N 偷看星空',
            '🦊 Secret "fox" unlocked! Press 1/2/3 to switch scenes, N for starry night');
          return;
        }
      }
      if (k === 'n') {
        if (window.__heroCinema) window.__heroCinema.peekNight();
        unlockEgg('window', '快捷键偷看星空', 'Night Peek Shortcut',
          '🌙 已切到窗外星空与暖光吊灯瞬间',
          '🌙 Jumped to starry night & glowing brass pendant');
      } else if (shortcutsUnlocked && (k === '1' || k === '2' || k === '3')) {
        if (window.__heroCinema) window.__heroCinema.loadEpisode(Number(k) - 1);
      }
    });

    /* =========================================================
       EGG #5: Theme Toggle Greeting (Night Pendant / Day 2 Morning)
    ========================================================= */
    let seenInitTheme = false;
    document.addEventListener('themechange', () => {
      if (!seenInitTheme) { seenInitTheme = true; return; }
      const dark = document.documentElement.dataset.theme === 'dark';
      if (dark) {
        unlockEgg('theme', '点亮夜间吊灯', 'Night Lamp Greeting',
          '🌙 入夜啦，厨房的黄铜吊灯也为你点亮了',
          '🌙 Night mode on — the kitchen brass lamp is glowing');
      } else {
        showToast(env.tr('☀️ 早安！第 2 天，机器人已记住你家的所有小习惯', '☀️ Morning! Day 2 — robot remembers all your home quirks'), 3000);
      }
    });
    setTimeout(() => { seenInitTheme = true; }, 400);

    env.onLanguage(() => {
      if (!notebook.hidden) renderNotebook();
    });
  };
})();
