// English or Arabic, one at a time. The page is written in English; every Arabic line is in ar.js.
const root = document.documentElement, KEY = 'wanees-lang', CFG = window.WANEES || {};
const saved = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
let ar = root.lang === 'ar' || (saved() || (navigator.language || '').slice(0, 2)) === 'ar', AR = null, EN = null; const hooks = [];

const load = async () => { if (!AR) { AR = (await import('./ar.js')).default; EN = Object.fromEntries(Object.entries(AR).map(([k, v]) => [v, k])); } };
export const isAr = () => ar;
export const t = s => ar && AR && AR[s] || s;
export const onLang = f => hooks.push(f);   // called just before (true) and just after (false) a change

const ATTR = ['aria-label', 'title', 'data-name', 'data-about', 'content'];
function translate() {
  const say = s => { const k = s.trim().replace(/\s+/g, ' '), v = ar ? AR[k] : EN[k]; return v ? s.replace(s.trim(), () => v) : s; };
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, n => /^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT);
  while (w.nextNode()) { const n = w.currentNode, v = n.data.trim() && say(n.data); if (v && v !== n.data) n.data = v; }
  for (const a of ATTR) for (const e of document.querySelectorAll(`[${a}]`)) { const o = e.getAttribute(a), v = say(o); if (v !== o) e.setAttribute(a, v); }
}
const btn = document.getElementById('lang');
function button() { btn.lastElementChild.textContent = ar ? 'English' : 'العربية'; btn.lang = ar ? 'en' : 'ar'; btn.setAttribute('aria-label', ar ? 'Switch to English' : 'التبديل إلى العربية'); btn.title = btn.getAttribute('aria-label'); }
function apply() { root.lang = ar ? 'ar' : 'en'; root.dir = ar ? 'rtl' : 'ltr'; if (AR) translate(); button(); }

if (ar) { try { await load(); } catch { ar = false; } }
apply();
btn.onclick = async () => {
  try { await load(); } catch { return; }
  hooks.forEach(f => f(true)); ar = !ar; try { localStorage.setItem(KEY, ar ? 'ar' : 'en'); } catch {}
  apply(); hooks.forEach(f => f(false));
  if (CFG.pages && document.getElementById('top')) history.replaceState(null, '', (ar ? 'ar' : './') + location.hash);   // each language has its own address
};
