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
  function animate(el, draw, fixed = false) {
    const c = el.getContext('2d');
    const f = {time:0, visible:false, wake, pending:false};
    figures.set(el,f);
    observer.observe(el);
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
      const w = fixed ? 320 : el.clientWidth, h = fixed ? 214 : el.clientHeight;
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
      c.globalAlpha=.105;
      for(let y=10;y<h;y+=16) for(let x=10;x<w;x+=16) dot(x,y,.8,color);
      c.globalAlpha=1;
      const run = draw({c,w,h,line,dot,label,bar,color}, f.time, dt);
      if (run ?? !motion.matches) wake();
    }
    document.addEventListener('themechange',wake);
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
  let instance=0;
  const trace = animate($('#trace'),({w,dot,label,line,bar,color},t)=>{
    const n=[1,31,40][instance], count=[1,31,39][instance];
    const lit=motion.matches ? count : Math.min(count,1+Math.floor(t*17));
    label(['301','302','303'][instance]+'   /   '+[tr('存入偏好','Preference saved'),tr('调用次数','Recalls'),tr('核验通过','Verified frames')][instance],14,22);
    label(lit+' / '+n,w-14,22,'right');
    const step=(w-28)/n;
    for(let i=0;i<n;i++) bar(14+step*i,35,step-2,14,i<lit ? green : '#acaa993f');
    if (lit<count) dot(14+step*lit,42,4,gold);
    return lit<count;
  });
  choices('#instances',i=>{
    instance=i;
    $('#evidence').src='./qwen%20harness/docs/'+['memory','desktop','point'][i]+'.png';
    trace.time=0; trace.wake();
  });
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

  function study(id,notes,draw) {
    const el=$('#'+id+' canvas');
    let mode=0;
    const f=animate(el,(g,t)=>draw(g,motion.matches ? 5.9 : t,mode),true);
    const describe=()=>$('#'+id+' p').textContent=tr(...notes[mode]);
    describe(); onLanguage(describe);
    choices('#'+id+'-choices',i=>{ mode=i; f.time=id==='steering' ? 1 : 0; f.wake(); describe(); });
    return f;
  }
  const samples=(fn,end=1,N=90)=>Array.from({length:N+1},(_,i)=>fn(end*i/N));
  const steering=study('steering',[
    ['点击轨迹，把目标从 A 改为 B。下一局仍从 A 开始。','Click the trajectory to redirect the arm to B. The next episode returns to A.'],
    ['这次改向会写入偏好。下一局的第一条轨迹就指向 B。','The correction becomes a preference. The next episode starts with a path to B.']
  ],({c,label,line,dot,color},t,mode)=>{
    const phase=t%7, next=phase>=3.5, u=phase%3.5;
    const bend=next ? mode : ease((u-1)/.7);
    const pulse=ease((u-1)/.7);
    const path=(p,k)=>[25+255*p,138-95*p*p*(3-2*p)+k*123*ease((p-.4)/.6)];
    label(next ? tr('下一局','Next episode') : tr('当前局','Current episode'),16,23);
    line(samples(p=>path(p,0)),'#969584',1.5,[4,4]);
    line(samples(p=>path(p,1)),'#99968266',1,[3,5]);
    const pos=ease(u/2.65);
    if(!next && u>=1){
      c.globalAlpha=.45*pulse;
      line(samples(p=>path(p,bend)),green,1.45,[4,3]);
      c.globalAlpha=1;
    }
    line(samples(p=>path(p,bend),pos),green,3);
    if (!next && u>=1) {
      const [x,y]=path(ease(1/2.65),0);
      line([[x,y-26],[x,y+26]],red,2);
      c.globalAlpha=1-clamp(u-1); dot(x,y,24*(u-1),red); c.globalAlpha=1;
      label(tr('撤销','Cancel'),x,y-33,'center',red);
    }
    for (const [y,l] of [[43,'A'],[166,'B']]) {
      dot(280,y,7,l==='B' && mode && phase>1 ? gold : '#a6a393');
      label(l,296,y+4);
    }
    const [x,y]=path(pos,bend);
    dot(x,y,12,'#57987b33'); dot(x,y,5,color);
    label(next && mode ? tr('偏好已保留','Rule retained') : 't →',16,197);
  });
  const steer=$('#steering canvas');
  steer.onclick=()=>{steering.time=1;steering.wake();};
  steer.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();steer.click();}};

  study('probing',[
    ['腕部画面持续变化，目标明确。机器人继续执行。','The wrist view changes as expected and the target is clear. No question is needed.'],
    ['连续抓取后画面几乎不变，系统用两次提问机会中的一次，请操作者指明目标。','Repeated grasps leave the view unchanged. The controller uses one of two questions to ask for a point.'],
    ['“把水果留给我”没有指定碗。系统先询问用哪个碗。中文测试中，9 次提问均有必要。','“Save the fruit for me” leaves the bowl unspecified. The robot asks which one. All nine questions in the Chinese test were warranted.']
  ],({label,line,dot},t,m)=>{
    const p=clamp(.08+t%7/5);
    for(let j=0;j<2;j++){
      const base=89+89*j, col=j?blue:green;
      label(j?tr('目标不确定性','Ambiguity'):tr('腕部图像变化','Wrist Δ'),15,base-66);
      const signal=u=>{
        const value=j ? .25+.06*Math.sin(21*u)+(m===2 ? .64*ease((u-.28)/.36) : 0)
          : (.67+.12*Math.sin(29*u)+.07*Math.cos(78*u))*(m===1?1-.95*ease((u-.25)/.31):1);
        return [16+286*u,base-value*53];
      };
      line([[16,base],[302,base]],'#aaa69766');
      const threshold=base-(j ? .70 : .15)*53;
      line([[16,threshold],[302,threshold]],'#ad9987',1,[4,4]);
      line(samples(signal,p,180),col,2);dot(...signal(p),3.5,col);
    }
    label(tr('虚线为阈值','Dashed = threshold'),16,201,'left','#99846c',10);
    const ask=m&&p>.62;
    if (ask) line([[193,32],[193,181]],red,1.6);
    label(ask ? (m===1 ? tr('提问 1/2','Ask (1/2)') : tr('询问偏好 · 9/9','Ask · 9/9 precision')) : tr('未提问','No prompt'),302,201,'right',ask?red:green);
  });

  study('refining',[
    ['相机移动时，锚点投影随之变化，40 帧中有 39 帧通过核验。单柜找物实验另测得 95% 的物品完成率。','The anchor passed 39/40 frame checks as the camera moved. In a separate single-cabinet test, item completion was 95%.'],
    ['临时指令随本局结束而失效。实例 301 写入的左手偏好在 302 中被读取 31 次。','A one-time instruction expires. The left-hand preference from 301 was read 31 times in 302.'],
    ['错误动作分支被撤销，之前 75 轮的有效对话和观测仍可用。','Rollback removes the stalled branch. The previous 75 turns of observations and dialogue remain available.']
  ],({c,label,line,dot,bar,color},t,m)=>{
    const p=clamp((t%7)/4);
    if(!m) {
      const x=160+92*Math.sin(t*1.1);
      label(tr('锚点 · 39/40 帧','Anchor · 39/40 frames'),16,23);
      for(let i=0;i<6;i++) line([[25-i*4,48+i*22],[295+i*4,48+i*22]],'#a5968530');
      for(let i=0;i<10;i++) line([[25+i*30,48],[5+i*34,158]],'#a5968530');
      c.beginPath();c.moveTo(x,162);c.lineTo(x-145,39);c.lineTo(x+145,39);c.closePath();
      c.fillStyle='#57987b18';c.fill();
      line([[x-145,39],[x,162],[x+145,39]],green);
      line([[x,162],[159,67]],green,1.4,[4,4]);
      // Reproject the stored crop onto the moving camera's image plane.
      const half=15+2*Math.sin(t*2);
      for(const side of [-1,1]){
        const edge=159+half*side;
        line([[edge,57],[edge,79]],gold,1.3);
        line([[edge,67],[edge-side*6,67]],gold,1.3);
      }
      dot(159,67,9,'#d39d1c42');dot(159,67,4,gold);
      bar(x-54,123,108,2,green);dot(x+(159-x)*39/95,124,4,color);dot(x,162,5,green);
      label(tr('容器快照 · 95%','Container crop · 95%'),16,199);
    } else if(m===1) {
      label('301',18,26);label('302',185,26);
      line([[160,16],[160,190]],'#a49f90',1,[3,4]);
      for(let j=0;j<2;j++){
        const y=81+j*72;
        label(j?tr('长期','Persistent'):tr('临时','Once'),18,y-14);
        const end=18+Math.min(j?1:.5,p)*284;
        c.globalAlpha=j?1:1-.84*ease((p-.5)*4);
        line([[18,y],[end,y]],j?green:blue,4);dot(end,y,5,j?green:blue);c.globalAlpha=1;
      }
      if(p>.5)label(tr('调用 31 次','31 recalls'),300,181,'right');
    } else {
      label(tr('保留 75 轮','75 turns kept'),16,26);
      for(let i=0;i<15;i++)bar(17+8*i,99,5,17,green);
      const curve=(u,sign)=>[139+152*u,107+sign*52*ease(u)];
      line(samples(u=>curve(u,-1),1-ease((p-.3)*3)),red,2,[4,3]);
      line(samples(u=>curve(u,1),ease((p-.55)*3)),green,2.6);
      dot(139,107,5,gold);label(tr('终止','Pruned'),299,43,'right',red);
      label(tr('重新规划','Replan'),299,184,'right',green);
    }
  });

  const events=ABC_PAIRS.flatMap(pair=>pair.inputs.filter(e=>e[0]==='point')
    .map(([,camera,chunk,planned_ms,issued_ms])=>({row:pair.row,camera,chunk,planned_ms,issued_ms})));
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
      line(samples(p=>wave((p-1)*b*1.5,j,0)),col,1.5);
      c.globalAlpha=.28;
      line(samples(p=>wave(p*b*2.4,j,0),1,180),red,1.5,[3,4]);
      if(ms>=a) {
        c.globalAlpha=.45+.55*ease((ms-a)/(b-a));
        line(samples(p=>wave(a+p*b*2,j,1.9),1,170),col,2);
      }
    }
    c.restore();
    for(const [i,x] of times().map(at).entries()) {
      if(x<left||x>right||ms<times()[i])continue;
      const col=[red,gold,green][i];
      line([[x,47],[x,123]],col,2);
      label([tr('撤销','Cut'),tr('提议','Plan'),tr('接收','Issue')][i],x,43,'center',col);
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
      label((v?v.toFixed(2):'0')+' ms',xpos(v),h-17,['left','center','right'][i],color,w<400?10:12);
    });
    line([[xpos(ms),h-57],[xpos(ms),h-33]],color,2);
    return playing;
  });
  function seek(v) { playing=false;ms=v;update();signal.wake(); }
  function setup() {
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
  scrub.oninput=()=>seek(+scrub.value);
  document.addEventListener('inspect-point',e=>{
    current=events.find(x=>x.row===e.detail);seek(0);setup();
    $('#interrupt').scrollIntoView({block:'center'});
  });
  setup();onLanguage(setup);
};
