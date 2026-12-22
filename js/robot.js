// The WANEES robot, sculpted in code to match the poster. Every part can move on its own.
import * as THREE from '../vendor/three.module.min.js';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';

const V2 = THREE.Vector2, V3 = THREE.Vector3;
const mix = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const U = { ao: { value: 1 }, refl: { value: 0 } };

/* Every material gets two extras: soft contact shading (baked ahead of time) and a fade for the floor reflection. */
export function dress(m) {
  m.onBeforeCompile = s => {
    s.uniforms.uAo = U.ao; s.uniforms.uRefl = U.refl;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 occ; varying vec2 vOcc; varying float vWy;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvOcc = occ; vWy = (modelMatrix * vec4(transformed, 1.)).y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uAo, uRefl; varying vec2 vOcc; varying float vWy;')
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        vec3 aoK = mix(vec3(1.), vec3(.07, .1, .2), clamp(max(uAo * vOcc.x, vOcc.y), 0., 1.));
        reflectedLight.indirectDiffuse *= aoK; reflectedLight.indirectSpecular *= aoK; reflectedLight.directDiffuse *= mix(vec3(1.), aoK, .55);
        #ifdef USE_CLEARCOAT
          clearcoatSpecularIndirect *= aoK;
        #endif`)
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif (uRefl > 0.) gl_FragColor *= uRefl * smoothstep(-1.7, 0., vWy);');
  };
  return m;
}
const phys = o => dress(new THREE.MeshPhysicalMaterial(o)), std = o => dress(new THREE.MeshStandardMaterial(o)), lit = o => dress(new THREE.MeshBasicMaterial({ toneMapped: false, ...o }));
export const M = {
  shell: phys({ color: '#f4f2ed', roughness: .42, clearcoat: .42, clearcoatRoughness: .16 }),
  soft: phys({ color: '#f7f6f3', roughness: .62, clearcoat: .12, clearcoatRoughness: .5, sheen: .5, sheenRoughness: .6, sheenColor: '#dbe8ff' }),
  blue: phys({ color: '#4d8fdd', roughness: .36, clearcoat: .8, clearcoatRoughness: .12 }),
  deep: phys({ color: '#1f4f96', roughness: .32, clearcoat: .8, clearcoatRoughness: .12 }),
  dark: phys({ color: '#1b212b', roughness: .5, clearcoat: .3, clearcoatRoughness: .4 }),
  tyre: std({ color: '#1a1e25', roughness: .86 }),
  metal: std({ color: '#b9c1cc', roughness: .26, metalness: .9 }),
  seam: std({ color: '#a7a9ab', roughness: .8 }),
  board: phys({ color: '#12407e', roughness: .45, clearcoat: .5 }),
  gold: std({ color: '#e0bb6c', roughness: .3, metalness: .85 }),
  heart: lit({ color: '#4b95f2' }),
  led: lit({ color: '#9ed0ff' }),
  ear: lit({ color: '#6db0fb' }),
};

export const mesh = (g, m, x = 0, y = 0, z = 0, shadow = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = shadow; return o; };
const lathe = (pts, m, seg = 56) => (pts[0][1] > pts[pts.length - 1][1] && (pts = [...pts].reverse()), mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(p => new V2(...p))).getPoints(Math.round(pts.length * 3.2)), seg), m));

export const heartShape = k => {
  const s = new THREE.Shape(); s.moveTo(0, -.95 * k);
  s.bezierCurveTo(-1.5 * k, .05 * k, -.95 * k, 1.15 * k, 0, .45 * k); s.bezierCurveTo(.95 * k, 1.15 * k, 1.5 * k, .05 * k, 0, -.95 * k); return s;
};

