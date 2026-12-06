// SEO analysis report for every guide and article.
//   node scripts/seo-check.mjs               score every page (lowest first)
//   node scripts/seo-check.mjs --slug bca    full checklist for one page
//   node scripts/seo-check.mjs --summary     Markdown table (used by GitHub Actions)
//   node scripts/seo-check.mjs --json        machine-readable
// Report only: it never edits content and never blocks a deploy.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './lib/util.mjs';
import { SECTION_CONFIG, TOOLS, POLICY_FOOTER } from './lib/config.mjs';
import { parseFrontmatter, entryToInput, analyzeEntry } from '../assets/seo-analyzer.mjs';

const args = process.argv.slice(2);
const flag = n => args.includes(n);
const arg = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : ''; };
const secSlug = name => (SECTION_CONFIG.find(s => s.name === name) || SECTION_CONFIG[0]).slug;

function load(kind) {
  const dir = path.join(ROOT, 'content', kind);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => f.endsWith('.md')).map(f => {
    const { data, body } = parseFrontmatter(fs.readFileSync(path.join(dir, f), 'utf8'));
    const key = f.replace(/\.md$/, ''); data.slug = data.slug || key;
    return { kind, key, data, body, file: `content/${kind}/${f}` };
  });
}
const entries = [...load('education'), ...load('blog')];
const knownSlugs = new Set(entries.filter(e => e.kind === 'education').flatMap(e => [e.data.slug, e.key]));
const knownPaths = new Set(['/', '/about/', '/services/', '/contact/', '/education/', '/blog/', '/tools/', '/search/',
  ...SECTION_CONFIG.map(s => `/education/${s.slug}/`), ...TOOLS.map(t => `/tools/${t.slug}/`), ...POLICY_FOOTER.map(p => `/${p}/`)]);
for (const e of entries) for (const s of new Set([e.data.slug, e.key])) knownPaths.add(e.kind === 'blog' ? `/blog/${s}/` : `/education/${secSlug(e.data.section)}/${s}/`);
const siblingKeywords = {};
for (const e of entries) { const k = entryToInput(e.data, '', e.kind).keyword; if (k) siblingKeywords[e.data.slug] = k; }

const results = entries.filter(e => String(e.data.published ?? 'true').toLowerCase() !== 'false').map(e => {
  const input = entryToInput(e.data, e.body, e.kind);
  return { slug: e.data.slug, title: e.data.title, kind: e.kind, file: e.file, type: input.pageType, r: analyzeEntry(input, { knownSlugs, knownPaths, siblingKeywords }) };
});

const icon = { pass: '✓', warn: '!', fail: '✕', info: 'i' };
const detail = x => `\n${x.title}  (${x.file})\nScore ${x.r.score}/100 · ${x.r.grade} · ${x.r.stats.words} words\n` +
  x.r.groups.map(g => `\n  ${g.name}  ${g.score}/100\n` + g.checks.map(c => `   ${icon[c.status]} ${c.label}: ${c.msg}`).join('\n')).join('\n') + '\n';

if (flag('--json')) { console.log(JSON.stringify(results.map(x => ({ slug: x.slug, kind: x.kind, score: x.r.score, grade: x.r.grade, fixFirst: x.r.priorities.map(p => p.label) })), null, 2)); process.exit(0); }
const one = arg('--slug');
if (one) { const x = results.find(r => r.slug === one); console.log(x ? detail(x) : `No published page with slug "${one}".`); process.exit(0); }
const sorted = [...results].sort((a, b) => a.r.score - b.r.score);
const avg = Math.round(results.reduce((a, x) => a + x.r.score, 0) / (results.length || 1));
if (flag('--summary')) {
  console.log(`## SEO analysis\n\n${results.length} published pages · site average **${avg}/100** · report only, nothing is blocked.\n`);
  console.log('| Score | Page | Type | Words | Fix first |\n|---:|---|---|---:|---|');
  for (const x of sorted) console.log(`| ${x.r.score} | \`${x.slug}\` | ${x.type || x.kind} | ${x.r.stats.words} | ${x.r.priorities.slice(0, 3).map(p => p.label).join('; ') || 'Nothing urgent'} |`);
  console.log('\nFull checklist for any page: open `/seo-checker/?slug=<slug>` on the site, or run `node scripts/seo-check.mjs --slug <slug>`.');
} else {
  console.log(`SEO analysis · ${results.length} pages · average ${avg}/100\n`);
  for (const x of sorted) console.log(`${String(x.r.score).padStart(3)}  ${x.r.grade.padEnd(10)} ${String(x.r.stats.words).padStart(5)}w  ${x.slug}`);
  console.log('\nDetail: node scripts/seo-check.mjs --slug <slug>');
}
