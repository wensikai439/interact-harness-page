/* ==========================================================================
   Interact-Harness · Precision 3D Apartment Diorama & Dot Robot (Zero-Clipping)
   - Sculpted Lathe/Extrude furniture, rolled-rim terracotta planter with arched
     botanical leaves, chamfered Danish walnut round table, welted bouclé sofa
     with non-overlapping cushions, brass floor lamp, walnut & brass credenza.
   - True 2-bone analytical IK for both of Dot's arms so grippers physically
     grasp held book edges and wipe flush on the tabletop surface.
   - Strict obstacle clearances verified across every waypoint and curve.
   ========================================================================== */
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

  /* Authentic MORPHI KINO Matte-White Face Plate Display:
     - Warm matte off-white ceramic face plate (NOT a black screen!)
     - Curved dark-graphite forehead camera visor strip with centered circular fisheye lens
     - Iconic cute charcoal crescent smiling eyes (◠ ◠) + subtle raised white brows, animated per mood! */
  function createFaceDisplay() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 200;
    const ctx = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter;
    let lastKey = '';

    function draw(mood, blink, lookX) {
      const lx = Math.round(clamp(lookX, -1, 1) * 10);
      const key = mood + '|' + (blink ? 1 : 0) + '|' + lx;
      if (key === lastKey) return;
      lastKey = key;

      // Soft matte warm ceramic off-white face plate with subtle concave edge shading
      const bg = ctx.createRadialGradient(128, 108, 22, 128, 108, 136);
      bg.addColorStop(0, '#EAE8E3');
      bg.addColorStop(0.75, '#DFDDD7');
      bg.addColorStop(1, '#CBC8C0');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 256, 200);

      // Iconic curved dark forehead camera visor strip at top of face recess
      ctx.fillStyle = '#262523';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(256, 0);
      ctx.lineTo(256, 46);
      ctx.quadraticCurveTo(128, 30, 0, 46);
      ctx.closePath();
      ctx.fill();

      // Centered circular head fisheye camera lens in forehead strip
      ctx.fillStyle = '#111112';
      ctx.beginPath(); ctx.arc(128, 22, 11, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#4A4946'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(128, 22, 10, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(180,210,235,0.55)';
      ctx.beginPath(); ctx.arc(125, 19, 3.2, 0, Math.PI * 2); ctx.fill();

      // Subtle white raised pill eyebrows (exact MORPHI KINO signature!)
      ctx.fillStyle = '#FAF9F6';
      ctx.shadowColor = 'rgba(0,0,0,0.12)';
      ctx.shadowBlur = 3;
      ctx.shadowOffsetY = 2;
      const browY = mood === 'probe' ? 68 : mood === 'steer' ? 74 : 76;
      ctx.beginPath(); ctx.roundRect(74 + lx - 14, browY - (mood === 'probe' ? 4 : 0), 28, 9, 4.5); ctx.fill();
      ctx.beginPath(); ctx.roundRect(182 + lx - 14, browY + (mood === 'probe' ? 2 : 0), 28, 9, 4.5); ctx.fill();
      ctx.shadowColor = 'transparent';

      // Iconic dark charcoal eyes with subtle 3D embossed drop shadow
      const eyeColor = mood === 'steer' ? '#1E3F34' : '#2A2B2E';
      ctx.strokeStyle = eyeColor;
      ctx.fillStyle = eyeColor;
      ctx.lineCap = 'round';
      ctx.shadowColor = 'rgba(0,0,0,0.18)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 3;

      if (blink) {
        ctx.lineWidth = 8.5;
        for (const cx of [86 + lx, 170 + lx]) {
          ctx.beginPath();
          ctx.moveTo(cx - 18, 114);
          ctx.lineTo(cx + 18, 114);
          ctx.stroke();
        }
      } else if (mood === 'probe') {
        // Curious open dark pill eyes when raising hand to ask
        ctx.beginPath(); ctx.roundRect(74 + lx, 96, 24, 30, 12); ctx.fill();
        ctx.beginPath(); ctx.roundRect(156 + lx, 92, 28, 36, 14); ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(82 + lx, 105, 4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(166 + lx, 102, 5, 0, Math.PI * 2); ctx.fill();
      } else if (mood === 'steer') {
        // Alert attentive arc-eyes with emerald-tinted ring
        ctx.lineWidth = 10;
        for (const cx of [86 + lx, 170 + lx]) {
          ctx.beginPath();
          ctx.arc(cx, 118, 18, Math.PI * 1.12, Math.PI * 1.88);
          ctx.stroke();
        }
      } else {
        // Signature MORPHI KINO warm happy crescent arches (◠ ◠)
        ctx.lineWidth = 10.5;
        for (const cx of [86 + lx, 170 + lx]) {
          ctx.beginPath();
          ctx.arc(cx, 120, 19, Math.PI * 1.10, Math.PI * 1.90);
          ctx.stroke();
        }
      }
      ctx.shadowColor = 'transparent';

      // Very gentle warm blush on proud/happy
      if (mood === 'proud' || mood === 'happy') {
        ctx.fillStyle = mood === 'proud' ? 'rgba(226,154,132,0.34)' : 'rgba(226,164,142,0.16)';
        ctx.beginPath(); ctx.ellipse(52 + lx, 134, 15, 7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(204 + lx, 134, 15, 7, 0, 0, Math.PI * 2); ctx.fill();
      }
      tex.needsUpdate = true;
    }
    draw('happy', false, 0);
    return { tex, draw };
  }

  function createProbeQuestionSprite() {
    const tex = canvasTex(128, 128, (c, w, h) => {
      const g = c.createRadialGradient(w / 2, h / 2, 18, w / 2, h / 2, 58);
      g.addColorStop(0, 'rgba(24, 23, 21, 0.24)');
      g.addColorStop(0.65, 'rgba(24, 23, 21, 0.06)');
      g.addColorStop(1, 'rgba(24, 23, 21, 0)');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = '#181715';
      c.beginPath(); c.arc(w / 2, h / 2, 36, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(250, 249, 246, 0.85)'; c.lineWidth = 3.5;
      c.beginPath(); c.arc(w / 2, h / 2, 36, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#FAF9F6';
      c.font = '700 46px "Space Grotesk", sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('?', w / 2, h / 2 + 2);
    });
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    spr.scale.set(0.36, 0.36, 1); spr.visible = false;
    return spr;
  }

  function createRuleBadgeSprite() {
    const tex = canvasTex(128, 128, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.fillStyle = 'rgba(249,248,245,0.96)';
      c.beginPath(); c.arc(w / 2, h / 2, 44, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#181715'; c.lineWidth = 8;
      c.beginPath(); c.arc(w / 2, h / 2, 36, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#4A4742'; c.fillRect(46, 46, 36, 36);
      c.fillStyle = '#F2EFEA'; c.fillRect(52, 52, 24, 6);
      c.strokeStyle = '#181715'; c.lineWidth = 8;
      c.beginPath(); c.moveTo(40, 40); c.lineTo(88, 88); c.stroke();
    });
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.94, depthTest: false }));
    spr.scale.set(0.30, 0.30, 1); spr.visible = false;
    return spr;
  }

  /* Hardcover book with bottom at local y = 0, centered on x/z (w=0.22, h=0.044, d=0.16) */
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

  /* Sculpted architectural keepsake storage box (bottom at local y = 0) */
  function createStorageBoxMesh(bodyHex, brassHex) {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.56 });
    const lidMat = new THREE.MeshStandardMaterial({ color: '#EAE5DC', roughness: 0.62 });
    const claspMat = new THREE.MeshStandardMaterial({ color: brassHex, roughness: 0.30, metalness: 0.72 });

    const base = new THREE.Mesh(roundedBlock(0.18, 0.072, 0.14, 0.012, 0.004), bodyMat);
    base.castShadow = base.receiveShadow = true; g.add(base);
    const lid = new THREE.Mesh(roundedBlock(0.188, 0.022, 0.148, 0.012, 0.004), lidMat);
    lid.position.set(0, 0.068, 0); lid.castShadow = lid.receiveShadow = true; g.add(lid);
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.016, 0.010), claspMat);
    clasp.position.set(0, 0.064, 0.072); g.add(clasp);
    return { group: g, coverMat: bodyMat };
  }

  /* 2-bone analytical IK solver in Dot's local torso coordinates! */
  const _uAxis = new THREE.Vector3(0, 1, 0);
  const _vA = new THREE.Vector3(), _vB = new THREE.Vector3(), _vC = new THREE.Vector3();
  const _vOut = new THREE.Vector3();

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

  /* Crisp 3D Point-Input Crosshair Reticle (mirrors real Interact-Harness point clicks!) */
  function createReticleSprite() {
    const tex = canvasTex(128, 128, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.fillStyle = 'rgba(24, 23, 21, 0.16)';
      c.beginPath(); c.arc(w / 2, h / 2, 46, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#181715'; c.lineWidth = 5;
      c.beginPath(); c.arc(w / 2, h / 2, 34, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = '#FAF9F6'; c.lineWidth = 3;
      c.beginPath(); c.arc(w / 2, h / 2, 39, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = '#181715'; c.lineWidth = 4;
      for (const [x1, y1, x2, y2] of [[64, 14, 64, 30], [64, 98, 64, 114], [14, 64, 30, 64], [98, 64, 114, 64]]) {
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
      }
      c.fillStyle = '#365C4E';
      c.beginPath(); c.arc(w / 2, h / 2, 8, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#FAF9F6'; c.lineWidth = 2.5;
      c.beginPath(); c.arc(w / 2, h / 2, 8, 0, Math.PI * 2); c.stroke();
    });
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, depthTest: false }));
    spr.scale.set(0.32, 0.32, 1); spr.visible = false; spr.userData.ignoreRaycast = true;
    return spr;
  }

  /* Authentic MORPHI KINO Wheeled Dual-Arm Humanoid Robot
     Modeled directly from official MORPHI KINO studio & living-room hardware:
     - All-white rounded-box mobile chassis with light-grey lower skirt & twin dark-blue LiDAR domes
     - All-white rounded-square dual-stage telescoping vertical lift column + rounded hip pitch hinge
     - Clean matte-white humanoid torso with recessed upper collar panel & horizontal obsidian RGB-D sensor bar
     - Rounded white helmet head framing a matte off-white smiling face plate (◠ ◠) + forehead fisheye visor + flat round ear caps
     - All-white 7-DoF cylindrical arms with white rotary joint caps, square white wrist camera pods & matte-black mechanical grippers */
  function createDotRobot(shTex) {
    const root = new THREE.Group();
    const mats = {
      shell: new THREE.MeshPhysicalMaterial({ color: '#F5F3EE', roughness: 0.30, metalness: 0.02, clearcoat: 0.32, clearcoatRoughness: 0.24 }),
      softShell: new THREE.MeshPhysicalMaterial({ color: '#E6E3DC', roughness: 0.42, metalness: 0.02, clearcoat: 0.16 }),
      seam: new THREE.MeshStandardMaterial({ color: '#D3CFC6', roughness: 0.50, metalness: 0.08 }),
      alloy: new THREE.MeshStandardMaterial({ color: '#DCD9D2', roughness: 0.36, metalness: 0.25 }),
      joint: new THREE.MeshStandardMaterial({ color: '#EFECE6', roughness: 0.36, metalness: 0.06 }),
      carbon: new THREE.MeshStandardMaterial({ color: '#222326', roughness: 0.40, metalness: 0.34 }),
      visor: new THREE.MeshPhysicalMaterial({ color: '#181A20', roughness: 0.08, metalness: 0.22, clearcoat: 1.0, clearcoatRoughness: 0.05 }),
      lidar: new THREE.MeshPhysicalMaterial({ color: '#1A2438', roughness: 0.08, metalness: 0.30, clearcoat: 1.0 }),
      orange: new THREE.MeshStandardMaterial({ color: cssVar('--robot-dot'), emissive: cssVar('--robot-dot'), emissiveIntensity: 0.45, roughness: 0.26 }),
      accent: new THREE.MeshStandardMaterial({ color: '#33353A', roughness: 0.42, metalness: 0.22 }),
      led: new THREE.MeshStandardMaterial({ color: '#4F8A74', emissive: '#4F8A74', emissiveIntensity: 0.72, roughness: 0.22 }),
      halo: new THREE.MeshBasicMaterial({ color: '#5FA68E', transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false }),
      cloth: new THREE.MeshStandardMaterial({ color: '#8BBAA8', roughness: 0.86 }),
    };

    const baseShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.88, 0.88),
      new THREE.MeshBasicMaterial({ map: shTex, transparent: true, opacity: 0.80, depthWrite: false })
    );
    baseShadow.rotation.x = -Math.PI / 2; baseShadow.position.y = 0.004;
    baseShadow.userData.ignoreRaycast = true;
    root.add(baseShadow);

    // Subtle soft ambient status halo under the KINO mobile base
    const underGlow = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.30, 48), mats.halo);
    underGlow.rotation.x = -Math.PI / 2;
    underGlow.position.y = 0.007;
    underGlow.userData.ignoreRaycast = true;
    root.add(underGlow);

    // 1. MORPHI KINO Rounded-Squircle All-White Mobile Base (compactly scaled for living room: 0.42×0.21×0.40m)
    const chassis = new THREE.Group();
    root.add(chassis);

    // Low matte light-grey bottom bumper skirt + recessed dark wheel wells
    const skirt = new THREE.Mesh(roundedBlock(0.415, 0.036, 0.395, 0.085, 0.010), mats.seam);
    skirt.position.y = 0.024; skirt.castShadow = skirt.receiveShadow = true; chassis.add(skirt);

    // Main sculpted matte-white rounded-box base shell
    const baseBody = new THREE.Mesh(roundedBlock(0.420, 0.162, 0.400, 0.088, 0.026), mats.shell);
    baseBody.position.y = 0.048; baseBody.castShadow = baseBody.receiveShadow = true; chassis.add(baseBody);

    // Recessed stepped top deck plate (distinct KINO bevel detail)
    const topDeck = new THREE.Mesh(roundedBlock(0.340, 0.018, 0.320, 0.068, 0.008), mats.softShell);
    topDeck.position.y = 0.204; topDeck.receiveShadow = true; chassis.add(topDeck);

    // Signature twin diagonal glossy dark-navy LiDAR sensor domes on top corners of KINO base!
    for (const [lx, lz] of [[0.115, 0.095], [-0.115, -0.095]]) {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.012, 20), mats.carbon);
      collar.position.set(lx, 0.222, lz); chassis.add(collar);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.022, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), mats.lidar);
      dome.position.set(lx, 0.226, lz); chassis.add(dome);
    }

    // Subtle low hidden black omni drive wheels tucked underneath base
    const wheels = [];
    for (const s of [-1, 1]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.028, 20), mats.carbon);
      wheel.rotation.x = Math.PI / 2; wheel.position.set(0, 0.034, s * 0.155); wheel.castShadow = true;
      chassis.add(wheel); wheels.push(wheel);
    }

    // 2. All-White Rounded-Square Dual-Stage Telescoping Vertical Lift Column
    const colOuter = new THREE.Mesh(roundedBlock(0.118, 0.23, 0.118, 0.026, 0.008), mats.shell);
    colOuter.position.set(-0.01, 0.21, 0); colOuter.castShadow = colOuter.receiveShadow = true; chassis.add(colOuter);

    const mastInner = new THREE.Mesh(roundedBlock(0.096, 0.30, 0.096, 0.022, 0.006), mats.shell);
    mastInner.position.set(-0.01, 0.34, 0); mastInner.castShadow = mastInner.receiveShadow = true; chassis.add(mastInner);

    // 3. Elevating Upper Torso (MORPHI KINO all-white humanoid upper body!)
    const torso = new THREE.Group();
    torso.position.y = 0.50;
    chassis.add(torso);

    // Iconic horizontal all-white waist/hip pitch hinge cylinder directly under torso
    const hipHinge = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.156, 28), mats.shell);
    hipHinge.rotation.x = Math.PI / 2;
    hipHinge.position.set(-0.006, -0.022, 0); hipHinge.castShadow = true; torso.add(hipHinge);
    const hipAccent = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.160, 24), mats.softShell);
    hipAccent.rotation.x = Math.PI / 2;
    hipAccent.position.set(-0.006, -0.022, 0); torso.add(hipAccent);

    // Main sculpted matte-white KINO humanoid torso shell (taller rounded capsule)
    const chestMesh = new THREE.Mesh(roundedBlock(0.185, 0.295, 0.245, 0.072, 0.032), mats.shell);
    chestMesh.position.set(0, 0.004, 0);
    chestMesh.castShadow = chestMesh.receiveShadow = true; torso.add(chestMesh);

    // Subtle soft-grey lower hip trim panel (visible in kino-studio.jpg)
    const hipTrim = new THREE.Mesh(roundedBlock(0.172, 0.038, 0.215, 0.052, 0.010), mats.softShell);
    hipTrim.position.set(0.008, 0.004, 0); torso.add(hipTrim);

    // Signature recessed U-shaped upper chest panel + horizontal glossy black RGB-D camera bar!
    const chestRecess = new THREE.Mesh(roundedBlock(0.018, 0.115, 0.120, 0.028, 0.006), mats.softShell);
    chestRecess.position.set(0.088, 0.172, 0); torso.add(chestRecess);

    const chestCamera = new THREE.Mesh(roundedBlock(0.018, 0.024, 0.068, 0.010, 0.004), mats.visor);
    chestCamera.position.set(0.095, 0.244, 0); torso.add(chestCamera);

    // Tiny subtle status LED dot near chest badge (keeps living-room-3d.js LED API!)
    const chestLed = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 10), mats.led);
    chestLed.position.set(0.098, 0.105, 0); torso.add(chestLed);

    // 4. Articulated Neck & Iconic MORPHI KINO Rounded White Helmet Head
    const neck = new THREE.Group();
    neck.position.set(0.004, 0.298, 0);
    torso.add(neck);
    const neckCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.050, 0.056, 24), mats.softShell);
    neckCollar.position.y = 0.022; neck.add(neckCollar);

    const head = new THREE.Group();
    head.position.set(0.004, 0.048, 0);
    neck.add(head);

    // Smooth matte-white KINO rounded helmet shell (slightly taller friendly squircle)
    const headShell = new THREE.Mesh(roundedBlock(0.188, 0.192, 0.212, 0.072, 0.038), mats.shell);
    headShell.castShadow = headShell.receiveShadow = true; head.add(headShell);

    // Flat rounded matte-white + grey ear caps on both sides (exact KINO studio detail!)
    for (const s of [-1, 1]) {
      const earOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.044, 0.024, 28), mats.softShell);
      earOuter.rotation.x = Math.PI / 2; earOuter.position.set(-0.004, 0.096, s * 0.106); head.add(earOuter);
      const earCap = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.032, 0.028, 24), mats.shell);
      earCap.rotation.x = Math.PI / 2; earCap.position.set(-0.004, 0.096, s * 0.108); head.add(earCap);
    }

    // Recessed face bezel frame + smiling off-white KINO face plate on +X front!
    const faceBezel = new THREE.Mesh(roundedBlock(0.020, 0.146, 0.158, 0.042, 0.008), mats.softShell);
    faceBezel.position.set(0.088, 0.022, 0); head.add(faceBezel);

    const faceDisplay = createFaceDisplay();
    // Rounded-rect face canvas cleanly mounted flush inside the white helmet hood
    const faceShape = roundedRect(0.144, 0.132, 0.038);
    const faceGeo = new THREE.ShapeGeometry(faceShape, 16);
    // Normalize UVs [0..1] across faceShape bounds (-w/2..w/2, -h/2..h/2)
    const uvAttr = faceGeo.attributes.uv;
    for (let i = 0; i < uvAttr.count; i++) {
      uvAttr.setXY(i, (uvAttr.getX(i) + 0.072) / 0.144, (uvAttr.getY(i) + 0.066) / 0.132);
    }
    const screen = new THREE.Mesh(
      faceGeo,
      new THREE.MeshBasicMaterial({ map: faceDisplay.tex, toneMapped: false })
    );
    screen.rotation.y = Math.PI / 2;
    screen.position.set(0.101, 0.096, 0);
    head.add(screen);

    const qSprite = createProbeQuestionSprite();
    qSprite.position.set(0, 0.36, 0); head.add(qSprite);

    // 5. Iconic MORPHI KINO All-White 7-DoF Arms + White Square Wrist Camera Pod + Matte-Black Parallel-Jaw Gripper
    const upperGeo = new THREE.CylinderGeometry(0.036, 0.038, 1, 24);
    const foreGeo = new THREE.CylinderGeometry(0.030, 0.034, 1, 24);
    function buildIKArm(side) {
      const origin = new THREE.Vector3(0.006, 0.232, side * 0.168);

      // All-white cylindrical shoulder rotary joint with recessed dark joint groove
      const sInner = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.048, 20), mats.carbon);
      sInner.rotation.x = Math.PI / 2; sInner.position.set(0.006, 0.232, side * 0.142); torso.add(sInner);

      const sJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.054, 24), mats.shell);
      sJoint.rotation.x = Math.PI / 2; sJoint.position.copy(origin); sJoint.castShadow = true; torso.add(sJoint);
      const sCap = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.058, 20), mats.softShell);
      sCap.rotation.x = Math.PI / 2; sCap.position.copy(origin); torso.add(sCap);

      const upper = new THREE.Mesh(upperGeo, mats.shell); upper.castShadow = true; upper.receiveShadow = true; torso.add(upper);

      // All-white cylindrical elbow rotary joint (matching kino-studio.jpg!)
      const eJoint = new THREE.Group();
      const eCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.056, 22), mats.shell);
      eCyl.rotation.x = Math.PI / 2; eCyl.castShadow = true; eJoint.add(eCyl);
      const eCap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.060, 18), mats.softShell);
      eCap.rotation.x = Math.PI / 2; eJoint.add(eCap);
      torso.add(eJoint);

      const fore = new THREE.Mesh(foreGeo, mats.shell); fore.castShadow = true; fore.receiveShadow = true; torso.add(fore);

      const hand = new THREE.Group();
      torso.add(hand);

      // White cylindrical wrist collar
      const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.029, 0.034, 20), mats.shell);
      wrist.rotation.z = Math.PI / 2; wrist.castShadow = true; hand.add(wrist);

      // Iconic KINO square rounded-white wrist camera pod (from kino-extra-3.jpg!)
      const camPod = new THREE.Mesh(roundedBlock(0.038, 0.052, 0.044, 0.010, 0.004), mats.shell);
      camPod.position.set(0.026, -0.022, 0); camPod.castShadow = true; hand.add(camPod);
      const camLens = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.006, 16), mats.visor);
      camLens.rotation.z = Math.PI / 2; camLens.position.set(0.046, 0.004, 0); hand.add(camLens);

      // Iconic matte-black parallel-jaw linkage gripper extending forward from white wrist pod!
      const gripBase = new THREE.Mesh(roundedBlock(0.018, 0.044, 0.026, 0.004, 0.002), mats.carbon);
      gripBase.position.set(0.046, -0.022, 0); hand.add(gripBase);
      for (const f of [-1, 1]) {
        const linkage = new THREE.Mesh(roundedBlock(0.032, 0.012, 0.014, 0.003, 0.002), mats.carbon);
        linkage.position.set(0.064, f * 0.018, 0); linkage.castShadow = true; hand.add(linkage);
        const pad = new THREE.Mesh(roundedBlock(0.026, 0.016, 0.020, 0.004, 0.002), mats.accent);
        pad.position.set(0.086, f * 0.020, 0); pad.castShadow = true; hand.add(pad);
      }
      return { side, origin, upper, eJoint, fore, hand, L1: 0.25, L2: 0.25 };
    }

    const leftArm = buildIKArm(-1);
    const rightArm = buildIKArm(1);

    const cloth = new THREE.Mesh(roundedBlock(0.115, 0.016, 0.095, 0.016, 0.004), mats.cloth);
    cloth.position.set(0.068, -0.020, 0); cloth.visible = false; rightArm.hand.add(cloth);

    function poseArmIK(arm, localTarget, hintDir) {
      const { elbow, wrist } = solveTwoBoneIK(arm.origin, localTarget, arm.L1, arm.L2, hintDir);
      orientSegment(arm.upper, arm.origin, elbow);
      arm.eJoint.position.copy(elbow);
      orientSegment(arm.fore, elbow, wrist);
      arm.hand.position.copy(wrist);
      _vC.subVectors(wrist, elbow).normalize();
      arm.hand.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), _vC);
      return wrist;
    }

    const carryMount = new THREE.Group();
    carryMount.position.set(0.30, 0.145, 0);
    torso.add(carryMount);

    // Toggleable 3D Dual-Arm Reachability Translucent Aura (visualizes our MobileRUA/KINO workspace envelope!)
    const reachGroup = new THREE.Group();
    reachGroup.visible = false;
    const reachLeftMat = new THREE.MeshBasicMaterial({ color: '#1ED5E3', transparent: true, opacity: 0.16, wireframe: false, side: THREE.DoubleSide, depthWrite: false });
    const reachRightMat = new THREE.MeshBasicMaterial({ color: '#F2B84B', transparent: true, opacity: 0.16, wireframe: false, side: THREE.DoubleSide, depthWrite: false });
    const reachEdgeL = new THREE.MeshBasicMaterial({ color: '#1ED5E3', transparent: true, opacity: 0.52, wireframe: true, depthWrite: false });
    const reachEdgeR = new THREE.MeshBasicMaterial({ color: '#F2B84B', transparent: true, opacity: 0.52, wireframe: true, depthWrite: false });
    for (const [side, fMat, eMat] of [[-1, reachLeftMat, reachEdgeL], [1, reachRightMat, reachEdgeR]]) {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 14, Math.PI * 0.55, Math.PI * 0.90, Math.PI * 0.18, Math.PI * 0.68), fMat);
      dome.position.set(0.08, 0.16, side * 0.17);
      const wire = new THREE.Mesh(new THREE.SphereGeometry(0.465, 12, 8, Math.PI * 0.55, Math.PI * 0.90, Math.PI * 0.18, Math.PI * 0.68), eMat);
      wire.position.copy(dome.position);
      const floorArc = new THREE.Mesh(new THREE.RingGeometry(0.40, 0.435, 32, 1, -Math.PI * 0.45, Math.PI * 0.90), eMat);
      floorArc.rotation.x = -Math.PI / 2;
      floorArc.position.set(0.08, -0.48, side * 0.17);
      reachGroup.add(dome, wire, floorArc);
    }
    reachGroup.traverse(o => { o.userData.ignoreRaycast = true; });
    torso.add(reachGroup);

    root.traverse(o => { if (o.isMesh && !o.userData.ignoreRaycast) o.userData.hitTarget = 'dot'; });
    return {
      root, chassis, mastInner, torso, neck, head, wheels, leftArm, rightArm, poseArmIK,
      carryMount, cloth, faceDisplay, qSprite, mats, chestLed, underGlow, reachGroup,
    };
  }

  /* Sculpted Mid-Century Apartment (strict obstacle bounds, zero clipping!) */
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

    // Room floor (5.0 x 4.2m)
    const floor = add(root, new THREE.PlaneGeometry(5.0, 4.2), floorMat, 0, 0, 0, false);
    floor.rotation.x = -Math.PI / 2;
    add(root, new THREE.BoxGeometry(5.0, 0.08, 4.2), walnutDarkMat, 0, -0.042, 0, false);

    // L-Walls (back-left at x = -2.50, back-right at z = -2.10)
    const h = 2.68;
    add(root, new THREE.BoxGeometry(0.14, h, 4.34), wallMat, -2.57, h / 2, -0.07, false);
    add(root, new THREE.BoxGeometry(5.14, h, 0.14), wallMat, -0.07, h / 2, -2.17, false);
    add(root, new THREE.BoxGeometry(0.030, 0.11, 4.22), trimMat, -2.485, 0.055, 0, false);
    add(root, new THREE.BoxGeometry(5.02, 0.11, 0.030), trimMat, 0, 0.055, -2.085, false);
    add(root, new THREE.BoxGeometry(0.022, 0.024, 4.22), trimMat, -2.485, 0.98, 0, false);
    add(root, new THREE.BoxGeometry(5.02, 0.024, 0.022), trimMat, 0, 0.98, -2.085, false);

    // ARCHED SUNLIT WINDOW (full arch cleanly framed!)
    const archW = 1.00, archH = 1.32;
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
    archGlass.rotation.y = Math.PI / 2; archGlass.position.set(-2.435, 0.74, 0.18); root.add(archGlass);
    add(root, new THREE.BoxGeometry(0.028, archH - 0.02, 0.020), brassMat, -2.425, 0.74 + archH / 2, 0.18, false);
    add(root, new THREE.BoxGeometry(0.028, 0.020, archW), brassMat, -2.425, 1.30, 0.18, false);
    add(root, new THREE.BoxGeometry(0.13, 0.032, archW + 0.20), walnutMat, -2.43, 0.70, 0.18, false);

    // Framed Mid-Century Art Print on right-rear wall (cleanly below top headline zone)
    add(root, new THREE.BoxGeometry(0.64, 0.74, 0.034), walnutDarkMat, -0.82, 1.48, -2.08, true);
    const artPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.64), artMat);
    artPlane.position.set(-0.82, 1.48, -2.058); root.add(artPlane);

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

    const sofaRingMat = new THREE.MeshBasicMaterial({ color: '#292725', transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false });
    const sofaOuter = roundedRect(1.06, 2.02, 0.18); sofaOuter.holes.push(roundedRect(0.96, 1.92, 0.14));
    const sofaRing = new THREE.Mesh(new THREE.ShapeGeometry(sofaOuter), sofaRingMat);
    sofaRing.rotation.x = -Math.PI / 2; sofaRing.position.set(-1.78, 0.016, 0.15); sofaRing.userData.ignoreRaycast = true;
    root.add(sofaRing);

    const ruleBadge = createRuleBadgeSprite();
    ruleBadge.position.set(-1.66, 1.06, 0.15); root.add(ruleBadge);

    sofaGroup.traverse(o => { if (o.isMesh) { o.userData.hitTarget = 'sofa'; clickTargets.push(o); } });

    // 2. CHAMFERED DANISH WALNUT ROUND COFFEE TABLE (center (0.15, 0.78), radius 0.44m, top y = 0.405m)
    const tableGroup = new THREE.Group();
    tableGroup.position.set(0.15, 0, 0.78);
    root.add(tableGroup);
    contact(0.15, 0.78, 1.08, 1.08, 0.60);

    // Sculpted beveled tabletop via LatheGeometry (clean chamfered Scandinavian rim!)
    const topGeo = new THREE.LatheGeometry([
      new THREE.Vector2(0, 0.365), new THREE.Vector2(0.405, 0.365),
      new THREE.Vector2(0.438, 0.382), new THREE.Vector2(0.44, 0.398),
      new THREE.Vector2(0.428, 0.405), new THREE.Vector2(0, 0.405),
    ], 48);
    const tableTop = add(tableGroup, topGeo, walnutMat, 0, 0, 0);
    tableTop.castShadow = tableTop.receiveShadow = true;
    // Recessed walnut apron ring under tabletop
    add(tableGroup, new THREE.CylinderGeometry(0.25, 0.25, 0.036, 32), walnutDarkMat, 0, 0.35, 0);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 0.55;
      const leg = add(tableGroup, new THREE.CylinderGeometry(0.025, 0.015, 0.37, 16), walnutDarkMat, Math.cos(a) * 0.25, 0.18, Math.sin(a) * 0.25);
      leg.rotation.z = -Math.cos(a) * 0.15; leg.rotation.x = Math.sin(a) * 0.15;
    }

    // Crumbs resting flush on tabletop surface (y = 0.410)
    const crumbMat = new THREE.MeshStandardMaterial({ color: '#d49a57', roughness: 0.88 });
    const crumbs = [];
    for (const [cx, cz] of [[0.08, 0.04], [0.18, -0.09], [0.22, 0.07], [0.11, 0.18], [-0.04, -0.16], [0.02, -0.03], [0.24, -0.02]]) {
      const m = add(tableGroup, new THREE.DodecahedronGeometry(0.014, 0), crumbMat, cx, 0.410, cz, false);
      m.scale.set(1.25, 0.55, 1.0); crumbs.push(m);
    }
    tableGroup.traverse(o => { if (o.isMesh) { o.userData.hitTarget = 'table'; clickTargets.push(o); } });
    const tableRingMat = new THREE.MeshBasicMaterial({ color: '#365C4E', transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false });
    const tableRing = new THREE.Mesh(new THREE.RingGeometry(0.47, 0.51, 48), tableRingMat);
    tableRing.rotation.x = -Math.PI / 2; tableRing.position.set(0.15, 0.016, 0.78); tableRing.userData.ignoreRaycast = true;
    root.add(tableRing);

    // 3. WALNUT & BRASS CREDENZA BOOKCASE (x = 0.72, z = -1.76; front face z = -1.55)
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
    add(shelfGroup, new THREE.BoxGeometry(0.66, 0.32, sd - 0.04), walnutDarkMat, 0.355, 0.33, -0.02, false);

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
    // Gleaming Horizontal Brass Drawer Pull Bar (top-center of drawer front for natural humanoid reach)
    const drawerHandle = new THREE.Group();
    drawerHandle.position.set(0, 0.215, 0.210);
    drawerGroup.add(drawerHandle);
    const pullBar = add(drawerHandle, new THREE.CylinderGeometry(0.011, 0.011, 0.19, 14), brassMat, 0, 0, 0);
    pullBar.rotation.z = Math.PI / 2;
    for (const sx of [-0.072, 0.072]) {
      const post = add(drawerHandle, new THREE.CylinderGeometry(0.008, 0.008, 0.028, 10), brassMat, sx, 0, -0.014);
      post.rotation.x = Math.PI / 2;
    }
    const drawerHaloMat = new THREE.MeshBasicMaterial({ color: '#181715', transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false });
    const drawerHalo = new THREE.Mesh(new THREE.RingGeometry(0.09, 0.125, 32), drawerHaloMat);
    drawerHalo.position.set(0, 0, 0.018); drawerHalo.userData.ignoreRaycast = true;
    drawerHandle.add(drawerHalo);
    // Interior slot where stowed keepsake box rides smoothly inside the drawer
    const drawerSlot = new THREE.Group();
    drawerSlot.position.set(0, 0.024, 0.02);
    drawerGroup.add(drawerSlot);

    // Side panels, back panel, and shelves (middle shelf top surface is exactly y = 0.538!)
    add(shelfGroup, roundedBlock(0.044, sh - 0.14, sd, 0.010, 0.004), walnutMat, -sw / 2 + 0.022, 0.14, 0);
    add(shelfGroup, roundedBlock(0.044, sh - 0.14, sd, 0.010, 0.004), walnutMat, sw / 2 - 0.022, 0.14, 0);
    add(shelfGroup, new THREE.BoxGeometry(sw - 0.04, sh - 0.18, 0.022), walnutDarkMat, 0, 0.14 + (sh - 0.14) / 2, -sd / 2 + 0.016);
    for (const sy of [0.50, 0.88, sh - 0.036]) {
      add(shelfGroup, roundedBlock(sw, 0.038, sd, 0.010, 0.004), walnutMat, 0, sy, 0);
    }

    // Curated architectural hardcover books sitting FLUSH on shelf surfaces (zero orange!)
    const curPalette = ['#292725', '#466658', '#85735C', '#565A5F', '#726558', '#395248', '#A59A89'];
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

    shelfGroup.traverse(o => { if (o.isMesh && !o.userData.ignoreRaycast) { o.userData.hitTarget = 'shelf'; clickTargets.push(o); } });
    drawerGroup.traverse(o => { if (o.isMesh && !o.userData.ignoreRaycast) { o.userData.hitTarget = 'drawer'; } });

    const shelfGlowMat = new THREE.MeshBasicMaterial({ color: '#365C4E', transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false });
    const shelfGlow = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.23, 36), shelfGlowMat);
    shelfGlow.rotation.x = -Math.PI / 2; shelfGlow.position.set(0.76, 0.016, -1.14); shelfGlow.userData.ignoreRaycast = true;
    root.add(shelfGlow);

    const drawerGlowMat = new THREE.MeshBasicMaterial({ color: '#365C4E', transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false });
    const drawerGlow = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.23, 36), drawerGlowMat);
    drawerGlow.rotation.x = -Math.PI / 2; drawerGlow.position.set(1.07, 0.016, -1.04); drawerGlow.userData.ignoreRaycast = true;
    root.add(drawerGlow);

    // 4. SCULPTED MID-CENTURY BRASS FLOOR LAMP (corner x = -2.02, z = -1.56)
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

    // 5. ROLLED-RIM TERRACOTTA PLANTER WITH SCULPTED BOTANICAL LEAVES (x = 1.92, z = -1.58)
    const plant = new THREE.Group(); plant.position.set(1.92, 0, -1.58); root.add(plant);
    contact(1.92, -1.58, 0.62, 0.62, 0.62);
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

    return {
      root, clickTargets, crumbs, sofaRing, sofaRingMat, ruleBadge, tableRing, tableRingMat, shelfGlow, shelfGlowMat,
      drawerGroup, drawerBaseZ, drawerHandle, drawerHalo, drawerHaloMat, drawerSlot, drawerGlow, drawerGlowMat,
      lampLight, shadeMat,
      mats: { wallMat, trimMat, walnutMat, walnutDarkMat, sofaMat, sofaSeatMat, pillowAMat, pillowBMat, potMat, leafMat, floorMat, rugMat, glassMat, artMat },
    };
  }

  window.createLivingRoom3D = function createLivingRoom3D(canvas, callbacks) {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new window.RoomEnvironment();
    const envTex = pmrem.fromScene(envScene, 0.04).texture;
    envScene.dispose(); pmrem.dispose();

    const scene = new THREE.Scene();
    scene.environment = envTex;
    scene.environmentIntensity = 0.36;

    const camLook = new THREE.Vector3(-0.08, 0.90, -0.14);
    const curLook = camLook.clone();
    const baseRadius = 9.45, baseAz = 0.72, baseEl = 0.41;
    let targetAz = baseAz, targetEl = baseEl, curAz = baseAz, curEl = baseEl;
    let targetRadius = baseRadius, curRadius = baseRadius;
    let camPreset = 'room';
    const camera = new THREE.PerspectiveCamera(27.5, 1.7, 0.1, 40);
    function applyCamera() {
      const ch = Math.cos(curEl);
      camera.position.set(
        curLook.x + Math.sin(curAz) * ch * curRadius,
        curLook.y + Math.sin(curEl) * curRadius,
        curLook.z + Math.cos(curAz) * ch * curRadius
      );
      camera.lookAt(curLook);
    }
    function setCameraPreset(mode) {
      camPreset = mode || 'room';
      if (camPreset === 'closeup') {
        targetRadius = 5.1; targetAz = 0.56; targetEl = 0.28;
      } else if (camPreset === 'follow') {
        targetRadius = 6.6; targetAz = 0.66; targetEl = 0.35;
      } else {
        targetRadius = baseRadius; targetAz = baseAz; targetEl = baseEl;
      }
    }
    applyCamera();

    const hemi = new THREE.HemisphereLight('#fff5e2', '#d9cbb7', 0.80); scene.add(hemi);
    const keyLight = new THREE.DirectionalLight('#fff4dc', 1.64);
    keyLight.position.set(-5.0, 5.8, 2.4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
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
    const shTex = shadowTexture(0.30);
    const room = buildApartment(shTex, dark); scene.add(room.root);
    const dot = createDotRobot(shTex); scene.add(dot.root);

    const b1Obj = createBookMesh('#242220', '#C9A974');
    const b2Obj = createStorageBoxMesh('#3D6153', '#C9A974');
    scene.add(b1Obj.group, b2Obj.group);

    // Clean, single-leg subtle floor path (no floating mid-air cobwebs!)
    const baseTrailPts = [];
    const baseTrailMat = new THREE.LineBasicMaterial({ color: cssVar('--trace-base'), transparent: true, opacity: 0.42 });
    const baseTrailLine = new THREE.Line(new THREE.BufferGeometry(), baseTrailMat);
    baseTrailLine.position.y = 0.015; scene.add(baseTrailLine);

    const planMat = new THREE.LineDashedMaterial({ color: '#292725', dashSize: 0.09, gapSize: 0.06, transparent: true, opacity: 0.62 });
    const planLine = new THREE.Line(new THREE.BufferGeometry(), planMat);
    planLine.position.y = 0.018; planLine.visible = false; scene.add(planLine);

    const pulseMat = new THREE.MeshBasicMaterial({ color: '#365C4E', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
    const pulseRing = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.24, 48), pulseMat);
    pulseRing.rotation.x = -Math.PI / 2; pulseRing.position.set(0.76, 0.02, -1.14); pulseRing.visible = false;
    scene.add(pulseRing);
    let pulseAge = 99;

    const reticle = createReticleSprite();
    scene.add(reticle);
    let reticleAge = 99;

    // Ambient floating sunlit dust motes (cozy gallery atmosphere!)
    const moteCount = 46;
    const moteGeo = new THREE.BufferGeometry();
    const moteBase = new Float32Array(moteCount * 3);
    const motePos = new Float32Array(moteCount * 3);
    const motePhase = new Float32Array(moteCount);
    const mRand = rng(2026);
    for (let i = 0; i < moteCount; i++) {
      moteBase[i * 3] = -2.0 + mRand() * 4.2;
      moteBase[i * 3 + 1] = 0.45 + mRand() * 2.15;
      moteBase[i * 3 + 2] = -2.1 + mRand() * 3.8;
      motePhase[i] = mRand() * Math.PI * 2;
    }
    motePos.set(moteBase);
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteTex = canvasTex(32, 32, (c, w, h) => {
      const g = c.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, 15);
      g.addColorStop(0, 'rgba(255,244,214,0.95)');
      g.addColorStop(0.5, 'rgba(255,232,182,0.38)');
      g.addColorStop(1, 'rgba(255,232,182,0)');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    });
    const moteMat = new THREE.PointsMaterial({ map: moteTex, size: 0.085, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
    const motes = new THREE.Points(moteGeo, moteMat);
    motes.userData.ignoreRaycast = true;
    scene.add(motes);

    // 3D Memory Orb Particle Burst (swirls from steered target into Dot's glowing chest!)
    const burstCount = 24;
    const burstGeo = new THREE.BufferGeometry();
    const burstPos = new Float32Array(burstCount * 3);
    burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
    const burstMat = new THREE.PointsMaterial({ map: moteTex, color: '#7BF2D0', size: 0.125, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const burstPts = new THREE.Points(burstGeo, burstMat);
    burstPts.visible = false;
    burstPts.userData.ignoreRaycast = true;
    scene.add(burstPts);
    const burstOrigin = new THREE.Vector3();
    const burstOffsets = Array.from({ length: burstCount }, (_, i) => {
      const a = (i / burstCount) * Math.PI * 2;
      const r = 0.16 + (i % 4) * 0.07;
      return new THREE.Vector3(Math.cos(a) * r, 0.24 + (i % 5) * 0.11, Math.sin(a) * r);
    });
    let burstAge = 99;

    // 3D Elevated Holographic Guidance Arc (connects Dot's chest to steered target!)
    const arcMat = new THREE.LineBasicMaterial({ color: '#7BF2D0', transparent: true, opacity: 0 });
    const arcLine = new THREE.Line(new THREE.BufferGeometry(), arcMat);
    arcLine.visible = false;
    arcLine.userData.ignoreRaycast = true;
    scene.add(arcLine);
    const arcTarget = new THREE.Vector3();

    function triggerPulse(x, y, z, animate = true) {
      pulseRing.position.set(x, 0.02, z);
      reticle.position.set(x, Math.max(0.18, y), z);
      arcTarget.set(x, Math.max(0.24, y), z);
      if (!animate) {
        pulseAge = 99; reticleAge = 99; burstAge = 99;
        pulseRing.visible = false; reticle.visible = false; burstPts.visible = false; arcLine.visible = false;
        return;
      }
      pulseAge = 0; pulseRing.visible = true;
      reticleAge = 0; reticle.visible = true; reticle.material.opacity = 1;
      burstOrigin.set(x, Math.max(0.22, y), z);
      burstAge = 0; burstPts.visible = true;
      arcLine.visible = true;
    }

    function clearTrails() {
      baseTrailPts.length = 0;
      baseTrailLine.geometry.dispose();
      baseTrailLine.geometry = new THREE.BufferGeometry();
    }

    function pushTrail(arr, line, pt, maxLen, minDistSq = 0.0028, maxJumpSq = 0.14) {
      if (arr.length > 0) {
        const d2 = arr[arr.length - 1].distanceToSquared(pt);
        if (d2 < minDistSq) return;
        // Guard against any sudden discontinuity / teleport drawing a spike line
        if (d2 > maxJumpSq) arr.length = 0;
      }
      arr.push(pt.clone());
      if (arr.length > maxLen) arr.shift();
      if (arr.length >= 2) {
        line.geometry.dispose();
        if (arr.length >= 3) {
          const curve = new THREE.CatmullRomCurve3(arr, false, 'centripetal', 0.5);
          const divs = Math.min(320, Math.max(18, arr.length * 4));
          line.geometry = new THREE.BufferGeometry().setFromPoints(curve.getPoints(divs));
        } else {
          line.geometry = new THREE.BufferGeometry().setFromPoints(arr);
        }
      }
    }

    let lastPlanPtsRef = null, lastPlanColor = '';
    function setPlanRoute(pts, colorHex) {
      if (!pts || pts.length < 2) {
        planLine.visible = false;
        lastPlanPtsRef = null;
        return;
      }
      if (pts !== lastPlanPtsRef || colorHex !== lastPlanColor) {
        lastPlanPtsRef = pts;
        lastPlanColor = colorHex;
        const v3 = pts.map(p => new THREE.Vector3(p.x, 0, p.z));
        const sampled = v3.length >= 10
          ? v3
          : (v3.length === 2
              ? new THREE.LineCurve3(v3[0], v3[1]).getPoints(32)
              : new THREE.CatmullRomCurve3(v3, false, 'centripetal', 0.5).getPoints(48));
        planLine.geometry.dispose();
        planLine.geometry = new THREE.BufferGeometry().setFromPoints(sampled);
        planLine.computeLineDistances();
        planMat.color.set(colorHex);
      }
      planLine.visible = true;
    }

    function syncTheme() {
      dark = document.documentElement.dataset.theme === 'dark';
      hemi.color.set(cssVar('--room-sky')); hemi.groundColor.set(cssVar('--room-ground')); hemi.intensity = dark ? 0.56 : 0.80;
      keyLight.color.set(cssVar('--room-key')); keyLight.intensity = dark ? 1.12 : 1.64;
      fillLight.color.set(cssVar('--room-fill')); fillLight.intensity = dark ? 0.62 : 0.78;
      rimLight.color.set(cssVar('--room-rim'));
      scene.environmentIntensity = dark ? 0.24 : 0.36;
      room.lampLight.intensity = dark ? 3.2 : 0.45;
      room.shadeMat.emissiveIntensity = dark ? 0.92 : 0.12;

      const m = room.mats;
      m.wallMat.color.set(cssVar('--room-wall')); m.trimMat.color.set(cssVar('--room-wall-trim'));
      m.walnutDarkMat.color.set(cssVar('--room-walnut-dark'));
      m.sofaMat.color.set(cssVar('--room-sofa')); m.sofaSeatMat.color.set(cssVar('--room-sofa-seat'));
      m.pillowAMat.color.set(cssVar('--room-pillow-a')); m.pillowBMat.color.set(cssVar('--room-pillow-b'));
      m.potMat.color.set(cssVar('--room-pot')); m.leafMat.color.set(cssVar('--room-leaf'));

      if (m.floorMat.map) m.floorMat.map.dispose(); m.floorMat.map = walnutFloorTexture(dark); m.floorMat.needsUpdate = true;
      if (m.rugMat.map) m.rugMat.map.dispose(); m.rugMat.map = wovenRugTexture(dark); m.rugMat.needsUpdate = true;
      if (m.glassMat.map) m.glassMat.map.dispose(); m.glassMat.map = archWindowTexture(dark); m.glassMat.needsUpdate = true;
      if (m.artMat.map) m.artMat.map.dispose(); m.artMat.map = galleryPrintTexture(dark); m.artMat.needsUpdate = true;

      dot.mats.shell.color.set(cssVar('--robot-shell'));
      dot.mats.alloy.color.set(cssVar('--robot-alloy'));
      dot.mats.visor.color.set(cssVar('--robot-visor'));
      dot.mats.orange.color.set(cssVar('--robot-dot'));
      dot.mats.orange.emissive.set(cssVar('--robot-dot'));
      baseTrailMat.color.set(cssVar('--trace-base'));
      pulseMat.color.set(dark ? '#7AB09C' : '#365C4E');
      lastPlanColor = '';
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width)), h = Math.max(1, Math.round(rect.height));
      renderer.setSize(w, h, false);
      const aspect = w / h;
      camera.aspect = aspect;
      camera.fov = aspect > 1.85 ? 25 : aspect < 1.05 ? 38 : 27.5;
      camera.updateProjectionMatrix();
    }

    const raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2();
    let hovered = '', dragging = false, dragDist = 0, downX = 0, downY = 0;
    function pickHit(clientX, clientY) {
      const r = canvas.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return { target: '', point: null };
      ndc.x = ((clientX - r.left) / r.width) * 2 - 1;
      ndc.y = -((clientY - r.top) / r.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects([dot.root, ...room.clickTargets], true);
      for (const h of hits) {
        if (h.object.userData.ignoreRaycast) continue;
        if (h.object.userData.hitTarget) return { target: h.object.userData.hitTarget, point: h.point.clone() };
      }
      return { target: '', point: null };
    }
    canvas.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      dragging = true; dragDist = 0; downX = e.clientX; downY = e.clientY;
    });
    window.addEventListener('pointerup', () => { dragging = false; });
    canvas.addEventListener('pointermove', e => {
      if (dragging && e.buttons === 1) {
        const dx = e.clientX - downX, dy = e.clientY - downY;
        dragDist += Math.hypot(dx, dy);
        downX = e.clientX; downY = e.clientY;
        if (dragDist >= 6) {
          targetAz = clamp(targetAz - dx * 0.0042, baseAz - 0.30, baseAz + 0.30);
          targetEl = clamp(targetEl + dy * 0.0028, baseEl - 0.11, baseEl + 0.12);
          callbacks.onOrbit && callbacks.onOrbit();
        }
      }
      if (e.pointerType === 'touch') return;
      hovered = pickHit(e.clientX, e.clientY).target;
      callbacks.onHover(hovered, e.clientX, e.clientY);
    });
    canvas.addEventListener('pointerleave', () => { hovered = ''; callbacks.onHover('', 0, 0); });
    canvas.addEventListener('click', e => {
      if (dragDist >= 6) { dragDist = 0; return; }
      const { target, point } = pickHit(e.clientX, e.clientY);
      if (target === 'sofa') callbacks.onSofaClick(point);
      else if (target === 'shelf') callbacks.onShelfClick(point);
      else if (target === 'drawer') callbacks.onDrawerClick(point);
      else if (target === 'table') callbacks.onTableClick && callbacks.onTableClick(point);
      else if (target === 'dot') callbacks.onDotClick(point);
    });

    const worldTmp = new THREE.Vector3();
    const targetPosTmp = new THREE.Vector3();
    const targetQuatTmp = new THREE.Quaternion();
    const eulerTmp = new THREE.Euler();
    const desiredLeft = new THREE.Vector3(), desiredRight = new THREE.Vector3();
    const curLeftTarget = new THREE.Vector3(), curRightTarget = new THREE.Vector3();
    const hintL = new THREE.Vector3(-0.35, -0.82, -0.55), hintR = new THREE.Vector3(-0.35, -0.82, 0.55);
    const askHintR = new THREE.Vector3(-0.22, 0.35, 0.90);
    const curRightHint = hintR.clone();
    let ikReady = false, prevYaw = 0, curLift = 0.50;

    const bookAnims = [0, 1].map(() => ({
      initialized: false, held: false, blend: 1,
      fromPos: new THREE.Vector3(), fromQuat: new THREE.Quaternion(),
    }));

    function renderFrame(state, dt) {
      // Smooth damped bounded camera orbit + follow/closeup presets
      const desiredLookX = camPreset === 'room' ? camLook.x : (camPreset === 'closeup' ? state.x : state.x * 0.65);
      const desiredLookY = camPreset === 'closeup' ? 0.68 : (camPreset === 'follow' ? 0.78 : camLook.y);
      const desiredLookZ = camPreset === 'room' ? camLook.z : (camPreset === 'closeup' ? state.z : state.z * 0.65);
      if (dt > 0) {
        const ck = 1 - Math.exp(-7.0 * dt);
        curAz += (targetAz - curAz) * ck;
        curEl += (targetEl - curEl) * ck;
        curRadius += (targetRadius - curRadius) * ck;
        curLook.x += (desiredLookX - curLook.x) * ck;
        curLook.y += (desiredLookY - curLook.y) * ck;
        curLook.z += (desiredLookZ - curLook.z) * ck;
        applyCamera();
      } else {
        curAz = targetAz; curEl = targetEl; curRadius = targetRadius;
        curLook.set(desiredLookX, desiredLookY, desiredLookZ);
        applyCamera();
      }

      const stepDist = Math.hypot(state.x - dot.root.position.x, state.z - dot.root.position.z);
      let dYaw = state.yaw - prevYaw;
      if (dYaw > Math.PI) dYaw -= Math.PI * 2;
      if (dYaw < -Math.PI) dYaw += Math.PI * 2;
      prevYaw = state.yaw;

      dot.root.position.set(state.x, 0, state.z);
      dot.root.rotation.y = state.yaw;
      if (!state.instant) {
        dot.wheels[0].rotation.z -= stepDist * 6.8 + dYaw * 1.4;
        dot.wheels[1].rotation.z -= stepDist * 6.8 - dYaw * 1.4;
      }

      const t = state.clock;
      // Smooth hydraulic telescoping lift mast (lowers seamlessly for table wiping, floor pickup & drawer!)
      const targetLift = state.drawerHand ? 0.36
        : state.wiping ? 0.41
        : (state.phase === 'approach_box' && state.reach > 0.15) ? 0.35
        : (state.phase === 'shelve_book' && state.reach > 0.15) ? 0.56
        : 0.50;

      if (state.instant) {
        curLift = targetLift;
      } else if (dt > 0) {
        curLift += (targetLift - curLift) * (1 - Math.exp(-5.4 * dt));
      }
      dot.torso.position.y = curLift + Math.sin(t * 2.8) * 0.004;
      dot.mastInner.position.y = curLift - 0.29;

      dot.neck.rotation.y = state.headYaw || 0;
      dot.head.rotation.z = state.headPitch || 0;
      dot.faceDisplay.draw(state.mood, (t % 4.6) > 4.46 && state.mood !== 'steer', state.lookX || 0);

      dot.qSprite.visible = !!state.asking;
      if (state.asking) dot.qSprite.position.y = 0.37 + Math.sin(t * 4.6) * 0.022;

      const ledHex = state.asking ? '#FFD58A' : state.mood === 'steer' ? '#FF9A7A' : (state.skillShelf && state.skillDrawer) ? '#6DF2C8' : '#7BF2D0';
      dot.mats.led.color.set(ledHex); dot.mats.led.emissive.set(ledHex);
      if (dot.mats.halo) {
        dot.mats.halo.color.set(ledHex);
        dot.mats.halo.opacity = (dark ? 0.42 : 0.28) + Math.sin(t * 3.4) * 0.08;
      }
      if (dot.underGlow) {
        const hs = 1.0 + Math.sin(t * 3.4) * 0.04;
        dot.underGlow.scale.set(hs, hs, 1);
      }

      // Gently animate floating golden sunbeam dust motes
      for (let i = 0; i < moteCount; i++) {
        const ph = motePhase[i];
        motePos[i * 3] = moteBase[i * 3] + Math.sin(t * 0.35 + ph) * 0.08;
        motePos[i * 3 + 1] = moteBase[i * 3 + 1] + Math.sin(t * 0.55 + ph * 1.3) * 0.06;
        motePos[i * 3 + 2] = moteBase[i * 3 + 2] + Math.cos(t * 0.30 + ph) * 0.08;
      }
      moteGeo.attributes.position.needsUpdate = true;
      moteMat.opacity = dark ? 0.46 : 0.62;

      // Animate 3D memory orb particle swirl + holographic guidance arc
      if (burstAge < 1.0 && dt > 0) {
        burstAge += dt * 0.92;
        const u = clamp(burstAge, 0, 1);
        const destX = state.x, destY = curLift + 0.16, destZ = state.z;
        for (let i = 0; i < burstCount; i++) {
          const off = burstOffsets[i];
          const ease = u * u * (3 - 2 * u);
          const arcLift = Math.sin(u * Math.PI) * (0.35 + off.y * 0.5);
          const swirl = (1 - ease) * 1.4;
          const sx = burstOrigin.x + off.x * swirl;
          const sy = burstOrigin.y + off.y * swirl * 0.4;
          const sz = burstOrigin.z + off.z * swirl;
          burstPos[i * 3] = sx + (destX - sx) * ease;
          burstPos[i * 3 + 1] = sy + (destY - sy) * ease + arcLift;
          burstPos[i * 3 + 2] = sz + (destZ - sz) * ease;
        }
        burstGeo.attributes.position.needsUpdate = true;
        burstMat.color.set(state.mood === 'steer' ? '#FFD58A' : '#7BF2D0');
        burstMat.opacity = Math.sin(u * Math.PI) * 0.95;

        // Smooth 3D quadratic guidance arc from Dot to target
        const p0 = new THREE.Vector3(destX, destY, destZ);
        const p2 = arcTarget;
        const mid = p0.clone().lerp(p2, 0.5);
        mid.y += 0.55;
        const pts = new THREE.QuadraticBezierCurve3(p0, mid, p2).getPoints(28);
        arcLine.geometry.dispose();
        arcLine.geometry = new THREE.BufferGeometry().setFromPoints(pts);
        arcMat.color.set(state.mood === 'steer' ? '#FFD58A' : '#4FA98C');
        arcMat.opacity = Math.sin(u * Math.PI) * 0.72;
        if (u >= 1) { burstPts.visible = false; arcLine.visible = false; }
      } else if (burstAge >= 1.0) {
        burstPts.visible = false;
        arcLine.visible = false;
      }

      // Animate sliding credenza brass drawer (0..0.18m) before reading handle/slot world transforms!
      const openAmt = clamp(state.drawerOpen || 0, 0, 1);
      room.drawerGroup.position.z = room.drawerBaseZ + openAmt * 0.18;
      room.root.updateMatrixWorld(true);

      // Update architectural item colors per visit
      b1Obj.coverMat.color.set(state.visit === 2 ? '#7A6C5E' : '#242220');
      b2Obj.coverMat.color.set(state.visit === 2 ? '#4C5158' : '#3D6153');

      // Solve smoothed 2-bone IK for wheeled dual arms (in elevating torso local space!)
      dot.cloth.visible = !!state.wiping;
      dot.root.updateMatrixWorld(true);
      if (state.asking) {
        // Signature RAISED HAND pose! Right arm arcs gracefully overhead; left arm cradles item!
        const wave = Math.sin(t * 5.0) * 0.042;
        desiredRight.set(0.08 + wave, 0.56, 0.26 + wave * 0.45);
        desiredLeft.set(state.carrying ? 0.27 : 0.12, state.carrying ? 0.145 : 0.02, state.carrying ? -0.105 : -0.22);
      } else if (state.drawerHand) {
        // Right parallel gripper physically locks onto the real 3D brass drawer pull bar!
        room.drawerHandle.getWorldPosition(worldTmp);
        desiredRight.copy(worldTmp);
        dot.torso.worldToLocal(desiredRight);
        desiredLeft.set(state.carrying ? 0.27 : 0.12, state.carrying ? 0.145 : 0.02, state.carrying ? -0.105 : -0.22);
      } else if (state.wiping) {
        // World-space tabletop wiping: hand glides EXACTLY flush on the y=0.405m walnut tabletop!
        const sw = Math.sin(t * 5.6);
        const sw2 = Math.cos(t * 2.8);
        worldTmp.set(0.15 + sw * 0.13, 0.422, 0.62 + sw2 * 0.06);
        desiredRight.copy(worldTmp);
        dot.torso.worldToLocal(desiredRight);
        desiredLeft.set(0.12, 0.02, -0.22);
      } else if (state.carrying) {
        desiredLeft.set(0.28, 0.145, -0.108);
        desiredRight.set(0.28, 0.145, 0.108);
      } else if (state.reach > 0.05) {
        const r = state.reach;
        desiredLeft.set(0.12 + r * 0.22, 0.04 + r * 0.06, -0.21 + r * 0.09);
        desiredRight.set(0.12 + r * 0.22, 0.04 + r * 0.06, 0.21 - r * 0.09);
      } else {
        desiredLeft.set(0.12, 0.01, -0.22);
        desiredRight.set(0.12, 0.01, 0.22);
      }
      const desiredHintR = state.asking ? askHintR : hintR;

      if (state.instant || !ikReady) {
        curLeftTarget.copy(desiredLeft);
        curRightTarget.copy(desiredRight);
        curRightHint.copy(desiredHintR);
        ikReady = true;
      } else if (dt > 0) {
        const kArm = 1 - Math.exp(-6.2 * dt);
        curLeftTarget.lerp(desiredLeft, kArm);
        curRightTarget.lerp(desiredRight, kArm);
        curRightHint.lerp(desiredHintR, 1 - Math.exp(-5.0 * dt));
        if (curRightTarget.y > 0.24 && curRightTarget.y < 0.50) {
          curRightTarget.z = Math.max(curRightTarget.z, 0.24);
        }
      }

      dot.poseArmIK(dot.leftArm, curLeftTarget, hintL);
      dot.poseArmIK(dot.rightArm, curRightTarget, curRightHint);

      // Update world matrices before reading carryMount positions
      dot.root.updateMatrixWorld(true);

      const items = [[b1Obj, state.book1, bookAnims[0]], [b2Obj, state.box2, bookAnims[1]]];
      for (const [obj, info, anim] of items) {
        if (info.held) {
          dot.carryMount.getWorldPosition(targetPosTmp);
          targetQuatTmp.setFromEuler(eulerTmp.set(0, state.yaw + Math.PI / 2, 0));
        } else if (info.loc === 'drawer') {
          room.drawerSlot.getWorldPosition(targetPosTmp);
          targetQuatTmp.setFromEuler(eulerTmp.set(0, 0, 0));
        } else {
          targetPosTmp.set(info.x, info.y, info.z);
          targetQuatTmp.setFromEuler(eulerTmp.set(info.rx || 0, info.ry || 0, info.rz || 0));
        }

        if (state.instant || !anim.initialized) {
          obj.group.position.copy(targetPosTmp);
          obj.group.quaternion.copy(targetQuatTmp);
          anim.held = info.loc;
          anim.blend = 1;
          anim.initialized = true;
        } else {
          if (anim.held !== info.loc) {
            anim.fromPos.copy(obj.group.position);
            anim.fromQuat.copy(obj.group.quaternion);
            anim.held = info.loc;
            anim.blend = 0;
          }
          if (anim.blend < 1 && dt > 0) {
            anim.blend = Math.min(1, anim.blend + dt / 0.36);
            const u = anim.blend * anim.blend * (3 - 2 * anim.blend);
            obj.group.position.lerpVectors(anim.fromPos, targetPosTmp, u);
            obj.group.position.y += Math.sin(u * Math.PI) * 0.048;
            obj.group.quaternion.slerpQuaternions(anim.fromQuat, targetQuatTmp, u);
          } else {
            obj.group.position.copy(targetPosTmp);
            obj.group.quaternion.copy(targetQuatTmp);
          }
        }
      }

      room.crumbs.forEach((cr, i) => { cr.visible = state.crumbsClean < (i + 1) / (room.crumbs.length + 1); });

      // Subtle architectural hover & teaching highlights on Sofa, Coffee Table, Bookshelf & Drawer
      const highlightBookChoices = state.askTarget === 'book';
      const highlightShelf = highlightBookChoices || state.phase === 'shelve_book';
      const highlightSofa = highlightBookChoices || state.phase === 'sofa_book';
      const highlightDrawer = state.askTarget === 'drawer' || state.phase === 'use_drawer';

      room.sofaRingMat.color.set(state.bookPref === 'sofa' ? (dark ? '#7AB09C' : '#365C4E') : (dark ? '#D8D2C8' : '#181715'));
      room.sofaRingMat.opacity = Math.max(hovered === 'sofa' ? 0.85 : 0, highlightSofa ? 0.34 + 0.22 * Math.sin(t * 4.4) : 0);
      room.ruleBadge.visible = state.bookPref === 'shelf';

      room.tableRingMat.color.set(dark ? '#7AB09C' : '#365C4E');
      room.tableRingMat.opacity = Math.max(hovered === 'table' && state.crumbsClean < 1 ? 0.72 : 0, state.wiping ? 0.32 : 0);

      room.shelfGlowMat.color.set(dark ? '#7AB09C' : '#365C4E');
      room.shelfGlowMat.opacity = Math.max(hovered === 'shelf' ? 0.88 : 0, highlightShelf ? 0.44 + 0.24 * Math.sin(t * 4.6) : 0);

      room.drawerGlowMat.color.set(dark ? '#DFBF86' : '#181715');
      room.drawerGlowMat.opacity = Math.max(hovered === 'drawer' ? 0.88 : 0, highlightDrawer ? 0.46 + 0.26 * Math.sin(t * 4.6) : 0);

      room.drawerHaloMat.color.set(dark ? '#DFBF86' : '#181715');
      room.drawerHaloMat.opacity = highlightDrawer ? 0.55 + 0.35 * Math.sin(t * 5.2) : (hovered === 'drawer' ? 0.75 : 0);
      if (highlightDrawer) room.drawerHalo.scale.setScalar(1.0 + Math.sin(t * 5.2) * 0.16);

      if (pulseAge < 1.0 && dt > 0) {
        pulseAge += dt * 1.45;
        const u = clamp(pulseAge, 0, 1);
        pulseRing.scale.setScalar(1 + u * 2.4);
        pulseMat.opacity = (1 - u) * 0.85;
        if (u >= 1) pulseRing.visible = false;
      } else if (pulseAge >= 1.0) {
        pulseRing.visible = false;
      }

      if (reticleAge < 1.0 && dt > 0) {
        reticleAge += dt * 1.15;
        const u = clamp(reticleAge, 0, 1);
        const pop = u < 0.22 ? 0.65 + (u / 0.22) * 0.45 : 1.10 - (u - 0.22) * 0.15;
        reticle.scale.set(0.32 * pop, 0.32 * pop, 1);
        reticle.material.opacity = u < 0.55 ? 1 : (1 - (u - 0.55) / 0.45);
        if (u >= 1) reticle.visible = false;
      } else if (reticleAge >= 1.0) {
        reticle.visible = false;
      }

      if (state.recordTrail) {
        pushTrail(baseTrailPts, baseTrailLine, new THREE.Vector3(state.x, 0, state.z), 65, 0.0028, 0.14);
      }

      const planHex = state.planTone === 'sage' ? cssVar('--plan-sage')
        : state.planTone === 'approach' ? cssVar('--plan-approach')
        : cssVar('--plan-default');
      setPlanRoute(state.planPts, planHex || '#292725');
      renderer.render(scene, camera);
    }

    function setReachVisible(show) {
      if (dot.reachGroup) dot.reachGroup.visible = !!show;
    }

    function celebrateMemory() {
      triggerPulse(dot.root.position.x + 0.55, 0.85, dot.root.position.z - 0.35, true);
    }

    resize();
    return { renderFrame, resize, syncTheme, clearTrails, triggerPulse, setCameraPreset, setReachVisible, celebrateMemory };
  };
})();