/* A raised plate that follows a curved surface. surf(a, y) gives a point for an angle and a height. */
function plate(surf, R, yc, hw, hh, rad, lift, mat, n = 64, gap = 0) {
  const pad = .035, W = hw + pad, H = hh + pad, nx = Math.max(12, Math.round(n * W / Math.max(W, H))), ny = Math.max(12, Math.round(n * H / Math.max(W, H)));
  const pos = [], occ = [], idx = [], e = .004, A = new V3(), B = new V3(), C = new V3(), N = new V3();
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const X = mix(-W, W, i / nx), Y = mix(-H, H, j / ny), a = X / R, y = yc + Y;
    const qx = Math.abs(X) - hw + rad, qy = Math.abs(Y) - hh + rad, d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rad;
    surf(a, y, A); surf(a + e, y, B); surf(a, y + e, C); N.crossVectors(B.sub(A), C.sub(A)).normalize();
    A.addScaledVector(N, mix(-.02, lift, 1 - sm(-Math.min(.016, hh * .8), Math.min(.01, hh), d)));
    pos.push(A.x, A.y, A.z); occ.push(gap * Math.exp(-(((d - .002) / .008) ** 2)));
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.userData.occ0 = occ;
  return mesh(g, mat);
}

/* ---------- eyes: a blue ring and a pale lens like the poster, with a big soft pupil so they look kind ---------- */
function makeEye(side) {
  const S = 384, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; let last = '';
  const heart = k => { g.beginPath(); g.moveTo(0, .95 * k); g.bezierCurveTo(-1.5 * k, -.05 * k, -.95 * k, -1.15 * k, 0, -.45 * k); g.bezierCurveTo(.95 * k, -1.15 * k, 1.5 * k, -.05 * k, 0, .95 * k); };
  const RING = '#4a8ce0', INK = '#12305f';
  return { tex, draw(f) {
    const key = [f.open, f.happy, f.sad, f.dim, f.love, f.wide, f.gx, f.gy].map(v => v.toFixed(2)).join(); if (key === last) return; last = key;
    g.setTransform(1.5, 0, 0, 1.5, S / 2, S / 2); g.clearRect(-128, -128, 256, 256); g.save(); g.lineCap = g.lineJoin = 'round';
    const r = 90 * (1 + f.wide * .08);
    if (f.love > .5) { g.fillStyle = '#3f86de'; heart(80); g.fill(); }
    else if (f.happy > .5 || f.open < .16) { g.strokeStyle = INK; g.lineWidth = 21; g.beginPath(); if (f.happy > .5) g.arc(f.gx * 8, 44, 76, Math.PI * 1.13, Math.PI * 1.87); else g.arc(0, -58, 84, Math.PI * .26, Math.PI * .74); g.stroke(); }
    else {
      const o = Math.min(1, f.open), ry = r * o, lens = () => { g.beginPath(); g.ellipse(0, 0, r, ry, 0, 0, 7); };
      g.save(); lens(); g.clip();
      const l = g.createRadialGradient(0, 0, r * .3, 0, 0, r); l.addColorStop(0, '#eaf4ff'); l.addColorStop(.8, '#d3e8ff'); l.addColorStop(1, '#8cc0fa'); g.fillStyle = l; g.fillRect(-128, -128, 256, 256);
      const x = f.gx * 11, y = f.gy * 9 + 1 + 9 * f.sad, p = r * .79, q = g.createRadialGradient(x, y + p * .75, p * .1, x, y, p * 1.05); q.addColorStop(0, '#4d93ea'); q.addColorStop(.55, '#1f4f9c'); q.addColorStop(1, '#0d2350');
      g.fillStyle = q; g.beginPath(); g.arc(x, y, p, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - p * .3, y - p * .36, p * .27, p * .24, -.5, 0, 7); g.fill(); g.globalAlpha = .75; g.beginPath(); g.arc(x + p * .36, y + p * .4, p * .12, 0, 7); g.fill(); g.globalAlpha = 1;
      g.restore();
      g.strokeStyle = RING; g.lineWidth = 10; lens(); g.stroke();
      if (f.sad > .02) { // a small brow, raised on the inside: worried, never angry
        g.globalAlpha = Math.min(1, f.sad * 1.5); g.strokeStyle = INK; g.lineWidth = 11; g.beginPath(); g.moveTo(-side * 44, -118); g.quadraticCurveTo(side * 22, -116, side * 58, -96); g.stroke();
      }
    }
    g.restore(); tex.needsUpdate = true;
  } };
}
/* the line that joins the eyes on the poster, a small smile, and a little warmth on the cheeks */
function makeLine() {
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; let last = '';
  return { tex, draw(f) {
    const shut = f.happy > .5 || f.love > .5 ? 1 : 0, key = [f.happy, f.sad, f.dim, f.wide, shut].map(v => v.toFixed(2)).join(); if (key === last) return; last = key;
    g.clearRect(0, 0, W, H); const cx = 512, y = 220;
    for (const s of [-1, 1]) { const x = cx + s * 392, r = g.createRadialGradient(x, y + 142, 0, x, y + 142, 66), a = (.3 + .3 * f.happy) * (1 - .6 * f.sad); r.addColorStop(0, `rgba(122,176,245,${a})`); r.addColorStop(1, 'rgba(122,176,245,0)'); g.fillStyle = r; g.fillRect(x - 80, y + 60, 160, 170); }
    g.lineCap = 'round'; if (!shut) { g.lineWidth = 8; g.strokeStyle = '#4a8ce0'; g.beginPath(); g.moveTo(cx - 147, y); g.lineTo(cx + 147, y); g.stroke(); }
    g.lineWidth = 11; g.strokeStyle = '#1b3f7d';
    const w = 50 + 26 * f.happy - 8 * f.sad, d = 24 + 24 * f.happy - 38 * f.sad, my = y + 112 - 14 * f.happy + 12 * f.sad;
    g.beginPath(); g.moveTo(cx - w, my); g.quadraticCurveTo(cx, my + d * 1.5, cx + w, my); g.stroke();
    tex.needsUpdate = true;
  } };
}

