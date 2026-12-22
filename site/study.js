'use strict';
window.createStudy = function ({ $, tr, onLanguage }) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = x => Math.min(1, Math.max(0,x));
  const ease = x => clamp(x)**2 * (3-2*clamp(x));
  const ink = () => getComputedStyle(document.documentElement).getPropertyValue('--ink').trim();
  const gold = '#d39d1c', red = '#cc7157', blue = '#768dc2', green = '#57987b';
  const figures = new Map();
  const observer = new IntersectionObserver(entries => {
    for (const e of entries) {
      const f = figures.get(e.target);
      f.visible = e.isIntersecting;
      f.last = null;
      f.wake();
    }
  });
  // Draw in CSS pixels, with a fixed design width for the three studies.
  function animate(el, draw, fixed = false, watch = el) {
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
      const w = fixed ? 360 : el.clientWidth, h = fixed ? 240 : el.clientHeight;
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
      if(!fixed)for(let y=10;y<h;y+=16) for(let x=10;x<w;x+=16) dot(x,y,.8,color);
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
  const {wash,glow,drag}=createInstruments({$,tr,onLanguage,animate,choices,motion,clamp,ease,samples});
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

  const {events,proposal,receipt}=window.abcResults;
  const trial=$('#trial'),scrub=$('#scrub'), run=$('#run'), phases=$('#phases');
  let current=events.find(e=>e.row===91), ms=0, playing=false;
  const times=()=>[0,current.planned_ms,current.issued_ms];
  const phaseNames=()=>[tr('收到点选','Point received'),tr('生成动作','Action proposed'),tr('仿真接收','Sim received')];
  function update() {
    scrub.value=ms;
    $('#elapsed').textContent=ms.toFixed(2)+' ms';
    const action=playing ? tr('暂停','Pause') : ms>=current.issued_ms ? tr('回放','Replay') : tr('播放','Play');
    if(run.textContent!==action)run.textContent=action;
    [...phases.children].forEach((b,i)=>b.setAttribute('aria-pressed',ms>=times()[i] && !(ms>=times()[i+1])));
  }
  const signal=animate($('#signals'),({w,h,c,line,label,dot,bar,color},t,dt)=>{
    const {planned_ms:a,issued_ms:b}=current;
    if(playing) {
      ms=Math.min(b,ms+dt*250);
      if(ms>=b) playing=false;
      update();
    }
    const left=16, right=w-16, span=right-left;
    label(tr('A   动作流 · 30 Hz FSQ','A   Action stream · 30 Hz FSQ'),left,23);
    const at=time=>w*.5+(time-ms)*span/(b*2.45);
    const wave=(u,j,shift)=>[at(u),69+j*17+8*Math.sin(u/110+j*2+shift)+4*Math.sin(u/40+j+shift)];
    c.save();c.beginPath();c.rect(left,32,span,94);c.clip();
    for(let j=0;j<3;j++) {
      const col=[green,blue,gold][j];
      c.globalAlpha=.57;
      const old=samples(p=>wave((p-1)*b*1.5,j,0));
      wash(c,old,84+j*17,col);
      line(old,col,1.5);
      c.globalAlpha=.28;
      line(samples(p=>wave(p*b*2.4,j,0),1,180),red,1.5,[3,4]);
      if(ms>=a) {
        c.globalAlpha=.45+.55*ease((ms-a)/(b-a));
        const fresh=samples(p=>wave(a+p*b*2,j,1.9),1,170);
        wash(c,fresh,84+j*17,col);
        line(fresh,col,2);
      }
    }
    const cut=at(0),burst=clamp(ms/220);
    if(!motion.matches&&burst<1){
      c.globalAlpha=1-burst;
      for(let i=0;i<24;i++){
        const angle=i*2.4,r=(12+i)*Math.sqrt(burst);
        dot(cut+Math.cos(angle)*r,61+i%3*19+Math.sin(angle)*r*.7,1.1,red);
      }
    }
    c.restore();
    for(const [i,x] of times().map(at).entries()) {
      if(x<left||x>right||ms<times()[i])continue;
      const col=[red,gold,green][i];
      line([[x,47],[x,123]],col,2);
      const align=(b-a)*span/(b*2.45)<39?['center','right','left'][i]:'center';
      label([tr('撤销','Cut'),tr('提议','Plan'),tr('接收','Issue')][i],x,43,align,col);
    }
    label(tr('B   上下文与 KV 缓存','B   Context & KV'),left,150);
    const boundary=left+span*.42;
    for(let i=0;i<16;i++) bar(left+i*span*.026,165,span*.022,15,green);
    c.globalAlpha=1-ease(ms/a);
    line([[boundary,172],[right,172]],red,5,[5,3]);c.globalAlpha=1;
    line([[boundary,172],[boundary+18,197],[boundary+18+(span*.58-18)*ease(ms/a),197]],blue,3);
    label(tr('保留','Kept'),left,200);
    label(tr('像素 + 帧 + 相机','Pixel + frame + view'),right,187,'right');
    label(tr('C   响应时间','C   Latency'),left,h-67);
    label('0.25×',right,h-67,'right');
    const xpos=v=>left+span*v/b;
    bar(left,h-46,span,4,'#bba98b55');bar(left,h-46,span*ms/b,4,green);
    times().forEach((v,i)=>{
      dot(xpos(v),h-44,4,[red,gold,green][i]);
      const labelX=i===1?Math.max(left+64,Math.min(right-(w<400?100:118),xpos(v))):xpos(v);
      label((v?v.toFixed(2):'0')+' ms',labelX,h-17,['left','center','right'][i],color,w<400?10:12);
    });
    const beam=xpos(ms);
    const fade=c.createLinearGradient(beam-10,0,beam+10,0);
    fade.addColorStop(0,green+'00');fade.addColorStop(.5,green+'49');fade.addColorStop(1,green+'00');
    bar(beam-10,h-60,20,32,fade);
    glow(c,beam,h-44,12,'#ffc853',.8);
    line([[xpos(ms),h-57],[xpos(ms),h-33]],color,2);
    return playing;
  });
  function seek(v) { playing=false;ms=v;update();signal.wake(); }
  function setup() {
    $('#mean-times').textContent=tr(
      events.length+' 次点选中，生成动作平均用时 '+proposal.mean+' ms（中位数 '+proposal.median+' ms），仿真端收到指令平均用时 '+receipt.mean+' ms（中位数 '+receipt.median+' ms）。原速演示中的单次改向用时 864 ms。',
      'Across '+events.length+' clicks, mean time to proposal was '+proposal.mean+' ms (median '+proposal.median+' ms). Simulator receipt averaged '+receipt.mean+' ms (median '+receipt.median+' ms). The separate 1× demo shows one 864 ms redirect.');
    trial.replaceChildren(...events.map(({row,camera,chunk},i)=>{
      const name={head:tr('头部','Head'),left:tr('左腕','Left'),right:tr('右腕','Right')}[camera];
      return new Option('#'+row+' · '+name+tr(' · 动作块 ',' · chunk ')+chunk,i);
    }));
    trial.value=events.indexOf(current);
    scrub.max=current.issued_ms;
    phases.replaceChildren(...phaseNames().map((name,i)=>{
      const btn=document.createElement('button');
      btn.textContent=name;
      btn.onclick=()=>seek(times()[i]);
      return btn;
    }));
    update();signal.wake();
  }
  trial.onchange=()=>{current=events[+trial.value];seek(0);setup();};
  run.onclick=()=>{ if(ms>=current.issued_ms)ms=0; playing=!playing;update();signal.wake(); };
  drag($('#signals'),x=>{
    const w=$('#signals').clientWidth;
    seek(clamp((x*w-16)/(w-32))*current.issued_ms);
  });
  scrub.oninput=()=>seek(+scrub.value);
  document.addEventListener('inspect-point',e=>{
    current=events.find(x=>x.row===e.detail);seek(0);setup();
    $('#interrupt').scrollIntoView({block:'center'});
  });
  setup();onLanguage(setup);
};
