'use strict';
window.createStudy = function ({ $, tr, onLanguage }) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = x => Math.min(1, Math.max(0,x));
  const ease = x => clamp(x)**2 * (3-2*clamp(x));
  const ink = () => getComputedStyle(document.documentElement).getPropertyValue('--ink').trim();
  const figures = new Map();
  const observer = new IntersectionObserver(entries => {
    for (const e of entries) {
      const f = figures.get(e.target);
      f.visible = e.isIntersecting;
      f.last = null;
      f.wake();
    }
  });
  // Draw in CSS pixels at the native display resolution.
  function animate(el, draw, watch = el) {
    const c = el.getContext('2d');
    const f = {time:0, visible:false, wake, pending:false};
    figures.set(watch,f);
    observer.observe(watch);
    new ResizeObserver(wake).observe(el);
    function wake() {
      if (f.visible && !f.pending) {
        f.pending = true;
        requestAnimationFrame(frame);
      }
    }
    function frame(now) {
      f.pending = false;
      if (!f.visible || !el.clientWidth) return;
      const dt = f.last ? Math.min(.1,(now-f.last)/1000) : 0;
      f.last = now;
      f.time += dt;
      const w = el.clientWidth, h = el.clientHeight;
      const W = Math.round(el.clientWidth * devicePixelRatio), H = Math.round(el.clientHeight * devicePixelRatio);
      if (W !== el.width || H !== el.height) { el.width=W; el.height=H; }
      c.setTransform(W/w,0,0,H/h,0,0);
      c.clearRect(0,0,w,h);
      const color = ink();
      function line(coords,stroke=color,width=1,dash=[]) {
        c.beginPath();
        coords.forEach(([x,y],i)=>i ? c.lineTo(x,y) : c.moveTo(x,y));
        c.setLineDash(dash); c.strokeStyle=stroke; c.lineWidth=width; c.stroke(); c.setLineDash([]);
      }
      function dot(x,y,r,fill) {
        c.beginPath(); c.arc(x,y,r,0,2*Math.PI); c.fillStyle=fill; c.fill();
      }
      function label(txt,x,y,align='left',fill=color,size=11) {
        c.fillStyle=fill; c.textAlign=align; c.font='500 '+size+'px ui-monospace,monospace'; c.fillText(txt,x,y);
      }
      function bar(x,y,width,height,fill) {
        c.fillStyle=fill; c.fillRect(x,y,width,height);
      }
      c.save();
      c.globalAlpha=.105;
      for(let y=10;y<h;y+=16) for(let x=10;x<w;x+=16) dot(x,y,.8,color);
      c.globalAlpha=1;
      const run = draw({c,w,h,line,dot,label,bar,color}, f.time, dt);
      c.restore();
      if (run ?? !motion.matches) wake();
    }
    document.addEventListener('themechange',wake);
    motion.addEventListener('change',wake);
    onLanguage(wake);
    return f;
  }

  function choices(selector, change) {
    const buttons = [...document.querySelectorAll(selector+' button')];
    buttons.forEach((b,i)=>b.onclick=()=>{
      buttons.forEach(x=>x.setAttribute('aria-pressed',x===b));
      change(i);
    });
  }
  const samples=(fn,end=1,N=90)=>Array.from({length:N+1},(_,i)=>fn(end*i/N));
  createInstruments({$,tr,onLanguage,animate,choices,motion,clamp,ease,samples});
  const film=$('#drawer-film'), marks=[8,48,96];
  choices('#moments',i=>{
    $('#pi-video').pause();
    const jump=()=>{film.currentTime=marks[i];};
    film.onloadedmetadata=null;
    if(film.readyState>=1)jump();
    else film.onloadedmetadata=jump;
    film.play().catch(()=>{ /* Native controls remain available. */ });
  });
  film.ontimeupdate=()=>document.querySelectorAll('#moments button').forEach((b,i)=>
    b.setAttribute('aria-pressed',film.currentTime>=marks[i] && film.currentTime<(marks[i+1]||Infinity)));
  film.onplay=()=>$('#pi-video').pause();
  $('#pi-video').onplay=()=>film.pause();
  film.closest('details').ontoggle=e=>{ if(!e.target.open)film.pause(); };

  const tip=$('#fig-tip');
  function tooltip(e,txt) {
    tip.hidden=!txt;
    if(!txt)return;
    tip.textContent=txt;
    const x=e.clientX,y=e.clientY;
    tip.style.left=Math.max(8,Math.min(x+10,innerWidth-tip.offsetWidth-10))+'px';
    tip.style.top=(y>tip.offsetHeight+18?y-tip.offsetHeight-10:y+12)+'px';
  }
  addEventListener('scroll',()=>tooltip(null,''),{passive:true});
  function playButton(el,running){
    const title=running?tr('暂停','Pause'):tr('播放','Play');
    el.title=title;el.setAttribute('aria-label',title);
    el.textContent=running?'Ⅱ':'▶';
  }
  const shared={$,tr,onLanguage,motion,choices,tooltip,playButton,clamp,ease};
  createInterrupt(shared);
  createLoop(shared);
};
