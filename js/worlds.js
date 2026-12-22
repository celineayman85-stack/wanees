// The three "worlds" around the robot: a cloud of light that becomes a globe or a brain,
// the glowing shapes that show how WANEES senses a child, and the road to innovation.
import * as THREE from '../vendor/three.module.min.js';
import land from './land.js';
const V3 = THREE.Vector3, PI2 = Math.PI * 2, rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const glow = o => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide, ...o });
const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export const onGlobe = (lon, lat, r = 1) => { const a = lon * Math.PI / 180, b = lat * Math.PI / 180; return new V3(Math.cos(b) * Math.sin(a) * r, Math.sin(b) * r, Math.cos(b) * Math.cos(a) * r); };

/* ---------- globe and brain, one set of points ---------- */
export const LOBES = [[.25, -.45, .9], [-1.7, .1, .3], [-.75, 1.05, .3], [1.45, .5, .4], [1.15, -.1, .8]]; // hear, see, combine, think, speak
export function makeCloud(small) {
  const bits = Uint8Array.from(atob(land), c => c.charCodeAt(0)), isLand = (lon, lat) => { const i = Math.floor((lon + 180) / 2) % 180, j = Math.min(89, Math.max(0, Math.floor((90 - lat) / 2))), k = j * 180 + i; return bits[k >> 3] >> (k & 7) & 1; };
  const N = small ? 7000 : 13000, G = [], T = [], R = 2.15; let n = 0;
  // even dots over the sphere, kept only where there is land
  const M = small ? 22500 : 42000; for (let i = 0; i < M && G.length < N * 3; i++) { const y = 1 - 2 * (i + .5) / M, a = i * 2.399963, lat = Math.asin(y) * 180 / Math.PI, lon = ((a * 180 / Math.PI) % 360 + 540) % 360 - 180; if (!isLand(lon, lat)) continue; const p = onGlobe(lon, lat, R); G.push(p.x, p.y, p.z); const eg = lon > 24.5 && lon < 35.5 && lat > 22 && lat < 31.6; T.push(++n % 127 === 0 ? 1 : eg ? .5 : 0); }
  while (G.length < N * 3) { const p = new V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(R * rnd(1.12, 1.5)); G.push(p.x, p.y, p.z); T.push(-1); }
  const B = []; const fold = (x, y, z) => Math.sin(x * 5.2 + 2.1 * Math.sin(y * 3.1 + z * 2)) * Math.cos(y * 5.6 + 1.9 * Math.sin(x * 2.7 - z * 3)) + .35 * Math.sin(z * 9 + x * 4);
  while (B.length < N * 3) {
    const k = Math.random(), s = Math.random() < .5 ? -1 : 1, u = new V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)); if (u.length() > 1) continue; u.normalize(); let p;
    if (k < .74) { u.z = Math.abs(u.z) * s; p = new V3(u.x * 2.0, u.y * 1.38, u.z * .98 + s * .07); if (p.y < -.38) { if (Math.random() < .55) continue; p.y = -.38 + (p.y + .38) * .42; } p.y += .12 * Math.cos(p.x * .9) + .16; }
    else if (k < .87) p = new V3(u.x * 1.12 + .3, u.y * .47 - .55, u.z * .42 + s * .72);
    else if (k < .97) { p = new V3(u.x * .62 - 1.3, u.y * .46 - .78, u.z * .82); if (Math.sin(p.y * 38) < -.25) continue; }
    else p = new V3(-.62 + rnd(-.16, .16) - rnd(.1), rnd(-1.75, -.7), rnd(-.16, .16));
    if (k < .87) { const f = fold(p.x, p.y, p.z); if (Math.abs(f) < .3 + rnd(.1)) continue; p.multiplyScalar(1 + .05 * Math.min(1, Math.abs(f))); }
    B.push(p.x, p.y, p.z);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(G, 3)); g.setAttribute('brain', new THREE.Float32BufferAttribute(B, 3)); g.setAttribute('tag', new THREE.Float32BufferAttribute(T, 1)); g.setAttribute('seed', new THREE.Float32BufferAttribute(T.map(() => Math.random()), 1));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, kind: { value: 0 }, form: { value: 0 }, px: { value: 1 }, eg: { value: 0 }, focus: { value: new V3() }, fk: { value: 0 }, mouse: { value: new THREE.Vector2(9, 9) }, asp: { value: 1 } },
    vertexShader: `attribute vec3 brain; attribute float tag, seed; uniform float t, kind, form, px, eg, fk, asp; uniform vec3 focus; uniform vec2 mouse; varying vec3 vC; varying float vA;
      void main(){ vec3 p = mix(position, brain, kind); float f = smoothstep(seed*.45, seed*.45+.55, form); vec3 far = normalize(p+.001)*(5.+6.*seed) + vec3(sin(seed*90.),cos(seed*70.),sin(seed*50.))*2.; p = mix(far, p, f);
        p += .012*vec3(sin(t*1.3+seed*40.),cos(t*1.1+seed*60.),sin(t+seed*80.));
        vec4 w = modelMatrix*vec4(p,1.); vec3 nn = normalize((modelMatrix*vec4(mix(position,brain*vec3(.3,.5,1.),kind),0.)).xyz); vec4 mv = viewMatrix*w; float face = smoothstep(-.35,.55,dot(nn, normalize(cameraPosition-w.xyz)));
        gl_Position = projectionMatrix*mv; vec2 d = gl_Position.xy/gl_Position.w - mouse; d.x*=asp; float m = exp(-dot(d,d)*26.); gl_Position.xy += normalize(d+.0001)*m*.09*gl_Position.w*vec2(1./asp,1.);
        float lit = step(.9,tag)*(1.-kind)*(1.-eg*.75), e = (step(.4,tag)*step(tag,.6)+step(.9,tag)*0.)*(1.-kind)*eg, fo = kind*fk*exp(-dot(brain-focus,brain-focus)*1.5), hal = step(tag,-.5)*(1.-kind);
        float wave = kind*pow(max(0.,sin(t*1.6 - length(brain-focus)*2.6)),12.)*.5;
        vC = mix(vec3(.2,.5,1.), vec3(.62,.85,1.), seed*.6+m); vC = mix(vC, vec3(1.), clamp(lit + e + fo*1.3 + wave,0.,1.));
        vA = (.1+1.05*face)*f*(1.-hal*.6) + lit*.4 + fo*.6 + m*.4; vA *= mix(1., .62, eg*(1.-e)*(1.-kind));
        gl_PointSize = px*(2.5+seed*1.5+lit*(4.+sin(t*3.+seed*30.))+e*2.2+fo*2.6+m*2.)*(9./-mv.z); }`,
    fragmentShader: `varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord-.5); float a = smoothstep(.5,.12,d)*vA; gl_FragColor = vec4(vC*a, a); }` });
  mat.premultipliedAlpha = true; mat.blending = THREE.CustomBlending; mat.blendSrc = THREE.OneFactor; mat.blendDst = THREE.OneFactor; mat.blendSrcAlpha = THREE.OneFactor; mat.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
  const group = new THREE.Group(), pts = new THREE.Points(g, mat); pts.frustumCulled = false; group.add(pts); group.position.y = 1.7;
  // rim of light round the globe and a pin on whichever place is chosen
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(7.45, 7.45), glow({ map: tex(512, 512, (c, w) => { const q = c.createRadialGradient(w / 2, w / 2, w * .2, w / 2, w / 2, w / 2); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(.39, 'rgba(28,84,190,.12)'); q.addColorStop(.565, 'rgba(70,150,255,.42)'); q.addColorStop(.6, 'rgba(30,90,200,.22)'); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.fillRect(0, 0, w, w); }) })); halo.position.set(0, 1.7, -.4);
  const pin = new THREE.Group(), beam = new THREE.Mesh(new THREE.CylinderGeometry(.006, .03, 1.1, 12, 1, true), glow({ color: '#bfe0ff' })); beam.position.y = .55; pin.add(beam);
  const ripples = [0, 1, 2].map(i => { const r = new THREE.Mesh(new THREE.RingGeometry(.93, 1, 48), glow({ color: '#9fd0ff' })); r.rotation.x = -Math.PI / 2; r.userData.i = i; pin.add(r); return r; }); pts.add(pin);
  const root = new THREE.Group(); root.add(halo, group); root.visible = false;
  return { root, pts, mat, halo, pin, ripples, R,
    step(t, cur, live, L) { const u = mat.uniforms; u.t.value = t * live; u.kind.value = L.kind; u.form.value = cur.form; u.eg.value = cur.pin; halo.visible = !L.kind; halo.material.opacity = cur.form;
      if (L.kind) { pts.rotation.set(.05, -.35 + Math.sin(t * .22 * live) * .5 + L.drag, 0); u.focus.value.lerp(L.focus, live ? .09 : 1); u.fk.value = cur.pin; pin.visible = false; }
      else { pts.rotation.set(cur.lat * Math.PI / 180, -cur.lon * Math.PI / 180 + L.drag, 0); pin.visible = cur.pin > .02 && !!L.at; if (L.at) { pin.position.copy(onGlobe(L.at[0], L.at[1], R)); pin.quaternion.setFromUnitVectors(new V3(0, 1, 0), pin.position.clone().normalize()); } beam.material.opacity = cur.pin; beam.scale.y = cur.pin; ripples.forEach(r => { const k = (t * .5 * live + r.userData.i / 3) % 1; r.scale.setScalar(.05 + k * .5); r.material.opacity = (1 - k) * cur.pin * .8; }); } } };
}

