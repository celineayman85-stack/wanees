// WANEES page behaviour. The 3D scene lives in scene.js and loads after the page is readable.

import { t as T, isAr, onLang } from './lang.js';

// Settings come from js/config.js, which build.mjs writes from your environment variables.
const CFG = window.WANEES || {};

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const root = document.documentElement, top = $('.top');
const clamp = v => Math.min(1, Math.max(0, v)), lerp = (a, b, t) => a + (b - a) * t;
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };

/* ---------- calm mode ---------- */
let calm = matchMedia('(prefers-reduced-motion: reduce)').matches || store.get('wanees-calm') === '1';
let scene = null;
function setCalm(on) {
  calm = on; root.classList.toggle('is-calm', on);
  $('#calm').setAttribute('aria-pressed', on);
  scene?.calm(on);
}
setCalm(calm);
$('#calm').onclick = () => { setCalm(!calm); store.set('wanees-calm', calm ? '1' : '0'); };

/* ---------- camera plan: which world is on stage, and where the camera is, at each point of the page ---------- */
// dist, ty = distance and height the camera looks at; ox, oy = shift on screen; e = how far apart; lum = light; b = blue backdrop
const base = { dist: 10, ty: 1.6, yaw: 0, ox: 0, oy: 0, e: 0, lum: 0, el: .05, look: 1, b: 0, form: 0, lon: 10, lat: 15, pin: 0, p: 0 };
const SEC = [['top', 'stage'], ['autism', 'cloud'], ['meet', 'stage'], ['inside', 'stage'], ['feelings', 'stage'], ['ai', 'cloud'], ['innovation', 'road'], ['demo', 'poster']].map(([id, mode]) => ({ id, mode, el: $('#' + id), a: 0, z: 0 }));
const box = Object.fromEntries(SEC.map(s => [s.id, s]));
let vh = innerHeight, small = false, K = 1, keys = [], i0 = 0, i1 = 0;
const prog = (n, y) => clamp((y - box[n].a) / Math.max(1, box[n].z - box[n].a - vh)), stepOf = (p, n) => Math.min(n - 1, Math.floor(p * n));
function plan() {
  vh = innerHeight; small = innerWidth <= 860; const y = scrollY, ar = innerWidth / vh;
  for (const s of SEC) { const b = s.el.getBoundingClientRect(); s.a = b.top + y; s.z = b.bottom + y; }
  K = small ? Math.max(1, .56 / ar) : Math.max(1, 1.35 / ar);
  const S = (y, o) => ({ y, s: { ...base, ...o } }), i = box.inside, len = i.z - i.a - vh, m = box.meet, ml = m.z - m.a - vh, f = box.feelings, K2 = Math.max(1.21, K);
  const M = small ? [{ dist: 12.6 * K, yaw: .35, ox: .16, oy: -.2 }, { dist: 14 * K, yaw: -.45, ox: .24, oy: -.19, look: .3 }, { dist: 14 * K, yaw: -.3, ox: .24, oy: -.19, look: .3 }, { dist: 14.6 * K, yaw: -.12, ox: -.12, oy: -.17 }]
    : [{ dist: 7.6 * K, ty: 2.05, yaw: .4, ox: .2 }, { dist: 9.6 * K, ty: 1.75, yaw: -.5, ox: .3, look: .25 }, { dist: 9.6 * K, ty: 1.8, yaw: -.32, ox: .3, look: .25 }, { dist: 8.2 * K, ty: 1.85, yaw: -.22, ox: .21 }];
  keys = [...M.flatMap((o, n) => [S(m.a + ml * (n / 4 + .05), o), S(m.a + ml * (n / 4 + .2), o)]), ...(small ? [
    S(i.a, { dist: 13 * K, yaw: .45, oy: .06, lum: 1 }), S(i.a + len * .2, { dist: 17.5 * K, ty: 2.25, yaw: -.4, oy: -.09, e: 1, lum: 1, look: .4 }), S(i.a + len * .85, { dist: 17.5 * K, ty: 2.25, yaw: .4, oy: -.09, e: 1, lum: 1, look: .4 }), S(i.z - vh, { dist: 13 * K, lum: 1 }),
    S(f.a, { dist: 17.2 * K2, oy: -.235, lum: .5, b: 1 }) ] : [
    S(i.a, { dist: 9.6 * K, yaw: .5, lum: 1, ox: .04 }), S(i.a + len * .08, { dist: 13.6 * K, ty: 1.9, yaw: .2, lum: 1, ox: .02 }), S(i.a + len * .2, { dist: 14.3 * K, ty: 2.25, yaw: -.42, e: 1, lum: 1, oy: .035, look: .4 }), S(i.a + len * .85, { dist: 14.3 * K, ty: 2.25, yaw: .42, e: 1, lum: 1, oy: .035, look: .4 }), S(i.z - vh, { dist: 9.6 * K, lum: 1 }),
    S(f.a, { dist: 9.6 * K * Math.max(1, 1.8 / ar), yaw: .28, ox: innerWidth < 1240 ? -.31 : -.25, lum: .5, b: 1 }) ])];
  i0 = i.a + len * .2; i1 = i.a + len * .85;
}
function between(y) {
  let i = 0; while (i < keys.length - 2 && y > keys[i + 1].y) i++; const A = keys[i], B = keys[i + 1]; let t = clamp((y - A.y) / Math.max(1, B.y - A.y)); t = t * t * (3 - 2 * t);
  const o = {}; for (const n in A.s) o[n] = lerp(A.s[n], B.s[n], t); return o;
}
const PLACES = [
  { big: '1 in 127', text: 'people are autistic. That is 61.8 million of us.', at: null, lon: 22, lat: 14 },
  { big: '11 in 1,000', text: 'children in Egypt have autism. In the survey, boys were about four times as likely as girls.', at: [30.5, 27.5], lon: 30, lat: 24 },
  { big: '1 in 31', text: 'eight-year-olds have autism, in 16 communities across the United States.', at: [-98, 39], lon: -96, lat: 32 },
];
let place = 0, verb = -1, mind = -1;
// Arabic reads from the right, so the robot and the camera swap sides
function stateIn(sec, y) { const s = placeIn(sec, y); if (isAr()) { s.ox = -s.ox; s.yaw = -s.yaw; } return s; }
function placeIn(sec, y) {
  const p = prog(sec.id, y), away = Math.max(0, y - (sec.z - vh)) / vh;   // how far a finished section has scrolled up
  if (sec.id === 'top') return { ...base, ...(small ? { dist: 16.6 * K, yaw: -.3, oy: -.2 } : { dist: 9.9 * K, yaw: -.32, ox: .02, oy: .03 }), scroll: -y / vh };
  if (sec.id === 'autism') { const L = PLACES[place], enter = clamp((y - sec.a + vh * .75) / (vh * .75)); return { ...base, ty: 1.7, el: 0, dist: (small ? 17.8 * K : 10.9 * K) - (L.at ? (small ? 3 : 1.6) : 0), ox: small ? 0 : .235, oy: small ? -.265 : 0, form: enter * (1 - away), lon: L.lon, lat: L.lat, pin: L.at ? 1 : 0, scroll: -away }; }
  if (sec.id === 'ai') { const enter = clamp((y - sec.a + vh * .7) / (vh * .7)); return { ...base, ty: 1.7, el: 0, dist: small ? 15.8 * K : 9.2 * K, ox: small ? 0 : .22, oy: small ? -.27 : -.02, form: enter * (1 - away * .8), pin: 1, scroll: -away }; }
  if (sec.id === 'innovation') {
    const st = [.2, .4, .6, .8], q = clamp((p - .1) / .82), near = Math.max(...st.map(s => Math.exp(-(((q - s) / .055) ** 2)))), end = clamp((q - .9) / .1), start = 1 - clamp(q / .1);
    return { ...base, ty: 1.95, el: .1, dist: small ? 15 * K : 11.4 * K, ox: small ? 0 : lerp(.17, 0, Math.max(end, start)), oy: small ? lerp(-.03, .16, Math.max(end, start)) : lerp(.09, .25, Math.max(end, start)), yaw: Math.PI - lerp(.12, 2.75, Math.max(near, end, start * .97)), look: near, p: q, scroll: -away };
  }
  if (sec.id === 'demo') return { ...base, ...(small ? { dist: 17 * Math.max(1.21, K), ty: 2.5, yaw: -.3, oy: -.2 } : { dist: 15.4 * K, ty: 3.15, yaw: -.36, ox: .225, oy: .03 }), lum: 1, el: .07, scroll: small ? -Math.max(0, y - sec.a) / vh : 0 };
  const s = between(y); if (small && sec.id === 'feelings') s.scroll = -Math.max(0, y - sec.a) / vh; return s;
}

