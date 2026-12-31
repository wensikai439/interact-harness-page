'use strict';
(() => {
  window.initEasterEggs = function initEasterEggs(env) {
    const stage = env.$('#scene');
    const brand = env.$('.topbar .brand');
    if (!stage) return;

    const found = new Set();
    const TOTAL_EGGS = 4;

    const toast = document.createElement('div');
    toast.className = 'egg-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(toast);
    let toastTimer = 0;

    function showToast(msg, duration = 3000) {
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
        showToast(env.tr(customToastZh, customToastEn) + suffix, 3200);
      } else if (isNew) {
        showToast(env.tr(`发现彩蛋 ${found.size}/${TOTAL_EGGS} · ${labelZh}`, `Egg ${found.size}/${TOTAL_EGGS} · ${labelEn}`), 3000);
      }
      if (isNew && found.size === TOTAL_EGGS) {
        setTimeout(() => {
          showToast(env.tr('4/4 隐藏彩蛋全部找到', 'All 4/4 hidden Easter eggs found'), 4200);
          spawnSparkles(window.innerWidth * 0.5, window.innerHeight * 0.45, ['✦', '★'], 14);
        }, 1200);
      }
    }

    function spawnSparkles(x, y, glyphs = ['✦', '•'], count = 6) {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      for (let i = 0; i < count; i++) {
        const p = document.createElement('span');
        p.className = 'egg-sparkle';
        p.textContent = glyphs[i % glyphs.length];
        const angle = (-Math.PI / 2) + (Math.random() - 0.5) * 1.9;
        const dist = 34 + Math.random() * 50;
        p.style.left = x + 'px';
        p.style.top = y + 'px';
        p.style.setProperty('--dx', (Math.cos(angle) * dist).toFixed(1) + 'px');
        p.style.setProperty('--dy', (Math.sin(angle) * dist - 14).toFixed(1) + 'px');
        p.style.setProperty('--rot', ((Math.random() - 0.5) * 40).toFixed(0) + 'deg');
        document.body.appendChild(p);
        setTimeout(() => p.remove(), 900);
      }
    }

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
      bubbleTimer = setTimeout(() => bubble.classList.remove('show'), 2400);
    }

    const foxLines = [
      ['教一次就记住了', 'Show it once — remembered'],
      ['第二天负责监工', 'Day 2: hands-off supervision']
    ];
    const botLines = [
      ['权重冻结，记忆在线', 'Frozen weights, fresh memory'],
      ['864 ms 随时改向', '864 ms mid-air redirect ready']
    ];
    let foxIdx = 0, botIdx = 0;

    const hotspotsWrap = document.createElement('div');
    hotspotsWrap.className = 'egg-hotspots';
    hotspotsWrap.innerHTML = `
      <button type="button" class="egg-zone zone-window" aria-label="看看窗外" data-zh-label="看看窗外" data-en-label="Check window"></button>
      <button type="button" class="egg-zone zone-fox" aria-label="轻拍小狐狸" data-zh-label="轻拍小狐狸" data-en-label="Pat the fox"></button>
      <button type="button" class="egg-zone zone-apple" aria-label="点红苹果" data-zh-label="点红苹果" data-en-label="Tap apple"></button>
      <button type="button" class="egg-zone zone-robot" aria-label="和机器人打招呼" data-zh-label="和机器人打招呼" data-en-label="Say hi to robot"></button>
    `;
    stage.appendChild(hotspotsWrap);
    const syncHotspotLabels = () => {
      hotspotsWrap.querySelectorAll('button[data-en-label]').forEach(btn => {
        btn.setAttribute('aria-label', env.tr(btn.dataset.zhLabel, btn.dataset.enLabel));
      });
    };
    syncHotspotLabels();
    env.onLanguage(syncHotspotLabels);

    hotspotsWrap.querySelector('.zone-fox').addEventListener('click', (e) => {
      const line = foxLines[foxIdx++ % foxLines.length];
      popBubble(25, 30, env.tr(line[0], line[1]));
      spawnSparkles(e.clientX, e.clientY, ['✦', '•'], 5);
      unlockEgg('fox', '厨房互动', 'Kitchen Buddy');
    });

    hotspotsWrap.querySelector('.zone-robot').addEventListener('click', (e) => {
      const line = botLines[botIdx++ % botLines.length];
      popBubble(72, 24, env.tr(line[0], line[1]));
      spawnSparkles(e.clientX, e.clientY, ['✦', '•'], 5);
      unlockEgg('fox', '厨房互动', 'Kitchen Buddy');
    });

    hotspotsWrap.querySelector('.zone-window').addEventListener('click', (e) => {
      popBubble(28, 22, env.tr('等天亮就是第 2 天', 'Next morning is Day 2'));
      spawnSparkles(e.clientX, e.clientY, ['✦', '•'], 5);
      unlockEgg('window', '窗外天色', 'Window View');
    });

    hotspotsWrap.querySelector('.zone-apple').addEventListener('click', (e) => {
      popBubble(54, 41, env.tr('红苹果放粉碗', 'Apples go in the pink bowl'));
      spawnSparkles(e.clientX, e.clientY, ['✦', '•'], 5);
      unlockEgg('fox', '厨房互动', 'Kitchen Secret');
    });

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
      notebook.querySelector('.en-title').textContent = env.tr('厨房记忆本', 'Kitchen Memory');
      notebook.querySelector('.en-list').innerHTML = [
        env.tr('✓ 翻翻门：抠顶沿向下翻 68°', '✓ Flip door: hook top, tilt 68°'),
        env.tr('✓ 咖啡罐：先拨黄铜扣再掀盖', '✓ Coffee jar: flick brass latch first'),
        env.tr('✓ 水果碗：红苹果放粉碗', '✓ Bowls: red apple → pink bowl')
      ].map(s => `<li>${s}</li>`).join('');
      notebook.querySelector('.en-foot').textContent = env.tr('冻结权重 · Day 2 全部零输入命中', 'Frozen weights · Day 2 all zero-input');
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
          unlockEgg('logo', '记忆本', 'Memory Note');
        }
      });
    }

    let keyBuf = '';
    document.addEventListener('keydown', (e) => {
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k.length === 1 && /[a-z]/.test(k)) {
        keyBuf = (keyBuf + k).slice(-8);
        if (keyBuf.endsWith('fox')) {
          keyBuf = '';
          spawnSparkles(window.innerWidth * 0.5, window.innerHeight * 0.35, ['✦', '★'], 10);
          unlockEgg('foxkey', '暗号 fox', 'Secret "fox"', '暗号 fox 命中', 'Secret "fox" unlocked');
        }
      }
    });

    let lastTheme = document.documentElement.dataset.theme || 'light';
    document.addEventListener('themechange', () => {
      const curr = document.documentElement.dataset.theme || 'light';
      if (curr === lastTheme) return;
      lastTheme = curr;
      if (curr === 'dark') {
        unlockEgg('theme', '夜间模式', 'Dark Mode', '夜间模式已开启', 'Dark mode enabled');
      } else {
        showToast(env.tr('日间模式已开启', 'Light mode enabled'), 2200);
      }
    });

    env.onLanguage(() => {
      if (!notebook.hidden) renderNotebook();
    });
  };
})();
