'use strict';
window.createStudy = function ({ $, tr, onLanguage }) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = x => Math.min(1, Math.max(0,x));

  function choices(selector, change) {
    const buttons = [...document.querySelectorAll(selector+' button')];
    buttons.forEach((b,i)=>b.onclick=()=>{
      buttons.forEach(x=>x.setAttribute('aria-pressed',x===b));
      change(i);
    });
  }
  if (typeof window.createWalkthrough === 'function') {
    try { window.createWalkthrough($); } catch (err) { console.error(err); }
  }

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
  const shared={$,tr,onLanguage,motion,choices,tooltip,playButton,clamp};
  if (typeof window.createInnovations === 'function') createInnovations(shared);
  if (typeof window.createLoop === 'function') createLoop(shared);
};