/* ---------- scroll ---------- */
const parts = $$('.partlist li'), tones = $$('[data-tone]:not(.top)'), stage = $('#stage');
const bL = $('.bd-light'), bB = $('.bd-blue'), giant = $('.giant'), stick = $('.inside .stick'), verbs = $$('#verbs li'), five = $$('#five li'), rides = $$('[data-r]'), rBar = $('#rBar');
let ticking = false, cloudKey = '';
function onScroll() {
  ticking = false; const y = scrollY;
  let sec = null, best = 0, second = 0; for (const s of SEC) { const o = Math.min(s.z, y + vh) - Math.max(s.a, y); if (o > best) { second = best; best = o; sec = s; } else if (o > second) second = o; }
  if (sec) {
    const s = stateIn(sec, y), other = SEC.find(q => q !== sec && q.mode !== sec.mode && Math.min(q.z, y + vh) - Math.max(q.a, y) > 2);
    stage.style.opacity = other && scene ? clamp((best / vh - .5) * 3.2) : ''; scene?.set(s, true, sec.mode);
    const key = sec.id + place + mind; if (scene && key !== cloudKey) { cloudKey = key; if (sec.id === 'autism') scene.cloud({ kind: 0, at: PLACES[place].at }); if (sec.id === 'ai') scene.cloud({ kind: 1, lobe: Math.max(0, mind) }); }
    bL.style.opacity = sec.id === 'demo' || s.b ? 1 : s.lum; bB.style.opacity = s.b;
    if (sec.id !== 'top' && sec.id !== 'feelings' && sec.id !== 'demo' && sec.id !== 'meet') hush();
  } else { scene?.set(base, false, 'stage'); hush(); }
  giant.style.transform = calm ? '' : `translateY(${Math.min(y, vh) * .28}px)`; giant.style.opacity = 1 - clamp(y / vh * 1.3);

  // autism: scrolling through the section visits each place in turn
  if (sec?.id === 'autism') setPlace(stepOf(prog('autism', y), 3));
  const v = sec?.id === 'meet' ? stepOf(prog('meet', y), 4) : -1; if (v !== verb) { verb = v; if (v >= 0) verbs.forEach((l, i) => l.classList.toggle('on', i === v)); scene?.sense(v); if (v === 3 && scene) { scene.do('wave', true); say('hello'); } }
  const m = sec?.id === 'ai' ? stepOf(prog('ai', y), 5) : mind; if (m !== mind) { mind = m; five.forEach((l, i) => l.classList.toggle('on', i === m)); $('#lobe').textContent = five[m]?.querySelector('b').textContent || ''; tick(); }
  $('#lobe').classList.toggle('on', sec?.id === 'ai' && prog('ai', y) > .02 && y < box.ai.z - vh * .95 && y > box.ai.a - 5);
  const q = clamp((prog('innovation', y) - .1) / .82), ride = q < .1 ? 0 : q > .92 ? 5 : [.2, .4, .6, .8].findIndex(s => Math.abs(q - s) < .082) + 1 || -1; rides.forEach(e => e.classList.toggle('on', +e.dataset.r === ride)); rBar.style.transform = `scaleY(${q})`;

  stick.classList.toggle('apart', y > i0 - vh * .22 && y < i1 + vh * .12);
  if (small) { const n = Math.min(5, Math.floor(clamp((y - i0 + vh * .2) / (i1 - i0 + vh * .25)) * 6)), on = stick.classList.contains('apart'); parts.forEach((p, i) => p.classList.toggle('now', on && i === n)); }
  let tone = 'dark'; for (const t of tones) if (t.getBoundingClientRect().top < 40) tone = t.dataset.tone;
  if (y > box.meet.z - vh * .5 && y < box.inside.a) tone = 'light'; if (y > box.inside.z - vh * .45 && y < box.feelings.a) tone = 'dark';
  top.dataset.tone = tone; top.classList.toggle('solid', y > vh * .6 && !['autism', 'meet', 'ai', 'innovation'].includes(sec?.id));
}
const tick = () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } };
addEventListener('scroll', tick, { passive: true });
const replan = () => { plan(); tick(); };
const go = (n, i, count) => scrollTo({ top: box[n].a + (box[n].z - box[n].a - vh) * ((i + .5) / count), behavior: calm ? 'auto' : 'smooth' });

