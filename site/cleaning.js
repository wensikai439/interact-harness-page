/* ==========================================================================
   Interact-Harness · Interactive 3D Living-Room Sandbox (Wheeled Dual-Arm)
   Direct-manipulation teaching + real branching preferences + mid-flight steer:
   - Click 3D Bookshelf OR 3D Sofa to genuinely teach where books belong
     (and change your mind anytime—mid-flight U-turn or relocate!).
   - Click 3D Coffee Table anytime to wipe crumbs on demand.
   - Click 3D Brass Drawer Handle when the robot stalls at the unfamiliar drawer
     -> telescoping torso lowers, right gripper locks onto the brass handle,
     slides the walnut drawer open, stows the keepsake box, and shuts it.
   - Visit 2 faithfully replays YOUR exact taught preferences with 0 prompts!
   ========================================================================== */
'use strict';
window.cleaning = function cleaning({ $, tr, onLanguage }) {
  const sceneEl = $('#scene');
  const viewport = $('#viewport');
  const canvasWrap = $('#canvas-wrap');
  const canvas = $('#room-canvas');
  const visitLabel = $('#visit-label');
  const skillShelfChip = $('#skill-shelf');
  const skillShelfText = $('span', skillShelfChip);
  const skillDrawerChip = $('#skill-drawer');
  const bubbleBadge = $('#bubble-badge');
  const bubbleText = $('#bubble-text');
  const hoverTag = $('#hover-tag');
  const btnTeach = $('#btn-teach');
  const btnTeachLabel = $('#btn-teach-label');
  const btnAlt = $('#btn-alt');
  const btnAltLabel = $('#btn-alt-label');
  const btnVisit = $('#btn-visit');
  const btnVisitLabel = $('#btn-visit-label');
  const btnMotion = $('#btn-motion');
  const btnLog = $('#btn-log');
  const btnReset = $('#btn-reset');
  const dialog = $('#journal');
  const entriesEl = $('#entries');
  const explanationEl = $('#explanation');

  const reducedMedia = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const smoothstep = (e0, e1, x) => smooth((x - e0) / (e1 - e0));
  const wrapAngle = a => {
    let d = (a + Math.PI) % (Math.PI * 2);
    if (d < 0) d += Math.PI * 2;
    return d - Math.PI;
  };
  const yawTo = (from, to) => Math.atan2(-(to.z - from.z), to.x - from.x);
  const dirFromYaw = yaw => ({ x: Math.cos(yaw), z: -Math.sin(yaw) });
  const norm2 = (x, z, fallback = { x: 1, z: 0 }) => {
    const len = Math.hypot(x, z);
    return len > 1e-5 ? { x: x / len, z: z / len } : fallback;
  };

  const PT = {
    home:        { x: -0.34, z: -0.44 },
    tablePick:   { x:  0.02, z:  0.01 },
    bookAskSpot: { x: -0.24, z: -0.14 },
    sofaDrop:    { x: -0.96, z:  0.26 },
    shelfSlot:   { x:  0.76, z: -1.14 },
    tableWipe:   { x:  0.14, z:  0.00 },
    floorPick:   { x:  0.90, z:  0.50 },
    drawerSpot:  { x:  1.07, z: -1.08 },
    finishSpot:  { x: -0.18, z: -0.42 },
  };

  const ITEM_POS = {
    bookTable: { x: 0.02,  y: 0.406, z:  0.60, rx: 0, ry: 0.25, rz: 0 },
    bookSofa:  { x: -1.62, y: 0.426, z:  0.44, rx: 0, ry: 0.12, rz: 0 },
    bookShelf: { x: 0.76,  y: 0.648, z: -1.75, rx: 0, ry: Math.PI / 2, rz: Math.PI / 2 },
    boxFloor:  { x: 1.06,  y: 0.002, z:  0.66, rx: 0, ry: -0.35, rz: 0 },
    boxDrawer: { x: 1.07,  y: 0.20,  z: -1.72, rx: 0, ry: 0, rz: 0 },
  };

  const TABLE_CENTER = { x: 0.15, z: 0.78 };
  const TABLE_SAFE_R = 0.77;
  const PLANT_CENTER = { x: 1.92, z: -1.58 };
  const PLANT_SAFE_R = 0.56;
  const CAMERA_YAW = -0.82;

  const MAX_SPEED = 0.56;    // m/s
  const MAX_YAW_RATE = 1.20; // rad/s (~68 deg/s)

  window.__IH_ROOM_OBSTACLES = {
    dotRadius: 0.22,
    table: { x: 0.15, z: 0.78, r: 0.44 },
    sofaMaxX: -1.35, sofaMinZ: -0.77, sofaMaxZ: 1.07,
    credenzaMaxZ: -1.55, credenzaMinX: -0.02, credenzaMaxX: 1.46,
  };

  function makeItem(key) { return { ...ITEM_POS[key], loc: key, held: false }; }

  function clampSafePoint(p) {
    let x = clamp(p.x, -0.98, 1.42);
    let z = clamp(p.z, -1.16, 1.16);
    if (z > -0.92 && z < 1.22 && x < -0.98) x = -0.98;
    if (x > -0.18 && x < 1.60 && z < -1.16) z = -1.16;

    const dtx = x - TABLE_CENTER.x, dtz = z - TABLE_CENTER.z;
    const dt = Math.hypot(dtx, dtz);
    if (dt < TABLE_SAFE_R) {
      const nx = dt > 1e-4 ? dtx / dt : 0;
      const nz = dt > 1e-4 ? dtz / dt : -1;
      x = TABLE_CENTER.x + nx * TABLE_SAFE_R;
      z = TABLE_CENTER.z + nz * TABLE_SAFE_R;
    }

    const dpx = x - PLANT_CENTER.x, dpz = z - PLANT_CENTER.z;
    const dp = Math.hypot(dpx, dpz);
    if (dp < PLANT_SAFE_R) {
      const nx = dp > 1e-4 ? dpx / dp : -1;
      const nz = dp > 1e-4 ? dpz / dp : 1;
      x = PLANT_CENTER.x + nx * PLANT_SAFE_R;
      z = PLANT_CENTER.z + nz * PLANT_SAFE_R;
    }

    if (z > -0.92 && z < 1.22 && x < -0.98) x = -0.98;
    if (x > -0.18 && x < 1.60 && z < -1.16) z = -1.16;
    return { x, z };
  }

  function evalHermite(p0, m0, p1, m1, t) {
    const t2 = t * t, t3 = t2 * t;
    return {
      x: (2 * t3 - 3 * t2 + 1) * p0.x + (t3 - 2 * t2 + t) * m0.x + (-2 * t3 + 3 * t2) * p1.x + (t3 - t2) * m1.x,
      z: (2 * t3 - 3 * t2 + 1) * p0.z + (t3 - 2 * t2 + t) * m0.z + (-2 * t3 + 3 * t2) * p1.z + (t3 - t2) * m1.z,
    };
  }

  function buildSafeSpline(from, to, startDir, endDir, preserveStartTangent) {
    const chordX = to.x - from.x, chordZ = to.z - from.z;
    const chordLen = Math.hypot(chordX, chordZ);
    if (chordLen < 0.03) {
      return { pts: [{ x: from.x, z: from.z }], cum: [0], curv: [0], totalLen: 0 };
    }
    const cd = { x: chordX / chordLen, z: chordZ / chordLen };
    const startAlign = startDir ? (startDir.x * cd.x + startDir.z * cd.z) : 1;

    const tProj = clamp(((TABLE_CENTER.x - from.x) * chordX + (TABLE_CENTER.z - from.z) * chordZ) / (chordLen * chordLen), 0, 1);
    const nearX = from.x + tProj * chordX, nearZ = from.z + tProj * chordZ;
    const tableDist = Math.hypot(nearX - TABLE_CENTER.x, nearZ - TABLE_CENTER.z);

    let midAnchor = null;
    if (preserveStartTangent && startDir && startAlign < 0.65) {
      const p1 = { x: -startDir.z, z: startDir.x };
      const p2 = { x: startDir.z, z: -startDir.x };
      let side = (p1.x * cd.x + p1.z * cd.z) >= (p2.x * cd.x + p2.z * cd.z) ? p1 : p2;
      if (side.z > 0.35 && from.z > -0.15) side = { x: -side.x, z: -side.z };
      midAnchor = clampSafePoint({
        x: from.x + startDir.x * clamp(chordLen * 0.12, 0.10, 0.22) + side.x * clamp(chordLen * 0.30, 0.34, 0.56),
        z: from.z + startDir.z * clamp(chordLen * 0.12, 0.10, 0.22) + side.z * clamp(chordLen * 0.30, 0.34, 0.56),
      });
    } else if (tableDist < 0.88) {
      const outDir = norm2(nearX - TABLE_CENTER.x, nearZ - TABLE_CENTER.z, { x: 0, z: -1 });
      const detDir = outDir.z > 0.25 ? norm2(outDir.x, -0.75) : outDir;
      midAnchor = clampSafePoint({ x: TABLE_CENTER.x + detDir.x * 0.96, z: TABLE_CENTER.z + detDir.z * 0.96 });
    } else if (chordLen > 0.65) {
      const perp = { x: -cd.z, z: cd.x };
      const sign = (perp.x * (-0.12 - (from.x + to.x) * 0.5) + perp.z * (-0.34 - (from.z + to.z) * 0.5)) >= 0 ? 1 : -1;
      const bow = Math.min(0.10, chordLen * 0.08);
      midAnchor = clampSafePoint({ x: (from.x + to.x) * 0.5 + perp.x * sign * bow, z: (from.z + to.z) * 0.5 + perp.z * sign * bow });
    }

    const raw = [];
    const endTangentDir = (endDir && (endDir.x * cd.x + endDir.z * cd.z) > 0.10)
      ? norm2(cd.x * 0.55 + endDir.x * 0.45, cd.z * 0.55 + endDir.z * 0.45, cd)
      : cd;

    if (midAnchor) {
      const seg1Len = Math.hypot(midAnchor.x - from.x, midAnchor.z - from.z);
      const seg2Len = Math.hypot(to.x - midAnchor.x, to.z - midAnchor.z);
      const t0Dir = preserveStartTangent && startDir ? startDir : norm2(midAnchor.x - from.x, midAnchor.z - from.z, cd);
      const tMidDir = norm2(to.x - from.x, to.z - from.z, cd);
      const t2Dir = (endDir && (endDir.x * (to.x - midAnchor.x) + endDir.z * (to.z - midAnchor.z)) > 0.08 * seg2Len)
        ? norm2((to.x - midAnchor.x) / Math.max(0.01, seg2Len) * 0.55 + endDir.x * 0.45,
                (to.z - midAnchor.z) / Math.max(0.01, seg2Len) * 0.55 + endDir.z * 0.45, tMidDir)
        : norm2(to.x - midAnchor.x, to.z - midAnchor.z, cd);

      const m0 = { x: t0Dir.x * seg1Len * 1.10, z: t0Dir.z * seg1Len * 1.10 };
      const m1a = { x: tMidDir.x * seg1Len * 0.95, z: tMidDir.z * seg1Len * 0.95 };
      const m1b = { x: tMidDir.x * seg2Len * 0.95, z: tMidDir.z * seg2Len * 0.95 };
      const m2 = { x: t2Dir.x * seg2Len * 0.95, z: t2Dir.z * seg2Len * 0.95 };

      const n1 = 26, n2 = 30;
      for (let i = 0; i <= n1; i++) raw.push(evalHermite(from, m0, midAnchor, m1a, i / n1));
      for (let i = 1; i <= n2; i++) raw.push(evalHermite(midAnchor, m1b, to, m2, i / n2));
    } else {
      const t0Dir = preserveStartTangent && startDir
        ? startDir
        : (startDir && startAlign > 0.25 ? norm2(cd.x * 0.65 + startDir.x * 0.35, cd.z * 0.65 + startDir.z * 0.35, cd) : cd);
      const m0 = { x: t0Dir.x * chordLen * 0.95, z: t0Dir.z * chordLen * 0.95 };
      const m1 = { x: endTangentDir.x * chordLen * 0.95, z: endTangentDir.z * chordLen * 0.95 };
      for (let i = 0; i <= 48; i++) raw.push(evalHermite(from, m0, to, m1, i / 48));
    }

    const pts = raw.map(p => ({ x: p.x, z: p.z }));
    const last = pts.length - 1;
    const initStep = Math.hypot(pts[1].x - pts[0].x, pts[1].z - pts[0].z);

    for (let iter = 0; iter < 12; iter++) {
      for (let i = 1; i < last; i++) pts[i] = clampSafePoint(pts[i]);
      const next = pts.map(p => ({ x: p.x, z: p.z }));
      for (let i = 1; i < last; i++) {
        next[i].x = 0.24 * pts[i - 1].x + 0.52 * pts[i].x + 0.24 * pts[i + 1].x;
        next[i].z = 0.24 * pts[i - 1].z + 0.52 * pts[i].z + 0.24 * pts[i + 1].z;
      }
      if (preserveStartTangent && startDir && iter < 5) {
        const tanPt = clampSafePoint({ x: pts[0].x + startDir.x * initStep, z: pts[0].z + startDir.z * initStep });
        next[1].x = next[1].x * 0.55 + tanPt.x * 0.45;
        next[1].z = next[1].z * 0.55 + tanPt.z * 0.45;
      }
      for (let i = 1; i < last; i++) pts[i] = clampSafePoint(next[i]);
    }
    pts[0] = { x: from.x, z: from.z };
    pts[last] = { x: to.x, z: to.z };

    const cum = [0];
    for (let i = 1; i <= last; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
    const totalLen = cum[last];

    const rawCurv = new Array(pts.length).fill(0);
    for (let i = 1; i < last; i++) {
      const a0 = Math.atan2(-(pts[i].z - pts[i - 1].z), pts[i].x - pts[i - 1].x);
      const a1 = Math.atan2(-(pts[i + 1].z - pts[i].z), pts[i + 1].x - pts[i].x);
      rawCurv[i] = Math.abs(wrapAngle(a1 - a0)) / Math.max(0.015, (cum[i + 1] - cum[i - 1]) * 0.5);
    }
    const curv = rawCurv.map((_, i) => {
      let sum = 0, cnt = 0;
      for (let k = -2; k <= 2; k++) { sum += rawCurv[clamp(i + k, 0, last)]; cnt++; }
      return sum / cnt;
    });
    return { pts, cum, curv, totalLen };
  }

  function sampleSpline(spline, dist) {
    const { pts, cum, curv, totalLen } = spline;
    if (pts.length < 2 || totalLen < 1e-4) return { x: pts[0].x, z: pts[0].z, tx: 1, tz: 0, curv: 0, validTan: false };
    const d = clamp(dist, 0, totalLen);
    let lo = 0, hi = cum.length - 1;
    while (lo + 1 < hi) { const mid = (lo + hi) >> 1; if (cum[mid] <= d) lo = mid; else hi = mid; }
    const frac = (d - cum[lo]) / Math.max(1e-5, cum[hi] - cum[lo]);
    const x = pts[lo].x + (pts[hi].x - pts[lo].x) * frac;
    const z = pts[lo].z + (pts[hi].z - pts[lo].z) * frac;
    const tan = norm2(pts[hi].x - pts[lo].x, pts[hi].z - pts[lo].z);
    return { x, z, tx: tan.x, tz: tan.z, curv: curv[lo] + (curv[hi] - curv[lo]) * frac, validTan: true };
  }

  function phaseConfig(phase) {
    switch (phase) {
      case 'approach_book':
        return { dest: PT.tablePick, arrivalYaw: yawTo(PT.tablePick, ITEM_POS.bookTable), actDur: 0.42, planTone: 'approach' };
      case 'ask_book':
        return { dest: null, arrivalYaw: CAMERA_YAW, actDur: 0, planTone: null };
      case 'shelve_book':
        return { dest: PT.shelfSlot, arrivalYaw: yawTo(PT.shelfSlot, ITEM_POS.bookShelf), actDur: 0.56, planTone: 'sage' };
      case 'sofa_book':
        return { dest: PT.sofaDrop, arrivalYaw: yawTo(PT.sofaDrop, ITEM_POS.bookSofa), actDur: 0.56, planTone: 'sage' };
      case 'relocate_fetch':
        return {
          dest: s.book1.loc === 'bookSofa' ? PT.sofaDrop : PT.shelfSlot,
          arrivalYaw: s.book1.loc === 'bookSofa' ? yawTo(PT.sofaDrop, ITEM_POS.bookSofa) : yawTo(PT.shelfSlot, ITEM_POS.bookShelf),
          actDur: 0.44, planTone: 'default',
        };
      case 'wipe_table':
        return { dest: PT.tableWipe, arrivalYaw: yawTo(PT.tableWipe, TABLE_CENTER), actDur: 2.15, planTone: 'sage' };
      case 'approach_box':
        return { dest: PT.floorPick, arrivalYaw: yawTo(PT.floorPick, ITEM_POS.boxFloor), actDur: 0.42, planTone: 'approach' };
      case 'approach_drawer':
        return { dest: PT.drawerSpot, arrivalYaw: Math.PI / 2, actDur: 0.28, planTone: 'default' };
      case 'ask_drawer':
        return { dest: null, arrivalYaw: CAMERA_YAW, actDur: 0, planTone: null };
      case 'use_drawer':
        return { dest: PT.drawerSpot, arrivalYaw: Math.PI / 2, actDur: 2.65, planTone: 'sage' };
      case 'return_home':
        return { dest: PT.finishSpot, arrivalYaw: CAMERA_YAW, actDur: 0.25, planTone: null };
      case 'done':
        return { dest: null, arrivalYaw: CAMERA_YAW, actDur: 0, planTone: null };
      default:
        return { dest: null, arrivalYaw: CAMERA_YAW, actDur: 0, planTone: null };
    }
  }

  let s = {}, visitHistory = [], paused = false, userToggledMotion = false, inView = true, lastTs = 0, rafId = 0, stage3d = null;

  function initVisit(visitNum, savedPref, savedDrawer) {
    const startStaticAsk = reducedMedia.matches && visitNum === 1 && !savedPref;
    const bookPref = savedPref || '';
    const skillDrawer = !!savedDrawer;
    const startYaw = startStaticAsk ? CAMERA_YAW : -0.96;

    const initSpline = startStaticAsk
      ? { pts: [PT.bookAskSpot], cum: [0], curv: [0], totalLen: 0 }
      : buildSafeSpline(PT.home, PT.tablePick, dirFromYaw(startYaw), dirFromYaw(yawTo(PT.tablePick, ITEM_POS.bookTable)), false);

    s = {
      visit: visitNum,
      bookPref,             // '' | 'shelf' | 'sofa'
      skillDrawer,
      taughtCount: 0,
      asks: startStaticAsk ? 1 : 0,
      phase: startStaticAsk ? 'ask_book' : 'approach_book',
      sub: startStaticAsk ? 'act' : 'travel',
      spline: initSpline,
      dist: 0,
      actT: 0,
      speed: 0,
      yawRate: 0,
      vx: 0, vz: 0,
      clock: 0,
      asking: startStaticAsk,
      askTarget: startStaticAsk ? 'book' : '',
      x: startStaticAsk ? PT.bookAskSpot.x : PT.home.x,
      z: startStaticAsk ? PT.bookAskSpot.z : PT.home.z,
      yaw: startYaw,
      headYaw: startStaticAsk ? 0.06 : 0,
      headPitch: 0,
      glanceYaw: 0,
      glanceAge: 99,
      drawerOpen: 0,
      drawerHand: false,
      book1: startStaticAsk ? { ...makeItem('bookTable'), held: true, loc: 'hand' } : makeItem('bookTable'),
      box2: makeItem('boxFloor'),
      wiped: false,
      crumbsClean: 0,
      done: false,
    };
    if (stage3d) stage3d.clearTrails();
    if (reducedMedia.matches && !userToggledMotion) paused = true;
    syncUI();
    render3D(0, true);
  }

  function nextAfterBook() {
    if (!s.wiped) return 'wipe_table';
    if (s.box2.loc === 'boxFloor') return 'approach_box';
    return 'return_home';
  }

  function nextAfterWipe() {
    if (s.book1.loc === 'bookTable') return 'approach_book';
    if (s.box2.loc === 'boxFloor') return 'approach_box';
    return 'return_home';
  }

  function enterPhase(phase, preserveMomentum = false) {
    s.phase = phase;
    s.actT = 0;
    s.drawerHand = false;
    if (!preserveMomentum && stage3d) stage3d.clearTrails();

    const cfg = phaseConfig(phase);
    if (cfg.dest) {
      const moving = preserveMomentum && s.speed > 0.08;
      const startDir = moving ? norm2(s.vx, s.vz, dirFromYaw(s.yaw)) : dirFromYaw(s.yaw);
      const endDir = cfg.arrivalYaw != null ? dirFromYaw(cfg.arrivalYaw) : null;
      s.spline = buildSafeSpline({ x: s.x, z: s.z }, cfg.dest, startDir, endDir, moving);
      s.dist = 0;
      s.sub = s.spline.totalLen > 0.03 ? 'travel' : 'act';
      if (!moving) s.speed = Math.min(s.speed, 0.06);
    } else {
      s.spline = { pts: [{ x: s.x, z: s.z }], cum: [0], curv: [0], totalLen: 0 };
      s.dist = 0;
      s.sub = 'act';
      s.speed = 0;
    }
    if (phase === 'done') { s.done = true; recordVisitSummary(); }
    syncUI();
  }

  function recordVisitSummary() {
    const bookDone = s.book1.loc === 'bookShelf' || s.book1.loc === 'bookSofa';
    const entry = {
      visit: s.visit,
      asks: s.asks,
      bookPref: s.bookPref,
      skillDrawer: s.skillDrawer,
      completed: (bookDone ? 1 : 0) + (s.box2.loc === 'drawer' ? 1 : 0),
    };
    const idx = visitHistory.findIndex(v => v.visit === s.visit);
    if (idx >= 0) visitHistory[idx] = entry; else visitHistory.push(entry);
  }

  function triggerGlanceAndPing(point, fallbackPt) {
    const pt = point || fallbackPt;
    if (stage3d) stage3d.triggerPulse(pt.x, pt.y || 0.35, pt.z, !paused);
    const targetAng = yawTo({ x: s.x, z: s.z }, pt);
    s.glanceYaw = clamp(wrapAngle(targetAng - s.yaw), -0.68, 0.68);
    s.glanceAge = 0;
  }

  /* Teach or Mid-Flight Redirect Book Destination ('shelf' OR 'sofa' — BOTH genuinely work!) */
  function teachBook(dest, clickPoint) {
    const prevPref = s.bookPref;
    s.bookPref = dest;
    if (!prevPref || prevPref !== dest) s.taughtCount++;

    const fallback = dest === 'shelf' ? { x: 0.76, y: 0.68, z: -1.62 } : { x: -1.58, y: 0.48, z: 0.28 };
    triggerGlanceAndPing(clickPoint, fallback);

    const targetPhase = dest === 'shelf' ? 'shelve_book' : 'sofa_book';
    const targetLoc = dest === 'shelf' ? 'bookShelf' : 'bookSofa';

    // 1. Robot is currently asking or already carrying Book #1 -> immediate smooth redirect / U-turn!
    if (s.phase === 'ask_book' || (s.asking && s.askTarget === 'book') || s.book1.held) {
      s.asking = false; s.askTarget = ''; s.done = false;
      s.book1.held = true; s.book1.loc = 'hand';
      enterPhase(targetPhase, s.sub === 'travel' && s.speed > 0.08);
      if (paused) snapAfterBookTaught(dest);
      return;
    }

    // 2. User changed their mind AFTER Book #1 was placed at the OTHER spot -> go relocate it!
    if ((s.book1.loc === 'bookSofa' && dest === 'shelf') || (s.book1.loc === 'bookShelf' && dest === 'sofa')) {
      if (!s.box2.held) {
        s.asking = false; s.askTarget = ''; s.done = false;
        enterPhase('relocate_fetch', s.sub === 'travel' && s.speed > 0.08);
        if (paused) snapAfterBookTaught(dest);
        return;
      }
    }

    // 3. Even if already at target or holding box, save the updated preference cleanly
    syncUI();
    if (paused) render3D(0, true);
  }

  /* Teach Skill #2: Pull the brass handle to open the unfamiliar drawer */
  function teachDrawer(clickPoint) {
    if (!s.skillDrawer) { s.skillDrawer = true; s.taughtCount++; }
    triggerGlanceAndPing(clickPoint, { x: 1.07, y: 0.40, z: -1.52 });

    if (s.phase === 'ask_drawer' || (s.asking && s.askTarget === 'drawer')) {
      s.asking = false; s.askTarget = '';
      s.box2.held = true; s.box2.loc = 'hand';
      enterPhase('use_drawer', false);
      if (paused) snapAfterDrawerTaught();
      return;
    }
    syncUI();
    if (paused) render3D(0, true);
  }

  /* Direct click on 3D Coffee Table -> immediately prioritize wiping crumbs if still dirty! */
  function onTableClick(clickPoint) {
    triggerGlanceAndPing(clickPoint, { x: 0.15, y: 0.42, z: 0.78 });
    if (!s.wiped && !s.book1.held && !s.box2.held && !s.asking) {
      enterPhase('wipe_table', s.sub === 'travel' && s.speed > 0.08);
      if (paused) {
        s.wiped = true; s.crumbsClean = 1;
        syncUI(); render3D(0, true);
      }
    }
  }

  function onPrimaryTeach() {
    if (s.done) { startNextVisit(); return; }
    if (s.askTarget === 'drawer' || s.phase === 'ask_drawer' || (s.bookPref && !s.skillDrawer)) {
      teachDrawer(null);
    } else {
      teachBook('shelf', null);
    }
  }

  function onAltChoice() {
    if (s.askTarget === 'book' || s.phase === 'ask_book' || !s.bookPref) {
      teachBook('sofa', null);
    } else if (s.bookPref === 'shelf') {
      teachBook('sofa', null);
    } else {
      teachBook('shelf', null);
    }
  }

  function snapAfterBookTaught(dest) {
    s.book1 = dest === 'shelf'
      ? { ...ITEM_POS.bookShelf, loc: 'bookShelf', held: false }
      : { ...ITEM_POS.bookSofa, loc: 'bookSofa', held: false };
    s.wiped = true; s.crumbsClean = 1;
    s.box2 = { ...ITEM_POS.boxFloor, loc: 'hand', held: true };
    s.x = PT.drawerSpot.x; s.z = PT.drawerSpot.z;
    s.yaw = CAMERA_YAW; s.yawRate = 0; s.headYaw = 0.06; s.drawerOpen = 0;
    s.spline = { pts: [PT.drawerSpot], cum: [0], curv: [0], totalLen: 0 };
    s.phase = 'ask_drawer'; s.sub = 'act'; s.asking = true; s.askTarget = 'drawer'; s.asks++;
    syncUI(); render3D(0, true);
  }

  function snapAfterDrawerTaught() {
    if (s.book1.loc === 'bookTable' || s.book1.held) {
      s.book1 = s.bookPref === 'sofa'
        ? { ...ITEM_POS.bookSofa, loc: 'bookSofa', held: false }
        : { ...ITEM_POS.bookShelf, loc: 'bookShelf', held: false };
    }
    s.box2 = { ...ITEM_POS.boxDrawer, loc: 'drawer', held: false };
    s.wiped = true; s.crumbsClean = 1; s.drawerOpen = 0; s.drawerHand = false;
    s.x = PT.finishSpot.x; s.z = PT.finishSpot.z;
    s.yaw = CAMERA_YAW; s.yawRate = 0; s.headYaw = 0;
    s.spline = { pts: [PT.finishSpot], cum: [0], curv: [0], totalLen: 0 };
    s.asking = false; s.askTarget = '';
    s.done = true; s.phase = 'done'; s.sub = 'act';
    recordVisitSummary(); syncUI(); render3D(0, true);
  }

  function startNextVisit() {
    if (s.visit === 1) {
      const pref = s.bookPref || 'shelf';
      s.bookPref = pref; s.skillDrawer = true;
      recordVisitSummary();
      initVisit(2, pref, true);
      if (paused && reducedMedia.matches) {
        s.book1 = pref === 'sofa'
          ? { ...ITEM_POS.bookSofa, loc: 'bookSofa', held: false }
          : { ...ITEM_POS.bookShelf, loc: 'bookShelf', held: false };
        s.box2 = { ...ITEM_POS.boxDrawer, loc: 'drawer', held: false };
        s.wiped = true; s.crumbsClean = 1; s.drawerOpen = 0;
        s.x = PT.finishSpot.x; s.z = PT.finishSpot.z; s.yaw = CAMERA_YAW;
        s.done = true; s.phase = 'done'; s.sub = 'act';
        recordVisitSummary(); syncUI(); render3D(0, true);
      } else {
        ensureLoop();
      }
    } else {
      visitHistory = [];
      initVisit(1, '', false);
      ensureLoop();
    }
  }

  function advancePhase() {
    switch (s.phase) {
      case 'approach_book':
        s.book1.held = true; s.book1.loc = 'hand';
        if (s.bookPref === 'shelf') enterPhase('shelve_book', false);
        else if (s.bookPref === 'sofa') enterPhase('sofa_book', false);
        else {
          s.phase = 'ask_book'; s.sub = 'act'; s.actT = 0;
          s.asking = true; s.askTarget = 'book'; s.asks++;
          syncUI();
        }
        break;
      case 'relocate_fetch':
        s.book1.held = true; s.book1.loc = 'hand';
        enterPhase(s.bookPref === 'sofa' ? 'sofa_book' : 'shelve_book', false);
        break;
      case 'shelve_book':
        s.book1 = { ...ITEM_POS.bookShelf, loc: 'bookShelf', held: false };
        enterPhase(nextAfterBook(), false);
        break;
      case 'sofa_book':
        s.book1 = { ...ITEM_POS.bookSofa, loc: 'bookSofa', held: false };
        enterPhase(nextAfterBook(), false);
        break;
      case 'wipe_table':
        s.wiped = true; s.crumbsClean = 1;
        enterPhase(nextAfterWipe(), false);
        break;
      case 'approach_box':
        s.box2.held = true; s.box2.loc = 'hand';
        enterPhase('approach_drawer', false);
        break;
      case 'approach_drawer':
        if (s.skillDrawer) {
          enterPhase('use_drawer', false);
        } else {
          s.phase = 'ask_drawer'; s.sub = 'act'; s.actT = 0;
          s.asking = true; s.askTarget = 'drawer'; s.asks++;
          syncUI();
        }
        break;
      case 'use_drawer':
        s.drawerOpen = 0; s.drawerHand = false;
        s.box2 = { ...ITEM_POS.boxDrawer, loc: 'drawer', held: false };
        enterPhase('return_home', false);
        break;
      case 'return_home':
        enterPhase('done', false);
        break;
    }
  }

  function stepYawSmooth(targetYaw, dt) {
    const err = wrapAngle(targetYaw - s.yaw);
    const desiredRate = clamp(err * 2.0, -MAX_YAW_RATE, MAX_YAW_RATE);
    const blend = 1 - Math.exp(-4.6 * dt);
    s.yawRate += (desiredRate - s.yawRate) * blend;
    s.yaw = wrapAngle(s.yaw + s.yawRate * dt);
    return err;
  }

  function stepKinematics(dt, instant = false) {
    const cfg = phaseConfig(s.phase);
    let targetYaw = cfg.arrivalYaw != null ? cfg.arrivalYaw : s.yaw;
    let targetHeadYaw = 0;
    let wiping = false, reach = 0, mood = 'happy';
    let planPts = null, planTone = cfg.planTone || 'default';
    s.drawerHand = false;

    if (s.asking) {
      targetYaw = CAMERA_YAW;
      targetHeadYaw = 0.06;
      if (!paused && dt > 0) {
        s.speed *= Math.exp(-7.5 * dt);
        s.vx = 0; s.vz = 0;
        stepYawSmooth(targetYaw, dt);
      } else if (instant) {
        s.yaw = targetYaw; s.yawRate = 0; s.speed = 0;
      }
    } else if (!paused && dt > 0 && !s.done) {
      if (s.sub === 'travel' && s.spline.totalLen > 0.03) {
        const curSample = sampleSpline(s.spline, s.dist);
        const rem = Math.max(0, s.spline.totalLen - s.dist);
        const lookDist = Math.min(s.spline.totalLen, s.dist + clamp(0.20 + s.speed * 0.34, 0.18, 0.36));
        const ahead = sampleSpline(s.spline, lookDist);
        const dxL = ahead.x - s.x, dzL = ahead.z - s.z;
        const pathYaw = Math.hypot(dxL, dzL) > 0.015
          ? Math.atan2(-dzL, dxL)
          : (curSample.validTan ? Math.atan2(-curSample.tz, curSample.tx) : s.yaw);

        const blendDist = Math.min(0.22, s.spline.totalLen * 0.42);
        if (rem < blendDist && cfg.arrivalYaw != null) {
          const blendEnd = smooth(1 - rem / Math.max(0.02, blendDist));
          targetYaw = wrapAngle(pathYaw + wrapAngle(cfg.arrivalYaw - pathYaw) * blendEnd);
        } else {
          targetYaw = pathYaw;
        }

        const yawErr = stepYawSmooth(targetYaw, dt);
        const curvLimit = Math.min(MAX_SPEED, 0.90 / (curSample.curv + 0.32));
        const brakeLimit = Math.sqrt(2 * 0.38 * rem);
        const rawAlign = smoothstep(1.22, 0.26, Math.abs(yawErr));
        const alignGate = rem < Math.max(0.20, blendDist) ? Math.max(0.45, rawAlign) : rawAlign;
        const desiredSpeed = Math.min(MAX_SPEED, curvLimit, brakeLimit) * alignGate;

        const accelK = desiredSpeed > s.speed ? 4.0 : 5.8;
        s.speed += (desiredSpeed - s.speed) * (1 - Math.exp(-accelK * dt));
        s.dist = Math.min(s.spline.totalLen, s.dist + s.speed * dt);

        const nextSample = sampleSpline(s.spline, s.dist);
        s.x = nextSample.x; s.z = nextSample.z;
        s.vx = nextSample.tx * s.speed; s.vz = nextSample.tz * s.speed;
        targetHeadYaw = clamp(wrapAngle(pathYaw - s.yaw) * 0.35, -0.28, 0.28);

        if (s.dist >= s.spline.totalLen - 0.016) {
          s.x = nextSample.x; s.z = nextSample.z;
          s.vx = 0; s.vz = 0; s.sub = 'act'; s.actT = 0;
        }
      } else {
        s.speed *= Math.exp(-8.0 * dt);
        s.vx = 0; s.vz = 0;
        const yawErr = stepYawSmooth(targetYaw, dt);
        if (cfg.actDur <= 0) {
          if (Math.abs(yawErr) < 0.14) advancePhase();
        } else if (Math.abs(yawErr) < 0.22 || s.actT > 0) {
          s.actT = Math.min(1, s.actT + dt / cfg.actDur);
          if (s.actT >= 1) advancePhase();
        }
      }
    } else if (!paused && dt > 0 && s.done) {
      s.speed = 0; s.vx = 0; s.vz = 0;
      stepYawSmooth(CAMERA_YAW, dt);
    }

    if (s.sub === 'travel' && cfg.planTone && s.spline.pts.length >= 2) {
      planPts = s.spline.pts;
    }

    switch (s.phase) {
      case 'approach_book': case 'approach_box': case 'relocate_fetch':
        if (s.sub === 'act') reach = Math.sin(smooth(s.actT) * Math.PI * 0.85);
        break;
      case 'shelve_book': case 'sofa_book':
        mood = s.visit === 2 ? 'proud' : 'steer';
        if (s.sub === 'act') reach = Math.sin(smooth(s.actT) * Math.PI * 0.85) * 0.72;
        break;
      case 'wipe_table':
        if (s.sub === 'act') {
          wiping = true;
          s.crumbsClean = Math.max(s.crumbsClean, s.actT);
        }
        break;
      case 'approach_drawer':
        if (s.sub === 'act' && !s.skillDrawer) {
          targetHeadYaw = Math.sin(s.actT * Math.PI * 2) * 0.22;
        }
        break;
      case 'use_drawer':
        mood = s.visit === 2 ? 'proud' : 'steer';
        if (s.sub === 'act') {
          if (s.actT < 0.36) {
            s.drawerHand = true;
            s.drawerOpen = smooth(s.actT / 0.36);
          } else if (s.actT < 0.64) {
            s.drawerOpen = 1;
            if (s.actT > 0.44 && s.box2.held) {
              s.box2 = { ...ITEM_POS.boxDrawer, loc: 'drawer', held: false };
            }
            reach = Math.sin(smooth((s.actT - 0.36) / 0.28) * Math.PI) * 0.55;
          } else {
            s.drawerHand = true;
            s.drawerOpen = 1 - smooth((s.actT - 0.64) / 0.36);
          }
        }
        break;
      case 'return_home': case 'done':
        mood = (s.bookPref || s.skillDrawer) ? 'proud' : 'happy';
        break;
    }

    if (s.asking) mood = 'probe';

    // Attentive head glance toward the exact 3D point you clicked!
    if (s.glanceAge < 0.85 && dt > 0) {
      s.glanceAge += dt;
      const gWeight = 1 - smooth(s.glanceAge / 0.85);
      targetHeadYaw = targetHeadYaw * (1 - gWeight) + s.glanceYaw * gWeight;
    }

    const targetHeadPitch = reach > 0.25 ? -0.14 : (wiping || s.drawerHand ? -0.10 : 0);
    if (instant) {
      s.headYaw = targetHeadYaw;
      s.headPitch = targetHeadPitch;
    } else if (!paused && dt > 0) {
      const hk = 1 - Math.exp(-5.0 * dt);
      s.headYaw += (targetHeadYaw - s.headYaw) * hk;
      s.headPitch += (targetHeadPitch - s.headPitch) * hk;
    }

    const carrying = s.book1.held || s.box2.held;

    window.__IH_DOT_POSE = {
      x: s.x, z: s.z, yaw: s.yaw, yawRate: s.yawRate, speed: s.speed,
      phase: s.phase, sub: s.sub, drawerOpen: s.drawerOpen, bookPref: s.bookPref,
    };

    return {
      clock: s.clock, x: s.x, z: s.z, yaw: s.yaw, speed: s.speed,
      headYaw: s.headYaw, headPitch: s.headPitch, lookX: s.asking ? 0.26 : 0,
      mood, carrying, wiping, reach, instant,
      asking: s.asking, askTarget: s.askTarget,
      bookPref: s.bookPref, skillShelf: !!s.bookPref, skillDrawer: s.skillDrawer,
      drawerOpen: s.drawerOpen, drawerHand: s.drawerHand,
      visit: s.visit, phase: s.phase,
      book1: s.book1, box2: s.box2, crumbsClean: s.crumbsClean,
      recordTrail: !paused && !s.asking && !s.done && s.sub === 'travel' && s.speed > 0.04,
      planPts, planTone,
    };
  }

  function getDockCopy() {
    if (s.asking && s.askTarget === 'book') {
      return {
        badge: tr('举手求教 · 1/2', 'ASKING · 1/2'),
        text: tr('初到陌生客厅，这本夹着书签的书该放哪儿？直接点 3D 书架或沙发教我。', 'New room—where should this book go? Click the 3D bookshelf or sofa directly.'),
      };
    }
    if (s.asking && s.askTarget === 'drawer') {
      return {
        badge: tr('举手求教 · 2/2', 'ASKING · 2/2'),
        text: tr('这个陌生抽屉我没开过，点一下 3D 黄铜拉手教我怎么拉？', 'Never opened this cabinet—tap the 3D brass handle to show me how.'),
      };
    }
    const prefLabel = s.bookPref === 'sofa' ? tr('沙发', 'the sofa') : tr('书架', 'the bookshelf');
    const map = {
      approach_book: [
        s.visit === 2 ? tr('第 2 次 · 独立', 'VISIT 2 · SOLO') : tr('陌生客厅', 'NEW ROOM'),
        s.visit === 2
          ? tr('换了新书与新杂物，按你教的习惯（书放' + prefLabel + ' + 拉抽屉）独立收拾。', 'New items—following your saved rule (book → ' + prefLabel + ', pull drawer) solo.')
          : tr('轮式双臂进场，先去茶几拿起这本精装书。', 'Wheeled dual-arm entering the new room—picking up the book first.'),
      ],
      ask_book: [tr('举手求教 · 1/2', 'ASKING · 1/2'), tr('直接点 3D 书架或沙发教我放哪儿。', 'Tap the 3D bookshelf or sofa to teach me.')],
      shelve_book: [
        s.visit === 2 ? tr('技能复用', 'LEARNED') : tr('当场改道', 'TAUGHT'),
        s.visit === 2
          ? tr('记得书收进书架，新书直接归位、不再举手。', 'Remembered your bookshelf rule—shelving solo.')
          : tr('收到！书收进书架（途中点沙发可随时改主意）。', 'Got it! Shelving the book (tap the sofa anytime to redirect).'),
      ],
      sofa_book: [
        s.visit === 2 ? tr('技能复用', 'LEARNED') : tr('当场改道', 'TAUGHT'),
        s.visit === 2
          ? tr('记得你喜欢把书留沙发上，新书直接放好、不再举手。', 'Remembered your sofa preference—placing it solo.')
          : tr('明白！书留沙发上方便继续读（点书架可随时改收书架）。', 'Got it! Leaving the book on the sofa (tap the shelf anytime to move it).'),
      ],
      relocate_fetch: [
        tr('随时改主意', 'REDIRECTING'),
        tr('收到新指令！马上回去把书挪去' + prefLabel + '并更新习惯。', 'Updated! Going back to move the book to ' + prefLabel + ' and saving it.'),
      ],
      wipe_table: [
        tr('自主判断', 'AUTONOMOUS'),
        tr('升降脊柱下沉，茶几碎屑自己擦干净，不用麻烦你。', 'Lowering torso to wipe coffee-table crumbs autonomously.'),
      ],
      approach_box: [
        tr('继续收拾', 'TIDYING'),
        tr('地上还有一只收纳盒，我去拿起来收进柜子。', 'Picking up the keepsake box from the rug next.'),
      ],
      approach_drawer: [
        s.visit === 2 ? tr('技能复用', 'LEARNED') : tr('遇到陌生柜门', 'NEW CABINET'),
        s.visit === 2
          ? tr('记得拉黄铜把手开抽屉，直接过去收纳。', 'I know how to open this brass drawer now—heading straight over.')
          : tr('来到胡桃木边柜前，这个封闭抽屉之前没开过……', 'Approaching the walnut cabinet—never opened this drawer before…'),
      ],
      ask_drawer: [
        tr('举手求教 · 2/2', 'ASKING · 2/2'),
        tr('这个陌生抽屉我没开过，点一下 3D 黄铜拉手教我怎么拉？', 'Never opened this cabinet—tap the 3D brass handle to show me how.'),
      ],
      use_drawer: [
        s.visit === 2 ? tr('独立操作', 'SOLO SKILL') : tr('当场学会', 'TAUGHT'),
        s.visit === 2
          ? tr('自己降下机身拉开黄铜抽屉、放好盒子再推合，零卡壳！', 'Lowering waist to pull the brass drawer, stow the box, and close it solo!')
          : tr('学会拉黄铜把手了！拉开抽屉、放入收纳盒并轻轻合上。', 'Learned the brass handle! Sliding open, stowing the box, and closing it.'),
      ],
      return_home: [
        tr('收尾检查', 'WRAPPING UP'),
        tr('全部归位，退回空地再扫视一遍客厅。', 'Everything stowed—returning for a final room check.'),
      ],
      done: [
        s.visit === 2 ? tr('独立全包 ✓', 'SOLO DONE ✓') : tr('已学会 2 项', '2 SKILLS SAVED'),
        s.visit === 2
          ? tr('陌生求教 2 → 0 · 按你的习惯（书放' + prefLabel + ' + 擦茶几 + 拉抽屉）全部独立完成。', 'Prompts 2 → 0 · Completed your rules (book → ' + prefLabel + ', wipe, brass drawer) solo.')
          : tr('刚来时不会做，教一次全上手了！点右侧看第 2 次独立完成（仍可点 3D 家具改主意）。', 'Mastered in 1 teach each—try Visit 2 solo (or click 3D furniture to change rules).'),
      ],
    }[s.phase];
    return { badge: map[0], text: map[1] };
  }

  function renderJournal() {
    entriesEl.replaceChildren();
    const list = visitHistory.slice();
    if (!list.some(v => v.visit === s.visit)) {
      const bookDone = s.book1.loc === 'bookShelf' || s.book1.loc === 'bookSofa';
      list.push({
        visit: s.visit, asks: s.asks, bookPref: s.bookPref, skillDrawer: s.skillDrawer,
        completed: (bookDone ? 1 : 0) + (s.box2.loc === 'drawer' ? 1 : 0),
      });
    }
    for (const row of list) {
      const li = document.createElement('li');
      const b = document.createElement('b');
      b.textContent = row.visit === 1 ? tr('第 1 次 · 陌生', 'Visit 1 · New') : tr('第 2 次 · 熟悉', 'Visit 2 · Solo');
      const wrap = document.createElement('span');
      wrap.textContent = tr('完成 ' + row.completed + '/2 项收纳 · 主动举手 ' + row.asks + ' 次',
        row.completed + '/2 items stowed · ' + row.asks + ' hand-raise(s)');
      const sm = document.createElement('small');
      const prefStr = row.bookPref === 'sofa' ? tr('书留沙发', 'Book → Sofa')
        : row.bookPref === 'shelf' ? tr('书归书架', 'Book → Shelf') : '';
      const learned = [prefStr, row.skillDrawer ? tr('拉黄铜抽屉', 'Brass drawer') : ''].filter(Boolean);
      sm.textContent = tr('已掌握习惯：' + (learned.length ? learned.join(' + ') + ' ✓' : '无（初次进入）'),
        'Saved skills: ' + (learned.length ? learned.join(' + ') + ' ✓' : 'None yet'));
      wrap.append(sm); li.append(b, wrap); entriesEl.append(li);
    }
    explanationEl.textContent = (s.bookPref && s.skillDrawer)
      ? tr('你可以直接点击 3D 书架、沙发、茶几或黄铜抽屉拉手来实时指挥或更改偏好，第 2 次打扫会严格复用你教的规则。',
          'Click the 3D bookshelf, sofa, table, or brass drawer handle anytime to steer or update rules; Visit 2 faithfully replays them solo.')
      : tr('直接点击 3D 场景里的书架、沙发或黄铜抽屉拉手教它一次，支持拖动画面微调视角。',
          'Click directly on the 3D bookshelf, sofa, or brass drawer handle to teach once; drag to gently orbit the room.');
  }

  function syncUI() {
    const skillCount = (s.bookPref ? 1 : 0) + (s.skillDrawer ? 1 : 0);
    sceneEl.dataset.phase = s.phase;
    sceneEl.dataset.visit = String(s.visit);
    sceneEl.dataset.skills = String(skillCount);
    sceneEl.dataset.bookPref = s.bookPref || 'none';
    sceneEl.dataset.asking = String(s.asking);
    sceneEl.dataset.paused = String(paused);

    visitLabel.textContent = s.visit === 1
      ? tr('陌生客厅 · 第 1 次', 'Unfamiliar Room · Visit 1')
      : tr('熟悉客厅 · 第 2 次', 'Familiar Room · Visit 2');

    skillShelfChip.dataset.learned = String(!!s.bookPref);
    skillShelfText.textContent = s.bookPref === 'sofa'
      ? tr('书留沙发', 'Book → Sofa')
      : tr('书归书架', 'Book → Shelf');
    skillDrawerChip.dataset.learned = String(s.skillDrawer);

    const copy = getDockCopy();
    bubbleBadge.textContent = copy.badge;
    bubbleText.textContent = copy.text;

    btnTeach.classList.toggle('is-sage', s.done && s.visit === 1);
    if (s.done) {
      btnTeach.disabled = false;
      btnTeachLabel.textContent = s.visit === 1 ? tr('看第 2 次独立完成', 'Watch Visit 2 solo') : tr('重回陌生第 1 次', 'Replay Visit 1');
      btnAlt.hidden = false;
      btnAltLabel.textContent = s.bookPref === 'sofa' ? tr('改放书架', 'Move to shelf') : tr('改放沙发', 'Move to sofa');
      btnVisit.hidden = true;
    } else if (s.asking && s.askTarget === 'book') {
      btnTeach.disabled = false;
      btnTeachLabel.textContent = tr('教它：放书架', 'Teach: Bookshelf');
      btnAlt.hidden = false;
      btnAltLabel.textContent = tr('教它：留沙发', 'Teach: Sofa');
      btnVisit.hidden = false;
      btnVisitLabel.textContent = tr('跳到第 2 次', 'Visit 2');
    } else if (s.asking && s.askTarget === 'drawer') {
      btnTeach.disabled = false;
      btnTeachLabel.textContent = tr('教它：拉黄铜把手', 'Teach: Pull handle');
      btnAlt.hidden = true;
      btnVisit.hidden = false;
      btnVisitLabel.textContent = tr('跳到第 2 次', 'Visit 2');
    } else if (!s.bookPref) {
      btnTeach.disabled = false;
      btnTeachLabel.textContent = tr('教它：放书架', 'Teach: Bookshelf');
      btnAlt.hidden = false;
      btnAltLabel.textContent = tr('教它：留沙发', 'Teach: Sofa');
      btnVisit.hidden = false;
      btnVisitLabel.textContent = tr('跳到第 2 次', 'Visit 2');
    } else if (!s.skillDrawer) {
      btnTeach.disabled = false;
      btnTeachLabel.textContent = tr('教它：拉黄铜把手', 'Teach: Pull handle');
      btnAlt.hidden = false;
      btnAltLabel.textContent = s.bookPref === 'sofa' ? tr('改放书架', 'Switch → Shelf') : tr('改放沙发', 'Switch → Sofa');
      btnVisit.hidden = false;
      btnVisitLabel.textContent = tr('跳到第 2 次', 'Visit 2');
    } else {
      btnTeach.disabled = true;
      btnTeachLabel.textContent = s.visit === 2 ? tr('全程独立执行中…', 'Executing solo…') : tr('已学会 2/2 技能 ✓', '2/2 skills saved ✓');
      btnAlt.hidden = true;
      btnVisit.hidden = false;
      btnVisitLabel.textContent = s.visit === 1 ? tr('看第 2 次独立完成', 'Watch Visit 2 solo') : tr('重回陌生第 1 次', 'Replay Visit 1');
    }

    const mTitle = paused ? tr('播放', 'Play') : tr('暂停', 'Pause');
    btnMotion.title = mTitle; btnMotion.setAttribute('aria-label', mTitle);
    $('use', btnMotion).setAttribute('href', paused ? '#play' : '#pause');

    if (dialog.open) renderJournal();
  }

  function render3D(dt, instant = false) {
    if (!stage3d) return;
    stage3d.renderFrame(stepKinematics(dt, instant), dt);
  }

  function tick(now) {
    rafId = 0;
    if (!inView || document.hidden) { lastTs = 0; return; }
    const dt = lastTs ? Math.min(0.065, (now - lastTs) / 1000) : 0.016;
    lastTs = now;
    if (!paused) s.clock += dt;
    render3D(dt, false);
    if (!paused) rafId = requestAnimationFrame(tick);
  }

  function ensureLoop() {
    if (paused || !inView || document.hidden) { if (rafId) { cancelAnimationFrame(rafId); rafId = 0; lastTs = 0; } return; }
    if (!rafId) { lastTs = 0; rafId = requestAnimationFrame(tick); }
  }

  try {
    stage3d = window.createLivingRoom3D(canvas, {
      onShelfClick: pt => teachBook('shelf', pt),
      onSofaClick: pt => teachBook('sofa', pt),
      onDrawerClick: pt => teachDrawer(pt),
      onTableClick: pt => onTableClick(pt),
      onOrbit: () => { if (paused) render3D(0, false); },
      onDotClick: () => {
        if (s.asking) { onPrimaryTeach(); return; }
        if (!s.done) {
          s.asking = true;
          s.askTarget = !s.bookPref ? 'book' : 'drawer';
          s.asks++;
          syncUI();
          if (paused) render3D(0, true);
        }
      },
      onHover: (target, cx, cy) => {
        viewport.classList.toggle('hover-interactive', !!target);
        if (!target) { hoverTag.classList.remove('visible'); return; }
        const rect = canvasWrap.getBoundingClientRect();
        hoverTag.textContent = target === 'shelf'
          ? (s.bookPref === 'shelf' ? tr('开放书架 · 已选为归位', 'Bookshelf · Saved') : tr('点书架：教它把书放这儿', 'Bookshelf: Teach book → shelf'))
          : target === 'sofa'
            ? (s.bookPref === 'sofa' ? tr('米白沙发 · 已选为放书处', 'Sofa · Saved') : tr('点沙发：教它把书留这儿', 'Sofa: Teach book → sofa'))
            : target === 'drawer'
              ? (s.skillDrawer ? tr('黄铜抽屉 · 已学会拉开', 'Brass Drawer · Learned') : tr('点黄铜拉手：教它拉开抽屉', 'Brass Handle: Teach how to pull'))
              : target === 'table'
                ? (s.wiped ? tr('胡桃木茶几 · 已擦净', 'Coffee table · Clean') : tr('点茶几：让它现在来擦碎屑', 'Coffee table: Wipe crumbs now'))
                : (s.asking ? tr('点击回应举手求助', 'Click to answer hand-raise') : tr('轮式双臂机器人 · 拖动可转视角', 'Wheeled dual-arm · Drag to orbit'));
        hoverTag.style.transform = `translate(${Math.round(cx - rect.left + 12)}px, ${Math.round(cy - rect.top - 30)}px)`;
        hoverTag.classList.add('visible');
      },
    });
  } catch (err) { console.error('3D room init failed:', err); }

  btnTeach.addEventListener('click', onPrimaryTeach);
  btnAlt.addEventListener('click', onAltChoice);
  btnVisit.addEventListener('click', startNextVisit);
  btnMotion.addEventListener('click', () => { userToggledMotion = true; paused = !paused; syncUI(); render3D(0, false); ensureLoop(); });
  btnReset.addEventListener('click', () => { visitHistory = []; initVisit(1, '', false); ensureLoop(); });
  btnLog.addEventListener('click', () => { renderJournal(); dialog.showModal(); });
  const camBtns = [...document.querySelectorAll('[data-cam]')];
  camBtns.forEach(b => b.addEventListener('click', () => {
    camBtns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    if (stage3d && stage3d.setCameraPreset) {
      stage3d.setCameraPreset(b.dataset.cam);
      if (paused) render3D(0, false);
    }
  }));
  const btnReach = $('#btn-reach');
  if (btnReach) {
    btnReach.addEventListener('click', () => {
      const next = btnReach.getAttribute('aria-pressed') !== 'true';
      btnReach.setAttribute('aria-pressed', String(next));
      if (stage3d && stage3d.setReachVisible) {
        stage3d.setReachVisible(next);
        if (paused) render3D(0, false);
      }
    });
  }
  const btnSpark = $('#btn-spark');
  if (btnSpark) {
    btnSpark.addEventListener('click', () => {
      if (stage3d && stage3d.celebrateMemory) {
        stage3d.celebrateMemory();
        if (paused) render3D(0, false);
      }
    });
  }
  $('#close-log').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
  document.addEventListener('themechange', () => { if (stage3d) { stage3d.syncTheme(); render3D(0, false); } });
  if ('ResizeObserver' in window) new ResizeObserver(() => { if (stage3d) { stage3d.resize(); render3D(0, false); } }).observe(canvasWrap);
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { inView = e.isIntersecting; ensureLoop(); }, { threshold: 0.05 }).observe(viewport);
  document.addEventListener('visibilitychange', ensureLoop);
  onLanguage(() => { syncUI(); });

  initVisit(1, '', false);
  ensureLoop();
};
