// Site health check.  node scripts/check.mjs [folder] [--strict]
// Errors = things that are broken. Warnings = things worth improving. Exit code 1 only with --strict and errors.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const STRICT = args.includes('--strict');
const ROOT = path.resolve(args.find(a => !a.startsWith('--')) || fileURLToPath(new URL('..', import.meta.url)));
const SITE = 'https://dikshangautam.com.np';
const SKIP_DIRS = new Set(['.git', '.github', 'node_modules', 'content', 'scripts', '_site']);

const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (SKIP_DIRS.has(e.name)) continue;
    const f = path.join(d, e.name);
    if (e.isDirectory()) walk(f); else if (e.name.endsWith('.html')) files.push(f);
  }
})(ROOT);

const errors = [], warns = [];
const E = (p, m) => errors.push(`${p}: ${m}`), W = (p, m) => warns.push(`${p}: ${m}`);
const rel = f => '/' + path.relative(ROOT, f).replace(/\\/g, '/');
const urlOf = f => rel(f).replace(/index\.html$/, '').replace(/\.html$/, '');
const exists = u => {
  const clean = decodeURI(u.split('#')[0].split('?')[0]); if (!clean) return true;
  const p = path.join(ROOT, clean);
  return fs.existsSync(p) && (fs.statSync(p).isFile() || fs.existsSync(path.join(p, 'index.html')));
};
const attr = (tag, name) => (tag.match(new RegExp(`\\s${name}=("([^"]*)"|'([^']*)')`, 'i')) || [])[2] ?? (tag.match(new RegExp(`\\s${name}=("([^"]*)"|'([^']*)')`, 'i')) || [])[3] ?? '';

const titles = new Map(), descs = new Map(), indexable = new Set();
let pages = 0, redirects = 0, links = 0, jsonld = 0;

for (const f of files) {
  const html = fs.readFileSync(f, 'utf8'); const p = rel(f); const u = urlOf(f);
  if (/http-equiv=["']refresh["']/i.test(html)) {
    redirects++;
    const target = (html.match(/content=["']0;url=([^"']+)/) || [])[1];
    if (target && !exists(target.replace(SITE, ''))) E(p, `redirect target missing: ${target}`);
    continue;
  }
  pages++;
  const head = html.slice(0, html.indexOf('</head>'));
  const title = (head.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
  const desc = [...head.matchAll(/<meta\b[^>]*>/g)].map(m => m[0]).filter(t => /name=["']description["']/i.test(t)).map(t => attr(t, 'content'))[0] || '';
  const robots = [...head.matchAll(/<meta\b[^>]*>/g)].map(m => m[0]).filter(t => /name=["']robots["']/i.test(t)).map(t => attr(t, 'content'))[0] || '';
  const canon = [...head.matchAll(/<link\b[^>]*>/g)].map(m => m[0]).filter(t => /rel=["']canonical["']/i.test(t)).map(t => attr(t, 'href'))[0] || '';
  const noindex = /noindex/i.test(robots);
  if (!title) E(p, 'missing <title>'); else if (title.length > 75) W(p, `title is ${title.length} chars`);
  if (!desc) E(p, 'missing meta description'); else if (desc.length < 50 || desc.length > 175) W(p, `description is ${desc.length} chars`);
  if (!canon) E(p, 'missing canonical'); else if (p !== '/404.html' && canon !== SITE + u) E(p, `canonical ${canon} != ${SITE + u}`);
  const h1 = (html.match(/<h1[\s>]/g) || []).length; if (h1 !== 1) E(p, `${h1} <h1> elements (expected 1)`);
  if (!/<html[^>]*\blang=/.test(html)) E(p, 'missing html lang');
  if (!/name=["']viewport["']/.test(head)) E(p, 'missing viewport');
  if (!noindex) {
    indexable.add(u);
    const t = title.replace(/&amp;/g, '&'); if (titles.has(t)) E(p, `duplicate title with ${titles.get(t)}`); else titles.set(t, p);
    if (desc) { if (descs.has(desc)) E(p, `duplicate description with ${descs.get(desc)}`); else descs.set(desc, p); }
  }
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    jsonld++; try { const j = JSON.parse(m[1]); if (!j['@context'] && !j['@graph']) W(p, 'JSON-LD without @context'); } catch (e) { E(p, `invalid JSON-LD: ${e.message}`); }
  }
  for (const m of html.matchAll(/<img\b[^>]*>/g)) if (!/\balt=/.test(m[0])) E(p, `image without alt: ${(attr(m[0], 'src') || '').slice(0, 60)}`);
  const body = html.slice(html.indexOf('</head>'));
  const ids = new Set([...body.matchAll(/\sid=["']([^"']+)["']/g)].map(m => m[1]));
  for (const m of html.matchAll(/<(?:a|link|script|img|source)\b[^>]*?(?:href|src|srcset)=["']([^"']+)["']/g)) {
    let h = m[1].split(/\s+/)[0].replace(/&amp;/g, '&');
    if (h.startsWith(SITE)) h = h.slice(SITE.length) || '/';
    if (h.startsWith('#')) { links++; if (h.length > 1 && !ids.has(h.slice(1))) W(p, `anchor ${h} has no target`); continue; }
    if (!h.startsWith('/') || h.startsWith('//')) continue;
    links++; if (!exists(h)) E(p, `broken internal link: ${h}`);
  }
}

// sitemap consistency
const sm = path.join(ROOT, 'sitemap.xml');
if (!fs.existsSync(sm)) E('/sitemap.xml', 'missing');
else {
  const urls = [...fs.readFileSync(sm, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].replace(SITE, '') || '/');
  for (const u of urls) { if (!exists(u)) E('/sitemap.xml', `lists missing page ${u}`); else if (!indexable.has(u)) E('/sitemap.xml', `lists noindex or redirect page ${u}`); }
  const inMap = new Set(urls); const skip = new Set(['/404', '/search/']);
  for (const u of indexable) if (!inMap.has(u) && !skip.has(u)) W('/sitemap.xml', `indexable page not in sitemap: ${u}`);
}
for (const f of ['robots.txt', 'feed.xml', 'llms.txt', 'data/search-index.json']) if (!fs.existsSync(path.join(ROOT, f))) E('/' + f, 'missing');

console.log(`Checked ${pages} pages (+${redirects} redirect stubs), ${links} internal links, ${jsonld} JSON-LD blocks.`);
if (warns.length) { console.log(`\n${warns.length} warning(s):`); warns.slice(0, 60).forEach(w => console.log('  ⚠ ' + w)); if (warns.length > 60) console.log(`  … and ${warns.length - 60} more`); }
if (errors.length) { console.log(`\n${errors.length} error(s):`); errors.slice(0, 80).forEach(e => console.log('  ✗ ' + e)); if (errors.length > 80) console.log(`  … and ${errors.length - 80} more`); }
else console.log('\nNo errors.');
if (STRICT && errors.length) process.exit(1);
