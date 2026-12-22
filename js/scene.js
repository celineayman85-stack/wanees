// WANEES 3D stage: lights, camera, the robot's behaviour and what happens when you touch it.
import * as THREE from '../vendor/three.module.min.js';
import { buildRobot, heartShape, mesh, U } from './robot.js';
import shade from './robot-shade.js';
import { M as RM } from './robot.js';
import { makeCloud, makeSenses, makeRoad, STOPS, LOBES } from './worlds.js';

const V3 = THREE.Vector3, PI2 = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => t * t * (3 - 2 * t), sm = (a, b, x) => ease(clamp((x - a) / (b - a)));
const canvasTex = (w, h, draw) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
const M = {
  wall: new THREE.MeshStandardMaterial({ color: '#eef2f8', roughness: .95, emissive: '#dfe8f5', emissiveIntensity: .3 }),
  paper: new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: .8, side: THREE.DoubleSide, emissive: '#e6eefa', emissiveIntensity: .22 }),
};

/* ---------- photo studio: big soft lights, drawn once and reflected in the robot's surface ---------- */
function studio(renderer) {
  const s = new THREE.Scene();
  const sky = canvasTex(16, 256, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#93a5c4'); l.addColorStop(.45, '#5c6e90'); l.addColorStop(.56, '#2f3d59'); l.addColorStop(1, '#4b5d80'); g.fillStyle = l; g.fillRect(0, 0, w, h); });
  s.add(new THREE.Mesh(new THREE.SphereGeometry(30, 32, 24), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide })));
  const soft = canvasTex(128, 128, (g, w) => { g.filter = 'blur(9px)'; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(20, 20, w - 40, w - 40, 16); g.fill(); });
  const card = (w, h, k, x, y, z, tint = '#ffffff') => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, color: new THREE.Color(tint).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 1, 0); s.add(m); };
  card(18, 13, 6, -2, 15, 5); card(7, 17, 6.5, -14, 5, 8); card(3.4, 17, 6, 14, 4, 5, '#cfe2ff'); card(5, 15, 3.5, 10, 5, -12, '#9cc6ff'); card(5, 15, 3.5, -11, 5, -12, '#9cc6ff'); card(20, 5, 1.6, 0, -10, 9, '#cddcf5');
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .02).texture; p.dispose(); return t;
}

/* ---------- poster set: the wall with the child's profile, the curling paper and the steps ---------- */
function buildSet() {
  const g = new THREE.Group();
  const S = .0262, X = x => (x - 262) * S, Y = y => (312 - y) * S;
  const h = new THREE.Path();
  h.moveTo(X(205), Y(318));
  h.lineTo(X(205), Y(120));
  h.bezierCurveTo(X(208), Y(82), X(238), Y(62), X(262), Y(68));
  h.bezierCurveTo(X(284), Y(76), X(296), Y(108), X(299), Y(146));
  h.bezierCurveTo(X(300), Y(166), X(296), Y(176), X(301), Y(188));
  h.bezierCurveTo(X(308), Y(204), X(322), Y(214), X(327), Y(224));
  h.bezierCurveTo(X(331), Y(234), X(314), Y(234), X(312), Y(240));
  h.bezierCurveTo(X(311), Y(246), X(318), Y(249), X(315), Y(254));
  h.bezierCurveTo(X(313), Y(258), X(309), Y(258), X(310), Y(260));
  h.bezierCurveTo(X(317), Y(262), X(314), Y(269), X(310), Y(272));
  h.bezierCurveTo(X(307), Y(277), X(312), Y(282), X(310), Y(290));
  h.bezierCurveTo(X(306), Y(302), X(290), Y(301), X(274), Y(301));
  h.bezierCurveTo(X(258), Y(302), X(254), Y(310), X(253), Y(318));
  h.closePath();
  const wall = new THREE.Shape([[-22, -.2], [22, -.2], [22, 18], [-22, 18]].map(p => new THREE.Vector2(...p)));
  wall.holes.push(h);
  const w = mesh(new THREE.ExtrudeGeometry(wall, { depth: .3, bevelEnabled: false, curveSegments: 20 }), M.wall, 0, 0, -2.3); g.add(w);
  const room = canvasTex(1024, 1024, (c, W, H) => {
    const l = c.createLinearGradient(0, 0, W * .5, H); l.addColorStop(0, '#1d4a94'); l.addColorStop(.5, '#0d2654'); l.addColorStop(1, '#06122c');
    c.fillStyle = l; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(140,185,255,.2)'; c.lineWidth = 1.5;
    for (let i = 0; i <= 16; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, H); c.moveTo(0, i * 64); c.lineTo(W, i * 64); c.stroke(); }
    c.fillStyle = 'rgba(190,220,255,.8)'; for (const [x, y] of [[5, 4], [9, 6], [11, 3], [7, 9], [12, 10], [10, 12]]) { c.beginPath(); c.arc(x * 64, y * 64, 5, 0, 7); c.fill(); }
  });
  g.add(mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: room }), .6, 3.6, -3.4, false));
  // paper: a cone-shaped curl hinged on the back of the head
  const nu = 40, nv = 24, pos = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const t = j / nv, y = lerp(Y(66), Y(228) + .75 * Math.sin(i / nu * Math.PI), t), R = lerp(.12, .78, t), a = i / nu * Math.PI * 1.28;
    pos.push(X(206) + R * Math.sin(a) * 1.15 + lerp(.95, 0, t), y, -1.99 + R * (1 - Math.cos(a)));
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); pg.setIndex(idx); pg.computeVertexNormals();
  g.add(mesh(pg, M.paper));
  for (let i = 0; i < 6; i++) g.add(mesh(new THREE.BoxGeometry(1.5, .26 * (i + 1), .5), M.wall, -3.5 + i * .24, .13 * (i + 1), 1.0 - i * .5));
  const floor = mesh(new THREE.PlaneGeometry(44, 30), M.wall, 0, 0, 8); floor.rotation.x = -Math.PI / 2; floor.castShadow = false; g.add(floor);
  g.visible = false;
  return g;
}