/* ---------- autism: world, Egypt, USA ---------- */
const flip = e => { e.classList.remove('flip'); void e.offsetWidth; e.classList.add('flip'); };
function setPlace(i) {
  if (i === place) return; place = i; const p = PLACES[i]; $('#sBig').textContent = T(p.big); $('#sText').textContent = T(p.text); flip($('#sBig')); flip($('#sText'));
  $$('[data-place]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.place === i)); $$('#per div').forEach((d, n) => d.classList.toggle('on', n === i)); $('#gHint').style.opacity = i ? 0 : 1; tick();
}
$$('[data-place]').forEach(b => b.onclick = () => go('autism', +b.dataset.place, 3)); $('#per div').classList.add('on');
verbs.forEach((l, i) => l.firstElementChild.onclick = () => go('meet', i, 4)); verbs[0].classList.add('on');
five.forEach((l, i) => l.firstElementChild.onclick = () => go('ai', i, 5));

addEventListener('resize', replan); new ResizeObserver(replan).observe($('main'));

/* ---------- labels that follow the exploded parts ---------- */
const svg = $('.wires');
const wires = parts.map(li => {
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = '<path/><circle class="h" r="9"/><circle r="4"/>'; svg.append(g);
  return { li, p: li.dataset.p, a: li.dataset.a.split(',').map(Number), left: li.dataset.s === 'l', path: g.children[0], dots: [g.children[1], g.children[2]] };
});
function label() {
  if (small || !stick.classList.contains('apart')) return;
  for (const side of [true, false]) {
    let free = vh * .1;
    for (const w of wires.filter(w => w.left === side)) {
      const [x, y] = scene.at(w.p, ...w.a), h = w.li.offsetHeight, ly = Math.max(free, Math.min(vh - h - 20, y - 16));
      free = ly + h + 26;
      w.li.style.transform = `translateY(${ly.toFixed(1)}px)`;
      const L = w.li.offsetLeft, W = w.li.offsetWidth, ex = side ? L + W + 14 : L - 16, ey = ly + 14, k = side ? 34 : -34;
      w.path.setAttribute('d', `M${ex} ${ey}h${k}L${x.toFixed(1)} ${y.toFixed(1)}`);
      for (const d of w.dots) { d.setAttribute('cx', x); d.setAttribute('cy', y); }
    }
  }
}

/* ---------- WANEES talks back ---------- */
const LINES = {
  hello: ['أهلاً! كيف حالك اليوم؟', 'Hi! How are you today?'],
  wave: ['أهلاً! أنا ونيس', 'Hi! I’m Wanees'], five: ['كفّ بكفّ!', 'High five!'], dance: ['هيا نرقص!', 'Let’s dance!'], tickle: ['هههه! هذا يدغدغني!', 'Hehe, that tickles!'],
  spin: ['أرأيت؟ لقد درت!', 'See? I did a spin!'], love: ['قلبي سعيد', 'My heart is happy'], boop: ['أوه! لقد رأيتك', 'Oops! I see you'], whee: ['رائع! مرة أخرى!', 'Wheee! Again!'],
};
const bubble = $('#bubble'); let bubbleT = 0, talking = false;
const hush = () => { if (talking) { talking = false; bubble.classList.remove('on'); } };
function say(k) {
  const l = LINES[k]; if (!l) return; bubble.children[0].textContent = l[isAr() ? 0 : 1];
  bubble.classList.remove('on'); void bubble.offsetWidth; bubble.classList.add('on'); talking = true; placeBubble(); clearTimeout(bubbleT); bubbleT = setTimeout(hush, 2600);
}
function placeLobe() { if (box.ai && mind >= 0 && $('#lobe').classList.contains('on')) { const [x, y] = scene.lobeAt(mind), e = $('#lobe'); e.style.transform = `translate(${(x - e.offsetWidth / 2).toFixed(1)}px,${Math.max(80, y - 62).toFixed(1)}px)`; } }
function placeBubble() {
  if (!talking) return; const ar = isAr(), [hx, y] = scene.at('head', ar ? -.5 : .5, 1, 0), w = bubble.offsetWidth, h = bubble.offsetHeight, x = ar ? hx - w : hx;
  bubble.style.translate = `${Math.max(12, Math.min(innerWidth - w - 12, x)).toFixed(1)}px ${Math.max(74, y - h + 14).toFixed(1)}px`;
}
$$('.dock button').forEach(b => b.onclick = () => scene?.do(b.dataset.do));
function flash(part) { parts.forEach(li => { if (li.dataset.p === part) { li.classList.remove('hit'); void li.offsetWidth; li.classList.add('hit'); } }); }
parts.forEach(li => li.addEventListener('pointerenter', () => scene?.poke(li.dataset.p)));

/* ---------- load the 3D after the first paint ---------- */
const STOP = ['Today', 'Next', 'Then', 'Beyond'];
async function dressScene() { if (!scene) return; const f = isAr() ? '"Plex Arabic", Tahoma, sans-serif' : '"Instrument Sans", Arial, sans-serif', n = STOP.map(T); scene.side(isAr() ? -1 : 1); try { await document.fonts.load('600 40px ' + f, n.join('')); } catch {} scene.stops(n, f); }
async function load3d() {
  try {
    const mod = await import('./scene.js');
    await document.fonts.ready; scene = mod.start($('#stage'), { calm, stops: STOP, onFrame: () => { label(); placeBubble(); placeLobe(); }, onSay: say, onPart: flash });
    if (scrollY < vh * .5) scene.enter(); verb = -2; cloudKey = ''; dressScene();
    onScroll(); $('#stage').classList.add('on');
  } catch (e) { console.warn('3D is not available here, showing the still picture.', e); root.classList.add('no3d'); }
}
const later = () => (window.requestIdleCallback || (f => setTimeout(f, 200)))(load3d, { timeout: 1200 });
document.readyState === 'complete' ? later() : addEventListener('load', later);

/* ---------- the console: analyze, tap an icon, or guess ---------- */
// a = how loud and fast the voice is; m = mouth; o = eyes open; w = brows; b = arms; h = bounce
const FEEL = {
  happy: { n: 'Happy', r: 'happy', s: ['Bright and quick', 'Big smile', 'Bouncing'], v: [.8, 9, 1], m: 1, o: 1, w: .1, arm: 1, h: 1, b: ['رائع! تبدو سعيداً جداً. أخبرني!', 'Wow, you look so happy. Tell me!'] },
  sad: { n: 'Sad', r: 'sad', s: ['Quiet and slow', 'Looking down', 'Very still'], v: [.22, 3, .5], m: -.8, o: .55, w: -.8, arm: -1, h: 0, b: ['أنا بجانبك. هل تود أن تخبرني؟', 'I’m right here. Want to tell me?'] },
  angry: { n: 'Angry', r: 'much', s: ['Sharp and tense', 'Tight frown', 'Clenched arms'], v: [1, 15, 2], m: -.6, o: .8, w: 1, arm: .15, h: .25, b: ['لا بأس أن تغضب. هيا نتنفس معاً.', 'It’s okay to be angry. Let’s breathe together.'] },
  scared: { n: 'Scared', r: 'fine', s: ['Shaky', 'Wide eyes', 'Pulled in close'], v: [.4, 19, .8], m: -.25, o: 1.45, w: -.5, arm: .45, h: .1, b: ['لا تخف، أنا معك.', 'Don’t worry, I’m with you.'] },
  hidden: { n: 'Not really fine', r: 'fine', chip: 'Says “I’m fine”', s: ['Says fine, sounds flat', 'No smile', 'Turned away'], v: [.18, 4, .4], m: -.3, o: .7, w: -.3, arm: -.8, h: 0, b: ['حسناً. إن أردت أن تتحدث، فأنا هنا.', 'Okay. If you feel like talking, I’m here.'] },
};
const F = '<circle cx="24" cy="24" r="18"/>', eyes = '<path d="M17 20v2M31 20v2"/>';
const ICONS = [
  ['Happy', F + eyes + '<path d="M15 28c4 7 14 7 18 0"/>', 'happy', 'رائع! أنا سعيد معك أيضاً.', 'Yay! I’m happy with you.'],
  ['Sad', F + eyes + '<path d="M16 33c4-6 12-6 16 0"/>', 'sad', 'أنا بجانبك. ليس علينا أن نتكلم.', 'I’m right here. We don’t have to talk.'],
  ['Angry', F + '<path d="M14 17l6 3M34 17l-6 3M17 23v1M31 23v1M17 33h14"/>', 'much', 'لا بأس أن تغضب. هيا نتنفس معاً.', 'It’s okay to be angry. Let’s breathe together.'],
  ['Scared', F + '<circle cx="17" cy="21" r="2.6"/><circle cx="31" cy="21" r="2.6"/><ellipse cx="24" cy="32" rx="4" ry="4.6"/>', 'fine', 'لا تخف، أنا معك.', 'Don’t worry, I’m with you.'],
  ['Tired', F + '<path d="M14 21c2 2 5 2 7 0M27 21c2 2 5 2 7 0M20 32h8"/>', 'much', 'حسناً، لنسترح قليلاً.', 'Okay, let’s rest for a bit.'],
  ['Too much', '<path d="M24 24c0-3 5-3 5 1s-8 5-9-1 6-10 12-6 4 16-6 17S9 30 11 20 26 6 35 11"/>', 'much', 'أفهمك. هيا نأخذ نفساً بطيئاً.', 'I understand. Let’s take a slow breath.'],
  ['It hurts', '<rect x="5" y="17" width="38" height="14" rx="7" transform="rotate(-35 24 24)"/><path d="M21 22l1 1M26 25l1 1M22 27h.01M25 21h.01"/>', 'sad', 'سلامتك! هيا نخبر شخصاً كبيراً.', 'Oh no! Let’s tell a grown-up.'],
  ['I need a break', F + '<path d="M19 17v14M29 17v14"/>', 'calm', 'حسناً، خذ وقتك. سأنتظرك.', 'Okay, take your time. I’ll wait for you.'],
];
const svgI = d => `<svg viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`;
$('#tapset').innerHTML = ICONS.map((x, i) => `<button type="button" data-i="${i}" aria-pressed="${!i}">${svgI(x[1])}<span>${T(x[0])}</span></button>`).join('');
let way = 'talk', picked = 'happy', icon = 0, seen = false, game = { now: 'sad', done: null, right: 0, n: 0 };
const robotMood = () => way === 'tap' ? ICONS[icon][2] : way === 'game' && game.done === game.now ? 'happy' : way === 'game' && !game.done ? 'calm' : FEEL[way === 'game' ? game.now : picked].r;
const HOW = { talk: 'Pick a feeling. WANEES reads three signals at once.', tap: 'No words needed. The child’s choice is the answer.', game: 'Your turn. Read the signals. What is this child feeling?' };
function reply(pair) { $('#bMain').textContent = pair[isAr() ? 0 : 1]; }
function show(animate) {
  const g = way === 'game', tap = way === 'tap', f = FEEL[g ? game.now : picked];
  $('#how').textContent = T(HOW[way]); $('#talkset').hidden = tap; $('#tapset').hidden = !tap; $('#scan').hidden = tap;
  $$('[data-way]').forEach(b => b.setAttribute('aria-pressed', b.dataset.way === way));
  $('#talkset').innerHTML = Object.entries(FEEL).filter(([k]) => !g || k !== 'hidden').map(([k, v]) => `<button type="button" data-m="${k}" aria-pressed="${!g && k === picked}" class="${g && game.done ? k === game.now ? 'right' : 'wrong' : ''}">${T(v.chip && !g ? v.chip : v.n)}</button>`).join('') + (g && game.done ? '<button type="button" data-next="1">' + T('Next one') + '</button>' : '');
  $$('#tapset button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === icon));
  $$('#scan span').forEach((e, i) => e.textContent = T(f.s[i]));
  $('#rLab').textContent = tap ? T('The child says') : g ? (game.n ? (isAr() ? `نتيجتك ${game.right} من ${game.n}` : `Your score ${game.right} of ${game.n}`) : T('Your turn')) : T('WANEES reads');
  $('#rMood').textContent = T(tap ? ICONS[icon][0] : g ? (game.done ? (game.done === game.now ? 'You got it' : FEEL[game.now].n) : '?') : f.n);
  reply(tap ? [ICONS[icon][3], ICONS[icon][4]] : g ? (game.done ? (game.done === game.now ? ['أحسنت! لقد فهمتها مثلي تماماً.', 'Well done! You read it like I do.'] : ['اقتربت! انظر إلى الوجه والجسد أيضاً.', 'Close! Look at the face and body too.']) : ['خذ وقتك.', 'Take your time.']) : f.b);
  if (animate) { for (const e of [$('.say'), $('.tag2')]) { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); } t0 = performance.now(); }
  scene?.mood(seen ? robotMood() : null); paint(performance.now());
}
$('.feel-in').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.next) { const o = Object.keys(FEEL).filter(k => k !== 'hidden' && k !== game.now); game.now = o[Math.floor(Math.random() * o.length)]; game.done = null; }
  else if (d.way) way = d.way; else if (d.i) icon = +d.i;
  else if (d.m) { if (way === 'game') { if (game.done) return; game.done = d.m; game.n++; if (d.m === game.now) { game.right++; setTimeout(() => scene?.do('five', true), 60); } } else picked = d.m; }
  show(true);
});

