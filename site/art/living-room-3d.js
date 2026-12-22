/* KINO room study. Metres, Y up, local +X forward. */
'use strict';
(() => {
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  function rng(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function canvasTex(w, h, draw, pixel = false) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    if (pixel) {
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
    } else {
      tex.anisotropy = 4;
    }
    return tex;
  }

  function roundedRect(w, h, r) {
    const s = new THREE.Shape();
    const hw = w / 2, hh = h / 2, rr = Math.min(r, hw, hh);
    s.moveTo(-hw + rr, -hh);
    s.lineTo(hw - rr, -hh);
    s.quadraticCurveTo(hw, -hh, hw, -hh + rr);
    s.lineTo(hw, hh - rr);
    s.quadraticCurveTo(hw, hh, hw - rr, hh);
    s.lineTo(-hw + rr, hh);
    s.quadraticCurveTo(-hw, hh, -hw, hh - rr);
    s.lineTo(-hw, -hh + rr);
    s.quadraticCurveTo(-hw, -hh, -hw + rr, -hh);
    return s;
  }

  function roundedBlock(w, h, d, r, bevel = 0.016) {
    const b = Math.min(bevel, w * 0.25, h * 0.25, d * 0.25, r * 0.72);
    const shape = roundedRect(Math.max(0.01, w - b * 2), Math.max(0.01, d - b * 2), Math.max(0.004, r - b));
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.004, h - b * 2),
      bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 5, curveSegments: 16,
    });
    geo.rotateX(-Math.PI / 2);
    geo.computeBoundingBox();
    geo.translate(0, -geo.boundingBox.min.y, 0);
    return geo;
  }

  /* Sculpted organic leaf blade with gentle downward arch */
  function createLeafGeometry(len, wid) {
    const segU = 10, segV = 4;
    const pos = [], idx = [];
    for (let i = 0; i <= segU; i++) {
      const u = i / segU;
      const profile = Math.sin(Math.pow(u, 0.75) * Math.PI);
      const yArch = Math.sin(u * Math.PI * 0.88) * len * 0.22 - u * u * len * 0.14;
      const z = u * len;
      for (let j = 0; j <= segV; j++) {
        const v = (j / segV) * 2 - 1;
        const x = v * (wid * 0.5) * profile;
        const cup = (v * v) * 0.018 * profile;
        pos.push(x, yArch + cup, z);
      }
    }
    const stride = segV + 1;
    for (let i = 0; i < segU; i++) {
      for (let j = 0; j < segV; j++) {
        const a = i * stride + j, b = a + 1, c = (i + 1) * stride + j, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  function shadowTexture(alpha = 0.28) {
    return canvasTex(256, 256, (c, w, h) => {
      const col = new THREE.Color(cssVar('--room-shadow') || '#241A10');
      const rgb = `${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)}`;
      const g = c.createRadialGradient(w / 2, h / 2, w * 0.06, w / 2, h / 2, w * 0.49);
      g.addColorStop(0, `rgba(${rgb},${alpha})`);
      g.addColorStop(0.54, `rgba(${rgb},${alpha * 0.40})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    });
  }

  function walnutFloorTexture(dark) {
    const rand = rng(109);
    const base = cssVar('--room-floor');
    const walnut = cssVar('--room-walnut');
    const walnutDark = cssVar('--room-walnut-dark');
    const walnutLight = cssVar('--room-walnut-light');
    return canvasTex(1024, 768, (c, w, h) => {
      const rows = 15, pitch = h / rows;
      c.fillStyle = base; c.fillRect(0, 0, w, h);
      for (let j = 0; j < rows; j++) {
        const y = j * pitch;
        const plankW = w / 2.5;
        for (let x = -rand() * plankW; x < w; x += plankW) {
          c.globalAlpha = dark ? 0.28 + rand() * 0.12 : 0.30 + rand() * 0.11;
          c.fillStyle = rand() < 0.5 ? walnut : walnutLight;
          c.fillRect(x, y, plankW, pitch);
          c.globalAlpha = dark ? 0.40 : 0.30;
          c.fillStyle = walnutDark;
          c.fillRect(x, y, plankW, 1.2);
          c.fillRect(x, y, 1.2, pitch);
          for (let i = 0; i < 18; i++) {
            c.globalAlpha = rand() * 0.08;
            c.strokeStyle = rand() < 0.6 ? walnutDark : '#fff7e8';
            c.lineWidth = 0.7 + rand() * 1.1;
            c.beginPath();
            const vy = y + pitch * rand();
            c.moveTo(x, vy);
            c.bezierCurveTo(x + plankW * 0.35, vy + (rand() - 0.5) * 3.5, x + plankW * 0.65, vy + (rand() - 0.5) * 3.5, x + plankW, vy);
            c.stroke();
          }
        }
      }
      c.save();
      c.filter = 'blur(24px)';
      if (dark) {
        const g = c.createRadialGradient(185, 165, 16, 185, 165, 340);
        g.addColorStop(0, 'rgba(255, 198, 122, 0.34)');
        g.addColorStop(0.55, 'rgba(240, 148, 72, 0.10)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g; c.fillRect(0, 0, w, h);
      } else {
        c.fillStyle = '#fff6e0'; c.globalAlpha = 0.48;
        c.transform(1, 0.22, -0.28, 1, 150, 130);
        c.beginPath(); c.roundRect(40, 20, 420, 290, [150, 150, 12, 12]); c.fill();
      }
      c.restore();
      c.globalAlpha = dark ? 0.44 : 0.20;
      const g1 = c.createLinearGradient(0, 0, 105, 0);
      g1.addColorStop(0, '#1c150e'); g1.addColorStop(1, 'transparent');
      c.fillStyle = g1; c.fillRect(0, 0, 105, h);
      const g2 = c.createLinearGradient(0, 0, 0, 90);
      g2.addColorStop(0, '#1c150e'); g2.addColorStop(1, 'transparent');
      c.fillStyle = g2; c.fillRect(0, 0, w, 90);
      c.globalAlpha = 1;
    });
  }

  function walnutFurnitureTexture() {
    const rand = rng(43);
    return canvasTex(512, 256, (c, w, h) => {
      c.fillStyle = cssVar('--room-walnut'); c.fillRect(0, 0, w, h);
      for (let i = 0; i < 65; i++) {
        c.globalAlpha = 0.08 + rand() * 0.11;
        c.fillStyle = rand() < 0.65 ? cssVar('--room-walnut-dark') : cssVar('--room-walnut-light');
        c.fillRect(0, rand() * h, w, 1 + rand() * 3.2);
      }
      c.globalAlpha = 1;
    });
  }

  function wovenRugTexture(dark) {
    const rand = rng(88);
    return canvasTex(512, 384, (c, w, h) => {
      c.fillStyle = cssVar('--room-rug'); c.fillRect(0, 0, w, h);
      c.strokeStyle = dark ? 'rgba(255,245,230,0.038)' : 'rgba(60,44,28,0.042)';
      c.lineWidth = 1.4;
      for (let y = 6; y < h; y += 7) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
      for (let x = 8; x < w; x += 12) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
      c.strokeStyle = dark ? 'rgba(236,232,224,0.16)' : 'rgba(28,26,24,0.15)';
      c.lineWidth = 3.0; c.strokeRect(20, 20, w - 40, h - 40);
      c.strokeStyle = dark ? 'rgba(122,176,156,0.18)' : 'rgba(54,92,78,0.16)';
      c.lineWidth = 1.6; c.strokeRect(30, 30, w - 60, h - 60);
      for (let i = 0; i < 1400; i++) {
        c.fillStyle = dark ? '#fff4e0' : '#4a3724';
        c.globalAlpha = rand() * 0.032;
        c.fillRect(rand() * w, rand() * h, 2, 2);
      }
      c.globalAlpha = 1;
    });
  }

  function galleryPrintTexture(dark) {
    return canvasTex(300, 380, (c, w, h) => {
      c.fillStyle = dark ? '#242220' : '#f7f5f0'; c.fillRect(0, 0, w, h);
      c.fillStyle = dark ? '#3c3935' : '#23211f';
      c.beginPath(); c.arc(150, 175, 76, Math.PI, 0); c.lineTo(226, 290); c.lineTo(74, 290); c.closePath(); c.fill();
      c.fillStyle = dark ? '#d8d2c7' : '#f7f5f0';
      c.beginPath(); c.arc(150, 155, 34, 0, Math.PI * 2); c.fill();
      c.fillStyle = dark ? '#587d6e' : '#466859';
      c.fillRect(58, 286, 184, 14);
    });
  }

  function archWindowTexture(dark) {
    return canvasTex(256, 360, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      if (dark) { g.addColorStop(0, '#1d2233'); g.addColorStop(0.65, '#333447'); g.addColorStop(1, '#54443b'); }
      else { g.addColorStop(0, '#fff2d6'); g.addColorStop(0.55, '#fff9ec'); g.addColorStop(1, '#ffe4b8'); }
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      if (dark) {
        c.fillStyle = 'rgba(255, 224, 168, 0.75)';
        c.beginPath(); c.arc(178, 92, 15, 0, Math.PI * 2); c.fill();
      } else {
        c.fillStyle = 'rgba(255, 255, 255, 0.65)';
        c.beginPath(); c.arc(140, 110, 68, 0, Math.PI * 2); c.fill();
      }
    });

  }
  function createBookMesh(coverHex, bookmarkHex) {
    const g = new THREE.Group();
    const coverMat = new THREE.MeshStandardMaterial({ color: coverHex, roughness: 0.54 });
    const pageMat = new THREE.MeshStandardMaterial({ color: '#f8f4ea', roughness: 0.86 });
    const bandMat = new THREE.MeshStandardMaterial({ color: '#f3e5c8', roughness: 0.45 });
    const ribMat = new THREE.MeshStandardMaterial({ color: bookmarkHex, roughness: 0.44 });

    const bottom = new THREE.Mesh(roundedBlock(0.22, 0.008, 0.16, 0.006, 0.002), coverMat);
    bottom.castShadow = bottom.receiveShadow = true; g.add(bottom);
    const pages = new THREE.Mesh(new THREE.BoxGeometry(0.204, 0.028, 0.146), pageMat);
    pages.position.set(0.005, 0.022, 0); pages.castShadow = true; g.add(pages);
    const spine = new THREE.Mesh(roundedBlock(0.018, 0.044, 0.16, 0.006, 0.002), coverMat);
    spine.position.set(-0.102, 0, 0); spine.castShadow = true; g.add(spine);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.008, 0.06), bandMat);
    band.position.set(-0.102, 0.022, 0); g.add(band);
    const top = new THREE.Mesh(roundedBlock(0.22, 0.008, 0.16, 0.006, 0.002), coverMat);
    top.position.set(0, 0.036, 0); top.castShadow = top.receiveShadow = true; g.add(top);

    if (bookmarkHex) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.004, 0.062), ribMat);
      rib.position.set(0.04, 0.024, 0.092); rib.rotation.x = 0.22; g.add(rib);
    }
    return { group: g, coverMat };
  }


  const _uAxis = new THREE.Vector3(0, 1, 0);
  const _vA = new THREE.Vector3(), _vB = new THREE.Vector3();


  function orientSegment(mesh, from, to) {
    _vA.subVectors(to, from);
    const len = _vA.length();
    mesh.position.copy(from).addScaledVector(_vA, 0.5);
    mesh.scale.set(1, Math.max(0.001, len), 1);
    if (len > 1e-5) mesh.quaternion.setFromUnitVectors(_uAxis, _vA.normalize());
  }

  function solveTwoBoneIK(shoulder, target, L1, L2, elbowHintDir) {
    _vB.subVectors(target, shoulder);
    const rawDist = _vB.length();
    const d = clamp(rawDist, Math.abs(L1 - L2) + 0.02, L1 + L2 - 0.008);
    const dir = _vB.clone().normalize();
    const cosA = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
    const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
    // Project hint perpendicular to shoulder->target vector
    const bend = elbowHintDir.clone().addScaledVector(dir, -elbowHintDir.dot(dir));
    if (bend.lengthSq() < 1e-5) bend.set(0, -1, 0);
    bend.normalize();
    const elbow = shoulder.clone()
      .addScaledVector(dir, L1 * cosA)
      .addScaledVector(bend, L1 * sinA);
    const wrist = shoulder.clone().addScaledVector(dir, d);
    return { elbow, wrist };
  }

  // Offset a subdivided box from a smaller core along its rounded normals.
  function shell(w,h,d,r) {
    const geo=new THREE.BoxGeometry(w,h,d,14,14,14);
    const pos=geo.attributes.position, normals=geo.attributes.normal;
    const half=new THREE.Vector3(w/2-r,h/2-r,d/2-r);
    const low=half.clone().negate(), p=new THREE.Vector3(), q=p.clone();
    for(let i=0;i<pos.count;i++){
      p.fromBufferAttribute(pos,i);
      q.copy(p).clamp(low,half);
      p.sub(q).normalize();
      normals.setXYZ(i,p.x,p.y,p.z);
      q.addScaledVector(p,r);
      pos.setXYZ(i,q.x,q.y,q.z);
    }
    return geo;
  }
  function kino(shTex) {
    const root=new THREE.Group();
    const V=THREE.Vector3;
    const material=(color,roughness=.36,metalness=.05)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
    const pearl=material('#f2f1ec',.43), joint=material('#2b2d31',.31,.42);
    const seam=material('#d6d4cd'), metal=material('#c2bfb7',.32,.56);
    const navy=material('#122039',.13,.42), glass=material('#10131b',.12,.28);
    const glint=new THREE.MeshBasicMaterial({color:'#bed7d4'});
    function part(parent,geo,mat,x,y,z) {
      const m=new THREE.Mesh(geo,mat);
      m.position.set(x,y,z);
      m.castShadow=m.receiveShadow=true;
      parent.add(m);
      return m;
    }
    function axle(parent,x,y,z,r,d,mat,axis='z') {
      const m=part(parent,new THREE.CylinderGeometry(r,r,d,36),mat,x,y,z);
      if(axis==='z')m.rotation.x=Math.PI/2;
      if(axis==='x')m.rotation.z=Math.PI/2;
      return m;
    }
    function lens(parent,x,y,z,r) {
      axle(parent,x,y,z,r,.004,joint,'x');
      axle(parent,x+.002,y,z,.78*r,.004,navy,'x');
      part(parent,new THREE.SphereGeometry(r*.19,10,8),glint,x+.004,y+r*.3,z+r*.31);
    }
    const shadow=part(root,new THREE.PlaneGeometry(1.04,1.04),new THREE.MeshBasicMaterial({map:shTex,transparent:true,depthWrite:false}),0,.014,0);
    shadow.rotation.x=-Math.PI/2;shadow.castShadow=false;
    const ring=part(root,new THREE.RingGeometry(.395,.403,96),new THREE.MeshBasicMaterial({color:'#fff0b4',transparent:true,depthWrite:false}),0,.017,0);
    ring.rotation.x=-Math.PI/2; ring.castShadow=false;
    for(const x of [-.16,.16])for(const z of [-.165,.165])axle(root,x,.049,z,.047,.06,joint);
    part(root,roundedBlock(.52,.044,.5,.088,.01),joint,0,.036,0);
    part(root,shell(.54,.204,.52,.056),pearl,0,.168,0);
    part(root,roundedBlock(.46,.028,.44,.072,.009),seam,0,.257,0);
    part(root,roundedBlock(.45,.013,.43,.068,.004),pearl,0,.28,0);
    for(const s of [-1,1]){
      axle(root,s*.154,.294,-s*.15,.036,.008,joint,'y');
      axle(root,s*.154,.301,-s*.15,.03,.01,navy,'y');
      part(root,new THREE.SphereGeometry(.029,24,16),navy,s*.154,.302,-s*.15).scale.y=.71;
      lens(root,.27,.09,s*.144,.008);
    }
    const lower=part(root,roundedBlock(.147,1,.152,.028,.007),pearl,0,.29,0);
    const rail=part(root,roundedBlock(.124,1,.124,.024,.005),metal,0,.29,0);
    const torso=new THREE.Group();
    root.add(torso);
    axle(torso,0,-.022,0,.067,.17,seam);
    axle(torso,0,-.022,0,.058,.183,pearl);
    const body=shell(.266,.405,.337,.101);
    const vertices=body.attributes.position;
    for(let i=0;i<vertices.count;i++) {
      const y=vertices.getY(i);
      vertices.setZ(i,vertices.getZ(i)*(1-.12*(y/.203)**2));
      vertices.setX(i,vertices.getX(i)+.012*Math.cos(y*14));
    }
    part(torso,body,pearl,0,.202,0);
    part(torso,shell(.023,.161,.155,.011),seam,.128,.305,0);
    part(torso,shell(.025,.151,.145,.012),pearl,.13,.306,0);
    const u=new THREE.CatmullRomCurve3([[-.055,.338],[-.052,.317],[-.035,.310],[0,.309],[.035,.310],[.052,.317],[.055,.338]].map(([z,y])=>new V(.143,y,z)));
    part(torso,new THREE.TubeGeometry(u,32,.005,10),joint,0,0,0);
    part(torso,shell(.019,.036,.119,.009),glass,.142,.33,0);
    for(const s of [-1,1])lens(torso,.151,.33,s*.035,.012);
    axle(torso,0,.411,0,.056,.086,seam,'y');
    const head=new THREE.Group();
    head.position.set(0,.556,0); torso.add(head);
    part(head,shell(.234,.233,.264,.098),pearl,0,0,0);
    for (const s of [-1,1]) {
      axle(head,0,0,s*.128,.048,.023,seam);
      axle(head,0,0,s*.139,.037,.012,pearl);
    }
    part(head,shell(.066,.19,.207,.032),seam,.086,0,0);
    part(head,shell(.061,.179,.199,.03),glass,.091,0,0);
    lens(head,.127,.061,0,.011);
    // Convex glass beneath the eye arcs and the inset forehead sensor.
    const lensPanel=part(head,new THREE.SphereGeometry(1,44,30),glass,.113,0,0);
    lensPanel.scale.set(.010,.086,.096);
    part(head,shell(.012,.027,.126,.006),joint,.120,.061,0);
    const face=new THREE.Group(),smile=new THREE.Group(),squint=new THREE.Group();
    const curious=new THREE.Group();
    head.add(face);face.add(smile,squint,curious);
    const white=new THREE.MeshBasicMaterial({color:'#ffffff',toneMapped:false});
    const hook=new THREE.CatmullRomCurve3([[-.019,.016],[-.015,.032],[.005,.036],
      [.018,.025],[.016,.009],[.002,-.002],[0,-.013]].map(([z,y])=>new V(.127,y,z)));
    part(curious,new THREE.TubeGeometry(hook,24,.0055,10),white,0,0,0);
    part(curious,new THREE.SphereGeometry(.007,12,8),white,.127,-.032,0);
    const halo=new THREE.MeshBasicMaterial({color:'#b7edff',transparent:true,opacity:.13,depthWrite:false});
    for(const side of [-1,1]) {
      const curve=new THREE.QuadraticBezierCurve3(new V(.124,-.012,side*.039-.019),new V(.125,.033,side*.039),new V(.124,-.012,side*.039+.019));
      part(smile,new THREE.TubeGeometry(curve,24,.0048,10),white,0,0,0);
      part(smile,new THREE.TubeGeometry(curve,24,.009,10),halo,0,0,0).castShadow=false;
      for(const edge of [-1,1]){
        const end=new V(.125,-.009,side*.039+edge*.019);
        part(smile,new THREE.SphereGeometry(.0048,12,8),white,end.x,-.012,end.z);
        const stroke=new THREE.LineCurve3(new V(.126,.009,side*.039),end);
        part(squint,new THREE.TubeGeometry(stroke,2,.0048,10),white,0,0,0);
      }
    }

    function arm(side) {
      const shoulder=new V(0,.313,side*.219);
      axle(torso,0,.313,side*.172,.057,.049,joint);
      axle(torso,0,.313,side*.213,.064,.082,pearl);
      axle(torso,0,.313,side*.252,.041,.012,seam);
      axle(torso,0,.313,side*.258,.037,.006,pearl);
      const link=(a,b)=>{
        const m=part(torso,new THREE.CylinderGeometry(a,b,1,32),pearl,0,0,0);
        axle(m,0,.444,0,a+.001,.046,joint,'y');
        axle(m,0,-.448,0,b+.001,.025,metal,'y');
        axle(m,0,-.15,0,b,.006,seam,'y');
        return m;
      };
      const upper=link(.044,.06), fore=link(.037,.048);
      const elbowJoint=axle(torso,0,0,0,.054,.092,pearl);
      axle(elbowJoint,0,.048*side,0,.035,.008,seam,'y');
      const wrist=new THREE.Group();torso.add(wrist);
      axle(wrist,0,0,0,.037,.052,pearl,'x');
      axle(wrist,.022,0,0,.036,.014,joint,'x');
      part(wrist,shell(.062,.07,.069,.012),pearl,.049,.024,0);
      lens(wrist,.08,.034,0,.012);
      lens(wrist,.08,.013,0,.004);
      part(wrist,shell(.034,.048,.056,.006),joint,.052,-.012,0);
      const jaws=[-1,1].map(sign=>{
        const pad=part(wrist,shell(.043,.009,.027,.003),joint,.118,0,0);
        const bars=[-.01,.01].map(z=>part(wrist,new THREE.BoxGeometry(.006,1,.005),joint,0,0,z));
        return {pad,bars,sign};
      });
      // Spherical shoulder, hinge elbow and three-axis wrist. The elbow
      // plane resolves the redundant swivel for a given tool pose.
      const hinge=new V(), foreAxis=new V();
      return (tool,gap,pitch)=>{
        const relaxed=clamp(-pitch/.42,0,1);
        wrist.rotation.set(side*.18*relaxed,side*.13*relaxed,pitch,'YZX');
        const target=tool.clone().sub(new V(.118,0,0).applyQuaternion(wrist.quaternion));
        const {elbow,wrist:end}=solveTwoBoneIK(shoulder,target,.303,.293,new V(-.42,-.92,side*.29));
        orientSegment(upper,shoulder,elbow);
        orientSegment(fore,elbow,end);
        hinge.subVectors(elbow,shoulder).cross(foreAxis.subVectors(end,elbow)).normalize();
        elbowJoint.quaternion.setFromUnitVectors(_uAxis,hinge);
        elbowJoint.position.copy(elbow);
        wrist.position.copy(end);
        for(const {pad,bars,sign} of jaws){
          const y=(gap/2+.0045)*sign;
          pad.position.y=y;
          bars.forEach((bar,i)=>{
            const z=(i-.5)*.02;
            orientSegment(bar,new V(.063,.013*sign,z),new V(.102,y,z));
          });
        }
      };
    }
    const left=arm(-1), right=arm(1);
    const waveTool=new V(),askTool=new V();
    function pose(s,azimuth,gaze,wave,joy,probe,happy) {
      const t=s.clock;
      root.position.set(s.x,0,s.z); root.rotation.y=s.yaw;
      const lift=s.lift+wave*(.024+.015*Math.sin(joy*10));
      torso.position.y=lift;
      lower.scale.y=Math.min(.225,(lift-.3)*.78);
      rail.scale.y=lift-.3;
      const look=clamp(s.look+azimuth+gaze.x*.42+s.glance*Math.sin(Math.PI*s.smile**3),-.84,.84);
      head.rotation.set(wave*.11+probe*(.15+.04*Math.sin(t*2)),look,s.pitch+gaze.y*.24+probe*.055,'YXZ');
      squint.visible=joy<1.75||happy;
      curious.visible=probe>.5&&!squint.visible&&t%4.8<2.15;
      smile.visible=!squint.visible&&!curious.visible;
      face.position.set(0,-.009+.006*gaze.y,-.01*look);
      face.scale.y=(1+.24*s.smile)*(1-.93*Math.exp(-Math.pow(((t%4.8)-4.6)/.07,2)));
      left(s.left,s.gap,s.tilt);
      // Two side-to-side strokes. Keep the tool outside the helmet.
      const sway=Math.sin(4*Math.PI*clamp((joy-.38)/1.16,0,1));
      askTool.set(.304,.424+.019*Math.sin(t*2.7),.325).lerp(s.right,1-probe);
      waveTool.set(.205,.623-.026*sway*sway,.388+.095*sway).lerp(askTool,1-wave);
      const tilt=s.tilt+probe*(.82-s.tilt);
      right(waveTool,s.rightGap,tilt+wave*(1.08-tilt));
      ring.material.opacity=s.reach*(.52+.18*Math.sin(t*5));
    }
    const chest=new THREE.Object3D();chest.position.set(.157,.33,0);torso.add(chest);
    return {root,pose,chest,head,body:torso};
  }
  function buildApartment(shTex, dark) {
    const root = new THREE.Group();
    const clickTargets = [];

    const wallMat = new THREE.MeshStandardMaterial({ color: cssVar('--room-wall'), roughness: 0.92 });
    const trimMat = new THREE.MeshStandardMaterial({ color: cssVar('--room-wall-trim'), roughness: 0.80 });
    const walnutMat = new THREE.MeshStandardMaterial({ map: walnutFurnitureTexture(), roughness: 0.46 });
    const walnutDarkMat = new THREE.MeshStandardMaterial({ color: cssVar('--room-walnut-dark'), roughness: 0.54 });
    const brassMat = new THREE.MeshStandardMaterial({ color: cssVar('--room-brass'), roughness: 0.26, metalness: 0.74 });
    const sofaMat = new THREE.MeshStandardMaterial({ color: cssVar('--room-sofa'), roughness: 0.94 });
    const sofaSeatMat = new THREE.MeshStandardMaterial({ color: cssVar('--room-sofa-seat'), roughness: 0.92 });
    const pillowAMat = new THREE.MeshStandardMaterial({ color: cssVar('--room-pillow-a'), roughness: 0.86 });
    const pillowBMat = new THREE.MeshStandardMaterial({ color: cssVar('--room-pillow-b'), roughness: 0.86 });
    const potMat = new THREE.MeshStandardMaterial({ color: cssVar('--room-pot'), roughness: 0.66 });
    const soilMat = new THREE.MeshStandardMaterial({ color: '#3b2e24', roughness: 0.95 });
    const leafMat = new THREE.MeshStandardMaterial({ color: cssVar('--room-leaf'), roughness: 0.52, side: THREE.DoubleSide });
    const stemMat = new THREE.MeshStandardMaterial({ color: '#4d6b52', roughness: 0.72 });
    const shadeMat = new THREE.MeshStandardMaterial({
      color: '#fbf3e4', emissive: '#ffbe6b', emissiveIntensity: dark ? 0.88 : 0.12, roughness: 0.70, side: THREE.DoubleSide,
    });
    const floorMat = new THREE.MeshStandardMaterial({ map: walnutFloorTexture(dark), roughness: 0.68 });
    const rugMat = new THREE.MeshStandardMaterial({ map: wovenRugTexture(dark), roughness: 0.95 });
    const glassMat = new THREE.MeshBasicMaterial({ map: archWindowTexture(dark), toneMapped: false });
    const artMat = new THREE.MeshStandardMaterial({ map: galleryPrintTexture(dark), roughness: 0.74 });

    const add = (parent, geo, mat, x, y, z, cast = true) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true;
      parent.add(m); return m;
    };
    const contact = (x, z, w, d, op = 0.78) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, d),
        new THREE.MeshBasicMaterial({ map: shTex, transparent: true, opacity: op, depthWrite: false })
      );
      m.rotation.x = -Math.PI / 2; m.position.set(x, 0.003, z); m.userData.ignoreRaycast = true;
      root.add(m); return m;
    };

    // Fine plaster and upholstery texture
    const grain=canvasTex(256,256,(c,w,h)=>{
      const random=rng(61);
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        c.fillStyle='hsl(35 12% '+(75+random()*25)+'%)';
        c.fillRect(x,y,1,1);
      }
    });
    grain.wrapS=grain.wrapT=THREE.RepeatWrapping;
    grain.repeat.set(5,5);
    for(const m of [wallMat,sofaMat,sofaSeatMat,pillowAMat,pillowBMat]){
      m.bumpMap=grain;m.bumpScale=.0018;
    }
    floorMat.map.wrapS=floorMat.map.wrapT=THREE.RepeatWrapping;
    floorMat.map.repeat.set(3,3);
    const floor = add(root, new THREE.PlaneGeometry(15, 14), floorMat, 0, 0, 0, false);
    floor.rotation.x = -Math.PI / 2;


    // L-Walls (back-left at x = -2.50, back-right at z = -2.10)
    const h = 10;
    add(root, new THREE.BoxGeometry(0.14, h, 14), wallMat, -2.57, h / 2, -0.07, false);
    add(root, new THREE.BoxGeometry(15, h, 0.14), wallMat, -0.07, h / 2, -2.17, false);
    add(root, new THREE.BoxGeometry(0.030, 0.11, 14), trimMat, -2.485, 0.055, 0, false);
    add(root, new THREE.BoxGeometry(15, 0.11, 0.030), trimMat, 0, 0.055, -2.085, false);

    // ARCHED SUNLIT WINDOW (full arch cleanly framed!)
    const archW = 1.42, archH = 1.60;
    const archShape = new THREE.Shape();
    archShape.moveTo(-archW / 2, 0); archShape.lineTo(archW / 2, 0);
    archShape.lineTo(archW / 2, archH - archW / 2);
    archShape.absarc(0, archH - archW / 2, archW / 2, 0, Math.PI, false); archShape.closePath();

    const archOuter = new THREE.Shape();
    const ow = archW + 0.12, oh = archH + 0.06;
    archOuter.moveTo(-ow / 2, -0.04); archOuter.lineTo(ow / 2, -0.04);
    archOuter.lineTo(ow / 2, oh - ow / 2);
    archOuter.absarc(0, oh - ow / 2, ow / 2, 0, Math.PI, false); archOuter.closePath();

    const archTrim = new THREE.Mesh(new THREE.ExtrudeGeometry(archOuter, { depth: 0.05, bevelEnabled: false }), walnutMat);
    archTrim.rotation.y = Math.PI / 2; archTrim.position.set(-2.49, 0.72, 0.18); root.add(archTrim);
    const archGlass = new THREE.Mesh(new THREE.ShapeGeometry(archShape, 28), glassMat);
    const uv=archGlass.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,.5+uv.getX(i)/archW,uv.getY(i)/archH);
    archGlass.rotation.y = Math.PI / 2; archGlass.position.set(-2.435, 0.74, 0.18); root.add(archGlass);
    add(root, new THREE.BoxGeometry(0.028, archH - 0.02, 0.020), brassMat, -2.425, 0.74 + archH / 2, 0.18, false);
    add(root, new THREE.BoxGeometry(0.028, 0.020, archW), brassMat, -2.425, 1.30, 0.18, false);
    add(root, new THREE.BoxGeometry(0.13, 0.032, archW + 0.20), walnutMat, -2.43, 0.70, 0.18, false);

    // Framed Mid-Century Art Print on right-rear wall (cleanly below top headline zone)
    add(root, new THREE.BoxGeometry(0.48, 0.57, 0.034), walnutDarkMat, -1.54, 1.31, -2.08, true);
    const artPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.43, 0.51), artMat);
    artPlane.position.set(-1.54, 1.31, -2.058); root.add(artPlane);

    const linen=new THREE.MeshStandardMaterial({color:'#f4efdf',roughness:.98,side:THREE.DoubleSide});
    for(const side of [-1,1]){
      const curtain=new THREE.PlaneGeometry(.39,2.39,64,8);
      const p=curtain.attributes.position;
      for(let i=0;i<p.count;i++){
        const x=p.getX(i), y=p.getY(i);
        p.setXYZ(i,x*(1-.09*y),y,.035*Math.sin(77*x)+.006*Math.cos(y*4+40*x));
      }
      curtain.computeVertexNormals();
      const cloth=add(root,curtain,linen,-2.365,1.23,.18+side*.86,false);
      cloth.rotation.y=Math.PI/2;
    }

    // Woven Cream Area Rug centered nicely under Sofa + Round Table
    add(root, roundedBlock(2.86, 0.010, 2.38, 0.16, 0.004), rugMat, -0.34, 0.001, 0.28, false);

    // 1. OATMEAL BOUCLÉ MID-CENTURY SOFA (x = -1.78, z = 0.15; front edge x = -1.35)
    const sofaGroup = new THREE.Group();
    sofaGroup.position.set(-1.78, 0, 0.15);
    root.add(sofaGroup);
    contact(-1.78, 0.15, 1.24, 2.16, 0.80);

    for (const lx of [-0.33, 0.33]) {
      for (const lz of [-0.76, 0.76]) {
        const leg = add(sofaGroup, new THREE.CylinderGeometry(0.026, 0.015, 0.15, 14), walnutDarkMat, lx, 0.075, lz);
        leg.rotation.z = lx > 0 ? 0.08 : -0.08;
      }
    }
    add(sofaGroup, roundedBlock(0.84, 0.05, 1.80, 0.06, 0.012), walnutMat, 0, 0.14, 0);
    add(sofaGroup, roundedBlock(0.84, 0.11, 1.78, 0.08, 0.025), sofaMat, 0, 0.18, 0);
    // Two distinct plush seat cushions (top surface y = 0.425)
    add(sofaGroup, roundedBlock(0.68, 0.145, 0.74, 0.085, 0.034), sofaSeatMat, 0.08, 0.28, -0.38);
    add(sofaGroup, roundedBlock(0.68, 0.145, 0.74, 0.085, 0.034), sofaSeatMat, 0.08, 0.28, 0.38);
    // Backrest (x from -0.42 to -0.22) + vertical back cushions (front face at x = -0.07)
    add(sofaGroup, roundedBlock(0.20, 0.56, 1.78, 0.07, 0.026), sofaMat, -0.32, 0.26, 0);
    const bc1 = add(sofaGroup, roundedBlock(0.14, 0.36, 0.72, 0.06, 0.028), sofaSeatMat, -0.15, 0.42, -0.38);
    bc1.rotation.z = -0.06;
    const bc2 = add(sofaGroup, roundedBlock(0.14, 0.36, 0.72, 0.06, 0.028), sofaSeatMat, -0.15, 0.42, 0.38);
    bc2.rotation.z = -0.06;
    // Armrests (z = ±0.81)
    add(sofaGroup, roundedBlock(0.84, 0.36, 0.16, 0.065, 0.026), sofaMat, 0, 0.24, -0.82);
    add(sofaGroup, roundedBlock(0.84, 0.36, 0.16, 0.065, 0.026), sofaMat, 0, 0.24, 0.82);
    // Two cleanly separated accent pillows (strictly in front of backrest, zero overlap!)
    const p1 = add(sofaGroup, roundedBlock(0.11, 0.27, 0.28, 0.05, 0.024), pillowAMat, 0.02, 0.425, -0.57);
    p1.rotation.set(0.12, 0.26, -0.14);
    const p2 = add(sofaGroup, roundedBlock(0.10, 0.23, 0.24, 0.045, 0.022), pillowBMat, 0.04, 0.425, -0.24);
    p2.rotation.set(-0.08, 0.22, -0.16);

    sofaGroup.traverse(o => { if (o.isMesh) { o.userData.hitTarget = 'sofa'; clickTargets.push(o); } });

    // 2. CHAMFERED DANISH WALNUT ROUND COFFEE TABLE (center (0.15, 0.78), radius 0.44m, top y = 0.405m)
    const tableGroup = new THREE.Group();
    tableGroup.position.set(-.25, 0, .78);
    root.add(tableGroup);
    contact(-.25, 0.78, 1.08, 1.08, 0.60);

    // Sculpted beveled tabletop via LatheGeometry (clean chamfered Scandinavian rim!)
    const topGeo = new THREE.LatheGeometry([
      new THREE.Vector2(0, 0.365), new THREE.Vector2(0.405, 0.365),
      new THREE.Vector2(0.438, 0.382), new THREE.Vector2(0.44, 0.398),
      new THREE.Vector2(0.428, 0.405), new THREE.Vector2(0, 0.405),
    ], 48);
    const stone=new THREE.MeshStandardMaterial({color:'#e2cbb1',roughness:.52,bumpMap:grain,bumpScale:.003});
    const tableTop = add(tableGroup, topGeo, stone, 0, 0, 0);
    tableTop.castShadow = tableTop.receiveShadow = true;
    // Recessed walnut apron ring under tabletop
    add(tableGroup, new THREE.CylinderGeometry(0.25, 0.25, 0.036, 32), walnutDarkMat, 0, 0.35, 0);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 0.55;
      const leg = add(tableGroup, new THREE.CylinderGeometry(0.025, 0.015, 0.37, 16), walnutDarkMat, Math.cos(a) * 0.25, 0.18, Math.sin(a) * 0.25);
      leg.rotation.z = -Math.cos(a) * 0.15; leg.rotation.x = Math.sin(a) * 0.15;
    }

    // Crumbs resting flush on tabletop surface (y = 0.410)
    tableGroup.traverse(o => { if (o.isMesh) { o.userData.hitTarget = 'table'; clickTargets.push(o); } });
    const shelfGroup = new THREE.Group();
    shelfGroup.position.set(0.72, 0, -1.76);
    root.add(shelfGroup);
    contact(0.72, -1.76, 1.72, 0.72, 0.78);

    const sw = 1.46, sd = 0.42, sh = 1.26;
    for (const lx of [-0.62, 0.62]) {
      for (const lz of [-0.15, 0.15]) {
        add(shelfGroup, new THREE.CylinderGeometry(0.020, 0.013, 0.14, 14), brassMat, lx, 0.07, lz);
      }
    }
    // Lower credenza: left walnut cabinet + right REAL ANIMATED SLIDING BRASS DRAWER!
    add(shelfGroup, roundedBlock(0.70, 0.36, sd, 0.014, 0.006), walnutMat, -0.355, 0.14, 0);
    add(shelfGroup, new THREE.CylinderGeometry(0.011, 0.011, 0.09, 12), brassMat, -0.06, 0.33, sd / 2 + 0.015);
    // Right drawer housing base & dark interior cavity
    add(shelfGroup, roundedBlock(0.70, 0.032, sd, 0.008, 0.003), walnutMat, 0.355, 0.14, 0);
    add(shelfGroup, new THREE.BoxGeometry(0.66, 0.32, 0.018), walnutDarkMat, 0.355, 0.33, -0.18, false);

    // Animated Sliding Drawer Group (slides forward along +Z by 0..0.20m!)
    const drawerGroup = new THREE.Group();
    drawerGroup.position.set(0.35, 0.174, 0.02);
    shelfGroup.add(drawerGroup);
    const drawerBaseZ = 0.02;
    // Hollow wooden drawer box (bottom, back, left, right, front panel)
    add(drawerGroup, new THREE.BoxGeometry(0.62, 0.018, 0.34), walnutDarkMat, 0, 0.012, 0);
    add(drawerGroup, new THREE.BoxGeometry(0.62, 0.24, 0.018), walnutMat, 0, 0.13, -0.16);
    add(drawerGroup, new THREE.BoxGeometry(0.018, 0.24, 0.34), walnutMat, -0.30, 0.13, 0);
    add(drawerGroup, new THREE.BoxGeometry(0.018, 0.24, 0.34), walnutMat, 0.30, 0.13, 0);
    add(drawerGroup, roundedBlock(0.65, 0.30, 0.028, 0.010, 0.004), walnutMat, 0, 0, 0.175);
    const porcelain=new THREE.MeshStandardMaterial({color:'#fff1d6',roughness:.24,emissive:'#ffaa44'});
    const keepsake=add(drawerGroup,shell(.18,.235,.18,.032),porcelain,.158,.14,.04);
    const amber=new THREE.PointLight('#ffb859',0,.64,1.6);
    amber.position.set(.158,.288,.04);drawerGroup.add(amber);
    // Gleaming Horizontal Brass Drawer Pull Bar (top-center of drawer front for natural humanoid reach)
    const drawerHandle = new THREE.Group();
    drawerHandle.position.set(0, 0.215, 0.231);
    drawerGroup.add(drawerHandle);
    const pullBar = add(drawerHandle, new THREE.CylinderGeometry(0.014, 0.014, 0.21, 14), brassMat, 0, 0, 0);
    pullBar.rotation.z = Math.PI / 2;
    for (const sx of [-0.072, 0.072]) {
      const post = add(drawerHandle, new THREE.CylinderGeometry(0.008, 0.008, 0.046, 10), brassMat, sx, 0, -0.022);
      post.rotation.x = Math.PI / 2;
    }
    add(shelfGroup, roundedBlock(0.044, sh - 0.14, sd, 0.010, 0.004), walnutMat, -sw / 2 + 0.022, 0.14, 0);
    add(shelfGroup, roundedBlock(0.044, sh - 0.14, sd, 0.010, 0.004), walnutMat, sw / 2 - 0.022, 0.14, 0);
    add(shelfGroup, new THREE.BoxGeometry(sw - 0.04, sh - 0.18, 0.022), walnutDarkMat, 0, 0.14 + (sh - 0.14) / 2, -sd / 2 + 0.016);
    for (const sy of [0.50, 0.88, sh - 0.036]) {
      add(shelfGroup, roundedBlock(sw, 0.038, sd, 0.010, 0.004), walnutMat, 0, sy, 0);
    }

    // Curated architectural hardcover books sitting FLUSH on shelf surfaces (zero orange!)
    const curPalette = ['#974b39','#486959','#e0c68c','#47445c','#c28450','#29453d','#adc0af'];
    const rows = [
      { y: 0.538, xs: [-0.56, -0.49, -0.42, -0.35] },
      { y: 0.918, xs: [-0.54, -0.47, -0.40, 0.36, 0.43, 0.50] },
    ];
    let bi = 0;
    for (const r of rows) {
      for (const bx of r.xs) {
        const bh = 0.23 + (bi % 3) * 0.026;
        const bm = new THREE.MeshStandardMaterial({ color: curPalette[bi++ % curPalette.length], roughness: 0.58 });
        add(shelfGroup, roundedBlock(0.052, bh, 0.21, 0.006, 0.003), bm, bx, r.y, 0.01);
      }
    }

    function vessel(parent,x,y,z,size,paint) {
      const profile=[[0,0],[.082,0],[.114,.04],[.121,.107],[.105,.145],[.048,.186],[.043,.238],[.046,.25],[.034,.25],[.033,.205],[0,.18]];
      const geo=new THREE.LatheGeometry(profile.map(([a,b])=>new THREE.Vector2(a*size,b*size)),48);
      add(parent,geo,new THREE.MeshStandardMaterial({color:paint,roughness:.38}),x,y,z);
    }
    vessel(shelfGroup,.39,1.262,0,1.36,'#efe2cf');
    vessel(shelfGroup,.14,1.262,.02,.79,'#af6747');
    vessel(shelfGroup,.47,.538,0,.85,'#c4c2a9');
    for(let i=0;i<3;i++)add(shelfGroup,roundedBlock(.34,.038,.24,.006,.002),
      new THREE.MeshStandardMaterial({color:['#444d40','#e5bd98','#ad6b44'][i]}),-.42,1.263+i*.04,0);
    shelfGroup.traverse(o => { if (o.isMesh && !o.userData.ignoreRaycast) { o.userData.hitTarget = 'shelf'; clickTargets.push(o); } });
    drawerGroup.traverse(o => { if (o.isMesh && !o.userData.ignoreRaycast) { o.userData.hitTarget = 'drawer'; } });

    const lamp = new THREE.Group(); lamp.position.set(-2.02, 0, -1.56); root.add(lamp);
    contact(-2.02, -1.56, 0.50, 0.50, 0.58);
    const baseGeo = new THREE.LatheGeometry([
      new THREE.Vector2(0, 0), new THREE.Vector2(0.165, 0),
      new THREE.Vector2(0.165, 0.024), new THREE.Vector2(0.135, 0.044),
      new THREE.Vector2(0.028, 0.052), new THREE.Vector2(0.018, 0.065),
    ], 32);
    add(lamp, baseGeo, brassMat, 0, 0, 0);
    add(lamp, new THREE.CylinderGeometry(0.014, 0.017, 1.56, 16), brassMat, 0, 0.84, 0);
    const shadeGeo = new THREE.LatheGeometry([
      new THREE.Vector2(0.22, 1.48), new THREE.Vector2(0.135, 1.78),
      new THREE.Vector2(0.125, 1.78), new THREE.Vector2(0.21, 1.48),
    ], 36);
    const shade = add(lamp, shadeGeo, shadeMat, 0, 0, 0, false);
    shade.receiveShadow = false;
    const lampLight = new THREE.PointLight('#ffbf69', dark ? 3.2 : 0.45, 5.4, 1.6);
    lampLight.position.set(-2.02, 1.56, -1.56); root.add(lampLight);

    // 5. ROLLED-RIM TERRACOTTA PLANTER WITH SCULPTED BOTANICAL LEAVES
    const plant = new THREE.Group(); plant.position.set(1.74, 0, -1.10); root.add(plant);
    contact(plant.position.x, plant.position.z, 0.62, 0.62, 0.62);
    const potGeo = new THREE.LatheGeometry([
      new THREE.Vector2(0, 0), new THREE.Vector2(0.135, 0),
      new THREE.Vector2(0.178, 0.30), new THREE.Vector2(0.194, 0.315),
      new THREE.Vector2(0.194, 0.355), new THREE.Vector2(0.168, 0.358),
      new THREE.Vector2(0.162, 0.31), new THREE.Vector2(0, 0.31),
    ], 36);
    add(plant, potGeo, potMat, 0, 0, 0);
    add(plant, new THREE.CylinderGeometry(0.160, 0.160, 0.02, 24), soilMat, 0, 0.315, 0, false);

    // Natural curved botanical leaf blades on slender arched stems
    const leafGeoLarge = createLeafGeometry(0.32, 0.145);
    const leafGeoSmall = createLeafGeometry(0.24, 0.115);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.35;
      const tier = i % 2;
      const stemH = tier ? 0.34 : 0.24;
      const branch = new THREE.Group();
      branch.position.set(Math.cos(a) * 0.03, 0.31, Math.sin(a) * 0.03);
      branch.rotation.y = a;
      const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.009, stemH, 8), stemMat);
      twig.position.set(0, stemH / 2, 0.03); twig.rotation.x = 0.22; twig.castShadow = true;
      branch.add(twig);
      const blade = new THREE.Mesh(tier ? leafGeoLarge : leafGeoSmall, leafMat);
      blade.position.set(0, stemH - 0.01, 0.055);
      blade.rotation.x = tier ? -0.32 : -0.14;
      blade.castShadow = blade.receiveShadow = true;
      branch.add(blade);
      plant.add(branch);
    }

    // A branching tree with irregular leaf clusters above the planter.
    const grow=rng(321);
    for(let i=0;i<12;i++){
      const a=i*2.4, height=.68+grow()*.9;
      const tip=new THREE.Vector3(Math.sin(a)*.29,height,Math.cos(a)*.26);
      const stem=add(plant,new THREE.CylinderGeometry(.004,.012,1,8),walnutDarkMat,0,0,0);
      orientSegment(stem,new THREE.Vector3(0,.27,0),tip);
      for(let j=0;j<6;j++){
        const leaf=add(plant,leafGeoSmall,leafMat,tip.x*(1-.06*j),height-.064*j,tip.z*(1-.06*j));
        leaf.rotation.set(-.46+grow()*.8,a+j*2.4,grow()-.5,'YXZ');
        leaf.scale.setScalar(.48+grow()*.4);
      }
    }
    const foliage=new THREE.Group();
    foliage.position.y=.31;
    // Pivot all stems at the soil line, leaving the pot and soil stationary.
    for(const child of plant.children.slice(2)){
      child.position.y-=.31;
      foliage.add(child);
    }
    plant.add(foliage);
    return {
      lamp,plant,foliage,
      root, clickTargets, drawerGroup, drawerBaseZ, drawerHandle,keepsake,amber,
      lampLight, shadeMat,
      mats: { wallMat, trimMat, walnutMat, walnutDarkMat, sofaMat, sofaSeatMat, pillowAMat, pillowBMat, potMat, leafMat, floorMat, rugMat, glassMat, artMat },
    };
  }
  window.createLivingRoom3D = function createLivingRoom3D(canvas, callbacks) {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.10;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new window.RoomEnvironment();
    const envTex = pmrem.fromScene(envScene, 0.04).texture;
    envScene.dispose(); pmrem.dispose();

    const scene = new THREE.Scene();
    scene.background=new THREE.Color(cssVar('--room-wall'));
    scene.environment = envTex;
    scene.environmentIntensity = 0.36;
    const hemi = new THREE.HemisphereLight('#fff5e2', '#d9cbb7', 0.80); scene.add(hemi);
    const keyLight = new THREE.DirectionalLight('#fff4dc', 1.64);
    keyLight.position.set(-5.0, 5.8, 2.4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 1; keyLight.shadow.camera.far = 18;
    keyLight.shadow.camera.left = -4.2; keyLight.shadow.camera.right = 4.2;
    keyLight.shadow.camera.top = 3.6; keyLight.shadow.camera.bottom = -3.4;
    keyLight.shadow.bias = -0.0004; keyLight.shadow.normalBias = 0.004;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#efe8de', 0.78);
    fillLight.position.set(4.5, 3.4, 3.2); scene.add(fillLight);
    const rimLight = new THREE.DirectionalLight('#ffebd0', 0.44);
    rimLight.position.set(0.6, 3.8, -4.4); scene.add(rimLight);

    let dark = document.documentElement.dataset.theme === 'dark';
    const shTex = shadowTexture(0.56);
    const room = buildApartment(shTex, dark); scene.add(room.root);
    room.root.updateMatrixWorld();
    const robot=kino(shTex);
    const book=createBookMesh('#a74931','#d6b464').group;
    scene.add(robot.root,book);
    const camera=new THREE.PerspectiveCamera(32,1,.04,35);
    const V=THREE.Vector3, focus=new V(), eye=new V();
    let close=false, orbit=0, elevation=0, start=null;
    let hover='',dirty=true;
    const reduced=callbacks.reduced;
    const gaze=new THREE.Vector2(), pointer=new THREE.Vector2(),velocity=new THREE.Vector2();
    let joy=3, swayAge=3, lampOn=dark, warmth=Number(lampOn);
    const ray=new THREE.Raycaster();
    function pick(event) {
      const r=canvas.getBoundingClientRect();
      ray.setFromCamera({x:(event.clientX-r.left)*2/r.width-1,y:1-(event.clientY-r.top)*2/r.height},camera);
      const hit=ray.intersectObjects(room.clickTargets,false)[0];
      return hit?.object.userData.hitTarget||'';
    }
    const rims=new Map();
    for(const obj of room.clickTargets) {
      const name=obj.userData.hitTarget;
      if(!rims.has(name))rims.set(name,new THREE.LineBasicMaterial({color:'#ffde88',transparent:true,opacity:0,depthWrite:false}));
      const rim=new THREE.LineSegments(new THREE.EdgesGeometry(obj.geometry,38),rims.get(name));
      obj.add(rim);
    }
    // Keep the easter eggs out of the gold furniture outlines.
    for(const [group,name] of [[room.lamp,'lamp'],[room.plant,'plant'],[robot.body,'kino']]){
      group.traverse(o=>{
        if(!o.isMesh||o.material.transparent)return;
        o.userData.hitTarget=name;
        room.clickTargets.push(o);
      });
    }
    canvas.onpointerdown=e=>{start=[e.clientX,e.clientY,orbit,elevation];};
    canvas.onpointermove=e=>{
      if(start&&e.buttons){
        orbit=clamp(start[2]-(e.clientX-start[0])*.004,-.36,.36);
        elevation=clamp(start[3]+(e.clientY-start[1])*.003,-.14,.28);
        dirty=true;
      }else if(e.pointerType!=='touch'){
        const rect=canvas.getBoundingClientRect();
        pointer.set(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height);
        hover=pick(e);canvas.style.cursor=hover?'pointer':'grab';
        dirty=true;
      }
    };
    canvas.onpointerleave=canvas.onpointercancel=()=>{start=null;pointer.set(0,0);hover='';dirty=true;};
    canvas.onpointerup=e=>{
      if(start&&Math.hypot(start[0]-e.clientX,start[1]-e.clientY)<7){
        const hit=pick(e);
        if(hit==='lamp')lampOn=!lampOn;
        else if(hit==='plant')swayAge=0;
        else if(hit==='kino')joy=0;
        else if(hit)callbacks.select(hit);
        dirty=true;
      }
      start=null;
    };
    let width=0, height=0, closeTop=0, closeBottom=1;
    function resize(s) {
      const rect=canvas.getBoundingClientRect();
      if(!rect.width||!rect.height)return;
      // Reserve the actual overlay heights, including wrapped mobile controls.
      closeTop=(callbacks.headline.getBoundingClientRect().bottom-rect.top+12)/rect.height;
      closeBottom=(callbacks.dock.getBoundingClientRect().top-rect.top-16)/rect.height;
      if(width!==canvas.clientWidth||height!==canvas.clientHeight){
        width=canvas.clientWidth;
        height=canvas.clientHeight;
        camera.aspect=width/height;
        renderer.setSize(width,height,false);
      }
      // setSize clears the drawing buffer. Repaint before the browser composites it.
      render(s,0,true);
    }
    // Sunlight projected through the window, with soft mullion shadows.
    const sunMap=canvasTex(512,512,(c,w,h)=>{
      c.filter='blur(10px)';c.fillStyle='#fff2c3';
      for(const x of [44,263])for(const y of [44,263])c.fillRect(x,y,205,205);
    });
    const sun=new THREE.Mesh(new THREE.PlaneGeometry(4,2.6),new THREE.MeshBasicMaterial({
      map:sunMap,transparent:true,opacity:.18,blending:THREE.AdditiveBlending,depthWrite:false
    }));
    sun.rotation.set(-Math.PI/2,0,.50);sun.position.set(.27,.013,.35);scene.add(sun);
    const daylight=new THREE.Color(), afternoon=new THREE.Color('#ffb965');
    function syncTheme() {
      const night=document.documentElement.dataset.theme==='dark';
      if(night!==dark)lampOn=night;
      dark=night;
      hemi.color.set(cssVar('--room-sky')); hemi.groundColor.set(cssVar('--room-ground')); hemi.intensity = dark ? 0.56 : 0.80;
      daylight.set(cssVar('--room-key'));keyLight.color.copy(daylight); keyLight.intensity = dark ? 1.12 : 1.64;
      fillLight.color.set(cssVar('--room-fill')); fillLight.intensity = dark ? 0.62 : 0.78;
      rimLight.color.set(cssVar('--room-rim'));
      scene.environmentIntensity = dark ? 0.24 : 0.36;

      const m = room.mats;
      m.wallMat.color.set(cssVar('--room-wall')); m.trimMat.color.set(cssVar('--room-wall-trim'));
      m.walnutDarkMat.color.set(cssVar('--room-walnut-dark'));
      m.sofaMat.color.set(cssVar('--room-sofa')); m.sofaSeatMat.color.set(cssVar('--room-sofa-seat'));
      m.pillowAMat.color.set(cssVar('--room-pillow-a')); m.pillowBMat.color.set(cssVar('--room-pillow-b'));
      m.potMat.color.set(cssVar('--room-pot')); m.leafMat.color.set(cssVar('--room-leaf'));


      scene.background.set(cssVar('--room-wall'));
      sun.visible=!dark;
      for(const [key,make] of [['floorMat',walnutFloorTexture],['glassMat',archWindowTexture],['rugMat',wovenRugTexture],['artMat',galleryPrintTexture],['walnutMat',walnutFurnitureTexture]]){
        const old=m[key].map;
        const map=make(dark);
        map.wrapS=old.wrapS;map.wrapT=old.wrapT;map.repeat.copy(old.repeat);
        m[key].map=map;old.dispose();
      }
      dirty=true;
    }
    const particles=new Float32Array(32*3);
    const cloud=new THREE.BufferGeometry();
    cloud.setAttribute('position',new THREE.BufferAttribute(particles,3));
    const dust=canvasTex(32,32,c=>{
      const g=c.createRadialGradient(16,16,1,16,16,16);
      g.addColorStop(0,'white');g.addColorStop(.35,'#ffdf83');g.addColorStop(1,'transparent');
      c.fillStyle=g;c.fillRect(0,0,32,32);
    });
    const lights=new THREE.Points(cloud,new THREE.PointsMaterial({size:.066,map:dust,transparent:true,depthWrite:false}));
    lights.frustumCulled=false;scene.add(lights);
    const ribbon=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({color:'#ebba4d',transparent:true,depthWrite:false}));
    scene.add(ribbon);
    function sprite(size) {
      const obj=new THREE.Sprite(new THREE.SpriteMaterial({map:dust,transparent:true,depthWrite:false,
        blending:THREE.AdditiveBlending,toneMapped:false}));
      obj.scale.setScalar(size);scene.add(obj);
      return obj;
    }
    const pool=sprite(1.28),orb=sprite(.21);
    const core=new THREE.Mesh(new THREE.SphereGeometry(.032,18,12),
      new THREE.MeshBasicMaterial({color:'#ffcd59',toneMapped:false}));
    scene.add(core);
    function circle(radius,thickness,color,parent=scene) {
      const m=new THREE.Mesh(new THREE.RingGeometry(radius,radius+thickness,80),
        new THREE.MeshBasicMaterial({color,transparent:true,opacity:0,depthWrite:false,
          side:THREE.DoubleSide,toneMapped:false}));
      m.rotation.x=-Math.PI/2;
      parent.add(m);return m;
    }
    const halo=circle(.128,.01,'#ffd169',robot.head);
    const pulse=circle(.055,.008,'#ffdb80',robot.chest);
    pulse.rotation.set(0,Math.PI/2,0);
    const shock=circle(.38,.028,'#ff7357'),finishRing=circle(.32,.016,'#ffcd50');
    const pins=callbacks.pins;
    const choices=[
      {anchor:new V(.7,1.15,-1.53),floor:[.70,-1.07]},
      {anchor:new V(-1.5,.69,.46),floor:[-.89,.48]}
    ].map(({anchor,floor},i)=>{
      const ring=circle(.31,.014,'#ffdb78');
      ring.position.set(floor[0],.021,floor[1]);
      return {anchor,ring,button:pins.children[i]};
    });
    const screen=new V();
    function projectChoices(s){
      const show=s.asking&&!close&&zoom<.1;
      pins.hidden=!show;
      if(show)camera.updateMatrixWorld();
      for(const {anchor,ring,button} of choices){
        ring.visible=show;
        if(!show)continue;
        const beat=.5+.5*Math.sin(2.7*s.clock);
        ring.material.opacity=.46+.4*beat;
        ring.scale.setScalar(.94+.12*beat);
        screen.copy(anchor).project(camera);
        const x=(screen.x+1)*width/2,y=(1-screen.y)*height/2;
        const stem=Math.max(12,Math.min(42+5*beat,y-closeTop*height-36));
        const pad=width<580?43:54;
        button.hidden=Math.abs(screen.x)>1||y<closeTop*height+38||y>closeBottom*height;
        button.style.setProperty('--stem',stem+'px');
        button.style.transform='translate('+clamp(x,pad,width-pad)+'px,'+(y-stem)+'px) translate(-50%,-100%)';
      }
    }
    pool.position.copy(room.lampLight.position);
    const targetRing=new THREE.Mesh(new THREE.RingGeometry(.31,.324,80),
      new THREE.MeshBasicMaterial({color:'#ffd16d',transparent:true,depthWrite:false}));
    targetRing.rotation.x=-Math.PI/2;scene.add(targetRing);
    const random=rng(123);
    function specks(count,size) {
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(count*3),3));
      const points=new THREE.Points(geo,new THREE.PointsMaterial({map:dust,size,transparent:true,
        depthWrite:false,toneMapped:false}));
      points.frustumCulled=false;scene.add(points);
      return points;
    }
    const motes=specks(56,.024),burst=specks(22,.058);
    const seeds=Array.from({length:56},()=>[random(),random(),random()]);
    const center=new V(),destination=new V();
    let probe=0, sunset=0;
    function ambience(s,dt) {
      const still=reduced.matches;
      const follow=!still&&callbacks.idle();
      if(still){
        gaze.set(0,0);velocity.set(0,0);
        age=5;
      }
      const h=1-Math.exp(-dt*7);
      warmth+=(Number(lampOn)-warmth)*(still||!dt?1:h);
      room.lampLight.intensity=.12+warmth*4.2;
      room.shadeMat.emissiveIntensity=.04+warmth*1.02;
      pool.material.opacity=warmth*.37;
      swayAge+=dt;joy+=dt;
      room.foliage.rotation.z=still?0:.15*Math.exp(-2.5*swayAge)*Math.sin(swayAge*12);
      // Critically damped tracking. The task controller owns the wrists during motion.
      const step=Math.min(.08,dt),decay=Math.exp(-12*step);
      for(const axis of ['x','y']){
        const goal=follow?pointer[axis]:0;
        const offset=gaze[axis]-goal, impulse=(velocity[axis]+12*offset)*step;
        gaze[axis]=goal+(offset+impulse)*decay;
        velocity[axis]=(velocity[axis]-12*impulse)*decay;
      }
      const wave=follow?THREE.MathUtils.smoothstep(joy,0,.42)*(1-THREE.MathUtils.smoothstep(joy,1.52,1.97)):0;
      // A zero-time resize (including dock relayout) must not finish either fade.
      probe+=(Number(s.asking)-probe)*(still?1:1-Math.exp(-dt*(s.asking?4:10)));
      sunset+=(Number(s.recall)-sunset)*(still?1:1-Math.exp(-dt*1.8));
      sun.visible=!dark||sunset>.01;
      sun.material.opacity=(dark?0:.18)+.22*sunset;
      sun.material.color.set('#ffffff').lerp(afternoon,sunset);
      keyLight.color.copy(daylight).lerp(afternoon,sunset);
      keyLight.intensity=(dark?1.12:1.64)+.69*sunset;
      keyLight.position.y=5.8-2.3*sunset;
      const reveal=THREE.MathUtils.smoothstep(s.open,.32,.98);
      room.amber.intensity=.52*reveal;
      room.keepsake.material.emissiveIntensity=.82*reveal;
      halo.material.opacity=probe*(.67+.24*Math.sin(s.clock*3.2));
      halo.position.y=.17+.012*Math.sin(s.clock*2.7);
      halo.scale.setScalar(.98+.055*Math.sin(s.clock*3.2));
      robot.pose(s,orbit*(1-s.reach),gaze,wave,joy,probe,learn&&age>1.14&&age<2.24);
      motes.visible=!still;
      if(!still){
        const t=s.clock, pos=motes.geometry.attributes.position;
        seeds.forEach(([a,b,d],i)=>pos.setXYZ(i,-2.28+1.57*a+.12*Math.sin(t*.33+i),
          1.88-.95*a+.48*b+.09*Math.cos(t*.52+i),d*1.4-.45+.09*Math.cos(t*.3+i)));
        pos.needsUpdate=true;
        motes.material.opacity=dark ? .16 : .42;
      }
      burst.visible=!still&&joy<1.18;
      if(burst.visible){
        robot.head.getWorldPosition(center);
        const pos=burst.geometry.attributes.position,u=joy/1.18;
        for(let i=0;i<pos.count;i++){
          const [a,b,d]=seeds[i],r=.12+.37*u;
          pos.setXYZ(i,center.x+Math.sin(i*2.4)*r,center.y+(b-.45)*r+.18*u*(1-u),center.z+(d-.5)*r);
        }
        pos.needsUpdate=true;burst.material.opacity=Math.sin(Math.PI*u);
      }
    }
    const origin=new V();
    const stale=ribbon.clone();
    stale.material=ribbon.material.clone();stale.material.color.set('#fb826b');
    scene.add(stale);
    let age=5,learn=false,recalling=false,cutAge=5,finishAge=5;
    function arc(from,to){
      const mid=from.clone().lerp(to,.5);mid.y+=.64;
      return new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(from,mid,to),64,.009,6);
    }
    function steer([x,y,z],mode) {
      joy=3;dirty=true;
      const first=robot.root.position.clone();first.y=.88;
      if(mode==='redirect'&&!reduced.matches){
        cutAge=0;
        shock.position.set(first.x,.025,first.z);
        stale.geometry.dispose();stale.geometry=arc(first,origin);
      }
      origin.set(x,y,z);age=reduced.matches?5:0;
      learn=mode==='teach'||mode==='redirect'||mode==='cube';
      recalling=mode==='recall';
      targetRing.position.set(x,.024,z).lerp(new V(first.x,.024,first.z),.36);
      ribbon.geometry.dispose();
      ribbon.geometry=arc(first,origin);
      ribbon.material.color.set(mode==='redirect'?'#21dcb4':'#efb733');
    }
    function captureCube(){
      room.keepsake.getWorldPosition(center);
      center.y+=.12;
      steer(center.toArray(),'cube');
    }
    function celebrate(s){
      finishRing.position.set(s.x,.02,s.z);
      finishAge=reduced.matches?5:0;
      s.smile=1;
    }
    function effects(s,dt) {
      age+=dt;cutAge+=dt;finishAge+=dt;
      if(reduced.matches)cutAge=finishAge=5;
      const cut=Math.min(1,cutAge/.78);
      shock.scale.setScalar(.75+1.7*Math.sqrt(cut));
      shock.material.opacity=.95*(1-cut)**2;
      stale.visible=cut<1;
      if(stale.visible){
        stale.geometry.setDrawRange(36*Math.floor(64*cut),36*Math.ceil(64*(1-cut)));
        stale.material.opacity=.68*(1-cut);
      }
      const win=Math.min(1,finishAge/1.6);
      finishRing.scale.setScalar(1+1.12*win);
      finishRing.material.opacity=.93*Math.sin(Math.PI*win);
      const ping=clamp((age-(recalling?0:1.17))/.95,0,1);
      pulse.material.color.set(recalling?'#ffd665':'#51efbd');
      pulse.scale.setScalar(.55+ping*1.9);
      pulse.material.opacity=learn||recalling?Math.sin(Math.PI*ping):0;
      const u=clamp(age/1.65,0,1);
      lights.visible=orb.visible=core.visible=learn&&u<1;
      targetRing.visible=u<1;
      const path=clamp(age/(recalling?3.6:2.22),0,1);
      ribbon.visible=path<1;
      ribbon.material.opacity=.77*Math.sin(Math.PI*Math.sqrt(path));
      const start=Math.floor(64*path*path),end=Math.ceil(64*Math.min(1,path*3.8));
      ribbon.geometry.setDrawRange(36*start,36*(end-start));
      if(u===1)return;
      const strength=Math.sin(Math.PI*u);
      targetRing.material.opacity=.82*strength;
      targetRing.scale.setScalar(.78+.44*u);
      if(!learn)return;
      lights.material.opacity=strength;
      robot.chest.getWorldPosition(destination);
      orb.position.lerpVectors(origin,destination,u);
      orb.position.y+=.36*strength;
      orb.material.opacity=Math.min(1,strength*4);
      core.position.copy(orb.position);
      core.scale.setScalar(orb.material.opacity);
      for(let i=0;i<32;i++){
        const a=i*2.4+u*4,r=.102*strength;
        const t=clamp((u-i*.006)/(1-i*.006),0,1);
        particles[i*3]=origin.x*(1-t)+destination.x*t+Math.cos(a)*r;
        particles[i*3+1]=origin.y*(1-t)+destination.y*t+.36*Math.sin(t*Math.PI)+r*Math.sin(a);
        particles[i*3+2]=origin.z*(1-t)+destination.z*t+Math.sin(a)*r;
      }
      cloud.attributes.position.needsUpdate=true;
    }
    let zoom=0;
    function render(s,dt,snap=false) {
      if(!dt&&!dirty&&!snap)return;
      const k=snap||!dt ? 1 : 1-Math.exp(-5*dt);
      zoom+=((close?1:0)-zoom)*k;
      const aspect=camera.aspect;
      const radius=5.45-zoom*2.65;
      const az=.45+orbit+s.inspect*.46, el=.225+elevation-zoom*.10+s.inspect*.23;
      // Fit the raised head and the near edge of the plinth between the overlays.
      const bodyHeight=s.lift+.68;
      const closeSpan=Math.max(1.48/aspect,1.12*bodyHeight/Math.max(.25,closeBottom-closeTop));
      const closeY=.49*bodyHeight+(closeTop+closeBottom-1)*closeSpan*.46;
      const span=Math.max(2.85,4.12/aspect)*(1-zoom)+closeSpan*zoom;
      camera.fov=2*Math.atan(span/(2*radius))*180/Math.PI;
      camera.updateProjectionMatrix();
      focus.set(.04,.788+Math.max(0,span-3)*.048,-.25).lerp(new V(s.x,closeY,s.z),zoom);
      eye.set(Math.cos(el)*Math.sin(az),Math.sin(el),Math.cos(el)*Math.cos(az));
      camera.position.copy(focus).addScaledVector(eye,radius);camera.lookAt(focus);
      for(const [name,mat] of rims) mat.opacity+=((hover===name ? .56 : 0)-mat.opacity)*k;
      room.drawerGroup.position.z=room.drawerBaseZ+s.open*.24;
      projectChoices(s);
      ambience(s,dt);
      book.position.copy(s.book);book.rotation.y=s.bookYaw;
      effects(s,dt);
      renderer.render(scene,camera);
      dirty=false;
    }
    syncTheme();
    return {render,resize,syncTheme,steer,captureCube,celebrate,view(v){close=v;orbit=elevation=0;dirty=true;},
      reset(){
        probe=sunset=0;
        age=cutAge=finishAge=5;learn=recalling=false;joy=swayAge=3;lampOn=dark;dirty=true;
        pointer.set(0,0);gaze.set(0,0);velocity.set(0,0);
        room.foliage.rotation.z=0;
      }};
  };
})();