/* ---------- sensing: sound rings, a scan of face and body, a thinking halo ---------- */
export function makeSenses() {
  const root = new THREE.Group(), col = '#8fc6ff'; root.visible = false;
  const rings = [...Array(5)].map((_, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, .0075, 8, 90, Math.PI * .72), glow({ color: col })); m.rotation.z = Math.PI - Math.PI * .36; m.userData.i = i; root.add(m); return m; });
  // a child drawn only as the points a computer sees
  const holo = new THREE.Group(); holo.position.set(-2.35, 0, .35); root.add(holo);
  const line = (n, close) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const l = new (close ? THREE.LineLoop : THREE.Line)(g, new THREE.LineBasicMaterial({ color: '#6fb4ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); l.frustumCulled = false; holo.add(l); return l; };
  const dotG = new THREE.SphereGeometry(.034, 14, 10), dots = [...Array(30)].map(() => { const m = new THREE.Mesh(dotG, glow({ color: '#ffffff' })); holo.add(m); return m; });
  const head = line(20, true), mouth = line(9), body = [line(3), line(3), line(3), line(3), line(2), line(2)], put = (l, p) => { const a = l.geometry.attributes.position; p.forEach((q, i) => a.setXYZ(i, q[0], q[1], q[2] || 0)); a.needsUpdate = true; };
  const scan = new THREE.Mesh(new THREE.PlaneGeometry(1.7, .5), glow({ map: tex(16, 128, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, 'rgba(90,170,255,0)'); l.addColorStop(.92, 'rgba(90,170,255,.55)'); l.addColorStop(.96, '#fff'); l.addColorStop(1, 'rgba(90,170,255,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h); }) })); holo.add(scan);
  const orbit = [0, 1, 2].map(i => { const m = new THREE.Mesh(new THREE.TorusGeometry(1.08 + i * .1, .007, 8, 120), glow({ color: col })); m.position.y = 2.84; m.userData.i = i; root.add(m); return m; });
  const flow = [...Array(26)].map((_, i) => { const m = new THREE.Mesh(dotG, glow({ color: i % 3 ? '#7dbcff' : '#ffffff' })); m.userData.s = Math.random(); m.userData.k = i % 3; root.add(m); return m; });
  return { root, step(t, w, live) {
    root.visible = w.some(v => v > .01); if (!root.visible) return; const T = t * live;
    rings.forEach(m => { const k = live ? (T * .55 + m.userData.i / 5) % 1 : m.userData.i / 5; m.position.set(-.8 - .1 * k, 2.8, .1); m.scale.setScalar(1.75 - k * 1.5); m.material.opacity = w[0] * Math.sin(k * Math.PI) * .95; m.visible = w[0] > .01; });
    const h = Math.max(w[1], w[2] * .85); holo.visible = h > .01; const b = Math.abs(Math.sin(T * 2.6)) * .09, sw = Math.sin(T * 5.2) * .16, Y = b;
    put(head, [...Array(20)].map((_, i) => { const a = i / 20 * PI2; return [Math.sin(a) * .36, 1.86 + Math.cos(a) * .41 + Y]; })); put(mouth, [...Array(9)].map((_, i) => { const x = (i / 8 - .5) * .3; return [x, 1.7 + x * x * 3.4 + Y, .05]; }));
    const J = { n: [0, 1.4 + Y], sl: [-.3, 1.3 + Y], sr: [.3, 1.3 + Y], el: [-.62, 1.5 + Y + sw * .4], er: [.62, 1.5 + Y - sw * .4], hl: [-.72, 1.95 + Y + sw], hr: [.72, 1.95 + Y - sw], p: [0, .74 + Y], pl: [-.17, .72 + Y], pr: [.17, .72 + Y], kl: [-.22, .38 + Y * .5], kr: [.22, .38 + Y * .5], fl: [-.24, .03], fr: [.24, .03] };
    put(body[0], [J.sl, J.el, J.hl]); put(body[1], [J.sr, J.er, J.hr]); put(body[2], [J.pl, J.kl, J.fl]); put(body[3], [J.pr, J.kr, J.fr]); put(body[4], [J.sl, J.sr]); put(body[5], [J.n, J.p]);
    const P = [...Object.values(J), [-.13, 1.95 + Y], [.13, 1.95 + Y], [-.2, 2.06 + Y], [-.08, 2.08 + Y], [.08, 2.08 + Y], [.2, 2.06 + Y], [0, 1.83 + Y], [-.15, 1.777 + Y], [0, 1.7 + Y], [.15, 1.777 + Y], [-.34, 1.8 + Y], [.34, 1.8 + Y], [0, 1.45 + Y], [0, 2.27 + Y]];
    dots.forEach((d, i) => { const p = P[i]; d.visible = !!p; if (p) { d.position.set(p[0], p[1], .03); d.scale.setScalar(i > 13 ? .62 : 1); d.material.opacity = h; } }); [head, mouth, ...body].forEach(l => l.material.opacity = h * .9);
    const sy = (Math.sin(T * 1.5) * .5 + .5) * 2.1 + .15; scan.position.set(0, sy + .25, .04); scan.scale.y = Math.cos(T * 1.5) >= 0 ? 1 : -1; scan.material.opacity = w[1] * .8;
    orbit.forEach(m => { m.rotation.set(1.2 + Math.sin(T * .7 + m.userData.i) * .35, T * (.6 + m.userData.i * .25), m.userData.i * 1.1); m.material.opacity = w[2] * .8; m.visible = w[2] > .01; });
    flow.forEach(m => { const k = (T * .42 + m.userData.s) % 1, s = [[-.9, 2.8, .1], [-2.35, 1.9, .4], [-2.35, 1.0, .4]][m.userData.k]; m.position.set(s[0] * (1 - k) + 0 * k, s[1] * (1 - k) + 2.84 * k + Math.sin(k * Math.PI) * .55, s[2] * (1 - k) + .3 * k); m.material.opacity = w[2] * Math.sin(k * Math.PI); m.visible = w[2] > .01; m.scale.setScalar(1.1 - k * .5); });
  } };
}

/* ---------- the road ---------- */
export const STOPS = [.2, .4, .6, .8], TRAVEL = 74;
export function makeRoad(names) {
  const sign = (name, font = '"Instrument Sans", Arial, sans-serif') => tex(1024, 256, (c, w, h) => { c.font = `600 176px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = '#4aa3ff'; c.shadowBlur = 40; c.fillStyle = '#fff'; c.fillText(name, w / 2, h / 2); });
  const root = new THREE.Group(), move = new THREE.Group(); root.visible = false; root.add(move);
  const strip = (w, len, map, rep, o = 1) => { map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(...rep); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len), glow({ map, opacity: o })); m.rotation.x = -Math.PI / 2; m.position.z = -len / 2 + 12; root.add(m); return m; };
  const grid = strip(90, 110, tex(128, 128, (g, w) => { g.strokeStyle = '#2a6fd6'; g.lineWidth = 2; g.strokeRect(0, 0, w, w); }), [45, 55], .5); grid.position.y = -.03;
  const lane = strip(4.6, 110, tex(512, 512, (g, w) => { g.fillStyle = 'rgba(20,64,150,.55)'; g.fillRect(22, 0, w - 44, w); g.shadowColor = '#5fb0ff'; g.shadowBlur = 26; g.fillStyle = '#bfe2ff'; g.fillRect(22, 0, 9, w); g.fillRect(w - 31, 0, 9, w); g.fillRect(w / 2 - 6, 60, 12, 250); }), [1, 22]); lane.position.y = -.015;
  // a city of light on both sides
  const n = 150, city = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), glow({ color: '#ffffff', map: tex(64, 256, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#8fc8ff'); l.addColorStop(.08, '#2a66c8'); l.addColorStop(1, '#081a44'); g.fillStyle = l; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(190,225,255,.85)'; for (let y = 16; y < h; y += 15) for (let x = 9; x < w - 8; x += 14) if (Math.random() < .42) g.fillRect(x, y, 6, 7); }), opacity: .75, side: THREE.FrontSide }), n), d = new THREE.Object3D();
  for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, near = Math.random(), h = .6 + near ** 2 * 7 + rnd(1.4); d.position.set(s * ((s < 0 ? 6.6 : 5) + near * 14), h / 2, 10 - i / n * 150); d.scale.set(rnd(.7, 1.7), h, rnd(.7, 1.7)); d.updateMatrix(); city.setMatrixAt(i, d.matrix); } city.frustumCulled = false; move.add(city);
  const gates = names.map((name, i) => { const g = new THREE.Group(); g.position.z = -(STOPS[i] * TRAVEL) - 3.1; const a = new THREE.Mesh(new THREE.TorusGeometry(3.3, .05, 14, 80, Math.PI), glow({ color: '#a9d6ff' })), b = new THREE.Mesh(new THREE.TorusGeometry(3.3, .24, 14, 80, Math.PI), glow({ color: '#1c5fcf', opacity: .32 })); g.add(a, b);
    const label = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.15), glow({ map: sign(name) })); label.position.y = 4.22; g.add(label); g.userData = { a, b, label }; move.add(g); return g; });
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(64, 64), glow({ fog: false, map: tex(512, 512, (g, w) => { const q = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.1, 'rgba(190,225,255,.9)'); q.addColorStop(.24, 'rgba(70,145,255,.5)'); q.addColorStop(.55, 'rgba(24,76,190,.16)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); }) })); sun.position.set(0, 2.5, -88); root.add(sun);
  const sp = new Float32Array(500 * 3); for (let i = 0; i < 500; i++) { sp[i * 3] = rnd(-16, 16); sp[i * 3 + 1] = rnd(.1, 9); sp[i * 3 + 2] = rnd(-150, 10); } const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#a9d2ff', size: .07, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); stars.frustumCulled = false; move.add(stars);
  return { root, gates, rename(n, font) { gates.forEach((g, i) => { const m = g.userData.label.material; m.map.dispose(); m.map = sign(n[i], font); }); }, step(t, p, live) { const z = p * TRAVEL; move.position.z = z; grid.material.map.offset.y = z / 2; lane.material.map.offset.y = z / 5; sun.scale.setScalar(.35 + p * .75); sun.material.opacity = .5 + p * .5;
    gates.forEach((g, i) => { const near = Math.exp(-(((p - STOPS[i]) / .05) ** 2)); g.userData.a.material.color.set('#7fbcff').lerp(new THREE.Color('#ffffff'), near); const wz = g.position.z + z, past = Math.min(1, Math.max(0, 1 - (wz + .4) / 2.6)), turn = i === 0 ? 1 : Math.min(1, Math.max(0, (p - STOPS[i - 1] - .045) / .04)); g.userData.a.material.opacity = past; g.userData.b.material.opacity = (.25 + near * .4) * past; g.userData.label.material.opacity = past * turn * Math.min(1, Math.max(0, p / .06)); g.visible = past > .01; }); } };
}