export function buildRobot() {
  const bot = new THREE.Group(), upper = new THREE.Group(), parts = {}, touch = [];
  const PIV = .82; upper.position.y = PIV; bot.add(upper);
  const part = (name, x, y, z, off, low) => {
    const g = new THREE.Group(); if (!low) y -= PIV; g.position.set(x, y, z);
    g.userData = { home: new V3(x, y, z), off: new V3(...off), spin: 0, vel: 0 }; (low ? bot : upper).add(g); parts[name] = g; g.name = name; return g;
  };
  const spot = (parent, name, geo, x, y, z) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial()); m.position.set(x, y, z); m.visible = false; m.userData.touch = name; parent.add(m); touch.push(m); return m; };

  /* ----- head ----- */
  const head = part('head', 0, 2.34, 0, [0, 1.8, 0]), HR = new V3(.74, .565, .645), hy = .5, EY = -.05, PW = 2.2;
  const skG = new THREE.SphereGeometry(1, 96, 64);
  { // a full, rounded shape like the poster: softer than a ball, never pointed
    const p = skG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = (Math.abs(x) ** PW + Math.abs(y) ** PW + Math.abs(z) ** PW) ** (-1 / PW); p.setXYZ(i, x * k * HR.x, y * k * HR.y, z * k * HR.z); }
    skG.computeVertexNormals(); const n = skG.attributes.normal, w = 97; for (let r = 0; r < 65; r++) { const a = r * w, b = a + 96, v = new V3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
  }
  head.add(mesh(skG, M.shell, 0, hy, 0));
  // a patch that lies exactly on the head, so the face is flush and nothing sticks out
  const onHead = (X0, Y0, hw, hh, n, m, tex, lift) => {
    const pos = [], uv = [], idx = [];
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const X = X0 + (i / n * 2 - 1) * hw, Y = Y0 + (j / m * 2 - 1) * hh, z = Math.max(0, 1 - Math.abs(X / HR.x) ** PW - Math.abs(Y / HR.y) ** PW) ** (1 / PW); pos.push(X * lift, Y * lift, z * HR.z * lift); uv.push(i / n, j / m); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const o = mesh(g, lit({ map: tex, transparent: true, depthWrite: false }), 0, hy, 0, false); head.add(o); return o;
  };
  const line = makeLine(); onHead(0, EY, .5, .25, 48, 24, line.tex, 1.012).renderOrder = 3;
  const eyes = []; for (const s of [-1, 1]) { const eye = makeEye(s); onHead(s * .27, EY + .035, .178, .178, 24, 24, eye.tex, 1.013).renderOrder = 3; eyes.push(eye); }
  for (const s of [-1, 1]) {
    const ear = new THREE.Group(); ear.position.set(s * .722, hy - .03, 0); ear.rotation.z = -s * Math.PI / 2; ear.scale.setScalar(1.1); head.add(ear);
    ear.add(lathe([[.0, .062], [.13, .062], [.19, .052], [.218, .02], [.225, -.03], [.235, -.075]], M.shell));
    const r = mesh(new THREE.TorusGeometry(.14, .013, 12, 64), M.ear, 0, .06, 0, false); r.rotation.x = Math.PI / 2; ear.add(r);
    ear.add(lathe([[0, .078], [.07, .076], [.1, .066], [.108, .05]], M.shell));
    const r2 = mesh(new THREE.TorusGeometry(.222, .011, 10, 64), M.deep, 0, -.02, 0); r2.rotation.x = Math.PI / 2; ear.add(r2);
  }
  spot(head, 'head', new THREE.SphereGeometry(.68, 16, 12), 0, hy, 0).scale.y = .8;

  /* ----- collar ----- */
  const collar = part('collar', 0, 2.31, 0, [0, 1.42, 0]);
  const cr = mesh(new THREE.TorusGeometry(.375, .052, 24, 80), M.deep, 0, .01, 0); cr.rotation.x = Math.PI / 2; collar.add(cr);
  collar.add(mesh(new THREE.CylinderGeometry(.33, .33, .14, 48), M.dark, 0, .02, 0));

  /* ----- torso ----- */
  const shell = part('shell', 0, PIV, 0, [0, 1.3, 0]); shell.userData.base = 0;
  const T = new THREE.Group(); T.position.y = -PIV; shell.add(T);
  const DZ = .92, prof = new THREE.SplineCurve([[.5, .79], [.6, .83], [.645, .98], [.668, 1.22], [.66, 1.48], [.615, 1.78], [.54, 2.03], [.445, 2.2], [.36, 2.28]].map(p => new V2(...p))).getPoints(240);
  const rOf = y => { let i = 1; while (i < prof.length - 1 && prof[i].y < y) i++; const A = prof[i - 1], B = prof[i]; return mix(A.x, B.x, Math.min(1, Math.max(0, (y - A.y) / (B.y - A.y || 1)))); };
  const ys = []; for (let i = 0; i <= 60; i++) ys.push(prof[Math.round(i / 60 * 240)].y); for (let i = -6; i <= 6; i++) ys.push(1.1 + i * .003); ys.sort((a, b) => a - b);
  const groove = y => Math.exp(-(((y - 1.1) / .006) ** 2));
  const tG = new THREE.LatheGeometry([new V2(.4, .785), ...ys.map(y => new V2(rOf(y) - .012 * groove(y), y))], 88); tG.scale(1, 1, DZ); tG.computeVertexNormals();
  { const p = tG.attributes.position, n = tG.attributes.normal, occ = [], c = ys.length + 1; for (let i = 0; i < p.count; i++) occ.push(.85 * groove(p.getY(i))); tG.userData.occ0 = occ; for (let j = 0; j < c; j++) { const a = j, b = 88 * c + j, v = new V3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } }
  T.add(mesh(tG, M.shell));
  const inner = mesh(new THREE.LatheGeometry(ys.map(y => new V2(rOf(y) - .035, y)), 48), std({ color: '#7f8ba0', side: THREE.BackSide, roughness: .85 })); inner.scale.z = DZ; inner.userData.skip = 1; T.add(inner);
  const torsoS = (a, y, o) => { const r = rOf(y); return o.set(r * Math.sin(a), y, r * Math.cos(a) * DZ); };
  T.add(plate(torsoS, .64, 1.6, .37, .37, .13, .015, M.shell, 100, .95));
  T.add(plate(torsoS, .6, 1.885, .085, .008, .008, .017, M.dark, 26));
  const hG = new THREE.Group(), hyy = 1.62, slope = (rOf(hyy + .05) - rOf(hyy - .05)) / .1 * DZ; hG.position.set(0, hyy, rOf(hyy) * DZ + .014); hG.rotation.x = Math.atan(slope); T.add(hG);
  hG.add(mesh(new THREE.TorusGeometry(.128, .009, 12, 64), M.blue)); hG.add(mesh(new THREE.CircleGeometry(.125, 48), std({ color: '#e4e8ef', roughness: .6 }), 0, 0, -.001, false));
  const hE = new THREE.ExtrudeGeometry(heartShape(.058), { depth: .008, bevelEnabled: true, bevelSize: .008, bevelThickness: .012, bevelSegments: 6, curveSegments: 24 });
  const heart = mesh(hE, M.heart, 0, .002, .004, false); hG.add(heart);
  spot(T, 'heart', new THREE.SphereGeometry(.17, 12, 10), 0, hyy, .58); const sb = spot(T, 'body', new THREE.CapsuleGeometry(.6, .4, 6, 14), 0, 1.5, 0); sb.scale.z = .9;

  /* ----- inside: tray, computer board, speaker ----- */
  const core = part('core', 0, 1.35, 0, [0, -.12, 0]);
  for (const y of [-.4, .4]) core.add(mesh(new RoundedBoxGeometry(.78, .045, .6, 4, .022), M.metal, 0, y, 0));
  for (const x of [-.33, .33]) for (const z of [-.23, .23]) { core.add(mesh(new THREE.CylinderGeometry(.016, .016, .8, 14), M.metal, x, 0, z)); core.add(mesh(new THREE.CylinderGeometry(.028, .028, .02, 6), M.gold, x, .43, z)); }
  const pi = new THREE.Group(); pi.position.set(0, .13, .25); core.add(pi);
  pi.add(mesh(new RoundedBoxGeometry(.6, .4, .022, 3, .01), M.board));
  const chip = (w, h, d, m, x, y) => pi.add(mesh(new RoundedBoxGeometry(w, h, d, 2, .006), m, x, y, .011 + d / 2));
  chip(.13, .13, .03, M.metal, -.07, .02); chip(.085, .11, .02, M.dark, .07, .03); chip(.06, .06, .018, M.dark, -.21, -.07); chip(.05, .05, .014, M.dark, .08, -.1);
  for (const y of [.115, .005, -.115]) { chip(.11, .085, .09, M.metal, .235, y); pi.add(mesh(new THREE.BoxGeometry(.004, .055, .06), M.dark, .291, y, .056)); }
  chip(.07, .04, .03, M.metal, -.2, -.17); chip(.05, .03, .03, M.metal, -.09, -.18);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 18; i++) pi.add(mesh(new THREE.BoxGeometry(.009, .009, .05), M.gold, -.26 + i * .022, .163 + r * .018, .035, false));
  const pled = mesh(new THREE.SphereGeometry(.009, 10, 8), M.led, -.27, -.13, .02, false); pi.add(pled);
  const spk = new THREE.Group(); spk.position.set(0, -.21, .27); core.add(spk);
  const sp = lathe([[.045, .045], [.05, .03], [.1, .014], [.118, .034], [.138, .034], [.145, .0], [.145, -.06]], M.dark, 48); sp.rotation.x = Math.PI / 2; spk.add(sp);
  const dome = mesh(new THREE.SphereGeometry(.046, 24, 12, 0, 7, 0, 1.4), M.metal, 0, 0, .03); dome.rotation.x = Math.PI / 2; spk.add(dome);

  /* ----- base ----- */
  const base = part('base', 0, 0, 0, [0, -.22, 0], true);
  const bp = new THREE.SplineCurve([[.55, .17], [.78, .175], [.92, .21], [.985, .3], [1, .42], [.985, .58], [.94, .7], [.86, .775], [.72, .805], [.4, .81]].map(p => new V2(...p))).getPoints(110);
  const sq = a => (Math.abs(Math.sin(a)) ** 4.2 + Math.abs(Math.cos(a)) ** 4.2) ** (-1 / 4.2);
  const baseR = y => { let i = 1; while (i < bp.length - 1 && bp[i].y < y) i++; const A = bp[i - 1], B = bp[i]; return mix(A.x, B.x, Math.min(1, Math.max(0, (y - A.y) / (B.y - A.y || 1)))); };
  const baseS = (a, y, o) => { const k = baseR(y) * sq(a); return o.set(Math.sin(a) * k * .55, y, Math.cos(a) * k * .52); };
  { const n = 112, m = 44, pos = [], idx = []; for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const p = bp[Math.round(j / m * 110)], a = i / n * Math.PI * 2, k = p.x * sq(a); pos.push(Math.sin(a) * k * .55, p.y, Math.cos(a) * k * .52); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; idx.push(a, b, a + n, b, b + n, a + n); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); base.add(mesh(g, M.blue)); }
  base.add(plate(baseS, .52, .305, .3, .052, .05, .022, M.dark, 90, .8));
  const strip = plate(baseS, .52, .43, .27, .0075, .0075, .012, M.led, 90); strip.castShadow = false; base.add(strip);
  const lid = mesh(new THREE.CylinderGeometry(.5, .52, .05, 64), M.dark, 0, .805, 0); lid.scale.z = .92; base.add(lid);
  spot(base, 'base', new THREE.BoxGeometry(1.5, .75, 1), 0, .45, 0);

  /* ----- wheels ----- */
  const lug = new RoundedBoxGeometry(.034, .115, .05, 2, .01);
  for (const s of [-1, 1]) {
    const w = part(s < 0 ? 'wheelL' : 'wheelR', s * .69, .45, .0, [s * .6, -.22, 0], true), tip = new THREE.Group(), spin = new THREE.Group(); tip.rotation.z = -s * Math.PI / 2; w.add(tip); tip.add(spin); w.userData.wheel = spin;
    spin.add(lathe([[.3, -.125], [.36, -.137], [.405, -.125], [.428, -.085], [.434, 0], [.428, .085], [.405, .125], [.36, .137], [.3, .125]], M.tyre, 80));
    spin.add(mesh(new THREE.CylinderGeometry(.35, .35, .03, 48), M.dark, 0, -.1, 0));
    const L = new THREE.InstancedMesh(lug, M.tyre, 60), d = new THREE.Object3D();
    for (let i = 0; i < 60; i++) { const k = i % 2 ? 1 : -1, a = i / 60 * Math.PI * 2; d.position.set(Math.cos(a) * .432, k * .058, Math.sin(a) * .432); d.rotation.set(0, -a, 0); d.rotateX(k * .5); d.updateMatrix(); L.setMatrixAt(i, d.matrix); } L.castShadow = true; spin.add(L);
    spin.add(lathe([[0, .165], [.1, .162], [.2, .15], [.275, .128], [.305, .1], [.31, .05], [.31, -.12]], M.shell, 72));
    const ring = (r, t, y, m) => { const o = mesh(new THREE.TorusGeometry(r, t, 12, 72), m, 0, y, 0); o.rotation.x = Math.PI / 2; spin.add(o); };
    ring(.262, .009, .134, M.blue); ring(.085, .006, .162, M.seam); spin.add(lathe([[0, .178], [.04, .177], [.055, .168], [.058, .15]], M.deep, 32));
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; spin.add(mesh(new THREE.CylinderGeometry(.014, .014, .02, 14), M.metal, Math.cos(a) * .175, .15, Math.sin(a) * .175)); }
  }

  /* ----- arms: soft robotics. Each arm is a single piece of soft material that bends up and down like a tube ----- */
  const arms = {};
  const NS = 34, NR = 28, LEN = 1.04;
  const rad = t => { const b = mix(.15, .132, sm(0, .35, t)) - .012 * sm(.45, .74, t) + .034 * sm(.7, .88, t); const e = (t - .87) / .13; return e > 0 ? b * Math.sqrt(Math.max(0, 1 - e * e)) : b; };
  for (const s of [-1, 1]) {
    const a = part(s < 0 ? 'armL' : 'armR', s * .56, 1.99, 0, [s * .74, .7, 0]);
    const socket = mesh(new THREE.SphereGeometry(.156, 44, 30), M.soft, s * .055, .005, 0); a.add(socket);
    const geo = new THREE.BufferGeometry(), n = (NS + 1) * (NR + 1), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), occ = new Float32Array(n * 2), idx = [];
    for (let j = 0; j <= NS; j++) for (let i = 0; i <= NR; i++) occ[(j * (NR + 1) + i) * 2] = .5 * Math.exp(-j / NS * 9);
    for (let j = 0; j < NS; j++) for (let i = 0; i < NR; i++) { const p = j * (NR + 1) + i, q = p + NR + 1; s > 0 ? idx.push(p, p + 1, q, q, p + 1, q + 1) : idx.push(p, q, p + 1, q, q + 1, p + 1); }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('occ', new THREE.BufferAttribute(occ, 2)); geo.setIndex(idx);
    const skin = mesh(geo, M.soft, s * .06, 0, 0); skin.frustumCulled = false; skin.userData.skip = 1; a.add(skin);
    const hand = new THREE.Group(); a.add(hand);
    // w: angle at the shoulder, tip: angle at the end. The difference is what makes it look soft.
    const bend = (w, tip, st = 1) => {
      let y = 0, z = 0, x = 0; const h = LEN * st / NS;
      for (let j = 0; j <= NS; j++) {
        const t = j / NS, an = mix(w, tip, sm(0, 1, t)), dy = -Math.cos(an), dz = -Math.sin(an), out = .3 * (1 - .75 * sm(.15, .95, t)), L = Math.hypot(out, 1);
        const r = rad(t) / Math.sqrt(st), dr = (rad(Math.min(1, t + .012)) - rad(Math.max(0, t - .012))) / (.024 * LEN);
        for (let i = 0; i <= NR; i++) {
          const al = i / NR * Math.PI * 2, c = Math.cos(al), q = Math.sin(al), k = (j * (NR + 1) + i) * 3;
          const thumb = .062 * Math.exp(-(((t - .8) / .05) ** 2)) * Math.max(0, -c) ** 4, flat = 1 - .2 * sm(.74, .9, t), R = r + thumb;
          pos[k] = s * (x + R * c); pos[k + 1] = y + R * q * flat * dz; pos[k + 2] = z - R * q * flat * dy;
          const nl = Math.max(-6, dr); let nx = c - nl * out / L, ny = q * dz - nl * dy / L, nz = -q * dy - nl * dz / L; const m = Math.hypot(nx, ny, nz) || 1; nor[k] = s * nx / m; nor[k + 1] = ny / m; nor[k + 2] = nz / m;
        }
        if (j === Math.round(NS * .84)) hand.position.set(s * (x + .06), y, z);
        x += out / L * h; y += dy / L * h; z += dz / L * h;
      }
      geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
    };
    bend(0, -.2);
    arms[s < 0 ? 'L' : 'R'] = { hand, bend, s };
    spot(a, 'arm', new THREE.SphereGeometry(.2, 10, 8), 0, 0, 0); spot(hand, 'hand', new THREE.SphereGeometry(.22, 10, 8), 0, 0, 0);
  }

  // parts whose soft shading was worked out together
  const bakeSets = [[head, collar, shell, base], [parts.wheelL], [parts.wheelR], [core], [parts.armL], [parts.armR]];
  const bakeList = []; bakeSets.forEach((set, k) => set.forEach(g => g.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.userData.touch && !o.userData.skip && o.castShadow) bakeList.push([k, o]); })));
  const setOcc = bytes => { let i = 0; for (const [, o] of bakeList) { const n = o.geometry.attributes.position.count, a = new Float32Array(n * 2), z = o.geometry.userData.occ0; for (let v = 0; v < n; v++) { a[v * 2] = bytes ? bytes[i++] / 255 : 0; a[v * 2 + 1] = z ? z[v] : 0; } o.geometry.setAttribute('occ', new THREE.BufferAttribute(a, 2)); } };
  return { bot, upper, parts, eyes, line, heart, arms, touch, strip, bakeList, bakeSets, setOcc };
}