/* three live drawings: the voice, the face and the body, as a computer sees them */
const cvs = [0, 1, 2].map(i => $('#cv' + i)), ctx = cvs.map(c => c.getContext('2d')), now3 = { v0: .5, v1: 6, v2: 1, m: 0, o: 1, w: 0, arm: 0, h: 0 }; let t0 = 0, drawing = false, ph = 0, lastT = 0;
function paint(ms) {
  const f = FEEL[way === 'game' ? game.now : picked], t = calm ? 1.3 : ms / 1000, k = calm ? 1 : .11, want = { v0: f.v[0], v1: f.v[1], v2: f.v[2], m: f.m, o: f.o, w: f.w, arm: f.arm, h: f.h }; for (const n in want) now3[n] += (want[n] - now3[n]) * k;
  ph += Math.min(.05, t - lastT || 0) * now3.v1 * .7; lastT = t; const s = now3, W = 340, H = 200, scan = calm ? 1 : clamp((ms - t0) / 1100);
  ctx.forEach(g => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round'; });
  let g = ctx[0]; for (let i = 0; i < 37; i++) { const x = 17 + i * 8.5, env = Math.sin(i / 36 * Math.PI), h = 5 + env * s.v0 * 118 * Math.abs(Math.sin(i * .55 * s.v2 + ph) * .65 + Math.sin(i * 1.3 + ph * 1.7) * .35); g.strokeStyle = i / 36 < scan ? '#bfe0ff' : 'rgba(120,175,240,.35)'; g.lineWidth = 4.6; g.beginPath(); g.moveTo(x, H / 2 - h / 2); g.lineTo(x, H / 2 + h / 2); g.stroke(); }
  g = ctx[1]; g.translate(170, 100 + Math.sin(t * 4) * 3 * s.h); const L = (p, c) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); c && g.closePath(); g.stroke(); }, D = p => p.forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 3.1, 0, 7); g.fill(); });
  g.strokeStyle = 'rgba(125,190,255,.6)'; g.fillStyle = '#fff'; g.lineWidth = 1.8; const oval = [...Array(18)].map((_, i) => { const a = i / 18 * 6.283; return [Math.sin(a) * 62, -Math.cos(a) * 76 + 2]; }); L(oval, 1);
  const eye = x => [...Array(8)].map((_, i) => { const a = i / 8 * 6.283; return [x + Math.cos(a) * 13, -14 + Math.sin(a) * 9 * s.o]; }), brow = d => [[-13, 0], [0, -4], [13, 0]].map(([x, y]) => [d * 27 + x * d, -36 + y - (x < 0 ? -9 : 7) * s.w - (s.o > 1.2 ? 6 : 0)]), mouth = [...Array(9)].map((_, i) => { const u = i / 4 - 1; return [u * (22 + 7 * Math.max(0, s.m)), 36 - (u * u - .5) * -17 * -s.m]; });
  const mo = mouth.map(([x, y], i) => { const u = i / 4 - 1; return [x, 38 - (u * u - .4) * 19 * s.m]; }), E1 = eye(-27), E2 = eye(27), B1 = brow(-1), B2 = brow(1), nose = [[0, -8], [-6, 13], [6, 13]];
  L(E1, 1); L(E2, 1); L(B1); L(B2); L(mo); L(nose); g.strokeStyle = 'rgba(125,190,255,.22)'; g.lineWidth = 1.1; [[B1[0], oval[14]], [B2[0], oval[4]], [E1[4], oval[13]], [E2[0], oval[5]], [mo[0], oval[11]], [mo[8], oval[7]], [nose[1], mo[2]], [nose[2], mo[6]], [mo[4], oval[9]], [nose[0], B1[0]], [nose[0], B2[0]]].forEach(p => L(p)); D([...oval.filter((_, i) => i % 2 < 1), ...B1, ...B2, ...mo.filter((_, i) => i % 2 < 1), E1[0], E1[4], E2[0], E2[4], ...nose]);
  if (scan < 1) { g.fillStyle = 'rgba(190,225,255,.6)'; g.fillRect(-80, -92 + scan * 184, 160, 2.5); }
  g = ctx[2]; const J = calm ? 0 : Math.abs(Math.sin(t * 5)) * 11 * s.h, sh = s.v1 > 17 ? Math.sin(t * 38) * 1.4 : 0; g.translate(170 + sh, 112 - J); g.strokeStyle = '#8cc6ff'; g.fillStyle = '#fff'; g.lineWidth = 5;
  const up = s.arm, dr = up < 0 ? -up * 7 : 0, hx = up > .7 ? 58 : up > .3 ? 13 : up > 0 ? 34 : 27, hy = up > .7 ? -72 - Math.sin(t * 9) * 5 * s.h : up > .3 ? -40 : up > 0 ? 4 : 33, ex = up > .7 ? 44 : up > .3 ? 36 : up > 0 ? 40 : 31, ey = up > .7 ? -36 : up > .3 ? -14 : up > 0 ? -16 : 0, P = { h: [0, -66 + dr], n: [0, -44 + dr * .6], sl: [-25, -36 + dr], sr: [25, -36 + dr], el: [-ex, ey + dr], er: [ex, ey + dr], wl: [-hx, hy], wr: [hx, hy], p: [0, 20], kl: [-14, 47 + J * .5], kr: [14, 47 + J * .5], fl: [-17, 74 + J], fr: [17, 74 + J] };
  L([P.sl, P.sr]); L([P.n, P.p]); L([P.sl, P.el, P.wl]); L([P.sr, P.er, P.wr]); L([P.p, P.kl, P.fl]); L([P.p, P.kr, P.fr]); g.beginPath(); g.arc(P.h[0], P.h[1], 17, 0, 7); g.stroke(); Object.entries(P).forEach(([n, [x, y]]) => { if (n === 'h') return; g.beginPath(); g.arc(x, y, 4.4, 0, 7); g.fill(); });
}
const run = ms => { drawing = false; if (!seenConsole || calm || way === 'tap') return; paint(ms); drawing = true; requestAnimationFrame(run); };
let seenConsole = false; const wake = () => { if (!drawing && seenConsole && !calm) { drawing = true; requestAnimationFrame(run); } };
new IntersectionObserver(([e]) => { seenConsole = e.isIntersecting; wake(); }).observe($('#scan')); $('.feel-in').addEventListener('click', wake); $('#calm').addEventListener('click', wake);
new IntersectionObserver(([e]) => { seen = e.isIntersecting; scene?.mood(seen ? robotMood() : null); }, { rootMargin: '-35% 0px -35% 0px' }).observe($('#feelings'));
show();