/* ---------- how it stands and how it feels ---------- */
// each arm has one shoulder motor: 0 hangs down, -1.57 points at you, -3 is straight up. curl closes the fingers a little
const POSE = {
  rest: { L: .03, R: .03}, wave: { L: -.05, R: -2.62, c: 0 }, cheer: { L: -2.72, R: -2.72, c: 0 }, offer: { L: -1.22, R: .03, c: .05 },
  care: { L: -.78, R: -.78, c: .15 }, breathe: { L: -.6, R: -.6, c: .15 }, heart: { L: -1.12, R: -1.12}, five: { L: .03, R: -2.1, c: 0 },
  tuck: { L: -.55, R: -.55, c: .4 }, wings: { L: -1.5, R: -1.5, c: 0 }, oops: { L: -2.35, R: -2.35, c: 0 }, up1: { L: -2.75, R: -.35, c: .05 }, up2: { L: -.35, R: -2.75, c: .05 },
};
POSE.roll = { L: -.35, R: -.35 };
const F0 = { open: 1, happy: 0, sad: 0, dim: 0, love: 0, wide: 0 };
const FACE = { calm: F0, happy: { ...F0, happy: 1 }, sad: { ...F0, sad: .85, dim: .3 }, much: { ...F0, open: .05, dim: .5 }, fine: { ...F0, sad: .55 }, love: { ...F0, love: 1 }, wow: { ...F0, wide: 1 } };
const MOOD = { calm: ['calm', 'rest', .06], happy: ['happy', 'cheer', 0], sad: ['sad', 'offer', .13], much: ['much', 'breathe', 0], fine: ['fine', 'care', -.17] };
const TIME = { wave: 2.6, dance: 4.6, spin: 1.7, five: 2, tickle: 1.6, love: 2.8, boop: 1.4, hop: .75 };

