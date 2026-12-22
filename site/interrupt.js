'use strict';
window.createInterrupt = function({$,tr,onLanguage,motion,tooltip,playButton,clamp}){
  const {events,proposal,receipt}=window.abcResults;
  const canvas=$('#signals'), c=canvas.getContext('2d'), trial=$('#trial');
  const slider=$('#scrub'), run=$('#run'), rate=$('#rate'), marks=$('#phases');
  const ink='#302f28', gold='#f4cd5c', blue='#a3c1e0', sage='#a5c78e', coral='#e6947a';
  const chunk=5000/30; // Five command samples at 30 Hz.
  let record=events.find(r=>r.row===91)||events[0], ms=0, playing=false, speed=.25;
  let left,right,start,end,blocks=[],visible=false,last=0,frame=0;
  const at=t=>left+(right-left)*(t-start)/(end-start);
  const fmt=t=>t.toFixed(2)+' ms';
  function line(x,y,X,Y,color=ink,width=1,dash=[]){
    c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.setLineDash(dash);
    c.strokeStyle=color;c.lineWidth=width;c.stroke();c.setLineDash([]);
  }
  function text(str,x,y,size=11,align='left',color=ink){
    c.textAlign=align;c.fillStyle=color;c.font='500 '+size+'px ui-monospace,"DejaVu Sans Mono","Noto Sans CJK SC","PingFang SC","Microsoft YaHei",monospace';
    c.fillText(str,x,y);
  }
  function block(t,u,y,h,color,name,tip,hatch=false,abbr=''){
    const x=at(t),w=Math.max(1,at(u)-x-1);
    blocks.push({x,y,w,h,tip});
    c.save();
    c.beginPath();c.roundRect(x,y,w,h,Math.min(3,w/2));
    c.fillStyle=color;c.fill();c.strokeStyle='#45413475';c.lineWidth=.85;c.stroke();c.clip();
    if(hatch)for(let j=-h;j<w;j+=6)line(x+j,y+h,x+j+h,y,'#71371c45');
    if(ms>=t&&ms<u&&h>16)line(x,y+h-1,x+w,y+h-1,ink,2);
    const size=h<16?10:11;
    c.font='500 '+size+'px ui-monospace,"DejaVu Sans Mono","Noto Sans CJK SC","PingFang SC","Microsoft YaHei",monospace';
    if(c.measureText(name).width+4>w)name=abbr;
    if(c.measureText(name).width+2<w)text(name,x+w/2,y+h/2+3.5,size,'center');
    c.restore();
  }
  function draw(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const dpr=window.devicePixelRatio||1;
    const W=Math.round(w*dpr),H=Math.round(h*dpr);
    if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
    c.setTransform(W/w,0,0,H/h,0,0);c.clearRect(0,0,w,h);blocks=[];
    const small=w<615, zh=tr(true,false);
    const a=record.planned_ms,b=record.issued_ms;
    // Keep the context before and after the measured interval on the same scale.
    left=small?4:zh?110:144;right=w-5;
    const zero=at(0), issued=at(b), plan=at(a);
    const step=(h-45)/7, row=i=>12+i*step+(small?18:5);
    const laneNames=tr(['观测','操作者与围栏','冻结策略','缓存与递归状态','执行队列','左臂目标','右臂目标'],
      ['Observation','Operator & fence','Frozen policy','KV & recurrent','Execution','Left arm','Right arm']);
    for(let i=0;i<7;i++){
      const y=row(i);
      text(laneNames[i],3,small?y-6:y+16,small?10:12);
      line(left,y+32,right,y+32,'#d8d4ca',.8,[2,4]);
    }
    for(const [t,col] of [[a,'#b39233'],[b,'#749566']])line(at(t),row(0),at(t),row(6)+31,col,1,[3,4]);
    const ctx=tr('示意','Model');
    const obsTr=tr('帧','obs ');
    for(let i=-2;i<=2;i++){
      const label=obsTr+'t'+(i?(i>0?'+':'')+i:'');
      block(i*chunk,(i+1)*chunk,row(0),24,i?'#e2e9ed':blue,label,
        i?ctx+' · '+label:tr('固定点选像素、相机和帧号','Pinned pixel, view and frame')+' · '+record.camera+' · #'+record.row,
        false,i?(i>0?'+':'')+i:'t');
    }
    c.beginPath();c.arc(zero,row(0)+12,4,0,Math.PI*2);c.fillStyle='#215582';c.fill();
    const fence=row(1),policy=row(2),state=row(3),exec=row(4);
    block(0,8,fence,22,coral,'',ctx+tr(' · 8 ms 取消围栏',' · 8 ms cancel fence'));
    const fenceText=tr('取消 · 8 ms','Cancel · 8 ms');
    text(fenceText,zero+10,fence+(plan-zero<105?6:14),11,'left','#9d4028');
    blocks.push({x:zero-4,w:102,h:24,y:fence,tip:ctx+' · '+fenceText});
    const slack=fmt(b-a);
    if(issued-plan>28){
      const y=fence+(plan-zero<105?19:11);
      line(plan,y,issued,y,ink,1,[3,3]);
      for(const [x,dir] of [[plan,1],[issued,-1]]){
        line(x,y,x+dir*5,y-3);line(x,y,x+dir*5,y+3);
      }
      if(issued-plan>86){
        c.fillStyle='#f8f7f3';c.fillRect((plan+issued)/2-37,y-9,74,17);
        text('+'+slack,(plan+issued)/2,y+4,11,'center');
      }
    }
    block(0,a,policy,25,gold,fmt(a),tr('点选至动作提议','Click to proposal')+' · '+fmt(a),false,a.toFixed(2));
    block(a,b,policy,25,'#eeeae0',tr('等待接收','Dispatch'),tr('提议至仿真接收','Proposal to receipt')+' · '+slack,false,'Δ');
    block(start,end,state,13,sage,'GDN · '+tr('连续递归状态','continuous state'),ctx+tr(' · GDN 状态连续保留',' · GDN retains motion history'));
    block(start,0,state+15,14,'#c7daa9',tr('保留 75 轮','75 turns'),ctx+tr(' · 保留前 75 轮',' · 75 prior turns retained'),false,'75');
    block(0,a,state+15,14,'#f6d4ca',tr('分支回滚','KV rollback'),ctx+tr(' · 仅撤回错误分支',' · Prune only the failed branch'),true,'KV');
    block(a,end,state+15,14,blue,tr('像素 + 帧 + 相机','pixel + frame + view'),ctx+tr(' · 将点选绑定到原始观测',' · Bind point to source observation'),false,'Pin');
    block(start,0,exec,25,'#e5ddcf',tr('旧动作','Old chunk'),ctx+tr(' · 正在执行的动作块',' · In-flight chunk'),false,tr('旧','Old'));
    for(let i=0;i<2;i++){
      const id=record.chunk+i;
      block(i*chunk,(i+1)*chunk,exec,25,'#f4d6c9','#'+id,ctx+' · #'+id+tr(' 尚未下发，已丢弃',' pending, cancelled'),true);
    }
    block(2*chunk,b,exec,25,'#e8e7e0',tr('保持','Hold'),ctx+tr(' · 等待新指令',' · Hold until receipt'));
    for(let i=0;i<2;i++)block(b+i*chunk,b+(i+1)*chunk,exec,25,i?'#f3c6b3':coral,
      i?'30 Hz':tr('新动作','New'),ctx+' · 5 × 30 Hz · '+fmt(chunk),false,i?'→':'+');
    // Minimum-jerk position targets sampled at 30 Hz. No joint samples are in pairs.js.
    for(let arm=0;arm<2;arm++){
      const y=row(5+arm);
      c.fillStyle='#fffefaeb';c.fillRect(left,y,right-left,30);
      blocks.push({x:left,y,w:right-left,h:30,tip:ctx+tr(' · 30 Hz 位置目标，围栏后保持至新指令到达',' · 30 Hz targets held until receipt')});
      line(left,y+15,right,y+15,'#dad6cc',.7,[2,3]);
      for(let j=0;j<5;j++){
        const pos=(r)=>r*r*r*(10+r*(-15+6*r));
        const base=y+7+4*j;
        const offset=[7,-5,2,9,-8][j]*(arm?1:-.75);
        const change=[13,6,-7,1,-15][j]*(arm?1:.52);
        function rail(t0,delta,from,to,col,dashed=false){
          c.beginPath();
          for(let k=0;k<=10;k++){
            const v=from+(to-from)*pos(k/10);
            c.lineTo(at(t0+delta*k/10),v);
          }
          c.strokeStyle=col;c.setLineDash(dashed?[2,3]:[]);c.lineWidth=1.15;c.stroke();c.setLineDash([]);
        }
        rail(start,-start,base+offset,base,'#484740ad');
        rail(0,-start,base,base-offset,'#bf775b88',true);
        line(zero,base,issued,base,'#a8a397',.7);
        rail(b,end-b,base,base+change,['#bc593c','#63824e','#292b29','#bc593c','#587b4c'][j]);
      }
    }
    const play=at(ms);
    for(let i=0;i<7;i++){
      const y=row(i),top=small?y-3:y-11, bottom=y+35;
      line(zero,i?top:y+17,zero,bottom,'#c25131',1.65);
      line(play,top,play,bottom,'#1e201b',1.25);
      if(i>=5){
        c.beginPath();c.arc(play,y+15,2.8,0,Math.PI*2);c.fillStyle=ink;c.fill();
      }
    }
    c.fillStyle=ink;c.fillRect(play-2,1,4,5);
    for(const [v,label,align] of [[0,'0 ms','right'],[a,fmt(a),'center'],[b,fmt(b),'left']]){
      const rightEdge=right-label.length*6.3;
      const center=align==='left'?Math.min(at(v),rightEdge):align==='right'?Math.max(left+26,at(v)):at(v);
      text(label,center,h-(small&&align==='center'?17:4),10,align);
    }
  }
  function update(){
    slider.value=ms;$('#elapsed').textContent=fmt(ms);
    playButton(run,playing);
    [...marks.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===(ms<0?0:ms<record.planned_ms?1:ms<record.issued_ms?2:3)));
    draw();
  }
  function tick(now){
    if(!visible||!playing)return;
    if(last)ms=Math.min(end,ms+(now-last)*speed);
    last=now;playing=ms<end;update();
    if(playing)frame=requestAnimationFrame(tick);
  }
  function seek(t){
    playing=false;cancelAnimationFrame(frame);ms=t;update();
  }
  function setup(){
    const a=record.planned_ms,b=record.issued_ms;
    start=-chunk*2;end=b+chunk*2;
    slider.min=start;slider.max=end;
    const percent=t=>100*(t-start)/(end-start)+'%';
    slider.style.setProperty('--rail','linear-gradient(90deg,#ccc6ba '+percent(0)+',#f4cd5c '+percent(0)+' '+percent(a)+',#a3c1e0 '+percent(a)+' '+percent(b)+',#e6947a '+percent(b)+')');
    trial.replaceChildren(...events.map(({row,camera,chunk},i)=>{
      const name={head:tr('头部','Head'),left:tr('左腕','Left'),right:tr('右腕','Right')}[camera];
      return new Option('#'+row+' · '+name+tr(' · 动作块 ',' · chunk ')+chunk,i);
    }));
    trial.value=events.indexOf(record);
    $('#timing').textContent=tr('动作提议 ','Proposal ')+fmt(a)+tr('  /  仿真接收 ','  /  Receipt ')+fmt(b);
    $('#mean-times').textContent=tr(
      events.length+' 次点选中，生成动作平均用时 '+proposal.mean+' ms（中位数 '+proposal.median+' ms），仿真端接收平均用时 '+receipt.mean+' ms（中位数 '+receipt.median+' ms）。',
      'Across '+events.length+' clicks, mean time to proposal was '+proposal.mean+' ms (median '+proposal.median+' ms). Receipt averaged '+receipt.mean+' ms (median '+receipt.median+' ms).');
    marks.replaceChildren(...[tr('观测','Observe'),tr('点选','Click'),tr('提议','Propose'),tr('接收','Receive')].map((name,i)=>{
      const btn=document.createElement('button');btn.textContent=name;
      btn.onclick=()=>seek([start,0,a,b][i]);return btn;
    }));
    update();
  }
  function choose(r){record=r;playing=false;cancelAnimationFrame(frame);ms=0;setup()}
  trial.onchange=()=>choose(events[+trial.value]);
  run.onclick=()=>{
    if(playing)return seek(ms);
    if(ms>=end)ms=start;
    playing=true;last=0;frame=requestAnimationFrame(tick);
  };
  rate.onclick=()=>{speed=speed===.25 ? .5:speed===.5?1:.25;rate.textContent=speed+'×'};
  slider.oninput=()=>seek(+slider.value);
  let dragging=false;
  function inspect(e){
    const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    if(dragging)seek(start+clamp((x-left)/(right-left))*(end-start));
    const hit=blocks.find(o=>x>=o.x&&x<=o.x+o.w&&y>=o.y&&y<=o.y+o.h);
    tooltip(e,hit?.tip);
  }
  canvas.onpointerdown=e=>{if(e.button===0){dragging=true;canvas.setPointerCapture(e.pointerId);inspect(e)}};
  canvas.onpointermove=inspect;
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>{dragging=false;tooltip(null,'')};
  canvas.onpointerleave=()=>tooltip(null,'');
  document.addEventListener('inspect-point',e=>{
    const found=events.find(r=>r.row===e.detail);
    if(found){choose(found);$('#interrupt').scrollIntoView({block:'center'})}
  });
  new ResizeObserver(draw).observe(canvas);
  new IntersectionObserver(([e])=>{
    visible=e.isIntersecting;last=0;cancelAnimationFrame(frame);
    if(visible&&playing)frame=requestAnimationFrame(tick);
  }).observe(canvas);
  motion.addEventListener('change',()=>{if(motion.matches)seek(ms)});
  setup();onLanguage(setup);
};
