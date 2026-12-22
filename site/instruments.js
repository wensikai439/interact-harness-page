'use strict';
window.createInstruments = function ({$,tr,onLanguage,animate,choices,motion,clamp,ease,samples}) {
  const mint='#67efd0', honey='#ffd476', coral='#ff9377', ice='#8fc9ff', paper='#e0eee7';
  const tau=Math.PI*2;
  const mix=(a,b,t)=>a+(b-a)*t;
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
  function wash(c,points,baseline,col) {
    const [x]=points[0], last=points.at(-1)[0];
    const top=Math.min(...points.map(p=>p[1]));
    polygon(c,[...points,[last,baseline],[x,baseline]],
      gradient(c.createLinearGradient(0,top,0,baseline),col+'58',col+'05'));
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
  },false,traceEl.parentElement);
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

  // The three instruments share the same optical scale and calibrated margins.
  function panel(g) {
    const {c,line,bar}=g;
    c.lineJoin='round';c.lineCap='round';
    bar(0,0,360,240,gradient(c.createLinearGradient(10,0,290,260),'#203f39','#102926','#0d1d1e'));
    glow(c,290,0,243,'#5db398',.12);
    for(let x=12;x<360;x+=12) {
      line([[x,34],[x,205]],'#d2ffe70c');
      for(let y=36;y<206;y+=24)bar(x,y,1.2,1.2,'#c9ffe52c');
    }
    for(let y=36;y<206;y+=12)line([[12,y],[348,y]],'#eaffec0b');
    for(let i=0;i<57;i++){
      const x=12+6*i;
      bar(x,207,1,i%4?2:5,'#e0fff350');
    }
  }
  function prism(g,x,y,r,col=honey){
    const {c,line}=g;
    const a=[x,y-r],b=[x+r*.76,y],d=[x,y+r],e=[x-r*.76,y],o=[x-r*.17,y+r*.16];
    glow(c,x,y,3*r,col,.62);
    polygon(c,[a,b,o],col);polygon(c,[a,e,o],'#fff8d4');
    polygon(c,[d,b,o],col+'87');polygon(c,[d,e,o],col+'bc');
    line([a,b,d,e,a],'#fffbe3cb',.9);
  }
  function ribbon(g,pts,col){
    g.line(pts,col+'10',11);g.line(pts,col+'25',5);
    g.line(pts,col,2);g.line(pts,'#ffffffa8',.65);
  }
  function sparks(g,x,y,q,col,spread=40) {
    if(q<=0||q>=1||motion.matches)return;
    g.c.save();g.c.globalAlpha*=1-q;
    for(let j=0;j<16;j++){
      const a=j*2.4,r=spread*(.26+(j%5)*.17)*Math.sqrt(q);
      g.dot(x+Math.cos(a)*r,y+Math.sin(a)*r*.75+10*q*q,.65+j%3*.3,col);
    }
    g.c.restore();
  }
  function instrument(id,notes,draw,reset) {
    const el=$('#'+id+' canvas');
    let mode=0;
    const f=animate(el,(g,t,dt)=>{
      panel(g);draw(g,motion.matches?0:t,dt,mode);
    },true);
    const describe=()=>$('#'+id+' p').textContent=tr(...notes[mode]);
    describe();onLanguage(describe);
    choices('#'+id+'-choices',i=>{mode=i;f.time=0;reset?.(i);f.wake();describe();});
    return {el,f};
  }

  const target={x:297,y:167}, origin=[32,142], A=[297,62];
  const bx=spring(target.x,24),by=spring(target.y,24),toolX=spring(origin[0]),toolY=spring(origin[1]);
  let pressing=false,cut=.98;
  const steering=instrument('steering',[
    ['点击或拖动，把目标从 A 改到 B。下一局仍去 A。','Click or drag to redirect the arm to B. The next episode returns to A.'],
    ['这次改向会写入偏好。下一局的第一条轨迹就指向 B。','The correction becomes a preference. The next episode starts with a path to B.']
  ],(g,t,dt,mode)=>{
    const {c,line,dot,label}=g, B=[bx(target.x,dt),by(target.y,dt)];
    const phase=t%7.6,next=phase>=3.8,u=phase%3.8;
    const redirected=motion.matches||(!next&&u>=cut)||(next&&mode);
    const age=u-cut;
    const original=p=>[mix(origin[0],A[0],p),mix(origin[1],A[1],ease(p))];
    const split=next?0:ease(cut/2.65);
    const joint=original(split);
    const path=p=>{
      if(!redirected||p<=split)return original(p);
      const v=clamp((p-split)/(1-split));
      return [mix(joint[0],B[0],v),mix(joint[1],B[1],ease(v))-Math.sin(Math.PI*v)*18];
    };
    const pos=motion.matches?1:ease(u/2.65);
    const [tx,ty]=path(pos);
    const x=toolX(tx,dt),y=toolY(ty,dt);
    label(next?tr('下一局','Next episode'):tr('当前局','Current episode'),16,23,'left',paper,12);
    for(let i=0;i<8;i++)line([[24+i*44,196],[96+i*24,44]],'#b2f6dc13');
    for(let i=0;i<8;i++){
      const yy=44+152*(i/7)**1.5;
      line([[24,yy],[336,yy]],'#c9ffe916');
    }
    line(samples(original),'#b3cee784',1.3,[3,5]);
    if(redirected)line(samples(path),mint+'99',1.2,[2,5]);
    for(const [point,name,locked] of [[A,'A',false],[B,'B',mode&&redirected]]){
      const [px,py]=point, col=locked?honey:name==='B'?mint:ice;
      glow(c,px,py,locked?40:26,col,.26);
      ring(c,px,py,19,col+'55');ring(c,px,py,15,col+'99');
      dot(px,py,12,'#102423');ring(c,px,py,12,col,1.4);
      label(name,px,py+4,'center',col,12);
      if(locked)for(let i=0;i<4;i++){
        const a=i*tau/4+t*.65;
        ring(c,px,py,22,col,2,a,a+.72);
      }
    }
    if(!next&&redirected&&age<1.3&&!motion.matches){
      const [jx,jy]=joint;
      const fade=1-ease((age-.45)/.85);
      c.save();c.globalAlpha=fade;
      const beam=gradient(c.createLinearGradient(0,jy-48,0,jy+48),coral+'00',coral,coral+'00');
      line([[jx,jy-48],[jx,jy+48]],beam,4);
      ring(c,jx,jy,5+50*ease(age/.74),coral+'aa',1.5);
      glow(c,jx,jy,21,coral);label(tr('撤销','Cancel'),jx,jy-38,'center',coral);
      for(let i=0;i<6;i++)sparks(g,...original(split+(1-split)*i/6),age*1.5-i*.1,coral,24);
      c.restore();
    }
    ribbon(g,samples(path,pos),mint);
    for(let i=0;i<10;i++) {
      const p=path(pos*(.72+i*.028));dot(...p,1+i*.22,'#c2ffea70');
    }
    glow(c,x,y,25,mint,.8);ring(c,x,y,9,'#fff',1.3);
    for(let i=0;i<3;i++)ring(c,x,y,12,mint,2,t*1.7+i*tau/3,t*1.7+i*tau/3+1.3);
    if(Math.hypot(tx-x,ty-y)>2||pos<.97)dot(x,y,3.5,'#fff');
    label(next&&mode?tr('偏好已保留','Rule retained'):'t →',16,230,'left',mode?honey:paper);
    if(pressing)steering.f.time=Math.min(3.1,t);
  },()=>{cut=.8;steering.f.time=cut;});
  function steer(x,y,phase) {
    target.x=Math.max(26,Math.min(334,360*x));
    target.y=Math.max(49,Math.min(183,240*y));
    if(phase==='down'){
      cut=Math.max(.55,Math.min(1.48,steering.f.time%3.8));
      steering.f.time=cut;
    }
    pressing=phase!=='up';steering.f.wake();
  }
  drag(steering.el,steer,false,()=>{pressing=false;});
  steering.el.onkeydown=e=>{
    if(['Enter',' '].includes(e.key)){e.preventDefault();steer(.88,.9,'down');pressing=false;}
  };

  let disturbance=null,held=false,raised=false;
  const probing=instrument('probing',[
    ['腕部画面持续变化，目标明确。按住任一曲线，模拟抓取受阻或偏好不明。','The target is clear. Press either trace to simulate a stalled grasp or an ambiguous request.'],
    ['连续抓取后画面几乎不变，系统用两次提问机会中的一次，请操作者指明目标。','Repeated grasps leave the view unchanged. The controller uses one of two questions to ask for a point.'],
    ['“把水果留给我”没有指定碗。系统先询问用哪个碗。中文测试中，9 次提问均有必要。','“Save the fruit for me” leaves the bowl unspecified. The robot asks which one. All nine questions in the Chinese test were warranted.']
  ],(g,t,dt,mode)=>{
    const {c,line,label,dot}=g;
    const age=disturbance?t-disturbance.time:Infinity;
    const inject=disturbance&&(held||age<1.65);
    const p=motion.matches ? .98:(t/5.6)%1;
    const head=16+328*p;
    const beam=gradient(c.createLinearGradient(head-78,0,head,0),mint+'00',mint+'20');
    c.save();c.beginPath();c.rect(16,30,328,171);c.clip();
    g.bar(head-78,30,78,171,beam);c.restore();
    let cross=null;
    for(let j=0;j<2;j++){
      const base=99+j*96,col=j?ice:mint;
      const threshold=j ? .70:.15;
      const y=base-threshold*61;
      label(j?tr('目标不确定性','Ambiguity'):tr('腕部图像变化','Wrist Δ'),16,23+j*96,'left',paper,12);
      const channel=u=>{
        let v=j ? .26+.062*Math.sin(22*u-t*1.7):.65+.11*Math.sin(40*u-t*3)+.07*Math.cos(86*u+t);
        if(mode===j+1)v=mix(v,j ? .91:.055,ease((u-.28)/.32));
        if(inject&&disturbance.channel===j){
          const k=held?1:1-ease((age-.8)/.85);
          v=mix(v,j ? .97:.02,k*Math.exp(-Math.pow((u-disturbance.x)/.073,2)));
        }
        return [16+328*u,base-v*61];
      };
      line([[16,base],[344,base]],'#d8fbea33');
      line([[16,y],[344,y]],honey+'14',4);
      line([[16,y],[344,y]],honey+'9c',1,[4,4]);
      const pts=samples(channel,1,164);
      wash(c,pts,base,col);line(pts,col+'80',1.3);
      const trace=pts.slice(0,Math.floor(p*164)+1);
      ribbon(g,trace,col);
      glow(c,...channel(p),17,col,.86);dot(...channel(p),3,'#ecfff7');
      const hit=pts.find(([x,v])=>(x<=head||inject)&&(j?v<y:v>y));
      if(hit&&(!cross||inject&&j===disturbance.channel))cross={x:hit[0],y,j};
    }
    if(!!cross!==raised){
      raised=!!cross;$('#probing').classList.toggle('asking',raised);
    }
    if(cross){
      const {x,y,j}=cross,col=j?honey:coral;
      line([[x,31],[x,199]],gradient(c.createLinearGradient(0,31,0,199),col+'00',col,col+'22'),2);
      glow(c,x,y,27,col,.94);dot(x,y,3.5,'white');
      for(const q of [t%1,(t+.5)%1]){
        c.globalAlpha=1-q;ring(c,x,y,6+q*19,col,1.6);
      }
      c.globalAlpha=1;
    }
    label(tr('虚线为阈值','Dashed = threshold'),16,229,'left','#bbcac4',10);
    label(!cross?tr('未提问','No prompt'):cross.j?tr('询问偏好 · 9/9','Ask · 9/9 precision'):tr('提问 1/2','Ask (1/2)'),344,229,'right',cross?honey:mint);
  },mode=>{disturbance=null;held=false;if(mode)probing.f.time=2.95;});
  function inject(x,y,phase) {
    held=phase!=='up';
    disturbance={channel:y>.45?1:0,x:clamp((360*x-16)/328),time:probing.f.time};probing.f.wake();
    if(!held&&motion.matches){
      const active=disturbance;
      setTimeout(()=>{if(disturbance===active){disturbance=null;probing.f.wake();}},1400);
    }
  }
  drag(probing.el,inject,false,()=>{held=false;});
  probing.el.onkeydown=e=>{
    if(['Enter',' '].includes(e.key)){e.preventDefault();inject(.6,e.key===' '?1:0,'up');}
  };

  const panX=spring(.5,10),panY=spring(.5,10),lifts=Array.from({length:15},()=>spring(0,22));
  let cursor=null;
  const transferring=instrument('transferring',[
    ['移动视角，观察锚点在成像平面上的投影。底盘绕行 95 cm 后，40 帧中有 39 帧通过核验。','Move the camera to see how the anchor projects onto the sensor. It passed 39 of 40 checks over a 95 cm detour.'],
    ['临时指令随本局结束而失效。实例 301 写入的左手偏好在 302 中被读取 31 次。','A one-time instruction expires. The left-hand preference from 301 was read 31 times in 302.'],
    ['错误动作分支被撤销，之前 75 轮的有效对话和观测仍可用。','Rollback removes the stalled branch. The previous 75 turns of observations and dialogue remain available.']
  ],(g,t,dt,m)=>{
    const {c,line,bar,dot,label}=g;
    const x=panX(cursor?.x??(.5+.44*Math.sin(t*.94)),dt);
    const y=panY(cursor?.y??(.5+.4*Math.cos(t*.76)),dt);
    if(m===0){
      label(tr('锚点 · 39/40 帧','Anchor · 39/40 frames'),16,23,'left',paper,12);
      const fog=gradient(c.createLinearGradient(0,43,0,198),mint+'00',mint+'30');
      for(let i=-12;i<=12;i++)line([[180+i*8,44],[180+i*31,200]],fog);
      for(let i=1;i<=11;i++){
        const py=45+155*(i/11)**2;
        line([[12,py],[348,py]],fog);
      }
      // Intersect the camera-to-anchor ray with a sensor plane, then render
      // the frustum and the intersection from the same oblique viewpoint.
      const view=(X,Y,Z)=>[180+X/(1+.004*Z),44+(148-Y-.26*Z)/(1+.004*Z)];
      const cx=(x-.5)*178,cy=20+(y-.5)*24;
      const cam=view(cx,cy,0), anchor=view(0,34,250), sensor=78;
      const hit=view(mix(cx,0,sensor/250),mix(cy,34,sensor/250),sensor);
      const plane=z=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>
        view(cx+i*z*.86,cy+j*z*.32,z));
      const far=plane(265), near=plane(sensor);
      const cone=gradient(c.createLinearGradient(...cam,...anchor),mint+'74',mint+'24',mint+'00');
      far.forEach((p,i)=>{
        polygon(c,[cam,p,far[(i+1)%4]],cone);
        line([cam,p],cone,1.4);
      });
      line([...far,far[0]],mint+'35',1,[3,4]);
      polygon(c,near,mint+'2b');
      line([...near,near[0]],mint+'b0',1.3);
      ribbon(g,near.slice(0,2),mint);
      line([cam,anchor],honey+'ba',1.3,[4,4]);
      brackets(g,...anchor,38+Math.sin(t*2)*3,37,mint,8);
      prism(g,...anchor,13);
      glow(c,...hit,15,honey);ring(c,...hit,7,paper);
      line([[hit[0]-11,hit[1]],[hit[0]+11,hit[1]]],paper);
      line([[hit[0],hit[1]-11],[hit[0],hit[1]+11]],paper);
      ring(c,...cam,9,mint);dot(...cam,4,paper);
      label(tr('锚点距离 · 2.56 m','Anchor depth · 2.56 m'),16,230,'left',paper);
    }else if(m===1){
      const portal=146+68*x;
      label('301',18,24,'left',paper,12);label('302',342,24,'right',paper,12);
      bar(portal-22,14,44,186,gradient(c.createLinearGradient(portal-22,0,portal+22,0),ice+'00','#e5fff932',ice+'00'));
      line([[portal,13],[portal,199]],'#e2fffcc9',1.25);
      for(let j=0;j<2;j++){
        const py=j?164:86,col=j?honey:ice;
        label(j?tr('长期','Persistent'):tr('临时','Once'),18,py-24,'left',col);
        const path=u=>[18+324*u,py+(y-.5)*21*Math.sin(u*Math.PI)];
        const limit=j?1:(portal-18)/324;
        line(samples(path,limit),col+'52',1.5);
        for(let i=0;i<11;i++){
          const p=((i+t*2.15)%11)/11*limit;
          line(samples(a=>path(Math.max(0,p-.065*(1-a))),1,6),col+'42',4);
          glow(c,...path(p),10,col,.66);dot(...path(p),1.8,paper);
        }
        glow(c,portal,py+(y-.5)*21,24,col,.55);
        if(!j)for(let i=0;i<28;i++){
          const q=(i*.63+t*.78)%1;
          c.globalAlpha=1-q;
          dot(portal+q*28,py+(y-.5)*21+Math.sin(i*8)*q*32,1.8*(1-q),col);
        }
        c.globalAlpha=1;
      }
      const q=(t*1.55)%1;
      sparks(g,298,163,q,honey,39);
      label(tr('调用 31 次','31× recall'),342,230,'right',honey);
    }else{
      label(tr('保留 75 轮','75 turns kept'),16,23,'left',paper,12);
      const phase=cursor?x:motion.matches ? .92:(t%5.6)/5.6;
      const rewind=ease((phase-.34)/.29),plan=ease((phase-.57)/.33);
      const branch=(p,dir)=>[178+154*p,120+dir*56*ease(p)];
      line([[17,120],[178,120]],mint+'88',1.5);
      for(let i=0;i<15;i++){
        const px=18+10*i, amount=lifts[i](cursor?Math.exp(-(((x*360-px)/21)**2)):0,dt);
        const py=110-12*amount;
        glow(c,px+3,py+10,14,mint,.23+.55*amount);
        c.fillStyle=gradient(c.createLinearGradient(0,py,0,py+20),'#caffe9',mint,'#348470');
        c.beginPath();c.roundRect(px,py,6,20,2);c.fill();
      }
      line(samples(p=>branch(p,-1)),coral+'6e',1,[3,5]);
      const tip=branch(1-rewind,-1);
      if(rewind<1){
        ribbon(g,samples(p=>branch(p,-1),1-rewind),coral);
        glow(c,...tip,25,coral);sparks(g,...tip,rewind,coral,36);
      }
      if(plan>0){
        ribbon(g,samples(p=>branch(p,1),plan),mint);
        glow(c,...branch(plan,1),16,mint);dot(...branch(plan,1),3,paper);
      }
      prism(g,178,120,12);sparks(g,178,120,plan,honey,30);
      label(tr('终止','Pruned'),341,46,'right',coral);
      label(tr('重新规划','Replan'),341,198,'right',mint);
    }
  },()=>{cursor=null;});
  function aimAt(x,y) {
    cursor={x,y};transferring.el.setAttribute('aria-valuenow',Math.round(100*x));transferring.f.wake();
  }
  drag(transferring.el,aimAt,true,()=>{cursor=null;transferring.f.wake();});
  transferring.el.onkeydown=e=>{
    const x=cursor?.x ?? .5;
    const k={ArrowLeft:x-.08,ArrowRight:x+.08,Home:0,End:1}[e.key];
    if(k!==undefined){e.preventDefault();aimAt(clamp(k),.5);}
  };
  return {wash,glow,drag};
};
