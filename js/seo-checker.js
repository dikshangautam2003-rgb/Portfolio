import { parseFrontmatter, entryToInput, analyzeEntry } from '/assets/seo-analyzer.mjs';
const REPO = 'dikshangautam2003-rgb/Portfolio', BRANCH = 'main';
const $ = id => document.getElementById(id), out = $('out');
let slugs = null;
async function knownSlugs() {
  if (slugs) return slugs;
  try { const r = await fetch(`https://api.github.com/repos/${REPO}/contents/content/education?ref=${BRANCH}`);
    if (r.ok) slugs = new Set((await r.json()).filter(f => f.name.endsWith('.md')).map(f => f.name.slice(0, -3))); } catch (e) {}
  return slugs;
}
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const LABEL = { pass: 'Good', warn: 'Improve', fail: 'Fix', info: 'Note' };
function render(r) {
  out.replaceChildren();
  const sc = el('div', 'chk-score'); sc.append(el('div', 'chk-num', String(r.score)));
  const m = el('div'); m.append(el('strong', null, r.grade + ' · out of 100'), el('div', 'chk-meta', `${r.stats.words} words · ${r.stats.h2} H2 headings · ${r.stats.internal} internal and ${r.stats.external} external links · reading ease ${r.stats.flesch}`));
  sc.append(m); out.append(sc);
  if (r.priorities.length) { const f = el('div', 'chk-fix'); f.append(el('strong', null, 'Fix these first')); const ol = el('ol'); r.priorities.forEach(p => ol.append(el('li', null, p.label + ': ' + p.msg))); f.append(ol); out.append(f); }
  r.groups.forEach(g => { const s = el('section', 'chk-group'); const h = el('h3'); h.append(el('span', null, g.name), el('span', null, g.score + '/100')); s.append(h);
    g.checks.forEach(c => { const row = el('div', 'chk-item'); row.append(el('span', 'chk-badge chk-' + c.status, LABEL[c.status])); const d = el('div'); d.append(el('b', null, c.label), el('span', null, c.msg)); row.append(d); s.append(row); });
    out.append(s); });
}
async function run() {
  const { data, body } = parseFrontmatter($('md').value);
  if (!Object.keys(data).length && !body.trim()) { out.replaceChildren(el('p', 'chk-note', 'Nothing to analyze yet.')); return; }
  if ($('kw').value.trim()) data.search_strategy = { ...(data.search_strategy || {}), primary_keyword: $('kw').value.trim() };
  const ks = await knownSlugs();
  render(analyzeEntry(entryToInput(data, body, $('kind').value), { knownSlugs: ks || undefined }));
}
async function load() {
  const k = $('kind').value, s = $('slug').value.trim().replace(/[^a-z0-9-]/gi, ''); if (!s) return;
  $('status').textContent = 'Loading from GitHub...';
  try { const r = await fetch(`https://raw.githubusercontent.com/${REPO}/${BRANCH}/content/${k}/${s}.md`);
    if (!r.ok) throw new Error(r.status); $('md').value = await r.text(); $('status').textContent = 'Loaded "' + s + '". Edit the text below to test changes.'; await run(); }
  catch (e) { $('status').textContent = 'Could not load "' + s + '" (' + e.message + '). Use the file name (slug) shown in the CMS, or paste the file instead.'; }
}
$('run').addEventListener('click', run); $('load').addEventListener('click', load);
$('slug').addEventListener('keydown', e => { if (e.key === 'Enter') load(); });
let t; $('md').addEventListener('input', () => { clearTimeout(t); t = setTimeout(run, 500); }); $('kw').addEventListener('input', () => { clearTimeout(t); t = setTimeout(run, 400); });
const q = new URLSearchParams(location.search); if (q.get('slug')) { $('slug').value = q.get('slug'); if (q.get('kind')) $('kind').value = q.get('kind'); load(); }
