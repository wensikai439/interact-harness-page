'use strict';
window.createInstruments = function ({$,tr,onLanguage,animate,choices,motion,clamp,ease,samples}) {
  const mint='#67efd0', honey='#ffd476';
  const tau=Math.PI*2;
  function gradient(g,...colors) {
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
    return g;
  }
  function glow(c,x,y,r,color,strength=1) {
    c.save(); c.globalAlpha*=strength;
    c.fillStyle=gradient(c.createRadialGradient(x,y,0,x,y,r),color,color+'3a',color+'00');
    c.fillRect(x-r,y-r,r*2,r*2); c.restore();
  }
  function ring(c,x,y,r,color,width=1,start=0,end=tau) {
    c.strokeStyle=color; c.lineWidth=width;
    c.beginPath(); c.arc(x,y,r,start,end); c.stroke();
  }
  function polygon(c,points,fill) {
    c.fillStyle=fill;c.beginPath();
    points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
    c.closePath();c.fill();
  }
  function brackets(g,x,y,w,h,color,l=10) {
    for(const i of [-1,1])for(const j of [-1,1]){
      const a=x+i*w/2,b=y+j*h/2;
      g.line([[a-l*i,b],[a,b],[a,b-l*j]],color,1.7);
    }
  }
  function drag(el,fn,hover=false,leave=()=>{}) {
    let held=false;
    function send(e,phase) {
      const r=el.getBoundingClientRect();
      fn(clamp((e.clientX-r.left)/r.width),clamp((e.clientY-r.top)/r.height),phase);
    }
    el.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      held=true;el.setPointerCapture(e.pointerId);send(e,'down');
    };
    el.onpointermove=e=>{if(held||hover)send(e,held?'drag':'hover');};
    el.onpointerup=e=>{if(held)send(e,'up');held=false;};
    el.onpointercancel=()=>{held=false;leave();};
    el.onpointerleave=()=>{if(!held)leave();};
  }
  // Exact critically damped response, stable after a slow frame or tab change.
  function spring(start,rate=16) {
    let x=start,v=0;
    return (goal,dt)=>{
      if(motion.matches){x=goal;v=0;return x;}
      const d=x-goal, f=Math.exp(-dt*rate), j=(v+rate*d)*dt;
      x=goal+(d+j)*f;v=(v-rate*j)*f;
      return x;
    };
  }

  // The images are still captures. Geometry and ticks illustrate aggregate counts.
  const layers=[...document.querySelectorAll('.evidence-stage img')];
  const overlay=$('#projection'), traceEl=$('#trace');
  const counts=[1,31,40];
  let instance=0,request=0,hover=-1,selected=-1,pulse=0,aim=null;
  const cameraX=spring(0,12), cameraY=spring(0,12);
  function overlayFrame(t,dt,index,progress) {
    const w=overlay.clientWidth,h=overlay.clientHeight;
    if(!w||!h)return;
    const W=Math.round(w*devicePixelRatio),H=Math.round(h*devicePixelRatio);
    if(overlay.width!==W||overlay.height!==H){overlay.width=W;overlay.height=H;}
    const c=overlay.getContext('2d');
    c.setTransform(W/w,0,0,H/h,0,0);c.clearRect(0,0,w,h);
    c.save(); c.lineJoin='round';c.lineCap='round';
    const line=(pts,col,width=1,dash=[])=>{
      c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
      c.setLineDash(dash);c.lineWidth=width;c.strokeStyle=col;c.stroke();c.setLineDash([]);
    };
    const still=motion.matches;
    const time=still?0:t, beat=.5+.5*Math.sin(time*3.4);
    c.globalAlpha=still?1:ease(t/.28);
    if(instance===0) {
      const box=[w*.645,h*.115,w*.319,h*.765];
      const sweep=still?1:ease(Math.min(1,time%4/1.42));
      c.shadowBlur=10;c.shadowColor='#eaad40';
      c.beginPath();c.roundRect(...box,11);c.strokeStyle=gradient(c.createLinearGradient(0,box[1],0,h*.88),'#ecb653','#4bb694');
      c.lineWidth=1.1+beat;c.stroke();
      c.shadowBlur=0;
      const arc=u=>[w*(.23+.56*u),h*(.63-.36*u-.225*Math.sin(Math.PI*u))];
      line(samples(arc),'#b282385c',1,[3,5]);
      line(samples(arc,sweep),gradient(c.createLinearGradient(.23*w,0,.79*w,0),'#54eccf66','#e7a22b'),2);
      glow(c,...arc(sweep),15+beat*6,'#ffcd55');
      ring(c,...arc(sweep),4,'#fffbe7',2);
      brackets({line},w*.797,h*.27,w*.25,h*.115,'#bd8b30');
    } else if(instance===1) {
      const idx=index<0?progress*30:index;
      const x=w*(.17+.028*Math.sin(idx*1.38)),y=h*(.54+.032*Math.cos(idx*.84));
      const q=still ? .4:((time-pulse+10)%1.25)/1.25;
      glow(c,x,y,38+beat*9,honey,.56);ring(c,x,y,10,honey,1.6);
      ring(c,x,y,4,'#fffce3',2);
      c.globalAlpha*=1-q;
      ring(c,x,y,14+q*45,honey,1.6);
    } else {
      // Project a fixed cuboid through a translating pinhole camera at 2.56 m.
      const frame=index<0?progress:index/39;
      const dx=cameraX(aim?aim.x:index>=0?frame*2-1:Math.sin(time*.76),dt);
      const dy=cameraY(aim?aim.y:.48*Math.cos(time*.91),dt);
      const project=(X,Y,Z)=>[w*(.35+.78*(X-.26*dx)/(2.56+Z)),h*(.51+1.22*(Y-.15*dy)/(2.56+Z))];
      const [x,y]=project(0,0,0), col=index===39?honey:mint;
      const corners=depth=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>project(.265*a,.19*b,depth));
      const front=corners(-.25), back=corners(.25);
      const ray=[w*(.33+dx*.16),h*.84];
      c.shadowColor='#091f21';c.shadowBlur=3;
      line([ray,[x,y]],col,1.3,[4,4]);ring(c,...ray,4,col);
      polygon(c,front,col+'22');
      line([...back,back[0]],col+'a6',1);
      front.forEach((p,i)=>line([back[i],p],col+'ad'));
      line([...front,front[0]],col+'91');
      brackets({line},(front[0][0]+front[2][0])/2,(front[0][1]+front[2][1])/2,
        front[1][0]-front[0][0],front[2][1]-front[1][1],col,Math.max(7,w*.02));
      glow(c,x,y,13+beat*6,col);ring(c,x,y,5,'#fff',1.5);
      const top=front[0][1]-29;
      c.fillStyle='#10241fea';c.beginPath();c.roundRect(x-33,top,66,22,7);c.fill();
      c.fillStyle=col;c.textAlign='center';c.font='bold 12px monospace';c.fillText('2.56 m',x,top+15);
    }
    c.restore();
  }
  const trace=animate(traceEl,(g,t,dt)=>{
    const {w,c,label}=g,n=counts[instance],valid=Math.min(n,39);
    const index=hover>=0?hover:selected;
    const progress=motion.matches?1:1-(1-clamp(t/1.4))**3;
    const done=Math.min(valid,Math.floor(progress*n));
    const step=(w-28)/n;
    label(['301','302','303'][instance]+'   /   '+[tr('存入偏好','Preference saved'),tr('调用次数','Recalls'),tr('核验示意','Frame checks · illustrated')][instance],14,21);
    label(done+' / '+n,w-14,21,'right');
    const shine=motion.matches ? .65:t<1.4?progress:((t-1.4)/4)%1;
    const shimmer=gradient(c.createLinearGradient(0,33,0,53),'#55b493','#24745f');
    for(let i=0;i<n;i++){
      const p=clamp(n*progress-i),x=14+step*i;
      const focus=i===index, hh=focus?23:14+2*p;
      const tick=width=>{c.beginPath();c.roundRect(x,43-hh/2,width,hh,Math.min(step*.24,5));c.fill();};
      c.fillStyle='#9c9b892c';tick(step-2);
      if(p>0){
        c.fillStyle=i===valid?'#dba844':shimmer;tick((step-2)*p);
      }
      if(focus){
        glow(c,x+step/2,43,18,honey,.62);c.strokeStyle='#b57a18';c.lineWidth=1.4;c.stroke();
        if(instance===1)label(String(i+1),Math.max(22,Math.min(w-22,x+step/2)),64,'center');
      }
    }
    const tx=14+shine*(w-28);
    c.save();c.beginPath();c.roundRect(14,35,w-30,16,5);c.clip();
    glow(c,tx,43,n===1?72:27,honey,t<1.4 ? .98:.42);c.restore();
    if(instance===0)ring(c,w-24,43,4,'#fff7d6',1.5);
    overlayFrame(t,dt,index,progress);
  },traceEl.parentElement);
  function inspect(i,lock=false) {
    if(hover!==i||lock)pulse=trace.time;
    hover=i;
    if(lock)selected=i;
    traceEl.setAttribute('aria-valuenow',1+Math.max(0,i<0?selected:i));
    trace.wake();
  }
  function resetTrace() {
    selected=-1;trace.time=0;pulse=0;aim=null;
    traceEl.setAttribute('aria-valuemax',counts[instance]);
    inspect(-1);
  }
  resetTrace();
  drag(traceEl,(x,y,phase)=>{
    const n=counts[instance],w=traceEl.clientWidth;
    inspect(Math.min(n-1,Math.floor(clamp((w*x-14)/(w-28))*n)),phase!=='hover');
  },true,()=>inspect(-1));
  traceEl.onkeydown=e=>{
    const count=counts[instance],i=Math.max(0,selected);
    const k={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:count-1,Escape:-1}[e.key];
    if(k!==undefined){e.preventDefault();inspect(Math.min(count-1,Math.max(-1,k)),true);}
  };
  drag(overlay,(x,y)=>{aim={x:x*2-1,y:y*2-1};trace.wake();},true,()=>{aim=null;trace.wake();});
  choices('#instances',async i=>{
    const ticket=++request;
    try{await layers[i].decode();}catch{return;}
    if(ticket!==request)return;
    layers[instance].removeAttribute('id');
    layers[i].id='evidence';
    layers.forEach((el,j)=>{
      el.classList.toggle('show',j===i);
      el.alt=j===i?'BEHAVIOR-1K':'';
    });
    instance=i;resetTrace();
  });
};
