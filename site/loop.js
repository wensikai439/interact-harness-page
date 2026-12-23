'use strict';
window.createLoop=function({$,tr,onLanguage,choices,motion,tooltip,playButton,clamp}){
  const root=$('#loop'),video=$('#scene-film'),seek=$('#loop-seek'),play=$('#loop-play');
  const trigger=$('#trigger'),pane=$('.film-pane'),reticle=$('#reticle'),crop=$('#crop');
  const rail=$('#tokens'),marks=$('#loop-marks'),speed=$('#speed');
  const canvas=$('#mech-canvas'),readout=$('#mech-readout');
  const ctx=canvas?canvas.getContext('2d'):null;

  const LOGICAL_W=580, LOGICAL_H=336;
  const SANS="'Space Grotesk','Noto Sans SC','PingFang SC',system-ui,sans-serif";
  const SERIF="'Fraunces','Noto Serif SC','Songti SC',Georgia,serif";
  const MONO="ui-monospace,'SFMono-Regular',Menlo,Consolas,monospace";

  const clips=[
    {dir:'omni%20harness/demo/',src:'Point',poster:'Ora',marks:[5.5,14.6,15.464,20.5],end:22.1,view:[.035,.108,.608,.73],pin:[6.55,.324,.556]},
    {dir:'omni%20harness/demo/',src:'Ora',poster:'Ora',marks:[2.25,4.1,5.55,19.95],end:20.8,view:[.035,.12,.615,.735],pin:[5.55,.238,.46]},
    {dir:'omni%20harness/demo/',src:'Demo4',poster:'Demo4',marks:[48,61.9,64,73],end:76,view:[.063,.109,.57,.76],pin:[62.2,.493,.49]}
  ];
  const qwenMemClip={dir:'qwen%20harness/demo/',src:'R1-Memory',posterDir:'qwen%20harness/docs/',poster:'r1-books',marks:[1.5,10.5,22.0,40.0],end:50.0,view:[0,0,1,1],pin:[999,0,0]};
  const activeClip=(i=mode)=>i===2&&qwen?qwenMemClip:clips[i];

  let mode=0,clip=clips[0],time=clip.marks[0],choice=0,habit=false,qwen=false;
  let visible=false,wantsPlay=!motion.matches,frame=0,phase=-1,rate=1,ready=false,failed=false;
  let animT=0,lastNow=0,ambientFrame=0;
  const smooth={cut:0,decode:0,ask:0,resolved:0,recall:0,shift:0,verify:0};

  const set=(id,str)=>{const el=$('#'+id);if(el&&el.textContent!==str)el.textContent=str};
  const show=(id,yes)=>{const el=$('#'+id);if(el)el.hidden=!yes};
  const lerp=(a,b,t)=>a+(b-a)*t;

  function palette(){
    const dark=document.documentElement.dataset.theme==='dark';
    return dark?{
      dark:true,
      bg:'#24231F', bgSub:'#2B2A25', grid:'rgba(255,250,240,0.065)', hairline:'rgba(255,250,240,0.14)',
      ink:'#F2EFE6', body:'#CFCBC0', muted:'#9C978B', faint:'rgba(255,250,240,0.22)',
      pine:'#78B89A', pineSoft:'rgba(120,184,154,0.18)', pineGlow:'rgba(120,184,154,0.34)',
      rust:'#F08E78', rustSoft:'rgba(240,142,120,0.18)',
      gold:'#F0C65A', goldSoft:'rgba(240,198,90,0.18)', goldInk:'#F7D982',
      blue:'#8ABCE0', blueSoft:'rgba(138,188,224,0.16)',
      purple:'#B79CE0', pink:'#EC9EB0',
      latticeBg:'rgba(240,198,90,0.12)', latticeStroke:'rgba(240,198,90,0.52)',
      bookFill:'#35322C', bookEdge:'#4E4A41'
    }:{
      dark:false,
      bg:'#FCFBF8', bgSub:'#F3F0E8', grid:'rgba(36,34,28,0.055)', hairline:'rgba(36,34,28,0.13)',
      ink:'#1B1A17', body:'#3D3B35', muted:'#726D63', faint:'rgba(36,34,28,0.20)',
      pine:'#2E6A52', pineSoft:'rgba(46,106,82,0.13)', pineGlow:'rgba(46,106,82,0.28)',
      rust:'#C04B33', rustSoft:'rgba(192,75,51,0.13)',
      gold:'#C68B1B', goldSoft:'rgba(218,162,48,0.17)', goldInk:'#7C550E',
      blue:'#497B9B', blueSoft:'rgba(73,123,155,0.13)',
      purple:'#7B5CA3', pink:'#CC637C',
      latticeBg:'rgba(246,214,122,0.28)', latticeStroke:'rgba(198,139,27,0.65)',
      bookFill:'#EFEAE0', bookEdge:'#CFC8BA'
    };
  }

  function ensureCanvasSize(){
    if(!canvas||!ctx)return;
    const dpr=Math.min(window.devicePixelRatio||1,2.5);
    const tw=Math.round(LOGICAL_W*dpr), th=Math.round(LOGICAL_H*dpr);
    if(canvas.width!==tw||canvas.height!==th){
      canvas.width=tw; canvas.height=th;
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }

  /* ---------- Precision Canvas Primitives ---------- */
  function rr(x,y,w,h,r){
    ctx.beginPath();
    ctx.moveTo(x+r,y);
    ctx.arcTo(x+w,y,x+w,y+h,r);
    ctx.arcTo(x+w,y+h,x,y+h,r);
    ctx.arcTo(x,y+h,x,y,r);
    ctx.arcTo(x,y,x+w,y,r);
    ctx.closePath();
  }
  function bezierPt(p0,p1,p2,p3,t){
    const u=1-t, uu=u*u, tt=t*t;
    return [
      uu*u*p0[0]+3*uu*t*p1[0]+3*u*tt*p2[0]+tt*t*p3[0],
      uu*u*p0[1]+3*uu*t*p1[1]+3*u*tt*p2[1]+tt*t*p3[1]
    ];
  }
  function drawGlow(x,y,r,color,core){
    ctx.save();
    ctx.fillStyle=color;
    ctx.globalAlpha=0.18; ctx.beginPath(); ctx.arc(x,y,r*2.4,0,Math.PI*2); ctx.fill();
    ctx.globalAlpha=0.38; ctx.beginPath(); ctx.arc(x,y,r*1.45,0,Math.PI*2); ctx.fill();
    ctx.globalAlpha=1; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
    if(core){ ctx.fillStyle=core; ctx.beginPath(); ctx.arc(x,y,r*0.42,0,Math.PI*2); ctx.fill(); }
    ctx.restore();
  }
  function drawArrow(x,y,ang,len,color){
    ctx.save();
    ctx.translate(x,y); ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(0,0); ctx.lineTo(-len,-len*0.52); ctx.lineTo(-len,len*0.52); ctx.closePath();
    ctx.fillStyle=color; ctx.fill();
    ctx.restore();
  }
  function drawPill(x,y,text,bg,fg,stroke,align='left'){
    ctx.save();
    ctx.font=`600 10.5px ${MONO}`;
    const tw=ctx.measureText(text).width;
    const pw=tw+14, ph=20;
    const px=align==='center'?x-pw/2:align==='right'?x-pw:x;
    const py=y-ph/2;
    rr(px,py,pw,ph,10);
    ctx.fillStyle=bg; ctx.fill();
    if(stroke){ ctx.strokeStyle=stroke; ctx.lineWidth=1; ctx.stroke(); }
    ctx.fillStyle=fg; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText(text,px+pw/2,y+0.5);
    ctx.restore();
  }
  function drawLock(x,y,color){
    ctx.save();
    ctx.strokeStyle=color; ctx.fillStyle=color; ctx.lineWidth=1.35;
    ctx.beginPath(); ctx.arc(x,y-3,3.2,Math.PI,0); ctx.stroke();
    rr(x-4.5,y-3,9,7,1.8); ctx.fill();
    ctx.restore();
  }
  function drawBackbone(x,y,w,h,title,sub,pal,active){
    ctx.save();
    rr(x,y,w,h,8);
    ctx.fillStyle=pal.latticeBg; ctx.fill();
    ctx.strokeStyle=active?pal.gold:pal.latticeStroke;
    ctx.lineWidth=active?1.5:1.1; ctx.stroke();
    // Subtle vertical attention strata inside frozen backbone
    ctx.save();
    rr(x+1,y+1,w-2,h-2,7); ctx.clip();
    const cols=11;
    for(let i=0;i<cols;i++){
      const sx=x+8+i*((w-16)/(cols-1));
      const wave=0.5+0.5*Math.sin(animT*2.6-i*0.55);
      ctx.strokeStyle=pal.gold;
      ctx.globalAlpha=active?(0.10+wave*0.18):0.07;
      ctx.lineWidth=2.5;
      ctx.beginPath(); ctx.moveTo(sx,y+5); ctx.lineTo(sx,y+h-5); ctx.stroke();
    }
    ctx.restore();
    drawLock(x+15,y+h/2-5,pal.goldInk);
    ctx.fillStyle=pal.ink; ctx.font=`600 12.5px ${SERIF}`; ctx.textAlign='left'; ctx.textBaseline='middle';
    ctx.fillText(title,x+26,y+h/2-6);
    ctx.fillStyle=pal.goldInk; ctx.font=`600 9.8px ${MONO}`;
    ctx.fillText(sub,x+26,y+h/2+10);
    ctx.restore();
  }
  function drawBackdrop(pal,heading){
    ctx.fillStyle=pal.bg;
    ctx.fillRect(0,0,LOGICAL_W,LOGICAL_H);
    // Crisp architectural millimeter drafting dots
    ctx.fillStyle=pal.grid;
    for(let gx=16;gx<LOGICAL_W;gx+=16){
      for(let gy=16;gy<LOGICAL_H;gy+=16){
        ctx.fillRect(gx,gy,1.2,1.2);
      }
    }
    // Top subtle scientific figure label
    ctx.fillStyle=pal.muted;
    ctx.font=`600 10.5px ${MONO}`;
    ctx.textAlign='left'; ctx.textBaseline='top';
    ctx.fillText(heading,18,12);
  }

  /* ---------- MODE 0: 30 Hz Trajectory Bifurcation & Interrupt Fence ---------- */
  function drawSteering(pal){
    drawBackdrop(pal,tr('FIG 01 · 30 Hz 动作轨迹与 8 ms 中断围栏','FIG 01 · 30 Hz TRAJECTORY & 8 MS INTERRUPT FENCE'));
    const x0=42, xCut=226, xEnd=458;
    const yTop=54, yMid=110, yBot=164;
    const cut=smooth.cut, dec=smooth.decode;

    // Subtle chunk vertical guide lines
    const chunks=[
      {x:84,id:'#80'},{x:155,id:'#81'},{x:xCut,id:'8 ms',fence:true},
      {x:304,id:'#82'},{x:381,id:'#83'},{x:458,id:'#84'}
    ];
    ctx.save();
    chunks.forEach((c,i)=>{
      ctx.beginPath();
      ctx.setLineDash(c.fence?[4,3]:[2,4]);
      ctx.moveTo(c.x,44); ctx.lineTo(c.x,192);
      ctx.strokeStyle=c.fence&&cut>0.05?pal.rust:pal.hairline;
      ctx.lineWidth=c.fence&&cut>0.05?1.7:1;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font=`600 10px ${MONO}`; ctx.textAlign='center'; ctx.textBaseline='bottom';
      const dropped=i>=3&&cut>0.18*(i-2);
      ctx.fillStyle=c.fence&&cut>0.05?pal.rust:dropped?pal.rust:pal.muted;
      ctx.fillText(c.id,c.x,40);
    });
    ctx.restore();

    // Target bands at right edge
    ctx.save();
    rr(470,yTop-12,96,24,12); ctx.fillStyle=pal.dark?'rgba(183,156,224,0.14)':'rgba(123,92,163,0.10)'; ctx.fill();
    ctx.fillStyle=pal.purple; ctx.beginPath(); ctx.arc(482,yTop,4,0,Math.PI*2); ctx.fill();
    ctx.fillStyle=pal.muted; ctx.font=`600 11px ${SANS}`; ctx.textAlign='left'; ctx.textBaseline='middle';
    ctx.fillText(tr('紫碗 (旧)','Purple (old)'),492,yTop+0.5);

    rr(470,yBot-12,96,24,12); ctx.fillStyle=dec>0.2?pal.pineSoft:(pal.dark?'rgba(236,158,176,0.14)':'rgba(204,99,124,0.10)'); ctx.fill();
    ctx.strokeStyle=dec>0.2?pal.pine:'transparent'; ctx.lineWidth=1; ctx.stroke();
    ctx.fillStyle=pal.pink; ctx.beginPath(); ctx.arc(482,yBot,4,0,Math.PI*2); ctx.fill();
    ctx.fillStyle=dec>0.2?pal.pine:pal.ink; ctx.font=`600 11px ${SANS}`;
    ctx.fillText(tr('粉碗 (新)','Pink (new)'),492,yBot+0.5);
    ctx.restore();

    // Segment A: Pre-fence smooth executed trajectory (#80 -> #81 -> cut point)
    const pA0=[x0,122], pA1=[108,116], pA2=[172,96], pA3=[xCut,88];
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pA0[0],pA0[1]);
    ctx.bezierCurveTo(pA1[0],pA1[1],pA2[0],pA2[1],pA3[0],pA3[1]);
    ctx.strokeStyle=pal.ink; ctx.lineWidth=2.4; ctx.lineCap='round'; ctx.stroke();
    // Waypoints #80, #81
    [[0.23,'#80'],[0.62,'#81']].forEach(([t])=>{
      const [wx,wy]=bezierPt(pA0,pA1,pA2,pA3,t);
      ctx.fillStyle=pal.bg; ctx.strokeStyle=pal.ink; ctx.lineWidth=1.8;
      ctx.beginPath(); ctx.arc(wx,wy,3.5,0,Math.PI*2); ctx.fill(); ctx.stroke();
    });
    ctx.fillStyle=pal.muted; ctx.font=`500 9.8px ${SANS}`; ctx.textAlign='center';
    ctx.fillText(tr('保留执行','Keep #81'),155,118);
    ctx.restore();

    // Segment B: Post-fence old branch (#82 -> #84 toward Purple)
    const pB0=[xCut,88], pB1=[290,76], pB2=[370,60], pB3=[xEnd,yTop];
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pB0[0],pB0[1]);
    ctx.bezierCurveTo(pB1[0],pB1[1],pB2[0],pB2[1],pB3[0],pB3[1]);
    if(cut>0.08){
      ctx.setLineDash([5,4]);
      ctx.strokeStyle=pal.rust;
      ctx.globalAlpha=0.35+0.4*(1-dec*0.4);
      ctx.lineWidth=1.8; ctx.stroke();
      ctx.setLineDash([]);
      // Draw tiny crisp X cancel marks at #82, #83, #84
      [0.34,0.67,0.98].forEach((t,i)=>{
        if(cut>0.18*(i+1)){
          const [cx,cy]=bezierPt(pB0,pB1,pB2,pB3,t);
          ctx.strokeStyle=pal.rust; ctx.lineWidth=1.6; ctx.globalAlpha=0.92;
          ctx.beginPath();
          ctx.moveTo(cx-3.8,cy-3.8); ctx.lineTo(cx+3.8,cy+3.8);
          ctx.moveTo(cx+3.8,cy-3.8); ctx.lineTo(cx-3.8,cy+3.8);
          ctx.stroke();
        }
      });
      ctx.globalAlpha=0.95;
      ctx.fillStyle=pal.rust; ctx.font=`600 10px ${MONO}`; ctx.textAlign='center';
      ctx.fillText(tr('撤销队列 #82–84','PRUNED #82–84'),374,47);
    }else{
      ctx.strokeStyle=pal.purple; ctx.lineWidth=2.2; ctx.globalAlpha=0.72; ctx.stroke();
      const tLive=(animT*0.42)%1;
      const [lx,ly]=bezierPt(pA0,pA1,pA2,pA3,tLive);
      drawGlow(lx,ly,4.2,pal.ink,pal.bg);
    }
    ctx.restore();

    // Segment C: New Redirected Pine Trajectory (#cut -> Pink)
    const pC0=[xCut,88], pC1=[268,90], pC2=[306,162], pC3=[xEnd,yBot];
    if(cut>0.04){
      const drawAmt=clamp(0.28+dec*0.72);
      ctx.save();
      // Subtle full planned guide arc straight into Pink bowl
      ctx.beginPath();
      ctx.moveTo(pC0[0],pC0[1]);
      ctx.bezierCurveTo(pC1[0],pC1[1],pC2[0],pC2[1],pC3[0],pC3[1]);
      ctx.strokeStyle=pal.pine; ctx.globalAlpha=0.22; ctx.lineWidth=2.2; ctx.stroke();
      ctx.globalAlpha=1;

      // Active solid redirected trajectory
      ctx.beginPath();
      ctx.moveTo(pC0[0],pC0[1]);
      const steps=36, maxS=Math.max(2,Math.round(steps*drawAmt));
      for(let s=1;s<=maxS;s++){
        const pt=bezierPt(pC0,pC1,pC2,pC3,s/steps);
        ctx.lineTo(pt[0],pt[1]);
      }
      ctx.strokeStyle=pal.pine; ctx.lineWidth=2.8; ctx.lineCap='round'; ctx.stroke();

      // Glowing live tip along new trajectory
      const pulseT=dec>0.85?(0.2+(animT*0.45)%0.8):drawAmt;
      const tip=bezierPt(pC0,pC1,pC2,pC3,Math.min(pulseT,drawAmt));
      drawGlow(tip[0],tip[1],4.6,pal.pine,pal.bg);

      // Click ripple at interrupt fence
      const rip=(animT*0.9)%1;
      ctx.strokeStyle=pal.gold; ctx.lineWidth=1.4; ctx.globalAlpha=(1-rip)*0.78;
      ctx.beginPath(); ctx.arc(xCut,88,6+rip*18,0,Math.PI*2); ctx.stroke();
      ctx.globalAlpha=1;
      drawGlow(xCut,88,4,pal.rust,pal.bg);

      // Engineering dimension bracket: 864 ms redirect window
      const bx1=xCut, bx2=358, by=186;
      ctx.strokeStyle=pal.pine; ctx.lineWidth=1.1; ctx.globalAlpha=0.85;
      ctx.beginPath();
      ctx.moveTo(bx1,by-4); ctx.lineTo(bx1,by+4);
      ctx.moveTo(bx1,by); ctx.lineTo(bx2,by);
      ctx.moveTo(bx2,by-4); ctx.lineTo(bx2,by+4);
      ctx.stroke();
      drawPill((bx1+bx2)/2,by,tr('864 ms 实测改向','864 ms redirect'),pal.bg,pal.pine,pal.pine,'center');
      ctx.restore();
    }

    // Subtle divider between Physical Trajectory (Top) and Frozen Signal Bus (Bottom)
    ctx.save();
    ctx.strokeStyle=pal.hairline; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(18,210); ctx.lineTo(LOGICAL_W-18,210); ctx.stroke();
    ctx.restore();

    // Bottom Signal Bus: cam_head + click -> Frozen Ora 9B Lattice -> 5 FSQ Bars -> Target
    const latX=198, latY=234, latW=144, latH=76;
    // Input ribbon 1: cam_head
    const r1=[[128,252],[162,252],[168,260],[latX,260]];
    // Input ribbon 2: click (u,v) + scope
    const r2=[[128,292],[162,292],[168,284],[latX,284]];

    ctx.save();
    // Cam node label
    ctx.fillStyle=pal.blue; ctx.beginPath(); ctx.arc(26,252,4,0,Math.PI*2); ctx.fill();
    ctx.fillStyle=pal.ink; ctx.font=`600 10.5px ${MONO}`; ctx.textAlign='left'; ctx.textBaseline='middle';
    ctx.fillText('cam_head #146',36,252);
    ctx.beginPath(); ctx.moveTo(r1[0][0],r1[0][1]); ctx.bezierCurveTo(r1[1][0],r1[1][1],r1[2][0],r1[2][1],r1[3][0],r1[3][1]);
    ctx.strokeStyle=pal.blue; ctx.lineWidth=1.5; ctx.stroke();
    const pCam=bezierPt(...r1,(animT*0.75)%1);
    drawGlow(pCam[0],pCam[1],3,pal.blue,pal.bg);

    // Click + scope node
    ctx.fillStyle=cut>0.05?pal.gold:pal.muted; ctx.beginPath(); ctx.arc(26,292,4,0,Math.PI*2); ctx.fill();
    ctx.fillStyle=cut>0.05?pal.ink:pal.muted; ctx.font=`600 10.5px ${SANS}`;
    const clickTxt=cut>0.05?(habit?tr('点选 + 写入偏好','Click + Save habit'):tr('点选 (u,v) · 本局','Click (u,v) · once')):tr('等待点选信号','No click input');
    ctx.fillText(clickTxt,36,292);
    ctx.beginPath(); ctx.moveTo(r2[0][0],r2[0][1]); ctx.bezierCurveTo(r2[1][0],r2[1][1],r2[2][0],r2[2][1],r2[3][0],r2[3][1]);
    ctx.setLineDash(cut>0.05?[]:[3,3]);
    ctx.strokeStyle=cut>0.05?pal.gold:pal.faint; ctx.lineWidth=cut>0.05?1.7:1.1; ctx.stroke();
    ctx.setLineDash([]);
    if(cut>0.05){
      const pClk=bezierPt(...r2,(animT*0.92+0.35)%1);
      drawGlow(pClk[0],pClk[1],3.2,pal.gold,pal.bg);
    }
    ctx.restore();

    // Frozen Backbone Lattice
    drawBackbone(latX,latY,latW,latH,'Ora 9B',tr('权重冻结 · FROZEN','FROZEN WEIGHTS'),pal,dec>0.05);

    // Output bus -> 5 Live FSQ Spectral Bars -> Target
    ctx.save();
    ctx.strokeStyle=dec>0.1?pal.pine:pal.hairline; ctx.lineWidth=1.6;
    ctx.beginPath(); ctx.moveTo(latX+latW,272); ctx.lineTo(372,272); ctx.stroke();
    if(dec>0.1){
      const px=lerp(latX+latW,372,(animT*1.1)%1);
      drawGlow(px,272,3,pal.pine,pal.bg);
    }
    // 5 FSQ bars
    const baseH=[0.58,0.88,0.44,0.95,0.72];
    for(let i=0;i<5;i++){
      const bx=378+i*14;
      const osc=dec>0.1?(0.08*Math.sin(animT*5.2+i*1.3)):0;
      const bh=(dec>0.1?(baseH[i]+osc):0.22)*42;
      rr(bx,294-bh,9,bh,3);
      ctx.fillStyle=dec>0.1?pal.pine:pal.faint;
      ctx.fill();
    }
    ctx.fillStyle=pal.muted; ctx.font=`600 9.8px ${MONO}`; ctx.textAlign='center';
    ctx.fillText('FSQ ×5',410,310);

    // Arrow to output target
    ctx.strokeStyle=dec>0.1?pal.pine:pal.hairline; ctx.lineWidth=1.6;
    ctx.beginPath(); ctx.moveTo(454,272); ctx.lineTo(484,272); ctx.stroke();
    drawArrow(487,272,0,6,dec>0.1?pal.pine:pal.muted);

    // Target badge
    const outLabel=dec>0.1?tr('→ 粉碗','→ Pink'):tr('→ 紫碗','→ Purple');
    drawPill(526,272,outLabel,dec>0.1?pal.pineSoft:pal.bgSub,dec>0.1?pal.pine:pal.muted,dec>0.1?pal.pine:pal.hairline,'center');
    ctx.restore();
  }

  /* ---------- MODE 1: Dual-Track Ephemeral Tape() Context Fork ---------- */
  function drawProbing(pal){
    const qProbe=qwen;
    drawBackdrop(pal,qProbe
      ?tr('FIG 02 · Qwen 27B 遮挡滤波与独立中文旁路','FIG 02 · QWEN 27B OCCLUSION FILTER & ISOLATED CN FORK')
      :tr('FIG 02 · 独立 Tape() 上下文分叉与零污染释放','FIG 02 · ISOLATED TAPE() CONTEXT FORK & ZERO-LEAK RELEASE'));

    const ask=smooth.ask, res=smooth.resolved;
    const railY=266, forkX=174, mergeX=414;

    // 1. Upper Ephemeral Tape() Fork Arch (connects cleanly to outer dome walls, zero overlap with interior text!)
    const archAlpha=phase===0?0.28:(phase===1?1.0:Math.max(0.26,1-res*0.72));
    ctx.save();
    // Upward fork curve: Main Rail Gate -> Left outer wall of Tape() dome
    const up0=[forkX,railY], up1=[forkX,226], up2=[118,214], up3=[138,136];
    // Descending merge curve: Right outer wall of Tape() dome -> Main Rail Merge
    const dn0=[450,136], dn1=[470,214], dn2=[mergeX,226], dn3=[mergeX,railY];

    ctx.globalAlpha=archAlpha;
    ctx.setLineDash([5,4]);
    ctx.strokeStyle=phase===1?pal.gold:pal.pine;
    ctx.lineWidth=phase===1?2.1:1.4;
    ctx.beginPath();
    ctx.moveTo(up0[0],up0[1]); ctx.bezierCurveTo(up1[0],up1[1],up2[0],up2[1],up3[0],up3[1]);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(dn0[0],dn0[1]); ctx.bezierCurveTo(dn1[0],dn1[1],dn2[0],dn2[1],dn3[0],dn3[1]);
    ctx.stroke();

    // Translucent airy Tape() Ephemeral Dome
    rr(138,44,312,164,16);
    ctx.fillStyle=phase===1?pal.goldSoft:pal.pineSoft;
    ctx.fill();
    ctx.strokeStyle=phase===1?pal.gold:pal.pine;
    ctx.lineWidth=1.35;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Tape() Dome Header & Lifecycle Status
    ctx.save();
    ctx.font=`600 10.5px ${MONO}`; ctx.textAlign='left'; ctx.textBaseline='middle';
    ctx.fillStyle=phase===1?pal.goldInk:(phase>=2?pal.pine:pal.muted);
    ctx.fillText(qProbe?'ISOLATED CN DIALOGUE':'ISOLATED TAPE()',156,62);
    const domeBadge=phase===0?tr('休眠 · 清晰直通','IDLE · DIRECT')
      :phase===1?tr('打开中 · 预算 1/2','OPEN · BUDGET 1/2')
      :tr('已销毁 · 主缓存 +0 tok','FREED · +0 TOK');
    drawPill(436,62,domeBadge,phase===1?pal.bg:pal.pineSoft,phase===1?pal.goldInk:pal.pine,phase===1?pal.gold:pal.pine,'right');
    ctx.restore();

    // Content INSIDE the Ephemeral Tape() Dome
    if(!qProbe){
      // Ora 9B: Live Animated Decision Uncertainty / Entropy Bar Distribution
      ctx.save();
      const wobble=phase===1?Math.sin(animT*3.2)*0.025:0;
      const pLeft=phase>=2?(choice===0?0.97:0.03):(0.49+wobble);
      const pRight=1-pLeft;
      const barBaseX=186, barW=216;

      // Dashed 50% tie line
      ctx.strokeStyle=pal.hairline; ctx.setLineDash([3,3]); ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(barBaseX+barW*0.5,82); ctx.lineTo(barBaseX+barW*0.5,152); ctx.stroke();
      ctx.setLineDash([]);

      const rows=[
        {lbl:tr('1 左碗 (粉)','1 Left (pink)'),p:pLeft,col:pal.pink,win:phase>=2&&choice===0,y:96},
        {lbl:tr('2 右碗 (紫)','2 Right (purple)'),p:pRight,col:pal.purple,win:phase>=2&&choice===1,y:134}
      ];
      rows.forEach(r=>{
        ctx.fillStyle=r.win?pal.ink:pal.body;
        ctx.font=`${r.win?'700':'500'} 11px ${SANS}`;
        ctx.textAlign='left'; ctx.textBaseline='bottom';
        ctx.fillText(r.lbl,barBaseX,r.y-3);
        ctx.font=`600 10.5px ${MONO}`; ctx.textAlign='right';
        ctx.fillStyle=r.win?pal.pine:pal.muted;
        ctx.fillText(Math.round(r.p*100)+'%',barBaseX+barW,r.y-3);
        // Track
        rr(barBaseX,r.y,barW,10,5);
        ctx.fillStyle=pal.bgSub; ctx.fill();
        // Filled bar
        rr(barBaseX,r.y,Math.max(10,barW*r.p),10,5);
        ctx.fillStyle=r.win?pal.pine:(phase===1?r.col:pal.faint);
        ctx.fill();
      });

      // Bottom uncertainty annotation
      ctx.font=`600 10.5px ${SANS}`; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillStyle=phase===1?pal.goldInk:(phase>=2?pal.pine:pal.muted);
      const cap=phase===1?tr('熵 H = 0.99（双碗均合法）→ 轻问：“放哪个碗？”','Entropy H = 0.99 (tie) → Ask: “Which bowl?”')
        :phase>=2?tr('仅回传单条选择，临时对话立即清空','Answer-only handoff · temporary context discarded')
        :tr('场景无歧义时旁路保持关闭，不打扰人','Fork stays closed when scene is unambiguous');
      ctx.fillText(cap,294,182);
      ctx.restore();
    }else{
      // Qwen 27B: Live 3-Stage Signal Filter Pipeline inside the Upper Arch
      ctx.save();
      const stages=[
        {x:194,lbl:tr('遮挡/深度滤波','Depth Filter'),sub:'9/9 prec',done:true},
        {x:294,lbl:tr('本地先重试','Local Retry'),sub:'×2 ctrl',done:phase>=1},
        {x:388,lbl:tr('中文二选一','CN Choice'),sub:'19/20 acc',done:phase>=1,hot:phase===1}
      ];
      ctx.strokeStyle=phase>=1?pal.gold:pal.hairline; ctx.lineWidth=1.6;
      ctx.beginPath(); ctx.moveTo(194,126); ctx.lineTo(388,126); ctx.stroke();
      if(phase>=1){
        const sx=lerp(194,388,(animT*0.75)%1);
        drawGlow(sx,126,3.4,pal.gold,pal.bg);
      }
      stages.forEach(s=>{
        ctx.fillStyle=s.hot?pal.gold:(s.done?pal.pine:pal.bgSub);
        ctx.strokeStyle=s.hot?pal.goldInk:(s.done?pal.pine:pal.hairline);
        ctx.lineWidth=1.6;
        ctx.beginPath(); ctx.arc(s.x,126,11,0,Math.PI*2); ctx.fill(); ctx.stroke();
        ctx.fillStyle=s.hot?pal.ink:(s.done?pal.bg:pal.muted);
        ctx.font=`700 9.5px ${MONO}`; ctx.textAlign='center'; ctx.textBaseline='middle';
        ctx.fillText(s.done?'✓':'·',s.x,126.5);
        ctx.fillStyle=pal.ink; ctx.font=`600 10.5px ${SANS}`;
        ctx.fillText(s.lbl,s.x,150);
        ctx.fillStyle=pal.muted; ctx.font=`500 9.5px ${MONO}`;
        ctx.fillText(s.sub,s.x,165);
      });
      ctx.fillStyle=phase>=2?pal.pine:pal.goldInk;
      ctx.font=`600 10.5px ${SANS}`; ctx.textAlign='center';
      ctx.fillText(phase>=2?(choice?tr('选定：2 右绕行 → 清空对话','Chosen: 2 Right detour → Freed'):tr('选定：1 左绕行 → 清空对话','Chosen: 1 Left detour → Freed'))
        :tr('仅在自救失败后才弹出二选一','Only prompts after local retry stalls'),294,188);
      ctx.restore();
    }

    // Animated Golden Answer Packet dropping down the right merge arc in Phase 2+
    if(phase>=1){
      if(phase===1){
        const ptUp=bezierPt(up0,up1,up2,up3,(animT*0.85)%1);
        drawGlow(ptUp[0],ptUp[1],4,pal.gold,pal.bg);
      }else{
        const dropT=(animT*0.72)%1;
        const ptDn=bezierPt(dn0,dn1,dn2,dn3,dropT);
        drawGlow(ptDn[0],ptDn[1],4.6,pal.gold,pal.bg);
        drawPill(438,184,choice?tr('“右”','“Right”'):tr('“左”','“Left”'),pal.goldSoft,pal.goldInk,pal.gold,'left');
      }
    }

    // 2. Main Context Stream (Rock-Solid Bottom Spine)
    ctx.save();
    ctx.strokeStyle=pal.ink; ctx.lineWidth=2.6; ctx.globalAlpha=0.22;
    ctx.beginPath(); ctx.moveTo(28,railY); ctx.lineTo(552,railY); ctx.stroke();
    ctx.globalAlpha=1;
    // Active flowing segment
    ctx.strokeStyle=phase>=2?pal.pine:pal.blue; ctx.lineWidth=2.4;
    ctx.beginPath(); ctx.moveTo(28,railY); ctx.lineTo(phase>=2?552:forkX,railY); ctx.stroke();

    // Clean middle bridge indicator (0 dialogue tokens added!)
    ctx.strokeStyle=pal.pine; ctx.lineWidth=1.4; ctx.setLineDash([2,3]);
    ctx.beginPath(); ctx.moveTo(forkX,railY); ctx.lineTo(mergeX,railY); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle=pal.pine; ctx.font=`600 10px ${MONO}`; ctx.textAlign='center';
    ctx.fillText(tr('主上下文无对话残留 · +0 tok','MAIN CONTEXT UNTOUCHED · +0 TOK'),(forkX+mergeX)/2,railY-14);

    // Inline spine nodes
    const nodes=[
      {x:54,lbl:'Prompt',col:pal.muted},
      {x:112,lbl:'Obs',col:pal.blue},
      {x:forkX,lbl:tr('门控','Gate'),col:phase===1?pal.gold:pal.pine,big:true},
      {x:mergeX,lbl:tr('回传','Merge'),col:phase>=2?pal.gold:pal.muted,big:true},
      {x:476,lbl:qProbe?'Qwen 27B':'Ora 9B',col:phase>=2?pal.gold:pal.muted},
      {x:540,lbl:tr('动作','Act'),col:phase>=2?pal.pine:pal.muted}
    ];
    nodes.forEach(n=>{
      const r=n.big?7.5:5.5;
      if(n.big&&(phase===1||phase>=2)){
        const rip=(animT*0.95)%1;
        ctx.strokeStyle=n.col; ctx.globalAlpha=(1-rip)*0.55; ctx.lineWidth=1.3;
        ctx.beginPath(); ctx.arc(n.x,railY,r+rip*12,0,Math.PI*2); ctx.stroke();
        ctx.globalAlpha=1;
      }
      ctx.fillStyle=pal.bg; ctx.strokeStyle=n.col; ctx.lineWidth=2.2;
      ctx.beginPath(); ctx.arc(n.x,railY,r,0,Math.PI*2); ctx.fill(); ctx.stroke();
      ctx.fillStyle=pal.ink; ctx.font=`600 10.5px ${SANS}`; ctx.textAlign='center'; ctx.textBaseline='top';
      ctx.fillText(n.lbl,n.x,railY+12);
    });

    // Steady traveling bead on Main Spine
    const mx=lerp(28,phase>=2?552:forkX,(animT*0.55)%1);
    drawGlow(mx,railY,3.6,phase>=2?pal.pine:pal.blue,pal.bg);

    ctx.fillStyle=pal.muted; ctx.font=`600 10px ${MONO}`; ctx.textAlign='left'; ctx.textBaseline='bottom';
    ctx.fillText(tr('主上下文轨道 · MAIN CONTEXT STREAM','MAIN CONTEXT STREAM · FROZEN POLICY'),28,318);
    ctx.restore();
  }

  /* ---------- MODE 2-A: Ora 9B GDN Recurrent Orbital Ring + Visual Snapshot Recall ---------- */
  function drawMemoryOra(pal){
    drawBackdrop(pal,tr('FIG 03 · GDN 常量递归环与局部快照视觉召回','FIG 03 · GDN CONSTANT-STATE RING & VISUAL RECALL'));
    const cx=136, cy=178, rRing=62, rHalo=84;
    const rec=smooth.recall, dec=smooth.decode;

    // 1. Left: GDN Recurrent Ring
    ctx.save();
    // Outer dashed memory halo
    ctx.strokeStyle=pal.hairline; ctx.setLineDash([4,4]); ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.arc(cx,cy,rHalo,0,Math.PI*2); ctx.stroke();
    ctx.setLineDash([]);

    // Main GDN constant-state orbital ring
    ctx.strokeStyle=pal.pine; ctx.lineWidth=2.6; ctx.globalAlpha=0.85;
    ctx.beginPath(); ctx.arc(cx,cy,rRing,0,Math.PI*2); ctx.stroke();
    ctx.globalAlpha=1;

    // Orbiting GDN state vector comet
    const ang=animT*1.35;
    const ox=cx+Math.cos(ang)*rRing, oy=cy+Math.sin(ang)*rRing;
    // Trailing arc
    ctx.strokeStyle=pal.pine; ctx.lineWidth=5; ctx.globalAlpha=0.22;
    ctx.beginPath(); ctx.arc(cx,cy,rRing,ang-0.85,ang); ctx.stroke();
    ctx.globalAlpha=1;
    // Radial state vector arrow from center
    ctx.strokeStyle=pal.pine; ctx.lineWidth=1.2; ctx.globalAlpha=0.55;
    ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(ox,oy); ctx.stroke();
    ctx.globalAlpha=1;
    drawGlow(ox,oy,4.6,pal.pine,pal.bg);

    // Center GDN label
    ctx.fillStyle=pal.ink; ctx.font=`600 18px ${SERIF}`; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText('GDN',cx,cy-6);
    ctx.fillStyle=pal.pine; ctx.font=`600 9.8px ${MONO}`;
    ctx.fillText(tr('O(1) 常量递归','O(1) STATE'),cx,cy+12);

    ctx.fillStyle=pal.muted; ctx.font=`500 10.5px ${SANS}`;
    ctx.fillText(tr('长程递归不膨胀 KV','Constant-memory recurrence'),cx,cy+rHalo+18);
    ctx.restore();

    // 2. Saved Visual Snapshot Anchor (upper-right of memory halo)
    const sx=206, sy=102;
    ctx.save();
    rr(sx-24,sy-24,48,48,8);
    ctx.fillStyle=rec>0.1?pal.goldSoft:pal.bgSub; ctx.fill();
    ctx.strokeStyle=rec>0.1?pal.gold:pal.hairline; ctx.lineWidth=1.5; ctx.stroke();
    // Crisp 3-drawer front icon with middle drawer highlighted
    for(let d=0;d<3;d++){
      const dy=sy-15+d*11;
      rr(sx-15,dy,30,8,2);
      ctx.fillStyle=d===1?(rec>0.1?pal.gold:pal.pineSoft):pal.bg;
      ctx.fill();
      ctx.strokeStyle=d===1?pal.goldInk:pal.muted; ctx.lineWidth=1; ctx.stroke();
      ctx.fillStyle=d===1?pal.goldInk:pal.muted;
      ctx.fillRect(sx-4,dy+3.2,8,1.6);
    }
    ctx.fillStyle=pal.ink; ctx.font=`600 10.5px ${SANS}`; ctx.textAlign='center';
    ctx.fillText(tr('右柜中层快照','Mid-drawer crop'),sx,sy-34);
    ctx.restore();

    // 3. Top-Right: Live Viewfinder & Handle Re-grounding Crosshair
    const vx=338, vy=48, vw=214, vh=108;
    ctx.save();
    // Architectural viewfinder corner brackets (NOT a solid box!)
    const bLen=14;
    ctx.strokeStyle=rec>0.1?pal.blue:pal.hairline; ctx.lineWidth=2;
    [
      [vx,vy,1,1],[vx+vw,vy,-1,1],[vx,vy+vh,1,-1],[vx+vw,vy+vh,-1,-1]
    ].forEach(([x,y,dx,dy])=>{
      ctx.beginPath();
      ctx.moveTo(x+dx*bLen,y); ctx.lineTo(x,y); ctx.lineTo(x,y+dy*bLen);
      ctx.stroke();
    });
    // Subtle schematic cabinet in viewfinder
    rr(vx+48,vy+20,118,68,5);
    ctx.fillStyle=pal.bgSub; ctx.fill();
    ctx.strokeStyle=pal.hairline; ctx.lineWidth=1; ctx.stroke();
    for(let d=0;d<3;d++){
      const dy=vy+28+d*19;
      rr(vx+56,dy,102,14,2.5);
      ctx.fillStyle=d===1&&rec>0.2?pal.pineSoft:pal.bg; ctx.fill();
      ctx.strokeStyle=d===1&&rec>0.2?pal.pine:pal.hairline; ctx.stroke();
      ctx.fillStyle=d===1&&rec>0.2?pal.pine:pal.muted;
      ctx.fillRect(vx+97,dy+6,20,2.5);
    }
    // Live target reticle locking onto middle handle
    const hx=vx+107, hy=vy+54;
    if(rec>0.1){
      const pulse=1+Math.sin(animT*4)*0.08;
      ctx.strokeStyle=pal.pine; ctx.lineWidth=1.5;
      ctx.beginPath(); ctx.arc(hx,hy,13*pulse,0,Math.PI*2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(hx-18,hy); ctx.lineTo(hx-8,hy);
      ctx.moveTo(hx+8,hy); ctx.lineTo(hx+18,hy);
      ctx.moveTo(hx,hy-18); ctx.lineTo(hx,hy-8);
      ctx.moveTo(hx,hy+8); ctx.lineTo(hx,hy+18);
      ctx.stroke();
    }
    ctx.fillStyle=pal.blue; ctx.font=`600 10px ${MONO}`; ctx.textAlign='left';
    ctx.fillText(tr('LIVE VIEW · 当前画面重定位把手','LIVE VIEW · RE-GROUND HANDLE'),vx+10,vy+12);
    ctx.restore();

    // Luminous Curved Retrieval Beam from Saved Snapshot -> Live Viewfinder Handle
    const beam=[[sx+24,sy],[272,sy-16],[316,hy-12],[vx+46,hy]];
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(beam[0][0],beam[0][1]);
    ctx.bezierCurveTo(beam[1][0],beam[1][1],beam[2][0],beam[2][1],beam[3][0],beam[3][1]);
    ctx.strokeStyle=rec>0.1?pal.gold:pal.hairline;
    ctx.lineWidth=rec>0.1?2:1.2;
    ctx.setLineDash(rec>0.1?[]:[4,4]);
    ctx.stroke(); ctx.setLineDash([]);
    if(rec>0.1){
      const bp=bezierPt(...beam,(animT*0.82)%1);
      drawGlow(bp[0],bp[1],4,pal.gold,pal.bg);
      drawPill(286,74,tr('视觉召回','Visual recall'),pal.goldSoft,pal.goldInk,pal.gold,'center');
    }
    ctx.restore();

    // 4. Bottom-Right: Frozen Ora 9B Lattice + Fresh Grasp Curve Output
    const latX=300, latY=212, latW=142, latH=76;
    ctx.save();
    // Wire from GDN ring to Frozen Backbone
    const wGdn=[[cx+rRing,cy],[236,cy],[262,250],[latX,250]];
    ctx.beginPath(); ctx.moveTo(wGdn[0][0],wGdn[0][1]);
    ctx.bezierCurveTo(wGdn[1][0],wGdn[1][1],wGdn[2][0],wGdn[2][1],wGdn[3][0],wGdn[3][1]);
    ctx.strokeStyle=pal.pine; ctx.lineWidth=1.8; ctx.stroke();
    const gp=bezierPt(...wGdn,(animT*0.7)%1);
    drawGlow(gp[0],gp[1],3.4,pal.pine,pal.bg);

    // Wire from Live Viewfinder down into Backbone
    ctx.beginPath(); ctx.moveTo(vx+107,vy+vh); ctx.lineTo(vx+107,184); ctx.lineTo(latX+latW/2,184); ctx.lineTo(latX+latW/2,latY);
    ctx.strokeStyle=rec>0.1?pal.blue:pal.hairline; ctx.lineWidth=1.5; ctx.stroke();
    if(rec>0.1){
      const fy=lerp(vy+vh,latY,(animT*0.9)%1);
      drawGlow(latX+latW/2,Math.max(184,fy),3,pal.blue,pal.bg);
    }
    ctx.restore();

    drawBackbone(latX,latY,latW,latH,'Ora 9B',tr('复用位置 · 现算抓取','REUSE LOC · FRESH GRASP'),pal,dec>0.1);

    // Fresh Grasp Output Arc
    ctx.save();
    const gOut=[[latX+latW,250],[474,250],[490,228],[546,228]];
    ctx.beginPath(); ctx.moveTo(gOut[0][0],gOut[0][1]);
    ctx.bezierCurveTo(gOut[1][0],gOut[1][1],gOut[2][0],gOut[2][1],gOut[3][0],gOut[3][1]);
    ctx.strokeStyle=dec>0.1?pal.pine:pal.hairline; ctx.lineWidth=2.3; ctx.stroke();
    drawArrow(550,228,0,6,dec>0.1?pal.pine:pal.muted);
    if(dec>0.1){
      const op=bezierPt(...gOut,(animT*0.85)%1);
      drawGlow(op[0],op[1],4,pal.pine,pal.bg);
    }
    drawPill(516,272,tr('新抓取轨迹','Fresh grasp'),dec>0.1?pal.pineSoft:pal.bgSub,dec>0.1?pal.pine:pal.muted,dec>0.1?pal.pine:pal.hairline,'center');
    ctx.restore();
  }

  /* ---------- MODE 2-B: Qwen 27B Scene Isolation Gate + Top-Down 2D Contact-Shift Blueprint ---------- */
  function drawMemoryQwen(pal){
    drawBackdrop(pal,tr('FIG 03 · 场景站位隔离与 6-DoF 腕部接触偏置矢量','FIG 03 · SCENE ISOLATION & 6-DOF WRIST CONTACT-SHIFT VECTOR'));
    const shift=smooth.shift, rec=smooth.recall;

    // 1. Left Column: Dual-Vault Isolation Gate (x=18..208)
    ctx.save();
    // Track A: scene:310 (Isolated Pose)
    ctx.fillStyle=pal.pine; ctx.font=`600 10.5px ${MONO}`; ctx.textAlign='left';
    ctx.fillText('scene:310',20,62);
    ctx.fillStyle=pal.ink; ctx.font=`600 11.5px ${SANS}`;
    ctx.fillText(tr('书桌站位卡','Desk pose'),88,62);

    ctx.strokeStyle=rec>0.1?pal.pine:pal.hairline; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(20,82); ctx.lineTo(224,82); ctx.stroke();
    drawArrow(227,82,0,5.5,rec>0.1?pal.pine:pal.muted);
    if(rec>0.1){
      const sp=lerp(20,222,(animT*0.78)%1);
      drawGlow(sp,82,3.5,pal.pine,pal.bg);
    }
    // Rejected cross-task leakage fork (blocked by shield!)
    ctx.strokeStyle=pal.rust; ctx.setLineDash([3,3]); ctx.lineWidth=1.3;
    ctx.beginPath(); ctx.moveTo(56,82); ctx.bezierCurveTo(78,82,84,118,108,118); ctx.stroke();
    ctx.setLineDash([]);
    // Vertical crimson shield bar
    ctx.strokeStyle=pal.rust; ctx.lineWidth=2.6;
    ctx.beginPath(); ctx.moveTo(112,106); ctx.lineTo(112,130); ctx.stroke();
    ctx.fillStyle=pal.rust; ctx.font=`600 10px ${MONO}`;
    ctx.fillText(tr('× 306 · 0 串台','× 306 · 0 leak'),120,122);

    // Track B: global Contact Bias + 2-Fail Auto-Retire Gauge
    ctx.fillStyle=pal.goldInk; ctx.font=`600 10.5px ${MONO}`;
    ctx.fillText('global',20,174);
    ctx.fillStyle=pal.ink; ctx.font=`600 11.5px ${SANS}`;
    ctx.fillText(tr('腕部接触偏置','Wrist offset'),70,174);

    ctx.strokeStyle=shift>0.1?pal.gold:pal.hairline; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(20,194); ctx.lineTo(224,194); ctx.stroke();
    drawArrow(227,194,0,5.5,shift>0.1?pal.gold:pal.muted);
    if(shift>0.1){
      const gp=lerp(20,222,(animT*0.86+0.4)%1);
      drawGlow(gp,194,3.5,pal.gold,pal.bg);
    }

    // 2-Fail Auto-Retire Health Meter (compact architectural gauge)
    ctx.fillStyle=pal.muted; ctx.font=`600 9.8px ${MONO}`;
    ctx.fillText(tr('失效计数 · 连错 2 次停用','FAIL METER · RETIRE AT 2'),20,224);
    for(let s=0;s<2;s++){
      rr(20+s*46,236,40,10,4);
      ctx.fillStyle=pal.pineSoft; ctx.fill();
      ctx.strokeStyle=pal.pine; ctx.lineWidth=1; ctx.stroke();
    }
    ctx.fillStyle=pal.pine; ctx.font=`600 10px ${MONO}`;
    ctx.fillText('0/2 OK',118,244);

    // Vertical divider before Right Blueprint
    ctx.strokeStyle=pal.hairline; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(228,44); ctx.lineTo(228,318); ctx.stroke();
    ctx.restore();

    // 2. Right Top-Down 2D Wrist Contact-Shift Blueprint (x=236..562, y=42..224)
    const bpX=240, bpY=46, bpW=320, bpH=172;
    ctx.save();
    rr(bpX,bpY,bpW,bpH,8);
    ctx.fillStyle=pal.bgSub; ctx.fill();
    ctx.strokeStyle=pal.hairline; ctx.lineWidth=1; ctx.stroke();

    // Blueprint title
    ctx.fillStyle=pal.muted; ctx.font=`600 9.8px ${MONO}`; ctx.textAlign='left';
    ctx.fillText(tr('俯视物理接触面 · BOOK #310','TOP-DOWN CONTACT PLANE · BOOK #310'),bpX+12,bpY+16);

    // Draw Hardcover Book rotated slightly (-5 deg)
    const bookCx=bpX+160, bookCy=bpY+96, bw=158, bh=96;
    ctx.save();
    ctx.translate(bookCx,bookCy);
    ctx.rotate(-0.08);
    // Soft shadow
    rr(-bw/2+4,-bh/2+5,bw,bh,6); ctx.fillStyle=pal.dark?'rgba(0,0,0,0.35)':'rgba(28,26,22,0.08)'; ctx.fill();
    // Book body
    rr(-bw/2,-bh/2,bw,bh,5); ctx.fillStyle=pal.bookFill; ctx.fill();
    ctx.strokeStyle=pal.bookEdge; ctx.lineWidth=1.5; ctx.stroke();
    // Spine groove on left
    ctx.strokeStyle=pal.hairline; ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.moveTo(-bw/2+14,-bh/2+2); ctx.lineTo(-bw/2+14,bh/2-2); ctx.stroke();

    // Slippery right-edge hazard zone (diagonal red hatching)
    ctx.save();
    rr(bw/2-26,-bh/2+2,24,bh-4,3);
    ctx.fillStyle=pal.rustSoft; ctx.fill();
    ctx.clip();
    ctx.strokeStyle=pal.rust; ctx.lineWidth=1; ctx.globalAlpha=0.45;
    for(let h=-bh;h<bh*2;h+=7){
      ctx.beginPath(); ctx.moveTo(bw/2-30,h); ctx.lineTo(bw/2+4,h-26); ctx.stroke();
    }
    ctx.restore();

    // Solid Center-of-Mass Grasp Zone (soft emerald ellipse)
    ctx.fillStyle=pal.pineSoft; ctx.strokeStyle=pal.pine; ctx.lineWidth=1.2; ctx.setLineDash([3,3]);
    ctx.beginPath(); ctx.ellipse(-10,-2,28,22,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.setLineDash([]);

    // Ghost Gripper (Trial 1 Slip on right edge)
    const gx0=bw/2-13, gy0=6;
    ctx.strokeStyle=pal.rust; ctx.lineWidth=1.4; ctx.setLineDash([3,2]);
    rr(gx0-10,gy0-22,20,7,2); ctx.stroke();
    rr(gx0-10,gy0+15,20,7,2); ctx.stroke();
    ctx.setLineDash([]);

    // Animated Real Gripper shifting inward via Δx -3.5 cm, Δz -1.2 cm
    const gx1=-10, gy1=-2;
    const gx=lerp(gx0,gx1,shift), gy=lerp(gy0,gy1,shift);
    const clampGap=lerp(18,12,smooth.verify);

    // Bold Displacement Vector Arrow
    if(shift>0.06){
      ctx.strokeStyle=pal.pine; ctx.lineWidth=2.3;
      ctx.beginPath(); ctx.moveTo(gx0-4,gy0); ctx.lineTo(gx+10,gy); ctx.stroke();
      const angV=Math.atan2(gy-gy0,gx-gx0);
      drawArrow(gx+6,gy,angV,7,pal.pine);
    }

    // Solid Dual-Finger Gripper Footprint
    ctx.fillStyle=shift>0.3?pal.pine:pal.ink;
    rr(gx-11,gy-clampGap-7,22,7,2.5); ctx.fill();
    rr(gx-11,gy+clampGap,22,7,2.5); ctx.fill();
    drawGlow(gx,gy,3.5,shift>0.3?pal.pine:pal.gold,pal.bg);
    ctx.restore();

    // Callouts inside blueprint
    ctx.fillStyle=pal.rust; ctx.font=`600 9.8px ${SANS}`; ctx.textAlign='right';
    ctx.fillText(tr('边缘打滑区','Slip edge'),bpX+bpW-10,bpY+158);
    drawPill(bpX+92,bpY+154,'Δx −3.5 cm · Δz −1.2 cm',shift>0.2?pal.pineSoft:pal.bg,shift>0.2?pal.pine:pal.muted,shift>0.2?pal.pine:pal.hairline,'center');
    ctx.restore();

    // 3. Bottom Live Wrist-Tracking Oscilloscope Waveform (x=240..560, y=234..316)
    const wx=240, wy=234, ww=320, wh=80;
    ctx.save();
    rr(wx,wy,ww,wh,8);
    ctx.fillStyle=pal.bg; ctx.fill();
    ctx.strokeStyle=pal.hairline; ctx.lineWidth=1; ctx.stroke();

    ctx.fillStyle=pal.muted; ctx.font=`600 9.8px ${MONO}`; ctx.textAlign='left';
    ctx.fillText(tr('腕图随动波形 · 零输入验收','WRIST TRACKING · ZERO-INPUT VERIFY'),wx+10,wy+15);
    ctx.fillStyle=pal.pine; ctx.textAlign='right';
    ctx.fillText('99.85% · Q = 2/6',wx+ww-10,wy+15);

    // Live scrolling stability curve
    ctx.beginPath();
    const pts=48;
    for(let i=0;i<=pts;i++){
      const px=wx+12+(i/pts)*(ww-24);
      const t=i/pts;
      const noise=shift>0.3?(Math.sin(t*18-animT*4.5)*2.2+Math.cos(t*9-animT*3)*1.2):(Math.sin(t*24-animT*5)*12);
      const py=wy+48+(shift>0.3?-4:6)+noise;
      if(i===0)ctx.moveTo(px,py); else ctx.lineTo(px,py);
    }
    ctx.strokeStyle=shift>0.3?pal.pine:pal.rust; ctx.lineWidth=2; ctx.stroke();
    ctx.restore();
  }

  function renderReadout(){
    if(!readout)return;
    const fold=mode===2&&qwen, qProbe=mode===1&&qwen;
    const key=[mode,phase,habit,qwen,choice,document.documentElement.lang].join('|');
    if(readout.dataset.key===key)return;
    readout.dataset.key=key;
    if(mode===0){
      const cut=phase>0;
      readout.innerHTML=`
        <span class="mr-item"><i class="mr-dot ${cut?'cut':''}"></i>${tr('中断围栏','Fence')}: <b>${cut?'8 ms · #82–84 撤销':'30 Hz 流式输出'}</b></span>
        <span class="mr-item"><i class="mr-dot ${phase>=2?'':'warn'}"></i>${tr('改向延迟','Latency')}: <b>864 ms</b></span>
        <span class="mr-item">${tr('作用域','Scope')}: <b>${habit?tr('写入长期偏好','Save habit'):tr('仅本局','Episode only')}</b></span>`;
    }else if(mode===1){
      readout.innerHTML=`
        <span class="mr-item"><i class="mr-dot ${phase===1?'warn':''}"></i>${qProbe?tr('中文提问','CN Probe'):'Tape()'}: <b>${phase===1?tr('打开中 · 1/2','OPEN · 1/2'):phase>=2?tr('已销毁 · +0 tok','FREED · +0 tok'):tr('监测中','WATCHING')}</b></span>
        <span class="mr-item">${tr('回传','Handoff')}: <b>${phase>=2?(choice?tr(qProbe?'右绕行':'右碗',qProbe?'Right detour':'Right bowl'):tr(qProbe?'左绕行':'左碗',qProbe?'Left detour':'Left bowl')):tr('等待触发','Standby')}</b></span>
        <span class="mr-item">${tr('准率','Accuracy')}: <b>${qProbe?'19/20 · 9/9':'79/100 零输入'}</b></span>`;
    }else if(fold){
      readout.innerHTML=`
        <span class="mr-item"><i class="mr-dot"></i>${tr('隔离','Isolation')}: <b>scene:310 (0 串台)</b></span>
        <span class="mr-item"><i class="mr-dot warn"></i>${tr('控制偏置','Offset')}: <b>Δx −3.5 cm · Δz −1.2 cm</b></span>
        <span class="mr-item">${tr('实测','Result')}: <b>Q = 2/6 · 随动 99.85%</b></span>`;
    }else{
      readout.innerHTML=`
        <span class="mr-item"><i class="mr-dot"></i>${tr('状态空间','State')}: <b>GDN 常量递归 O(1)</b></span>
        <span class="mr-item"><i class="mr-dot warn"></i>${tr('召回','Recall')}: <b>${tr('右柜中层局部快照','Right-mid drawer crop')}</b></span>
        <span class="mr-item">${tr('执行','Grasp')}: <b>${tr('复用位置 · 动作现算','Reuse loc · fresh grasp')}</b></span>`;
    }
  }

  function renderCanvas(progress,gate,decode,verify){
    if(!ctx)return;
    ensureCanvasSize();
    const tCut=phase>0?1:0;
    const tDec=phase>=2?Math.max(0.68,decode):0;
    const tAsk=phase===1?1:0;
    const tRes=phase>=2?1:0;
    const tRec=phase>=1?1:0;
    const tShift=phase>=2?1:(phase===1?0.25:0);
    const tVer=phase===3?Math.max(0.4,verify):0;
    const k=motion.matches?1:0.14;
    smooth.cut=lerp(smooth.cut,tCut,k);
    smooth.decode=lerp(smooth.decode,tDec,k);
    smooth.ask=lerp(smooth.ask,tAsk,k);
    smooth.resolved=lerp(smooth.resolved,tRes,k);
    smooth.recall=lerp(smooth.recall,tRec,k);
    smooth.shift=lerp(smooth.shift,tShift,k);
    smooth.verify=lerp(smooth.verify,tVer,k);

    const pal=palette();
    if(mode===0)drawSteering(pal);
    else if(mode===1)drawProbing(pal);
    else if(qwen)drawMemoryQwen(pal);
    else drawMemoryOra(pal);

    const fold=mode===2&&qwen, qProbe=mode===1&&qwen;
    const fill=$('#state-fill');
    if(fill)fill.style.width=(clamp(progress)*100).toFixed(1)+'%';
    set('state-name',fold?tr('场景隔离 · 连错停用','Isolated · auto-retire'):qProbe?tr('提问准率 19/20 · 9/9','19/20 acc · 9/9 prec'):tr('递归状态 · GDN','GDN state'));
    set('cache-name',fold||qProbe?tr('折叠窗口 · Token 轨道','Folded window · tokens'):tr('注意力缓存 · KV 轨道','Attention KV · tokens'));
    renderReadout();
  }

  /* ---------- Interactive Token Strip ---------- */
  function slot(parent){
    const b=document.createElement('button');
    b.disabled=true;
    b.onpointermove=e=>tooltip(e,b.dataset.tip);
    b.onpointerleave=b.onblur=()=>tooltip(null,'');
    b.onfocus=b.onclick=()=>{
      const r=b.getBoundingClientRect();
      tooltip({clientX:r.x,clientY:r.y},b.dataset.tip);
    };
    parent.append(b);return b;
  }
  const cells=Array.from({length:26},()=>slot(rail));
  const isolated=Array.from({length:4},()=>slot($('#probe-tokens')));
  function tip(kind,index){
    const names={
      prompt:tr('任务指令 · 固定在缓存开头','Task prompt · pinned at the front of the cache'),
      obs:tr('相机观测 · 只保留最近几帧','Camera observation · recent frames only'),
      memory:mode===1?tr('操作者回答 · 仅此项回到主缓存','Operator answer · the only probe token kept'):
        tr('记忆条目 · 来自早期画面或偏好卡','Memory item · earlier view or saved rule'),
      action:tr('已解码动作块 · 发往机械臂','Decoded action chunk · sent to the arm'),
      evict:tr('已释放的旧观测 · 防止缓存无限增长','Evicted old frame · keeps context bounded'),
      prune:tr('已回滚的旧分支 · 点选后从主缓存移除','Rolled-back branch · removed after redirect'),
      tape:tr('独立旁路 Tape() · 仅用于提问检查，用完即清空','Isolated Tape() · used for probe checks, then freed')
    };
    return (index?index+' · ':'')+names[kind];
  }
  function paintLane(buttons,list){
    buttons.forEach((b,i)=>{
      const kind=list[i];b.disabled=!kind;
      if(!kind){b.className='';b.dataset.tip='';b.removeAttribute('aria-label');return}
      b.className=kind;b.dataset.tip=tip(kind,i+1);b.setAttribute('aria-label',b.dataset.tip);
    });
  }
  function tokens(gate,decode,verify){
    const out=['prompt','prompt'];
    if(mode===0){
      const cut=phase>0,done=phase>1,steps=Math.min(5,1+Math.floor((time-clip.marks[0])/2.2));
      for(let i=0;i<steps;i++)out.push(i<steps-1?'evict':'obs');
      for(let i=0;i<4;i++)out.push(cut?'prune':'action');
      if(cut)out.push('obs','memory');
      if(done)for(let i=0;i<Math.ceil(decode*5);i++)out.push('action');
      if(phase===3)for(let i=0;i<Math.ceil(verify*2);i++)out.push('obs');
      paintLane(isolated,[]);
    }else if(mode===1){
      out.push('obs','obs');
      if(phase===1)paintLane(isolated,['obs','tape','tape',gate>.55?'tape':''].filter(Boolean));
      else paintLane(isolated,[]);
      if(phase>=2){
        out.push('memory');
        for(let i=0;i<Math.ceil(decode*4);i++)out.push('action');
      }
      if(phase===3)out.push('obs');
    }else{
      if(qwen){
        out.push('evict','evict','memory','memory','obs');
        if(phase>=1)out.push('memory');
        if(phase>=2)for(let i=0;i<Math.ceil(decode*4);i++)out.push('action');
        if(phase===3)out.push('obs');
      }else{
        out.push('evict','evict','evict','memory','obs');
        if(phase>=1)out.push('memory');
        if(phase>=2)for(let i=0;i<Math.ceil(decode*5);i++)out.push('action');
        if(phase===3)out.push('obs');
      }
      paintLane(isolated,[]);
    }
    paintLane(cells,out);
  }

  function narration(){
    const pro=mode===1,transfer=mode===2,fold=transfer&&qwen,qProbe=pro&&qwen;
    const endChoice=choice?tr(qProbe?'右绕行':'右碗',qProbe?'right detour':'right bowl'):tr(qProbe?'左绕行':'左碗',qProbe?'left detour':'left bowl');
    const lines=fold?[
      ['首轮把验过的站位和避坑偏置写进 SQLite。','Trial 1 writes verified poses and miss offsets to SQLite.'],
      ['第 2 轮零输入读取场景站位，跨任务不串台。','Trial 2 loads scene poses with zero input and zero cross-task leakage.'],
      ['把抓空与成功经验直接写成 6-DoF 腕部控制偏置。','Write verified records directly into 6-DoF wrist-servo offsets.'],
      ['随动和夹力检查通过（Q = 2/6）；失效条目连错 2 次自动停用。','Verified zero-input hold (Q = 2/6); stale cards retire after 2 fails.']
    ]:qProbe?[
      ['底盘遇障或深度无效时，先由本地控制器自己重试。','On occlusion or invalid depth, the local controller retries first.'],
      ['确认卡住后，临时开一段中文对话过滤遮挡并给出二选一问题。','When still stuck, open a temporary Chinese prompt with two clear choices.'],
      ['收到回答后立刻清掉临时对话，不占主窗口。','Clear the temporary dialogue right after the answer; zero tokens added to main window.'],
      ['中文提问判断实测准率 19/20，精确率 9/9。','Chinese probing benchmark: 19/20 accuracy and 9/9 precision.']
    ]:mode===0?[
      ['操作者框选红果，右臂开始抓取。','The operator marks the red fruit. The right arm picks it up.'],
      ['模拟改道，撤销未发出的动作。','Simulated redirect. Cancel the pending commands.'],
      ['解码新目标，右臂转向粉碗。','Decode the new target and move to the pink bowl.'],
      ['检查果实位置与夹爪开合。','Check the placement and gripper opening.']
    ]:pro?[
      ['已选中红果，尚未说明用哪个碗。','The fruit is known. The bowl is unspecified.'],
      ['在独立上下文中判断是否需要提问。','Test for ambiguity in an isolated context.'],
      ['收到回答，左臂开始抓取。','The answer grounds the next grasp.'],
      ['核对放置位置，保存偏好。','Check placement and retain the preference.']
    ]:[
      ['搜索时记下相邻抽屉里的物品。','Save an incidental view during search.'],
      ['新任务匹配到先前的抽屉快照。','The next request matches a saved drawer view.'],
      ['根据当前画面重新定位把手。','Locate the handle again in the current view.'],
      ['回到目标抽屉，检查抓取结果。','Return to the remembered drawer and check the grasp.']
    ];
    const trace=mode===0?[
      ['原录像中，操作者在抓取前框选红果，机械臂朝紫碗方向推进。','The recorded box selects the red fruit as the arm starts toward the purple bowl.'],
      ['点选粉碗触发 8 ms 中断围栏，撤销待执行动作块 82–84，实测 864 ms 完成改向。','Click on pink triggers the 8 ms cancel fence, pruning chunks 82–84 for an 864 ms redirect.'],
      ['新观测与点选一同输入冻结策略，5 个 FSQ 码解出下一段改向轨迹。','The frozen policy reads the view and point. Five FSQ codes specify the redirected chunk.'],
      ['红果稳妥落入粉碗。检查下一局是否仍应沿用这个目标偏好。','The fruit lands in the pink bowl. Check whether this target should persist across episodes.']
    ]:qProbe?[
      ['先过滤自遮挡和无效深度，避免误问。','Filter self-occlusion and invalid depth first to avoid false questions.'],
      ['本地重试仍卡住时才开临时对话，每局最多问 2 次。','Only open a temporary dialogue after retries stall; max 2 questions per episode.'],
      ['操作者选定'+endChoice+'，临时对话立刻清空，方向约束交给控制器。','Operator selects '+endChoice+'. Temporary dialogue is cleared and direction passes to the controller.'],
      ['独立中文提问评测 19/20 准确、9/9 精确，主滑动窗口新增对话词元为 0。','19/20 accuracy and 9/9 precision on Chinese probing; 0 dialogue tokens added to main window.']
    ]:pro?[
      ['左碗和右碗都符合要求，仅靠相机画面无法判断用户偏好。','Both bowls are valid. Camera views alone cannot resolve the user preference.'],
      ['在独立 Tape() 旁路检查歧义，机器向操作者发问“放哪个碗？”','Isolated Tape() checks for missing preference and asks “Which bowl should I use?”'],
      ['操作者选择'+endChoice+'，独立探测上下文立即释放，主缓存 0 污染。','Selected '+endChoice+'. The probe context is immediately freed with 0 main-KV leakage.'],
      ['核对腕部画面和夹爪状态，下一局可零输入沿用这个偏好。','Check the wrist view and gripper. The saved preference guides future episodes with zero input.']
    ]:fold?[
      ['右侧为真实 route-310 第 2 轮录像（R1-Memory.mp4），全程 0 人工输入、0 提问。','Right: real route-310 trial 2 recording (R1-Memory.mp4) with 0 human inputs or questions.'],
      ['scene 站位卡严格按场景隔离（310 → 306 实测 0 串台），global 偏置卡跨轮复用。','Scene pose cards stay isolated (0 leakage 310 → 306); global bias cards transfer across trials.'],
      ['抓空与成功记录直接转成腕部接触偏移（±3.5 cm），而不只是写进纯文本提示。','Verified misses and holds update wrist contact offsets (±3.5 cm) instead of staying plain text.'],
      ['腕图随动与夹力检查通过才写库；错配旧条目连错 2 次自动停用并回退默认。','Verified by wrist tracking and gripper resistance; stale cards retire after 2 consecutive fails.']
    ]:[
      ['Ora 在搜索卷笔刀时看到了马克笔，保存局部快照。','Ora sees the marker while looking for a sharpener and saves a crop.'],
      ['任务变为寻找马克笔。记忆检索返回右边柜子的中层抽屉。','The marker is requested. Retrieval points to the middle drawer on the right.'],
      ['用当前观测核对抽屉和把手，再接近目标。','Verify the drawer and handle against the live view before reaching.'],
      ['复用的是物品位置。抓取动作由当前画面重新生成。','Reuse the location. Generate a fresh grasp from the current view.']
    ];
    set('step-note',tr(...lines[phase]));
    set('stage-id',String(phase+1).padStart(2,'0')+' / 04');
    set('explanation',tr(...trace[phase]));
    set('state-change',mode===0?
      (habit?tr('写入偏好 · 红果 → 粉碗','Commit rule · red fruit → pink bowl'):tr('仅本局有效 · 不写入偏好','Episode only · no preference write')):
      qProbe?(phase===1?tr('中文提问 · 准率 19/20','CN Probe · 19/20 acc'):tr('主滑动窗口新增词元 0','Main window · 0 probe tokens')):
      pro?(phase===1?'Tape() · 1/2':tr('主缓存新增探测词元 0','Main KV · 0 probe tokens')):
      fold?tr('零输入 Q = 2/6 · 连错 2 次停用','Zero-input Q = 2/6 · auto-retire'):tr('抽屉快照 · 右柜中层','Saved view · middle drawer on the right'));
    set('framing',fold?tr('R1 录像 ↗','R1 scene ↗'):tr('Ora 录像 ↗','Ora scene ↗'));
    [...marks.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===phase));
    show('probe-lane',pro);
    show('answers',pro&&phase===1);
    if(mode!==2||phase===0)crop.hidden=true;
  }

  function paint(){
    const [a,b,d,v]=clip.marks;
    const progress=clamp((time-a)/(clip.end-a));
    const gate=clamp((time-b)/(d-b)), decode=clamp((time-d)/Math.min(.9,v-d)), verify=clamp((time-v)/.58);
    const next=time<b?0:time<d?1:time<v?2:3;
    if(phase!==next){phase=next;narration()}
    seek.value=time;
    set('loop-time',time.toFixed(2)+' s');
    const simulated=mode===0&&phase===1;
    const [pin,x,y]=simulated?[b+.3,.236,.453]:clip.pin,[l,t,w,h]=clip.view;
    reticle.classList.toggle('simulated',simulated);
    reticle.hidden=Math.abs(time-pin)>.67||pane.classList.contains('full')||failed;
    if(!reticle.hidden){
      reticle.style.left=100*(x-l)/w+'%';reticle.style.top=100*(y-t)/h+'%';
      reticle.style.scale=motion.matches?'1':String(.9+Math.abs(time-pin)*.6);
    }
    renderCanvas(progress,gate,decode,verify);
    const stamp=[mode,phase,habit,qwen,choice,Math.floor((time-a)*3),Math.floor(gate*3),Math.ceil(decode*5),Math.ceil(verify*3)].join('/');
    if(stamp!==rail.dataset.stamp){tokens(gate,decode,verify);rail.dataset.stamp=stamp}
  }

  function ambientLoop(now){
    if(!visible||document.hidden){ambientFrame=0;return}
    if(lastNow)animT+=Math.min(0.05,(now-lastNow)/1000);
    lastNow=now;
    if(!video.paused&&!video.seeking){
      time=video.currentTime;
      if(time>=clip.end){wantsPlay=false;sync();jump(clip.end)}
    }
    paint();
    if(!motion.matches)ambientFrame=requestAnimationFrame(ambientLoop);
    else ambientFrame=0;
  }
  function ensureAmbient(){
    if(ambientFrame||!visible||document.hidden)return;
    lastNow=performance.now();
    if(!motion.matches)ambientFrame=requestAnimationFrame(ambientLoop);
    else paint();
  }

  function jump(value){
    time=Math.max(clip.marks[0],Math.min(clip.end,value));
    if(ready)video.currentTime=time;
    paint();
  }
  function sync(){
    cancelAnimationFrame(frame);
    if(wantsPlay&&visible&&ready&&!document.hidden){
      video.playbackRate=rate;
      video.play().catch(e=>{if(e.name!=='AbortError'){wantsPlay=false;sync()}});
    }else video.pause();
    playButton(play,wantsPlay);
    ensureAmbient();
  }
  function step(value){wantsPlay=false;sync();jump(value)}
  function refresh(){
    phase=-1;rail.dataset.stamp='';if(readout)readout.dataset.key='';
    const names=tr(['输入','门控','解码','核验'],['Prefill','Gate trigger','Decode','Verified']);
    marks.replaceChildren(...names.map((name,i)=>{
      const b=document.createElement('button');b.textContent=name;
      b.onclick=()=>step(clip.marks[i]+(i===0?0:.12));return b;
    }));
    playButton(play,wantsPlay);paint();
  }
  function colorRail(){
    const [a,b,d,v]=clip.marks;
    const pct=t=>100*(t-a)/(clip.end-a)+'%';
    seek.style.setProperty('--rail','linear-gradient(90deg,#a3c1e0 '+pct(b)+',#f4cd5c '+pct(b)+' '+pct(d)+',#e6947a '+pct(d)+' '+pct(v)+',#a5c78e '+pct(v)+')');
  }
  function frameScene(){
    const base=activeClip();
    let [x,y,w,h]=base.view;
    if(ready&&video.videoWidth&&pane.clientHeight){
      const aspect=pane.clientWidth*video.videoHeight/(pane.clientHeight*video.videoWidth);
      const width=Math.min(w,h*aspect),height=width/aspect;
      x+=(w-width)/2;y+=(h-height)/2;w=width;h=height;
    }
    clip.view=[x,y,w,h];
    Object.assign(video.style,{width:100/w+'%',height:100/h+'%',left:-100*x/w+'%',top:-100*y/h+'%'});
  }
  let paneRaf=0;
  new ResizeObserver(()=>{cancelAnimationFrame(paneRaf);paneRaf=requestAnimationFrame(()=>{frameScene();paint()})}).observe(pane);

  function load(i){
    mode=i;const base=activeClip(i);clip={...base,marks:[...base.marks]};choice=0;ready=failed=false;crop.hidden=true;
    video.pause();time=clip.marks[0];seek.min=time;seek.max=clip.end;
    show('scope',mode===0);show('runtime-peek',mode===1||mode===2);
    document.querySelectorAll('#answers button').forEach(b=>b.setAttribute('aria-pressed','false'));
    frameScene();colorRail();
    video.poster='./'+(clip.posterDir||clip.dir)+clip.poster+'.jpg';
    video.src='./'+clip.dir+clip.src+'.mp4';
    video.preload=visible?'auto':'none';
    video.load();refresh();
  }
  video.onloadedmetadata=()=>{ready=true;frameScene();jump(time);sync()};
  video.onplaying=()=>ensureAmbient();
  video.onerror=()=>{
    failed=true;wantsPlay=false;sync();
    set('step-note',tr('当前浏览器无法播放录像，可拖动查看机制。','Video unavailable. Scrub to inspect the model.'));
  };
  function capture(){
    if(mode!==2||qwen||time<62||time>76||video.readyState<2||video.seeking)return;
    const w=video.videoWidth,h=video.videoHeight;
    const expanded=time>=62.7&&time<63.5;
    const [x,y,size]=expanded?[.716,.49,.15]:[.68,.64,.056];
    crop.getContext('2d').drawImage(video,w*x,h*y,w*size,w*size,0,0,112,112);
    crop.hidden=false;
  }
  video.ontimeupdate=video.onseeked=capture;
  choices('#modes',i=>{wantsPlay=!motion.matches;load(i)});
  choices('#scope',i=>{habit=!!i;refresh()});
  choices('#runtime-peek',i=>{qwen=!!i;if(mode===2)load(2);else refresh()});
  function intervene(answer){
    choice=answer;phase=-1;
    if(mode===0){
      const cut=time>=12&&time<=16?time:14.6;
      clip.marks[1]=cut;clip.marks[2]=cut+.864;
      colorRail();
    }
    wantsPlay=!motion.matches;
    jump(clip.marks[mode===1?2:1]+(motion.matches ? .34:.035));sync();
  }
  choices('#answers',intervene);
  trigger.onclick=()=>{
    if(mode===1){phase=-1;step(clip.marks[1]+.83)}
    else intervene(0);
  };
  $('#framing').onclick=e=>{
    e.currentTarget.setAttribute('aria-pressed',pane.classList.toggle('full'));paint();
  };
  seek.oninput=()=>step(+seek.value);
  play.onclick=()=>{
    if(time>=clip.end-.01)jump(clip.marks[0]);
    wantsPlay=!wantsPlay;sync();
  };
  speed.onclick=()=>{
    rate=rate===1 ? .5:rate===.5 ? .125:1;
    speed.textContent=rate===.125?'1/8×':rate+'×';video.playbackRate=rate;
  };
  motion.addEventListener('change',()=>{if(motion.matches)step(time);else ensureAmbient()});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)ensureAmbient();sync()});
  new MutationObserver(()=>paint()).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  for(const v of [$('#pi-video'),$('#drawer-film')].filter(Boolean))v.addEventListener('play',()=>{wantsPlay=false;sync()});
  new IntersectionObserver(([e])=>{
    visible=e.isIntersecting;
    if(visible){
      if(!ready&&video.preload==='none'){video.preload='auto';video.load()}
      paint();ensureAmbient();
    }else if(ambientFrame){
      cancelAnimationFrame(ambientFrame);ambientFrame=0;
    }
    sync();
  },{rootMargin:'60px'}).observe(root);
  load(0);onLanguage(refresh);
};
