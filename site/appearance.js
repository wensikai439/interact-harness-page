/* Apply saved or URL-specified theme & language before first paint (zero FOUC). */
(() => {
  const root = document.documentElement;
  const scheme = matchMedia('(prefers-color-scheme: dark)');
  const query = new URLSearchParams(location.search);
  function readPref(key, allowed) {
    const q = query.get(key);
    if (allowed.includes(q)) return q;
    try {
      const v = localStorage.getItem('ih-atelier.' + key);
      if (allowed.includes(v)) return v;
    } catch {}
    return null;
  }
  const state = {
    lang: readPref('lang', ['zh', 'en']) || 'zh',
    theme: readPref('theme', ['dark', 'light']),
  };
  function apply() {
    const dark = (state.theme || 'light') === 'dark';
    root.dataset.theme = dark ? 'dark' : 'light';
    root.lang = state.lang === 'en' ? 'en' : 'zh-CN';
    const meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.content = dark ? '#111110' : '#f9f8f5';
    document.dispatchEvent(new Event('themechange'));
  }
  window.chooseDisplay = (key, value) => {
    state[key] = value;
    try { localStorage.setItem('ih-atelier.' + key, value); } catch {}
    if (query.has(key)) {
      try {
        const u = new URL(location.href);
        u.searchParams.set(key, value);
        history.replaceState(null, '', u);
      } catch {}
    }
    apply();
  };
  apply();
  scheme.addEventListener('change', () => { if (!state.theme) apply(); });
})();