export function start(canvas, opts) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.autoClear = false;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.environment = studio(renderer);
  const cam = new THREE.PerspectiveCamera(28, 1, .1, 150);

  const key = new THREE.DirectionalLight('#fffaf2', 1.6); key.position.set(-3.5, 6.5, 5); key.castShadow = true;
  key.shadow.mapSize.set(1536, 1536); key.shadow.radius = 5; key.shadow.bias = -.0005; key.shadow.normalBias = .025;
  Object.assign(key.shadow.camera, { left: -4.5, right: 4.5, top: 6, bottom: -3, near: .5, far: 20 });
  const aim = new THREE.Object3D(); aim.position.set(0, 1.8, 0);
  const rim = (c, x, y, z) => { const l = new THREE.SpotLight(c, 0, 0, .7, .8, 0); l.position.set(x, y, z); l.target = aim; scene.add(l); return l; };
  const fill = new THREE.DirectionalLight('#eaf2ff', .8); fill.position.set(1.5, .6, 8); scene.add(key, fill, aim); const rimL = rim('#2f80ff', -4.5, 4, -4.5), rimR = rim('#6eacff', 4.5, 3.4, -3.8);

  const R = buildRobot(), { bot, upper, parts, arms } = R;
  R.setOcc(Uint8Array.from(atob(shade), c => c.charCodeAt(0))); scene.add(bot);
  const set = buildSet(); scene.add(set);
  for (const k in RM) RM[k].fog = false; for (const k in M) M[k].fog = false; const haze = new THREE.Fog('#000000', 16, 74);
  const cloud = makeCloud(canvas.clientWidth < 760), senses = makeSenses(), road = makeRoad(opts.stops); scene.add(cloud.root, senses.root, road.root); cloud.mat.fog = false;
  const cloudIn = { kind: 0, at: null, focus: new V3(...LOBES[0]), drag: 0 }, fx = [0, 0, 0, 0]; let sense = -1, stopSeen = -1;

  /* floor: cast shadow, soft contact shadow, glow, ring */
  const flat = (size, mat, y) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat); m.rotation.x = -Math.PI / 2; m.position.y = y; scene.add(m); return m; };
  const blob = (stops) => canvasTex(256, 256, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); stops.forEach(([p, c]) => r.addColorStop(p, c)); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const basic = o => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, ...o });
  const shadowFloor = flat(30, new THREE.ShadowMaterial({ color: '#0b2147', opacity: .2 }), 0); shadowFloor.receiveShadow = true;
  const glow = flat(9, basic({ map: blob([[0, 'rgba(58,138,240,.7)'], [.35, 'rgba(30,96,190,.45)'], [1, 'rgba(20,70,150,0)']]) }), .004);
  const contact = flat(3.1, basic({ map: blob([[0, 'rgba(4,12,32,.85)'], [.42, 'rgba(4,12,32,.62)'], [.72, 'rgba(4,12,32,.16)'], [1, 'rgba(4,12,32,0)']]) }), .008);
  const ringMat = basic({ color: '#8fc0ff' }), ring = new THREE.Mesh(new THREE.TorusGeometry(1.45, .006, 6, 160), ringMat); ring.rotation.x = Math.PI / 2; ring.position.y = .01; scene.add(ring);
  const pulseMat = basic({ color: '#8fc0ff' }), pulse = new THREE.Mesh(new THREE.TorusGeometry(1.45, .008, 6, 120), pulseMat); pulse.rotation.x = Math.PI / 2; pulse.position.y = .012; pulse.visible = false; scene.add(pulse); let pulseT = -9;

  /* little 3D hearts and beads that pop out */
  const hg = new THREE.ExtrudeGeometry(heartShape(.075), { depth: .02, bevelEnabled: true, bevelSize: .012, bevelThickness: .016, bevelSegments: 3, curveSegments: 12 });
  const pops = [[new THREE.InstancedMesh(hg, new THREE.MeshPhysicalMaterial({ color: '#4b95f2', roughness: .3, clearcoat: 1, emissive: '#1c5cc0', emissiveIntensity: .5 }), 14), []], [new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.045, 3), new THREE.MeshPhysicalMaterial({ roughness: .3, clearcoat: 1 }), 44), []]];
  for (const [m] of pops) { m.frustumCulled = false; m.visible = false; scene.add(m); }
  const beads = ['#ffffff', '#8fc0ff', '#4b95f2', '#1f4f96'].map(c => new THREE.Color(c)); for (let i = 0; i < 44; i++) pops[1][0].setColorAt(i, beads[i % 4]);
  const rnd = (a, b) => a + Math.random() * (b - a), dummy = new THREE.Object3D();
  function pop(kind, at, n) { if (calm) return; const l = pops[kind][1], cap = pops[kind][0].count; for (let i = 0; i < n; i++) { if (l.length >= cap) l.shift(); l.push({ p: at.clone(), v: kind ? new V3(rnd(-1.7, 1.7), rnd(.9, 3), rnd(-.6, 1.3)) : new V3(rnd(-.5, .5), rnd(.7, 1.3), rnd(.1, .5)), a: -i * (kind ? 0 : .13), life: kind ? 1.3 : 1.9, r: rnd(0, 6), k: rnd(.7, 1.3) }); } }
  function stepPops(dt) {
    pops.forEach(([m, l], kind) => {
      for (const q of l) { q.a += dt; if (q.a < 0) continue; q.v.y += (kind ? -5.2 : .12) * dt; q.p.addScaledVector(q.v, dt); q.r += dt * (kind ? 4 : 1); }
      for (let i = l.length - 1; i >= 0; i--) if (l[i].a > l[i].life) l.splice(i, 1);
      m.visible = l.some(q => q.a > 0); if (!m.visible) return;
      for (let i = 0; i < m.count; i++) { const q = l[i]; if (q && q.a > 0) { const u = q.a / q.life; dummy.position.copy(q.p); if (!kind) dummy.position.x += Math.sin(q.a * 3 + q.r) * .06; dummy.rotation.set(0, kind ? q.r : Math.sin(q.r * 1.5) * .7, kind ? q.r : .12); dummy.scale.setScalar(q.k * sm(0, .12, u) * (1 - sm(.72, 1, u))); } else dummy.scale.setScalar(0); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); }
      m.instanceMatrix.needsUpdate = true;
    });
  }

  /* ----- state ----- */
  const cur = { dist: 10, ty: 1.7, yaw: -.3, ox: 0, oy: 0, e: 0, lum: 0, el: .05, look: 1, form: 0, lon: 10, lat: 15, pin: 0, p: 0 };
  let target = { ...cur }, first = true, W = 1, H = 1, dpr = 1, small = false;
  let mood = null, calm = opts.calm, raf = 0, active = false, last = 0, slow = 0, mode = 'stage', now = 0;
  let act = null, intro = -1, blinkAt = 2, blink = -1, idleAt = 5, idle = { hy: 0, hz: 0, gx: 0, gy: 0 }, idleEnd = 0, prevYaw = null, roll = 0;
  const ptr = { x: 0, y: 0, seen: 0 }, face = { ...F0, gx: 0, gy: 0 }, v = new V3(), v2 = new V3();
  // springs give everything a little follow-through instead of stopping dead
  const S = {}; const spring = (n, to, dt, k = 90, c = 11) => { const s = S[n] ??= { x: to, v: 0 }; if (calm || first) { s.x = to; s.v = 0; return to; } for (let i = 0; i < 2; i++) { const h = dt / 2; s.v += (k * (to - s.x) - c * s.v) * h; s.x += s.v * h; } return s.x; };
  const drag = { c: 0, cv: 0, on: false, yaw: 0, v: 0, x: 0, y: 0, moved: 0, hit: null, t: 0 };

  function size() {
    W = canvas.clientWidth; H = canvas.clientHeight; small = W < 760; dpr = Math.min(devicePixelRatio || 1, small ? 1.75 : 2);
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); cam.aspect = W / H; request();
  }

  function perform(name, quiet) {
    if (cur.e > .3 && target.e > .3) return;
    act = { n: name, t: now || performance.now() / 1000, d: TIME[name], did: 0 }; if (!quiet) opts.onSay?.(name); request();
    if (calm) { act = null; const f = { love: 'love', tickle: 'happy', dance: 'happy', five: 'happy', boop: 'wow' }[name]; if (f) { calmFace = f; clearTimeout(calmT); calmT = setTimeout(() => { calmFace = null; request(); }, 1800); request(); } }
  }
  let calmFace = null, calmT = 0, lastP = 0;

  function step(t, dt) {
    now = t; const k = first || calm ? 1 : 1 - Math.exp(-dt * 7);
    for (const n in cur) cur[n] += ((target[n] ?? cur[n]) - cur[n]) * k;
    const live = calm ? 0 : 1, m = mood && MOOD[mood];
    const together = 1 - clamp(cur.e * 4);

    /* what it wants to do this frame */
    let pose = m ? m[1] : mode === 'poster' ? 'offer' : 'rest', fc = calmFace || (m ? m[0] : 'calm');
    let bob = Math.sin(t * (mood === 'much' ? 1.2 : 1.9)) * (mood === 'much' ? .022 : .01), sway = 0, turn = 0, lean = 0, hz = m ? m[2] : 0, hx = 0, hy = 0, sq = 0, hop = 0, wobL = 0, wobR = 0, beat = 0, shake = 0;
    if (mood === 'happy') { const b = t * 5.2; bob += Math.abs(Math.sin(b)) * .035; sway = Math.sin(b) * .035; hz += Math.sin(b) * .05; wobL = Math.sin(t * 7) * .16; wobR = Math.sin(t * 7 + 1.4) * .16; }
    if (mood === 'sad') { lean = .06; hx = .1; }
    if (mood === 'much') { const b = Math.sin(t * 1.2); wobL = wobR = -b * .5; sq = b * .008; }
    if (mood === 'fine') { hx = .04; lean = .04; }

    for (let i = 0; i < 4; i++) fx[i] += ((sense === i ? 1 : 0) - fx[i]) * (calm ? 1 : 1 - Math.exp(-dt * 5)); if (mode === 'stage' && sense === 0) { hz += .16; } if (sense === 1) { lean += .05; } if (sense === 2) { fc = fc === 'calm' ? 'calm' : fc; bob *= 1.6; }
    if (mode === 'road') { bob += Math.abs(Math.sin(cur.p * 260)) * .012; if (!act) pose = 'roll'; }
    if (act) {
      const p = (t - act.t) / act.d, q = clamp(p), A = sm(0, .1, q) * (1 - sm(.86, 1, q)), once = (at, f) => { if (q >= at && !(act.did & 1)) { act.did |= 1; f(); } };
      if (act.n === 'wave') { pose = 'wave'; fc = q > .2 && q < .85 ? 'happy' : fc; wobR = Math.sin(t * 9) * .3 * A; hz += .12 * A; sway += -.03 * A; }
      if (act.n === 'dance') { const b = (t - act.t) * 6.4; fc = 'happy'; pose = Math.sin(b / 2) > 0 ? 'up1' : 'up2'; bob += Math.abs(Math.sin(b)) * .075 * A; sway += Math.sin(b) * .1 * A; hz += -Math.sin(b) * .16 * A; turn += Math.sin(b / 2) * .38 * A; sq += Math.sin(b * 2) * .018 * A; }
      if (act.n === 'spin') { pose = 'wings'; fc = 'happy'; const u = ease(clamp((q - .06) / .74)); turn += u * PI2; lean -= Math.sin(q * Math.PI) * .05; once(.8, () => { act.done = 1; }); }
      if (act.n === 'five') { pose = q < .12 || q > .88 ? pose : 'five'; const push = sm(.38, .46, q) * (1 - sm(.5, .66, q)); wobR = .42 * push; lean += .09 * push - .05 * sm(.1, .3, q) * (1 - sm(.36, .44, q)); fc = q > .42 ? 'happy' : 'wow'; once(.45, () => { parts.armR.updateWorldMatrix(true, true); arms.R.hand.getWorldPosition(v2); pop(1, v2, 22); pulseT = t; }); }
      if (act.n === 'tickle') { pose = 'tuck'; fc = 'happy'; wobL = Math.sin(t * 21) * .22 * A; wobR = Math.sin(t * 21 + 2) * .22 * A; shake = Math.sin(t * 34) * .035 * A; sway += Math.sin(t * 17) * .05 * A; hz += Math.sin(t * 15) * .1 * A; sq -= .03 * A; }
      if (act.n === 'love') { pose = 'heart'; fc = q > .08 && q < .9 ? 'love' : fc; beat = 1; hz += .13 * A; sway += Math.sin(t * 3) * .035 * A; once(.12, () => { R.heart.getWorldPosition(v2); pop(0, v2, 9); }); }
      if (act.n === 'boop') { pose = q < .5 ? 'oops' : pose; fc = q < .5 ? 'wow' : 'happy'; hx -= .24 * sm(0, .08, q) * (1 - sm(.3, .5, q)); lean -= .06 * A * (1 - sm(.4, .6, q)); }
      if (act.n === 'hop') { hop = Math.max(0, Math.sin(clamp(q / .7) * Math.PI)) * .2; sq += q < .7 ? .03 : -.05 * (1 - sm(.7, 1, q)); fc = 'happy'; }
      if (p >= 1) { if (act.n === 'spin' && S.turn) { S.turn.x -= PI2; prevYaw -= PI2; } act = null; }
    } else if (live && !m && together > .9) {
      if (t > idleAt) { const o = [{ hy: .5, gx: .9 }, { hy: -.5, gx: -.9 }, { hz: .16 }, { hz: -.16 }, { hx: .1, gy: .9, gx: -.4, hy: -.2 }, { blink: 1 }][Math.floor(Math.random() * 6)]; idle = { hy: 0, hz: 0, hx: 0, gx: 0, gy: 0, ...o }; idleEnd = t + rnd(.9, 1.7); idleAt = idleEnd + rnd(2.2, 4.5); if (o.blink) { blink = t; blinkAt = t + .24; } }
      if (t > idleEnd) idle = { hy: 0, hz: 0, hx: 0, gx: 0, gy: 0 };
    }

    /* entrance: rolls in, brakes, turns to you */
    let bx = mode === 'poster' ? -.35 : 0, introYaw = 0;
    if (intro >= 0) { const q = clamp((t - intro) / 1.9), u = 1 - (1 - q) ** 3; bx += 6.2 * (1 - u) * (small ? .55 : 1); introYaw = -1.25 * (1 - sm(.62, 1, q)); lean += .11 * (1 - q) - .16 * Math.sin(clamp((q - .55) / .4) * Math.PI); if (q >= 1) { intro = -1; perform('wave'); } }
    const dp = mode === 'road' ? (cur.p - lastP) * 74 : 0; lastP = cur.p; if (mode === 'road') lean += clamp(dp * .5, -.14, .14);
    const dx = bx - bot.position.x; bot.position.x = bx;

    /* dragging it round */
    if (!drag.on) { drag.yaw += drag.v * dt; drag.v *= Math.exp(-dt * 2.6); const home = Math.round(drag.yaw / PI2) * PI2; if (Math.abs(drag.v) < 1.2) drag.yaw += (home - drag.yaw) * (1 - Math.exp(-dt * 3)); if (calm && drag.v) drag.v = 0; }

    /* body */
    const tn = act?.n === 'spin' ? (S.turn = { x: turn, v: 0 }).x : spring('turn', turn, dt, 120, 14);
    const yaw = cur.yaw + tn + drag.yaw + introYaw; bot.rotation.y = yaw;
    const dy = prevYaw === null ? 0 : yaw - prevYaw; prevYaw = yaw; roll += dx / .45;
    parts.wheelL.userData.wheel.rotation.y += -(dx / .45 + dp / .45 + dy * 1.55 * together) - parts.wheelL.userData.vel * dt; parts.wheelR.userData.wheel.rotation.y += dx / .45 + dp / .45 - dy * 1.55 * together + parts.wheelR.userData.vel * dt;
    const spinLag = clamp(-dy / Math.max(dt, .008) * .02, -.16, .16);
    upper.rotation.set(spring('lean', lean, dt, 110, 10) * together, 0, spring('sway', sway + spinLag * .6, dt, 130, 9) * together);
    const by = spring('bob', bob * live, dt, 260, 18), s = spring('sq', sq, dt, 240, 13);
    upper.position.y = .82 + by * together; upper.position.x = shake; upper.scale.set(1 - s * .5, 1 + s, 1 - s * .5); bot.position.y = hop;

    // taking it apart: each part leaves a moment after the one above
    const order = { head: 0, collar: .05, shell: .1, armL: .12, armR: .12, core: .2, base: .2, wheelL: .28, wheelR: .28 };
    for (const n in parts) {
      const p = parts[n], d = p.userData, q = ease(clamp((cur.e - order[n] * .8) / (1 - .28 * .8)));
      p.position.copy(d.home).addScaledVector(d.off, q);
      if (q > .5) p.position.y += Math.sin(t * 1.4 + order[n] * 22) * .025 * live * q;
      d.vel *= Math.exp(-dt * 1.7); d.spin += d.vel * dt; if (Math.abs(d.vel) < 1.6) d.spin += (Math.round(d.spin / PI2) * PI2 - d.spin) * (1 - Math.exp(-dt * 4)); if (!d.wheel) p.rotation.y = d.spin;
    }

    /* head and eyes: eyes move first, the head follows */
    const follow = live * cur.look * (t - ptr.seen < 6 ? 1 : 0) * (intro < 0 ? 1 : 0), side = Math.sin(yaw);
    const px = clamp(ptr.x - cur.ox * 2, -1, 1), py = clamp(ptr.y - cur.oy * 2 + .25, -1, 1);
    const gx = clamp(px * 1.25 * follow + idle.gx * (1 - follow), -1, 1), gy = clamp(py * follow + (idle.gy || 0) * (1 - follow), -1, 1);
    face.gx += (gx - face.gx) * (calm ? 1 : 1 - Math.exp(-dt * 13)); face.gy += (gy - face.gy) * (calm ? 1 : 1 - Math.exp(-dt * 13));
    const Hd = parts.head, back = clamp(Math.cos(yaw - cur.yaw), 0, 1);
    Hd.rotation.y += spring('hy', ((px * .5 * follow + idle.hy * (1 - follow)) * live - cur.yaw * .4) * back + spinLag * 1.6, dt, 70, 11) * together;
    Hd.rotation.x = spring('hx', hx + (py * .2 * follow + (idle.hx || 0) * (1 - follow)) * live, dt, 80, 10) * together;
    Hd.rotation.z = spring('hz', hz + (idle.hz || 0) * (1 - (act ? 1 : 0)) - upper.rotation.z * .7, dt, 80, 8) * together;
    if (live && t > blinkAt) { blink = t; blinkAt = t + 2.6 + Math.random() * 3.2; }
    const bl = live ? 1 - Math.max(0, 1 - Math.abs((t - blink - .08) / .08)) : 1, f = FACE[fc];
    for (const n in F0) face[n] += (f[n] - face[n]) * (first || calm ? 1 : 1 - Math.exp(-dt * 16));
    const show = { ...face, open: face.open * bl }; R.eyes[0].draw(show); R.eyes[1].draw(show); R.line.draw(show);

    /* arms: one soft piece each. The tip follows a moment after the shoulder */
    for (const n of ['L', 'R']) {
      const a = arms[n], P = POSE[together < .5 ? 'rest' : pose], wob = (n === 'L' ? wobL : wobR) * live, br = Math.sin(t * 1.9 - .5) * .03 * live, want = P[n] + wob - lean * .4;
      const w = spring(n, want * .86, dt, 80, 10), tip = spring(n + 't', want * 1.16 - .16, dt, 38, 6.5); a.bend(w + br, tip + br * 2, 1 + clamp(Math.abs(S[n].v) * .006, 0, .05));
    }

    /* heart, lights on the body */
    const hb = t * (beat ? 9 : mood === 'much' ? 1.2 : 3.4), thump = mood === 'much' ? .5 + .5 * Math.sin(hb) : Math.pow(Math.max(0, Math.sin(hb)), 6);
    R.heart.scale.setScalar(1 + live * thump * (beat ? .34 : .1)); R.heart.material.color.setStyle('#3d86e6').lerp(new THREE.Color('#a9d4ff'), (live * thump * .75 + (calm ? .2 : 0)));

    /* light */
    const L = cur.lum, D = 1 - L, stage = mode === 'stage';
    scene.environmentIntensity = lerp(.78, .86, L); key.intensity = lerp(1.3, 1.35, L); fill.intensity = lerp(1.1, .75, L); rimL.intensity = 9 * D; rimR.intensity = 6 * D; U.ao.value = .25 + .75 * together;
    glow.material.opacity = D * together; ringMat.opacity = D * .7 * together; glow.visible = ring.visible = D > .02 && stage;
    shadowFloor.material.opacity = .22 * L; shadowFloor.visible = stage; shadowFloor.position.y = -clamp(cur.e) * .22;
    contact.position.x = bx; contact.position.z = bot.position.z; contact.rotation.z = yaw; contact.material.opacity = together * (1 - hop * 2.4) * lerp(.9, .62, L); contact.visible = together > .02;
    const pt = (t - pulseT) / .9; pulse.visible = pt < 1 && stage; if (pulse.visible) { pulse.scale.setScalar(1 + pt * .55); pulseMat.opacity = (1 - pt) * .8; pulseMat.color.set(L > .5 ? '#1f4f96' : '#8fc0ff'); }
    stepPops(dt);

    /* worlds */
    const isCloud = mode === 'cloud', isRoad = mode === 'road'; bot.visible = !isCloud; cloud.root.visible = isCloud; road.root.visible = isRoad; scene.fog = isRoad ? haze : null; contact.visible = contact.visible && !isCloud;
    if (isCloud) { if (!drag.on) { drag.cv *= Math.exp(-dt * 2); drag.c += drag.cv * dt + (cloudIn.kind ? 0 : live * dt * .05 * (1 - cur.pin)); if (cur.pin > .3 && !cloudIn.kind) drag.c += (Math.round(drag.c / PI2) * PI2 - drag.c) * (1 - Math.exp(-dt * 3)); } cloudIn.drag = drag.c; cloud.mat.uniforms.px.value = dpr * (small ? .95 : 1.15); cloud.mat.uniforms.asp.value = W / H; cloud.mat.uniforms.mouse.value.set(t - ptr.seen < 3 && live ? ptr.x : 9, -ptr.y); cloud.step(t, cur, live, cloudIn); }
    if (isRoad) { road.step(t, cur.p, live); const k = STOPS.findIndex(s => Math.abs(cur.p - s) < .035); if (k >= 0 && k !== stopSeen) { stopSeen = k; if (!act) perform(k === 3 ? 'dance' : 'hop', true); if (live) { pop(1, new V3(0, 2.2, .4), 22); } } if (k < 0 && STOPS.every(s => Math.abs(cur.p - s) > .06)) stopSeen = -1; }
    senses.step(t, stage ? fx : [0, 0, 0, 0], live); if (stage && fx[0] + fx[1] + fx[2] > .01) senses.root.rotation.y = yaw * .35;

    /* camera */
    const d = cur.dist; cam.position.set(0, cur.ty + Math.sin(cur.el) * d, Math.cos(cur.el) * d); cam.lookAt(0, cur.ty, 0);
    cam.setViewOffset(W, H, -cur.ox * W, -(cur.oy + (target.scroll || 0)) * H, W, H); cam.updateProjectionMatrix();
    renderer.clear();
    if (stage && D > .05 && together > .5 && !small) { // glossy floor: draw the robot upside down first, fading out
      const vis = [glow, ring, contact, shadowFloor, pulse, ...pops.map(p => p[0])].map(o => [o, o.visible]); vis.forEach(([o]) => o.visible = false);
      const oy = bot.position.y; U.refl.value = .34 * D * together; bot.scale.y = -1; bot.position.y = -oy; renderer.shadowMap.autoUpdate = false; renderer.render(scene, cam);
      bot.scale.y = 1; bot.position.y = oy; U.refl.value = 0; renderer.shadowMap.autoUpdate = true; vis.forEach(([o, s]) => o.visible = s); renderer.clearDepth();
    }
    renderer.render(scene, cam); first = false; opts.onFrame?.(cur);
  }

  function loop(ms) {
    raf = 0; const t = ms / 1000, dt = Math.min(.05, last ? t - last : .016);
    // quietly lower the resolution on slow devices
    if (last && !calm) { slow = slow * .95 + (t - last > .03 ? .05 : 0); if (slow > .6 && dpr > 1) { dpr = Math.max(1, dpr - .25); renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); slow = 0; } }
    last = t; if (!active) { last = 0; return; }
    step(t, dt); if (!calm) request();
  }
  const request = () => { if (!raf && active && !document.hidden) raf = requestAnimationFrame(loop); };
  document.addEventListener('visibilitychange', () => { last = 0; request(); });

  /* ---------- touch, click, drag ---------- */
  const ray = new THREE.Raycaster(), nd = new THREE.Vector2();
  const zone = e => active && e.target.closest?.('#top,#autism,#meet,#inside,#feelings,#ai,#innovation,#demo') && !e.target.closest('a,button,input,select,label,form,.done,.say,.map,.top');
  const hit = e => { if (mode === 'cloud') return Math.abs(e.clientX / W - .5 - cur.ox) < (small ? .5 : .27) ? { name: 'cloud' } : null; nd.set(e.clientX / W * 2 - 1, -(e.clientY / H) * 2 + 1); ray.setFromCamera(nd, cam); const h = ray.intersectObjects(R.touch, false); if (!h.length) return null; const x = h.find(i => i.object.userData.touch === 'heart' && i.distance < h[0].distance + .35) || h[0]; let g = x.object; while (g && !parts[g.name]) g = g.parent; return { name: x.object.userData.touch, part: g?.name, right: x.point.x > bot.position.x }; };
  const poke = name => { const p = parts[name]; if (!p || calm) return; p.userData.vel += 10; request(); };
  let hov = 0;
  addEventListener('pointermove', e => {
    ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = e.clientY / innerHeight * 2 - 1; ptr.seen = now;
    if (drag.on) { const dx = e.clientX - drag.x; drag.moved += Math.abs(dx) + Math.abs(e.clientY - drag.y); if (drag.moved > 6 && drag.hit?.name === 'cloud') { drag.c += dx * .006; drag.cv = clamp(lerp(drag.cv, dx * .006 / .016, .35), -9, 9); request(); } else if (drag.moved > 6 && drag.can) { drag.yaw += dx * .0085; drag.v = clamp(lerp(drag.v, dx * .0085 / .016, .35), -14, 14); request(); } drag.x = e.clientX; drag.y = e.clientY; return; }
    if (e.pointerType === 'mouse' && e.timeStamp - hov > 60) { hov = e.timeStamp; document.documentElement.style.cursor = zone(e) && hit(e) ? 'grab' : ''; }
  }, { passive: true });
  addEventListener('pointerdown', e => {
    if (e.button || !zone(e)) return; const h = hit(e); if (!h) return;
    Object.assign(drag, { on: true, can: true, x: e.clientX, y: e.clientY, moved: 0, hit: h, v: 0 }); if (e.pointerType === 'mouse') { e.preventDefault(); document.documentElement.style.cursor = 'grabbing'; }
  });
  const drop = e => {
    if (!drag.on) return; drag.on = false; document.documentElement.style.cursor = '';
    if (e.type === 'pointerup' && drag.moved < 8) {
      if (drag.hit.name === 'cloud') { }
      else if (cur.e > .4) { poke(drag.hit.part); opts.onPart?.(drag.hit.part); }
      else { const n = drag.hit.name; perform({ head: 'boop', heart: 'love', hand: 'five', arm: 'wave', body: 'tickle', base: 'spin' }[n]); }
    } else if (drag.hit?.name !== 'cloud' && Math.abs(drag.v) > 9 && cur.e < .3) opts.onSay?.('whee');
    request();
  };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);

  size(); new ResizeObserver(size).observe(canvas);
  return {
    set(next, on, md) {
      if (md !== mode) { mode = md; first = true; act = null; set.visible = md === 'poster'; bot.position.set(md === 'poster' ? -.35 : 0, 0, md === 'poster' ? .5 : 0); lastP = next.p || 0; prevYaw = null; }
      target = next; if (on && !active) last = 0; active = on; request();
    },
    enter() { if (!calm) { intro = performance.now() / 1000; bot.position.x = 6.2; first = true; } request(); },
    side(d) { senses.root.scale.x = d; request(); }, stops(n, font) { road.rename(n, font); request(); },
    mood(m) { if (m !== mood) { mood = m; if (m) act = null; } request(); },
    do: perform, poke, sense(i) { sense = i; request(); },
    cloud(o) { Object.assign(cloudIn, { kind: o.kind, at: o.at || null }); if (o.lobe !== undefined) cloudIn.focus = new V3(...LOBES[o.lobe]); request(); },
    pinAt() { if (!cloudIn.at) return null; cloud.pin.getWorldPosition(v); v.project(cam); return [(v.x * .5 + .5) * W, (-v.y * .5 + .5) * H]; },
    lobeAt(i) { v.set(...LOBES[i]).applyMatrix4(cloud.pts.matrixWorld); v.project(cam); return [(v.x * .5 + .5) * W, (-v.y * .5 + .5) * H]; }, calm(c) { calm = c; act = null; intro = -1; drag.yaw = drag.v = 0; request(); },
    at(name, x = 0, y = 0, z = 0) { v.set(x, y, z); parts[name].localToWorld(v); v.project(cam); return [(v.x * .5 + .5) * W, (-v.y * .5 + .5) * H]; },
    info: () => renderer.info.render,
  };
}