/* ---------- parent dashboard ---------- */
{ const days = [['Sun', 10, 75, 'A calm start. They talked about animals for ten minutes.'], ['Mon', 90, 102, 'A harder day. Everything felt like too much, so they took slow breaths together.'], ['Tue', 170, 66, 'Better. They used the icons to say “I need a break”.'], ['Wed', 250, 68, 'Steady. New word of the day: rocket.'], ['Thu', 330, 26, 'The best day this week. Lots of laughing about a game.'], ['Fri', 410, 40, 'Happy, then tired. A short session was enough.']], box = $('#days'), dot = $('#dDot');
  box.innerHTML = days.map((d, i) => `<button type="button" data-d="${i}">${T(d[0])}</button>`).join('');
  const pick = i => { const d = days[i]; dot.style.cx = d[1]; dot.style.cy = d[2]; dot.setAttribute('cx', d[1]); dot.setAttribute('cy', d[2]); $('#dNote').textContent = T(d[3]); flip($('#dNote')); [...box.children].forEach((b, n) => b.setAttribute('aria-pressed', n === i)); };
  box.onclick = e => { const b = e.target.closest('button'); if (b) pick(+b.dataset.d); }; pick(4); }

/* ---------- where am I: a small guide that names each section ---------- */
{ const secs = $$('main > section[data-name]'), guide = $('#guide'), btn = $('#gBtn'), list = $('#gList'); guide.hidden = false; let at = null, shrink = 0;
  for (const s of secs) { const a = document.createElement('a'), m = document.createElement('small'); a.href = '#' + s.id; a.textContent = s.dataset.name; m.textContent = s.dataset.about; a.append(m); list.append(a); }
  const open = o => { list.hidden = !o; btn.setAttribute('aria-expanded', o); };
  btn.onclick = () => open(list.hidden); list.onclick = () => open(false); addEventListener('keydown', e => { if (e.key === 'Escape') open(false); }); document.addEventListener('click', e => { if (!guide.contains(e.target)) open(false); });
  const mark = () => { let c = secs[0]; for (const s of secs) if (s.getBoundingClientRect().top < innerHeight * .5) c = s; if (c !== at) { at = c; guide.classList.remove('mini'); clearTimeout(shrink); shrink = setTimeout(() => guide.classList.add('mini'), 3200); $('#gName').textContent = c.dataset.name; $('#gAbout').textContent = c.dataset.about; [...list.children].forEach(a => a.hash === '#' + c.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); } guide.classList.toggle('on', c !== secs[0] && c.id !== 'demo' || !list.hidden); };
  addEventListener('scroll', mark, { passive: true }); mark(); }

