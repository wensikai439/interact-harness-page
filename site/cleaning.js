'use strict';
window.cleaning = function ({ $, tr, onLanguage }) {
  const canvas=$('#room-canvas'), pause=$('#btn-motion'), choices=$('#choices');
  const headline=$('.headline'), dock=$('.dock');
  const pins=$('#room-pins');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let room;
  try {
    room=createLivingRoom3D(canvas,{select,headline,dock,pins,reduced,idle:()=>!steps.length});
  } catch(error) {
    console.error(error);
    $('.camera').hidden=true;
    canvas.hidden=true;
    $('#scene').classList.add('recording');
    const link=document.createElement('a');
    link.href='#case';choices.append(link);
    const fallback=()=>{
      $('.headline p').textContent=tr('观察操作者如何在抓取过程中改变目标。','Watch an operator redirect a grasp during a simulation.');
      link.textContent=tr('三维场景不可用，查看仿真录像 ↓','3D unavailable. View simulation recordings ↓');};
    fallback();onLanguage(fallback);
    return;
  }
  const V=THREE.Vector3, half=Math.PI/2;
  // Base poses chosen so that the near edge of the book rests between both jaws.
  const stations={
    table:{x:-.14,z:-.12,yaw:-half,y:.405,lift:.403},
    sofa:{x:-.89,z:.48,yaw:-Math.PI,y:.425,lift:.421},
    shelf:{x:.7,z:-1.072,yaw:half,y:.918,lift:.784},
    drawer:{x:.87,z:-.979,yaw:half,y:.389,lift:.435}
  };
  const position=(base,x,y,z=0)=>new V(base.x+x*Math.cos(base.yaw)+z*Math.sin(base.yaw),y,
    base.z-x*Math.sin(base.yaw)+z*Math.cos(base.yaw));
  const bookAt=key=>position(stations[key],.54,stations[key].y);
  const labels={
    shelf:['书架','Shelf'],sofa:['沙发','Sofa'],table:['茶几','Table'],
    visit:['看第 2 次独立执行','Watch Visit 2'],again:['再看一次','Replay'],
    open:['打开抽屉','Open drawer'],close:['关上抽屉','Close drawer']
  };
  let s,steps,phase,location,goal,preference,held,visit,paused,active=true,previous=0;
  let pendingDrawer=false;
  for(const pin of pins.children)pin.onclick=()=>select(pin.dataset.target);
  document.addEventListener('keydown',e=>{
    if(pins.hidden||e.repeat||e.altKey||e.ctrlKey||e.metaKey||!active)return;
    if(e.key==='1'||e.key==='2')pins.children[Number(e.key)-1].click();
  });
  function ui() {
    s.asking=phase==='ask';
    let message,actions;
    const drawer=s.open>.5?'close':'open';
    if(phase==='drawer') {
      message=s.closing?tr('我来关上抽屉。','I’ll close the drawer.'):
        s.found?tr('小方块还在这个抽屉里。','The cube is in this drawer.'):tr('我来拉开抽屉。','I’ll pull the drawer open.');
      actions=[];
    } else if(phase==='moving') {
      const dest=tr(...labels[goal]);
      message=visit===2?tr('上次你选了'+dest+'。','Last time you chose the '+dest.toLowerCase()+'.'):
        tr('我会把书放到'+dest+'上。','I’ll put the book on the '+dest.toLowerCase()+'.');
      actions=['shelf','sofa','table'].filter(k=>k!==goal);
    } else if(phase==='ask') {
      message=tr('这本书放在哪儿？','Where should I put this book?');
      actions=['shelf','sofa'];
    } else {
      message=s.found&&!goal?tr('我记住小方块在哪儿了。','I’ll remember where the cube is.'):
        visit===2?tr('我把书放回了你上次选的位置。','I put it back where you asked.'):
        preference?tr('我记住书放在哪儿了。','I’ll remember where the book goes.'):tr('这本书放在哪儿？','Where should I put this book?');
      actions=[...(preference?[visit===2?'again':'visit']:[]),...['shelf','sofa'].filter(k=>k!==location),drawer];
    }
    $('#prompt').textContent=message;
    choices.replaceChildren(...actions.map(key=>{
      const b=document.createElement('button');
      b.textContent=tr(...labels[key]);
      b.onclick=()=>select(key);
      return b;
    }));
    pause.title=tr(...(paused?['播放','Play']:['暂停','Pause']));
    pause.setAttribute('aria-label',pause.title);
    $('use',pause).setAttribute('href',paused?'#play':'#pause');
  }
  function reset(memory=null) {
    s={inspect:0,recall:!!memory,found:!!memory&&s.found,x:.31,z:.045,yaw:-1.47,lift:.701,clock:0,look:.33,pitch:.05,smile:0,tilt:-.42,
      left:new V(.273,-.024,-.239),right:new V(.273,-.024,.239),gap:.054,rightGap:.054,
      glance:0,book:bookAt('table'),bookYaw:-half,reach:0,open:0};
    location='table';preference=memory;held=false;pendingDrawer=false;
    visit=memory?2:1;goal=memory||'';phase=memory?'moving':'ask';steps=[];paused=reduced.matches&&!memory;
    room.reset();ui();room.resize(s);
  }
  function tween(duration,target,done) {
    steps.push({duration,target,done,elapsed:0});
  }
  function tick(dt) {
    const action=steps[0];
    if(!action)return;
    if(!action.from) {
      action.from={};
      for(const key in action.target) {
        const a=s[key];
        action.from[key]=a.isVector3?a.clone():a;
        if(key==='yaw') {
          const d=action.target[key]-a;
          action.target[key]=a+Math.atan2(Math.sin(d),Math.cos(d));
        }
      }
    }
    action.elapsed+=dt;
    const u=Math.min(1,action.elapsed/action.duration),p=u*u*u*(10-15*u+6*u*u);
    for(const [key,b] of Object.entries(action.target)) {
      const a=action.from[key];
      if(b.isVector3){
        s[key].lerpVectors(a,b,p);
        // Keep the jaw clear of the work surface on approach and withdrawal.
        if(!('open' in action.target))s[key].y+=.15*Math.abs(a.x-b.x)*Math.sin(Math.PI*p);
      }
      else s[key]=a+(b-a)*p;
    }
    if(u===1){steps.shift();action.done?.();}
  }
  const rest=()=>({left:new V(.273,-.024,-.239),right:new V(.273,-.024,.239),gap:.054,rightGap:.054,tilt:-.42});
  const grasp=(x,y)=>({left:new V(x,y,-.057),right:new V(x,y,.057),tilt:0});
  const carry=()=>({...grasp(.31,.112),gap:.044,rightGap:.044});
  function travel(where,loaded) {
    const {x,z,yaw,lift}=stations[where];
    const pose=loaded?carry():rest();
    // Retract before any turn near the cabinet. Pass behind the table.
    tween(.75,{...pose,lift:.64,z:-.405,reach:0,look:where==='sofa'?-.46:.46,pitch:-.05});
    const inspect=where==='drawer' ? 1 : where==='shelf' ? .5 : 0;
    tween(1.02,{inspect,x,z:Math.min(z,-.405),yaw,look:0,pitch:-.14});
    tween(.84,{z,lift,pitch:where==='shelf'?-.11:-.38,reach:1});
  }
  function transfer(where,pickup) {
    travel(where,!pickup);
    const y=stations[where].y+.022-stations[where].lift;
    const open={gap:.091,rightGap:.091};
    if(pickup) {
      tween(.42,{...grasp(.33,y+.036),...open});
      tween(.46,grasp(.446,y));
      tween(.28,{gap:.044,rightGap:.044},()=>{held=true;location=null;});
      tween(.36,grasp(.446,y+.091));
      tween(.54,{...carry(),reach:0,pitch:-.12},deliver);
    } else {
      tween(.53,grasp(.446,y+.091));
      tween(.38,grasp(.446,y),()=>{
        held=false;location=where;s.book.copy(bookAt(where));s.bookYaw=stations[where].yaw;
      });
      tween(.25,open);
      tween(.47,grasp(.324,y+.025));
      tween(.52,{...rest(),reach:0},finish);
    }
  }
  function deliver(){
    if(s.recall)room.steer(bookAt(goal).toArray(),'recall');
    transfer(goal,false);
  }
  function finish() {
    if(pendingDrawer){pendingDrawer=false;drawerAction();return;}
    if(location!==goal&&goal){phase='moving';transfer(location,true);ui();return;}
    tween(.92,{inspect:0,z:-.33,lift:.673,pitch:.01});
    tween(.92,{x:.23,yaw:-1.35,look:.23},()=>{
      if(goal&&goal!==location){phase='moving';transfer(location,true);}
      else if(pendingDrawer){pendingDrawer=false;drawerAction();}
      else {
        phase=goal||preference||s.found?'done':'ask';
        if(s.recall&&goal)room.celebrate(s);
        if(reduced.matches)paused=true;
      }
      ui();
    });
  }
  function drawerAction() {
    phase='drawer';s.closing=s.open>.5;goal='';ui();
    room.steer([1.07,.389,-1.509+.24*s.open],'drawer');
    travel('drawer',false);
    const handle=amt=>new V(.53-.24*amt,.389-stations.drawer.lift,.20);
    const end=s.closing?0:1;
    tween(.34,{pitch:-.45,look:-.17});
    tween(.67,{right:handle(s.open),rightGap:.084,tilt:0});
    tween(.27,{rightGap:.028});
    tween(1.24,{open:end,right:handle(end)},()=>{
      if(end){
        s.found=true;s.smile=1;
        room.captureCube();ui();
      }
    });
    if(end)tween(.62,{});
    tween(.27,{rightGap:.084});
    tween(.66,{...rest(),reach:0},finish);
  }
  function select(key) {
    paused=false;
    if(key==='visit'||key==='again') {
      reset(preference);
      room.steer(bookAt(goal).toArray(),'recall');
      if(location===goal)tween(.8,{},finish);
      else transfer(location,true);
      ui();return;
    }
    if(['drawer','open','close'].includes(key)){
      if(phase==='moving')pendingDrawer=true;
      else if(phase!=='drawer'){steps=[];drawerAction();}
    } else {
      const redirect=phase==='moving'&&goal!==key;
      goal=key;pendingDrawer=false;
      s.recall=false;
      room.steer(bookAt(key).toArray(),redirect?'redirect':'teach');
      preference=key;visit=1;s.smile=1;
      s.glance=key==='shelf' ? .54 : -.54;
      if(phase==='drawer'){ui();return;}
      if(held&&redirect){
        // Cancel the pending release, even during the last centimetres of placement.
        // Lift in place before turning so the book clears the support surface.
        steps=[];
        if(s.reach>.05)tween(.28,grasp(s.left.x,Math.max(.112,s.left.y)));
        deliver();
      }else if(phase!=='moving') {
        steps=[];
        if(location===key){phase='done';paused=reduced.matches;ui();return;}
        transfer(location,true);
      }
      phase='moving';
    }
    ui();
  }
  const views=[...document.querySelectorAll('#views button')];
  views.forEach((b,i)=>b.onclick=()=>{
    views.forEach(x=>x.setAttribute('aria-pressed',x===b));
    room.view(i===1);
  });
  $('#btn-reset').onclick=()=>{views[0].click();reset();};
  pause.onclick=()=>{paused=!paused;ui();};
  const sizing=new ResizeObserver(()=>room.resize(s));
  for(const el of [canvas,headline,dock])sizing.observe(el);
  function reactivate() {
    previous=0;
    if(active&&!document.hidden)room.resize(s);
  }
  new IntersectionObserver(([entry])=>{
    active=entry.isIntersecting;
    if(active)reactivate();
  },{rootMargin:'80px 0px'}).observe(canvas);
  document.addEventListener('visibilitychange',reactivate);
  window.addEventListener('pageshow',reactivate);
  reduced.addEventListener('change',()=>{
    paused=reduced.matches;ui();room.resize(s);
  });
  document.addEventListener('themechange',room.syncTheme);
  onLanguage(ui);
  function loop(now) {
    requestAnimationFrame(loop);
    const dt=previous&&!paused?Math.min(.08,(now-previous)/1000):0;
    previous=now;
    if(!active||document.hidden)return;
    if(dt>0){
      s.clock+=dt;
      s.smile=Math.max(0,s.smile-dt*.36);
      if(steps.length)tick(dt);
      else {
        s.lift+=(.69+.008*Math.sin(s.clock*1.68)-s.lift)*dt*5;
        s.pitch=.028+.045*Math.sin(s.clock*1.27);
        s.look=-1.12-s.yaw+.065*Math.sin(s.clock*.98);
      }
      if(held){
        s.book.copy(position(s,s.left.x+.094,s.lift+s.left.y-.022));
        s.bookYaw=s.yaw;
      }
    }
    room.render(s,dt);
  }
  reset();requestAnimationFrame(loop);
};
