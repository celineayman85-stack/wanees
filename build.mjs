// Prepares the website for hosting. Netlify and Vercel run this for you: node build.mjs
// It copies the site into dist/, fills in your address and tracking IDs, and writes sitemap.xml and robots.txt.
import AR from './js/ar.js';
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const env = n => (process.env[n] || '').trim();
const must = (n, v, re) => { if (v && !re.test(v)) { console.error(`${n} looks wrong: "${v}"`); process.exit(1); } return v; };
const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

let site = env('SITE_URL') || env('URL') || (env('VERCEL_PROJECT_PRODUCTION_URL') && 'https://' + env('VERCEL_PROJECT_PRODUCTION_URL'));
site = must('SITE_URL', site.replace(/\/+$/, ''), /^https:\/\/[a-z0-9.-]+(\/[\w.-]+)*$/i);
const ga = must('GA_MEASUREMENT_ID', env('GA_MEASUREMENT_ID'), /^G-[A-Z0-9]+$/), pixel = must('META_PIXEL_ID', env('META_PIXEL_ID'), /^\d{10,20}$/);
const verify = must('GOOGLE_SITE_VERIFICATION', env('GOOGLE_SITE_VERIFICATION'), /^[\w-]+$/), mail = must('CONTACT_EMAIL', env('CONTACT_EMAIL'), /^\S+@\S+\.\S+$/);
const form = must('FORM_ENDPOINT', env('FORM_ENDPOINT'), /^https:\/\/\S+$/) || (env('NETLIFY') === 'true' ? 'netlify' : '');
const live = !(env('CONTEXT') && env('CONTEXT') !== 'production') && !(env('VERCEL_ENV') && env('VERCEL_ENV') !== 'production');

rmSync('dist', { recursive: true, force: true }); mkdirSync('dist');
for (const f of ['index.html', 'privacy.html', '404.html', 'css', 'js', 'img', 'fonts', 'vendor']) cpSync(f, 'dist/' + f, { recursive: true });
const twice = Object.values(AR).filter((v, i, a) => a.indexOf(v) !== i); if (twice.length) { console.error('Two English lines share one Arabic line in js/ar.js, so switching back would mix them up:', twice); process.exit(1); }
const edit = (f, fn) => writeFileSync('dist/' + f, fn(readFileSync('dist/' + f, 'utf8')));
const both = site && ['en', 'ar', 'x-default'].map(l => `<link rel="alternate" hreflang="${l}" href="${site}/${l === 'ar' ? 'ar' : ''}">`).join('\n');
// GitHub Pages can't send security headers, so there the same rules go inside each page
const rules = env('GITHUB_ACTIONS') === 'true' && JSON.parse(readFileSync('vercel.json')).headers[0].headers[0].value.replace(" frame-ancestors 'none';", '');
const head = path => [rules && `<meta http-equiv="Content-Security-Policy" content="${rules}">`, path !== '/privacy' && both, site && `<link rel="canonical" href="${site}${path}">`, site && `<meta property="og:url" content="${site}${path}">`, !live && '<meta name="robots" content="noindex">', path !== '/privacy' && verify && `<meta name="google-site-verification" content="${verify}">`].filter(Boolean).join('\n');
edit('index.html', h => { h = h.replace('<!--build:head-->', () => head('/')); return site ? h.replace('content="img/og.jpg"', `content="${site}/img/og.jpg"`).replace('"@type":"WebSite",', `"@type":"WebSite","url":"${site}/",`) : h; });
edit('privacy.html', h => { h = h.replace('<!--build:head-->', () => head('/privacy')); return mail ? h.replace(/<!--build:contact-->[\s\S]*?<!--\/build:contact-->/, () => `Email <a href="mailto:${esc(mail)}">${esc(mail)}</a>.`) : h; });
// the Arabic page is made from the English one and js/ar.js, so there is only one page to edit
const missing = new Set(), say = s => { const k = s.trim().replace(/\s+/g, ' '); if (!k) return s; if (!AR[k]) { if (/[a-z]{2}/i.test(k)) missing.add(k); return s; } return s.replace(s.trim(), () => AR[k]); };
const deep = o => typeof o === 'string' ? AR[o] || o : Array.isArray(o) ? o.map(deep) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, k[0] === '@' ? v : deep(v)])) : o;
writeFileSync('dist/ar.html', readFileSync('index.html', 'utf8').replace('<!--build:head-->', () => head('/ar')).replace('content="img/og.jpg"', () => `content="${site ? site + '/' : ''}img/og.jpg"`)
  .replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/, (m, a, j, z) => { const d = deep(JSON.parse(j)); d['@graph'][0].inLanguage = 'ar'; if (site) d['@graph'][0].url = site + '/ar'; return a + JSON.stringify(d) + z; })
  .replace(/<html lang="en">/, '<html lang="ar" dir="rtl">').replace(/>([^<>]+)</g, (m, s, i, all) => /<script[^>]*$/.test(all.slice(Math.max(0, i - 80), i)) ? m : '>' + say(s) + '<').replace(/ (aria-label|title|data-name|data-about)="([^"]+)"/g, (m, a, v) => ` ${a}="${say(v)}"`).replace(/(<meta (?:name="description"|property="og:(?:title|description|image:alt)") content=")([^"]+)"/g, (m, a, v) => a + say(v) + '"'));
if (missing.size) console.warn('Not translated yet (add to js/ar.js):', [...missing]);
if (site && new URL(site).pathname !== '/') edit('404.html', h => h.replace(/(href|src)="\//g, `$1="${new URL(site).pathname}/`));
writeFileSync('dist/js/config.js', `window.WANEES = ${JSON.stringify({ ga, pixel, form, pages: 1 })};\n`);

// a version tag on every script and style, so a browser never mixes old saved files with a new page
const code = ['js', 'vendor', 'css'].flatMap(d => readdirSync('dist/' + d).filter(f => /\.(js|css)$/.test(f)).map(f => d + '/' + f)).sort();
const v = code.reduce((h, f) => h.update(readFileSync('dist/' + f)), createHash('sha256')).digest('hex').slice(0, 8);
for (const f of code.filter(f => f.endsWith('.js'))) edit(f, t => t.replace(/(\bfrom\s*|\bimport\s*\(?\s*)(['"])(\.\.?\/[^'"?]+\.js)\2/g, (m, k, q, u) => k + q + u + '?v=' + v + q));
for (const f of ['index.html', 'ar.html', 'privacy.html', '404.html']) edit(f, t => t.replace(/((?:href|src)=")((?:[^":]*\/)?(?:css|js)\/[^"?]+\.(?:css|js))"/g, (m, k, u) => k + u + '?v=' + v + '"'));

const day = new Date().toISOString().slice(0, 10);
writeFileSync('dist/robots.txt', live ? `User-agent: *\nAllow: /\n${site ? `\nSitemap: ${site}/sitemap.xml\n` : ''}` : 'User-agent: *\nDisallow: /\n');
if (site) writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', '/ar', '/privacy'].map(p => `  <url><loc>${site}${p}</loc><lastmod>${day}</lastmod></url>`).join('\n')}\n</urlset>\n`);
else console.warn('No SITE_URL yet, so there is no sitemap. Set SITE_URL and build again.');
console.log(`Built dist/ for ${site || 'no address yet'}. Form: ${form || 'not connected'}. Analytics: ${ga ? 'on' : 'off'}. Pixel: ${pixel ? 'on' : 'off'}. ${live ? 'Open to search engines.' : 'Preview, hidden from search engines.'}`);
