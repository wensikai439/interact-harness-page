'use strict';
// Metres in an illustrative workspace. Waypoints are aligned to the footage,
// not a reconstruction of joint telemetry. +Y is up, +Z is toward the camera.
window.createTwin=function(canvas,answers=[]){
  const T=THREE,V=T.Vector3,up=new V(0,1,0),scene=new T.Scene();
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
  renderer.setClearColor(0xf2efe9);
  const camera=new T.OrthographicCamera(-1,1,1,-1,.01,20);
  const light=new T.DirectionalLight(0xfff9e8,2.3);
  light.position.set(-3,6,2);scene.add(light,new T.HemisphereLight(0xffffff,0xe5dec9,1.8));
  function group(parent,x=0,y=0,z=0){
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  }
  const dark=0x454743, ivory=0xe8e4d9, brass=0xd7a945;
  const edges=new T.LineBasicMaterial({color:0x383833,transparent:true,opacity:.78});
  const mesh=(p,geo,col,x,y,z,outline=true)=>{
    const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:col,roughness:.62,side:T.DoubleSide}));
    m.position.set(x,y,z);p.add(m);
    if(outline)m.add(new T.LineSegments(new T.EdgesGeometry(geo,34),edges));
    return m;
  };
  const box=(p,w,h,d,col,x,y,z)=>mesh(p,new T.BoxGeometry(w,h,d),col,x,y,z);
  const axis=(p,r,l,col,x,y,z)=>mesh(p,new T.CylinderGeometry(r,r,l,24),col,x,y,z);
  function path(p,points,color,dash=false){
    const line=new T.Line(new T.BufferGeometry().setFromPoints(points),dash?
      new T.LineDashedMaterial({color,dashSize:.04,gapSize:.028}):new T.LineBasicMaterial({color}));
    line.computeLineDistances();p.add(line);return line;
  }
  const grid=new T.GridHelper(3.4,30,0xbab4a6,0xd8d4c9);scene.add(grid);
  const work=group(scene),mobile=group(scene);
  box(work,1.75,.04,1.25,0xe6d8c0,0,-.018,0);
  for(let j=-3;j<=3;j++)path(work,[new V(-.87,.004,j*.16),new V(.87,.004,j*.16)],0xc9bfae);
  function arm(side){
    const x=.69*side,z=.38;
    const pivot=new V(x,.22,z),elbow=new V(),wrist=new V();
    box(work,.245,.045,.245,dark,x,.028,z);
    axis(work,.1,.112,ivory,x,.105,z);axis(work,.085,.036,dark,x,.18,z);
    function joint(){
      const g=group(work);
      axis(g,.081,.146,dark,0,0,0).rotation.z=Math.PI/2;
      for(const sign of [-1,1]){
        axis(g,.064,.022,ivory,sign*.08,0,0).rotation.z=Math.PI/2;
        axis(g,.024,.025,dark,sign*.083,0,0).rotation.z=Math.PI/2;
      }
      return g;
    }
    const shoulder=joint(),hinge=joint();
    shoulder.position.copy(pivot);
    function link(r){
      const m=mesh(work,new T.CylinderGeometry(r*.7,r,1,12),ivory,0,0,0);
      for(const y of [-.36,.36])axis(m,r*(.88-y*.3),.055,dark,0,y,0);
      return (a,b)=>{
        const v=b.clone().sub(a);m.position.lerpVectors(a,b,.5);
        m.scale.y=v.length();m.quaternion.setFromUnitVectors(up,v.normalize());
      };
    }
    const top=link(.072),lower=link(.06),hand=group(work);
    axis(hand,.056,.102,dark,0,.172,0);
    box(hand,.143,.062,.095,ivory,0,.11,0);
    box(hand,.052,.047,.014,dark,0,.11,.054);
    const fingers=[-1,1].map(sign=>{
      const f=group(hand);box(f,.021,.103,.037,dark,0,.034,0);
      box(f,.027,.03,.047,0x292e2c,-sign*.009,-.009,0);return f;
    });
    // Two rigid links. Resolve the redundant elbow angle in the vertical plane.
    return (tip,gap)=>{
      wrist.copy(tip);wrist.y+=.19;
      const dir=wrist.clone().sub(pivot),d=dir.length();dir.normalize();
      const normal=up.clone().addScaledVector(dir,-dir.y).normalize();
      elbow.lerpVectors(pivot,wrist,.5).addScaledVector(normal,Math.sqrt(Math.max(0,.63**2-d*d/4)));
      hinge.position.copy(elbow);
      shoulder.rotation.y=hinge.rotation.y=Math.atan2(dir.x,dir.z);
      top(pivot,elbow);lower(elbow,wrist);hand.position.copy(tip);
      fingers.forEach((f,i)=>f.position.x=(i?1:-1)*gap);
    };
  }
  const left=arm(-1),right=arm(1);
  const destinations=[new V(-.295,.115,-.225),new V(.33,.115,-.225)];
  const candidates=destinations.map((v,i)=>{
    const radius=i ? .24:.163;
    const profile=[[0,0],[.6,.01],[.97,.096],[1,.118],[.93,.12],[.52,.024],[0,.02]];
    mesh(work,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r*radius,y)),32),
      i?0x9268b0:0xe68299,v.x,.007,v.z);
    const halo=mesh(work,new T.RingGeometry(radius+.023,radius+.043,48),brass,v.x,.013,v.z,false);
    halo.rotation.x=-Math.PI/2;return halo;
  });
  const fruit=mesh(work,new T.SphereGeometry(.068,20,12),0xc13424,0,0,0,false);
  axis(fruit,.007,.028,dark,0,.068,0);
  const old=path(work,new T.QuadraticBezierCurve3(new V(0,.31,.13),new V(.26,.46,-.12),destinations[1]).getPoints(36),0xb64c37,true);
  const rig=group(mobile);
  box(rig,.34,.14,.25,ivory,0,.09,0);box(rig,.105,.26,.105,dark,0,.25,0);
  box(rig,.31,.15,.135,ivory,0,.425,0);
  for(const x of [-.08,.08])axis(rig,.038,.05,dark,x,.425,-.073).rotation.x=Math.PI/2;
  const mark=new V(.18,.425,-.51);
  mesh(mobile,new T.OctahedronGeometry(.116),brass,...mark.toArray());
  box(mobile,1.38,.64,.04,ivory,0,.34,-.64);
  for(let i=0;i<3;i++){
    box(mobile,1.32,.188,.04,0xded0ba,0,.14+i*.2,-.59);
    box(mobile,.215,.03,.046,dark,0,.14+i*.2,-.548);
  }
  const plane=mesh(rig,new T.PlaneGeometry(.61,.32),0x8bb695,0,.425,-.325);
  plane.material.transparent=true;plane.material.opacity=.42;plane.material.depthWrite=false;
  const cross=group(rig);
  for(const s of [-1,1]){
    path(cross,[new V(-.054*s,0,0),new V(0,0,0),new V(0,.054*s,0)],0x67411b);
    for(const k of [-1,1])path(rig,[new V(0,.425,0),new V(.75*s,.425+k*.392,-.8)],0x4c8463);
  }
  const ray=path(mobile,[new V(),mark],0xb17616,true);
  let az=.19,elevation=.66,drag;
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    drag=[e.clientX,e.clientY,az,elevation];
  };
  canvas.onpointermove=e=>{
    if(!drag)return;
    az=drag[2]-(e.clientX-drag[0])*.012;
    elevation=T.MathUtils.clamp(drag[3]+(e.clientY-drag[1])*.009,.24,1.18);
    paint();
  };
  canvas.onpointercancel=canvas.onpointerup=()=>{drag=null};
  function paint(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const d=Math.min(2,devicePixelRatio);
    if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d))renderer.setSize(Math.round(w*d),Math.round(h*d),false);
    const radius=1.06*Math.max(1,h/w);
    camera.left=-radius;camera.right=radius;camera.top=radius*h/w;camera.bottom=-camera.top;
    camera.updateProjectionMatrix();
    const phi=az+(mobile.visible ? .62:0);
    camera.position.set(4*Math.sin(phi),.34+4*Math.tan(elevation),4*Math.cos(phi));
    camera.lookAt(0,.34,0);renderer.render(scene,camera);
    // Keep the two interactive choices attached to their bowls during orbit.
    if(!mobile.visible&&answers.length&&!answers[0].parentElement?.hidden){
      const pins=destinations.map(v=>v.clone().project(camera));
      const close=Math.abs(pins[1].x-pins[0].x)*w/2<54;
      answers.forEach((button,i)=>{
        const y=(1-pins[i].y)*h/2+(close?(i?16:-16):0);
        button.style.left=T.MathUtils.clamp((1+pins[i].x)*w/2,28,w-28)+'px';
        button.style.top=T.MathUtils.clamp(y,18,h-18)+'px';
      });
    }
  }
  new ResizeObserver(paint).observe(canvas);
  const home=[new V(-.51,.29,.08),new V(.51,.29,.08)],pick=new V(0,.08,.13);
  const smooth=(t,a,b)=>T.MathUtils.smoothstep(t,a,b);
  return function update({mode,time,choice,redirect,progress,gateTime}){
    mobile.visible=mode===2;work.visible=!mobile.visible;
    if(mobile.visible){
      rig.position.set(-.475+.95*progress,0,.62);
      const origin=new V(rig.position.x,.425,.62);
      ray.geometry.attributes.position.setXYZ(0,...origin.toArray());
      ray.geometry.attributes.position.needsUpdate=true;ray.frustumCulled=false;
      cross.position.set((mark.x-origin.x)*.325/(origin.z-mark.z),.425,-.321);
    }else{
      const probe=mode===1,dest=destinations[probe?choice:0];
      const [approach,grasp,lift,carry,place,release,withdraw]=probe?
        [8.4,14.4,17,18,20,20.7,22]:[9.1,11.3,14.4,gateTime,18,20.3,22.1];
      const t=time;
      const tip=home[probe?0:1].clone().lerp(pick,smooth(t,approach,grasp));
      tip.y+=.115*Math.sin(Math.PI*smooth(t,approach,grasp));
      tip.y+=.26*smooth(t,grasp,lift);
      if(!probe)tip.x+=.121*smooth(t,grasp,lift)*(1-smooth(t,carry,place));
      tip.lerp(dest,smooth(t,carry,place));
      tip.y+=.115*Math.sin(Math.PI*smooth(t,carry,place));
      const grip=smooth(t,grasp-.4,grasp)*(1-smooth(t,release,release+.3));
      fruit.position.copy(t<grasp?pick:tip);
      if(t>release)fruit.position.y-=.022*smooth(t,release,release+.3);
      tip.lerp(home[probe?0:1],smooth(t,release+.15,withdraw));
      tip.y+=.15*Math.sin(Math.PI*smooth(t,release+.15,withdraw));
      const gap=.111-.039*grip;
      left(probe?tip:home[0],probe?gap:.106);right(probe?home[1]:tip,probe ? .106:gap);
      candidates.forEach((m,i)=>m.visible=probe?(t<5.55||choice===i):redirect&&i===0);
      old.visible=!probe&&t>grasp&&t<place+.5;
      old.material.transparent=true;
      old.material.opacity=1-.86*smooth(t,gateTime,place);
    }
    paint();
  };
};
