'use strict';
window.createBench = function createBench({$}) {
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const strip=$('.results-strip');
  if(strip && !reduced.matches){
    const observer=new IntersectionObserver(entries=>{
      if(!entries.some(entry=>entry.isIntersecting))return;
      observer.disconnect();
      strip.querySelectorAll('strong b').forEach(node=>{
        const raw=node.textContent.trim();
        const number=parseFloat(raw);
        const digits=(raw.split('.')[1]||'').replace(/[^0-9]/g,'').length;
        const suffix=raw.endsWith('%')?'%':'';
        if(!Number.isFinite(number))return;
        const start=performance.now();
        function frame(now){
          const progress=Math.min(1,(now-start)/700);
          node.textContent=(number*(1-(1-progress)**3)).toFixed(digits)+suffix;
          if(progress<1)requestAnimationFrame(frame);
          else node.textContent=raw;
        }
        requestAnimationFrame(frame);
      });
    },{threshold:.3});
    observer.observe(strip);
  }
};