/* ---------- things that run once when seen ---------- */
const once = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('go'); once.unobserve(e.target); } }), { threshold: .3 });
once.observe($('#tilt'));
plan(); onScroll();
const nav = $$('.top nav a');
const here = new IntersectionObserver(es => es.forEach(e => {
  const l = nav.find(l => l.hash === '#' + e.target.id);
  e.isIntersecting ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current');
}), { rootMargin: '-45% 0px -50% 0px' });
nav.forEach(a => $(a.hash) && here.observe($(a.hash)));

const dash = $('.dash');
$('.parents').addEventListener('pointermove', e => { if (calm || e.pointerType === 'touch') return; dash.style.setProperty('--rx', (e.clientX / innerWidth * 2 - 1).toFixed(2)); dash.style.setProperty('--ry', (e.clientY / innerHeight * 2 - 1).toFixed(2)); }, { passive: true });
$('#s-photo').onchange = e => $('#swNote').textContent = T(e.target.checked ? 'Photos are on. You can turn them off at any time.' : 'Photos are off. WANEES still sees and responds.');
$('#s-mem').onchange = e => $('#swNote').textContent = T(e.target.checked ? 'WANEES will remember past sessions.' : 'Each session starts fresh. Nothing is carried over.');

/* ---------- menu ---------- */
const burger = $('#burger'), menu = $('#nav');
const toggle = o => { menu.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); };
burger.onclick = () => toggle(!menu.classList.contains('open'));
menu.onclick = () => toggle(false);
addEventListener('keydown', e => { if (e.key === 'Escape') toggle(false); });

