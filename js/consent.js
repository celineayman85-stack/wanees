import { t as T } from './lang.js';
// Google Analytics and Meta Pixel. Neither one loads, or sets a cookie, until the visitor says yes.
const { ga, pixel } = window.WANEES || {}, KEY = 'wanees-consent';
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } }, save = v => { try { localStorage.setItem(KEY, v); } catch {} };
const load = src => { const s = document.createElement('script'); s.async = true; s.src = src; document.head.append(s); };
let gaOn = false, pxOn = false;

function startGA() {
  if (!ga || gaOn) return; gaOn = true;
  window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); };
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
  gtag('js', new Date());
  gtag('config', ga, { allow_google_signals: false, allow_ad_personalization_signals: false });
  load('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ga));
}
function startPixel() {
  if (!pixel || pxOn) return; pxOn = true;
  const f = window.fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); };
  window._fbq = f; f.push = f; f.loaded = true; f.version = '2.0'; f.queue = [];
  fbq('set', 'autoConfig', false, pixel);   // stops Meta reading buttons and page details by itself
  fbq('init', pixel);                       // no name, email or phone is ever passed
  fbq('track', 'PageView');
  load('https://connect.facebook.net/en_US/fbevents.js');
}
const apply = v => { if (v === 'visits' || v === 'all') startGA(); if (v === 'all') startPixel(); };

// The only two things counted besides visits. No form contents, no feelings picked.
document.addEventListener('click', e => { if (gaOn && e.target.closest('a[href$="#demo"]')) gtag('event', 'book_demo_click'); });
addEventListener('wanees:booked', () => { if (gaOn) gtag('event', 'generate_lead'); if (pxOn) fbq('track', 'Lead'); });

function ask() {
  document.querySelector('.consent')?.remove();
  const box = document.createElement('section'); box.className = 'consent'; box.setAttribute('aria-label', T('Cookie choices'));
  const h = document.createElement('h3'), p = document.createElement('p'), row = document.createElement('div');
  h.textContent = T('May we count your visit?');
  p.textContent = (ga ? T('Google Analytics helps us see how many people visit.') + ' ' : '') + (pixel ? T('Meta Pixel helps us see if our posts bring people here.') + ' ' : '') + T('The site works the same either way.');
  const opts = [['no', 'No thanks']]; if (ga && pixel) opts.push(['visits', 'Only visits'], ['all', 'Allow both']); else opts.push([ga ? 'visits' : 'all', 'Yes, that’s fine']);
  for (const [v, t] of opts) { const b = document.createElement('button'); b.type = 'button'; b.textContent = T(t); b.onclick = () => { const had = gaOn || pxOn; save(v); box.remove(); if (had) location.reload(); else apply(v); }; row.append(b); }
  box.append(h, p, row); document.body.append(box);
}
if (ga || pixel) {
  const link = document.getElementById('cookie'); if (link) { link.hidden = false; link.onclick = ask; }
  const v = read(); if (v) apply(v); else if (navigator.globalPrivacyControl) save('no'); else setTimeout(ask, 1500);
}