/* ---------- demo form ---------- */
const form = $('#form'), done = $('#done');
try { const d = JSON.parse(sessionStorage.getItem('wanees-form') || '{}'); for (const k in d) if (form.elements[k] && !/website|form-name/.test(k)) form.elements[k].value = d[k]; } catch {}
form.addEventListener('input', e => { e.target.closest('.f')?.classList.remove('bad'); e.target.removeAttribute('aria-invalid'); try { sessionStorage.setItem('wanees-form', JSON.stringify(Object.fromEntries(new FormData(form)))); } catch {} });
const check = {
  name: v => v.trim() ? '' : 'Tell us your name so we know who’s coming.',
  contact: v => /^\S+@\S+\.\S{2,}$/.test(v.trim()) || v.replace(/\D/g, '').length >= 8 ? '' : 'Enter an email like name@mail.com, or a phone number.',
};
const iso = add => { const d = new Date(); d.setDate(d.getDate() + add); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
form.elements.day.min = iso(1); form.elements.day.max = iso(90);
check.day = v => !v ? 'Choose a day.' : v < iso(1) || v > iso(90) ? 'Choose a day from tomorrow up to 3 months ahead.' : '';
for (const n in check) { const f = form.elements[n], e = f.parentNode.querySelector('em'); e.id = f.id + '-e'; f.setAttribute('aria-describedby', e.id); }
form.onsubmit = async ev => {
  ev.preventDefault(); let bad = null;
  for (const n in check) { const f = form.elements[n], m = check[n](f.value); f.parentNode.classList.toggle('bad', !!m); f.parentNode.querySelector('em').textContent = T(m); m ? f.setAttribute('aria-invalid', 'true') : f.removeAttribute('aria-invalid'); if (m) bad ??= f; }
  if (bad) return bad.focus();
  const data = new FormData(form), d = Object.fromEntries(data), btn = form.querySelector('button span');
  const show = (title, text, msg) => {
    done.replaceChildren(); const h = document.createElement('h3'), p = document.createElement('p'); h.textContent = T(title); p.textContent = T(text); done.append(h, p);
    if (msg) { const pre = document.createElement('pre'), b = document.createElement('button'); pre.textContent = msg; b.type = 'button'; b.className = 'pill small navy'; b.textContent = T('Copy message'); b.onclick = async () => { try { await navigator.clipboard.writeText(msg); b.textContent = T('Copied'); } catch { getSelection().selectAllChildren(pre); b.textContent = T('Selected, press copy'); } }; done.append(pre, b); }
    form.hidden = true; done.hidden = false; done.focus(); try { sessionStorage.removeItem('wanees-form'); } catch {}
    scene?.do('love');
  };
  const msg = isAr() ? `مرحباً، أود حجز تجربة مع ونيس.\nالاسم: ${d.name}\nالبريد أو الهاتف: ${d.contact}\nالصفة: ${T(d.role)}\nاليوم المناسب: ${d.day}\nالوقت المناسب: ${T(d.time)}` : `Hello, I'd like to book a WANEES demo.\nName: ${d.name}\nContact: ${d.contact}\nI am a: ${d.role}\nPreferred day: ${d.day}\nPreferred time: ${d.time}`;
  if (d.website) return show('Thank you', 'We have your request.');
  if (!CFG.form) return show('Your message is ready', 'Online booking isn’t connected yet. Copy this and send it to anyone on the team.', msg);
  const send = btn.closest('button'); send.disabled = true; btn.textContent = T('Booking…');
  if (CFG.form !== 'netlify') { data.delete('form-name'); data.delete('website'); data.set('language', isAr() ? 'Arabic' : 'English'); data.set('_subject', `WANEES demo request from ${d.name.trim()}`); if (/^\S+@\S+\.\S{2,}$/.test(d.contact.trim())) data.set('email', d.contact.trim()); }   // so pressing Reply in your inbox goes to the visitor
  try {
    const r = CFG.form === 'netlify'
      ? await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(data).toString() })
      : await fetch(CFG.form, { method: 'POST', headers: { Accept: 'application/json' }, body: data, signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw 0;
    show(`${T('Thank you')}${isAr() ? '،' : ','} ${d.name.trim().split(' ')[0]}`, 'We have your request. The time is confirmed once we reply to you.'); dispatchEvent(new Event('wanees:booked'));
  } catch { show('That didn’t go through', 'Your request was not sent. Copy this and send it to anyone on the team.', msg); }
  send.disabled = false; btn.textContent = T('Book a demo');
};

/* ---------- when the language changes: keep the reader in the same place, and redraw what JavaScript wrote ---------- */
const spots = $$('main > section, footer'); let spot = null;
onLang(before => {
  if (before) { const s = spots.filter(e => e.getBoundingClientRect().top <= 1).pop() || spots[0], b = s.getBoundingClientRect(); spot = [s, -b.top / b.height]; return; }
  show(); hush(); bubble.children[0].textContent = ''; $('#lobe').textContent = five[mind]?.querySelector('b').textContent || ''; dressScene(); placeCalm();
  if (spot) { const b = spot[0].getBoundingClientRect(); scrollTo({ top: b.top + scrollY + b.height * spot[1], behavior: 'instant' }); } replan();
});
/* on phones the calm switch lives inside the menu, so the bar has room */
const phone = matchMedia('(max-width:860px)'), placeCalm = () => phone.matches ? menu.append($('#calm')) : $('.top').insertBefore($('#calm'), $('.top > .pill')); phone.addEventListener('change', placeCalm); placeCalm();
