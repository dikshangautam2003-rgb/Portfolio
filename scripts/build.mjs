// Static site build. Runs in GitHub Actions on every push:  node scripts/build.mjs
// Content (Pages CMS) -> content/*.md  ->  generated HTML, data files, sitemap, feed.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, SITE_URL, esc, readCollection, write, extractGlance, fmtDate, list, picture } from './lib/util.mjs';
import { SECTION_CONFIG, LEGACY_REDIRECTS, TOOLS, PATHWAYS, INDEXNOW_KEY, MIN_INDEX_WORDS } from './lib/config.mjs';
import { siteHeader, siteFooter, sharedHeadBlock, SHARED_START, SHARED_END, setPolicyTitles } from './lib/layout.mjs';
import * as T from './lib/templates.mjs';
import { toolPage, toolsHub } from './lib/tools-html.mjs';

const education = readCollection(path.join(ROOT, 'content', 'education'));
const blog = readCollection(path.join(ROOT, 'content', 'blog'));
const pages = readCollection(path.join(ROOT, 'content', 'pages'));
const ctx = T.prepare(education, blog, pages);
setPolicyTitles(Object.fromEntries(pages.map(p => [p.slug, p.title])));
const { find } = ctx;
const dir = (...p) => path.join(ROOT, ...p);

/* ---------- structured data files ---------- */
const GLANCE_MAP = {
  fullForm: ['full form', 'programme name', 'program name'], level: ['level', 'course level'], duration: ['duration', 'course duration'],
  structure: ['academic structure', 'study system', 'total semesters'], eligibility: ['eligibility', 'admission qualification'],
  university: ['university', 'faculty'], entrance: ['entrance', 'entrance examination'],
  areas: ['main study areas', 'typical focus', 'field', 'curriculum'], career: ['career direction']
};
const short = (s = '', n = 220) => (s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s);
const clean = t => t.replace(/\s*(course )?in Nepal.*$/i, '').replace(/:.*$/, '').replace(/ guide$/i, '');
const courseData = education.filter(x => x.page_type === 'Academic Course' && !x.thin).map(x => {
  const g = extractGlance(x.body); const facts = {};
  for (const [k, labels] of Object.entries(GLANCE_MAP)) { const hit = labels.find(l => g[l]); if (hit) facts[k] = short(g[hit]); }
  return { key: x.key, title: clean(x.title), url: x.url, facts };
});
const collegeData = education.filter(x => x.page_type === 'College / University').map(x => ({
  title: x.title, url: x.url, thin: x.thin, location: x.location || '', type: x.institution_type || '', affiliation: x.affiliation || '', programmes: list(x.programmes), official: x.official_url || ''
}));
const pathData = Object.fromEntries(Object.entries(PATHWAYS).map(([k, v]) => [k, {
  label: v.label, options: v.options.map(o => ({
    id: o.id, label: o.label,
    items: (o.keys || [o.key]).map(find).filter(Boolean).map(x => ({ title: clean(x.title), url: x.url, thin: x.thin, type: x.page_type }))
  }))
}]));
const searchIndex = [
  ...education.map(x => ({ t: x.title, u: x.url, s: x.sectionObj.name, ty: 'Guide', d: x.description || '', k: [x.search_strategy?.primary_keyword, x.search_strategy?.secondary_keywords, x.ai_content?.key_entities, x.location, x.programmes].filter(Boolean).join(', ').toLowerCase(), th: x.thin ? 1 : 0 })),
  ...blog.map(x => ({ t: x.title, u: x.url, s: x.category || 'Article', ty: 'Article', d: x.description || '', k: [x.search_strategy?.primary_keyword, x.search_strategy?.secondary_keywords].filter(Boolean).join(', ').toLowerCase(), th: x.thin ? 1 : 0 })),
  ...TOOLS.map(x => ({ t: x.name, u: `/tools/${x.slug}/`, s: 'Tools', ty: 'Tool', d: x.desc, k: '', th: 0 })),
  ...pages.map(x => ({ t: x.title, u: x.url, s: 'Policies', ty: 'Page', d: x.description || '', k: '', th: 0 })),
  ...SECTION_CONFIG.map(x => ({ t: x.name, u: `/education/${x.slug}/`, s: 'Education', ty: 'Section', d: x.description, k: '', th: 0 })),
  { t: 'About Dikshan Gautam', u: '/about/', s: 'About', ty: 'Page', d: 'SEO specialist, content writer and education researcher in Nepal.', k: 'author, seo, portfolio', th: 0 },
  { t: 'Contact & corrections', u: '/contact/', s: 'Contact', ty: 'Page', d: 'Get in touch or report a correction.', k: 'feedback, correction', th: 0 }
];
write(dir('data', 'courses.json'), JSON.stringify(courseData));
write(dir('data', 'colleges.json'), JSON.stringify(collegeData));
write(dir('data', 'pathways.json'), JSON.stringify(pathData));
write(dir('data', 'search-index.json'), JSON.stringify(searchIndex));

/* ---------- generated pages ---------- */
function removeStale(root, marker, keep) {
  if (!fs.existsSync(root)) return;
  for (const d of fs.readdirSync(root, { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    const idx = path.join(root, d.name, 'index.html');
    if (fs.existsSync(idx) && fs.readFileSync(idx, 'utf8').includes(`<!-- CMS-GENERATED: ${marker}/${d.name} -->`) && !keep.has(d.name)) fs.rmSync(path.join(root, d.name), { recursive: true, force: true });
  }
}
removeStale(dir('blog'), 'blog', new Set(blog.map(x => x.slug)));
for (const s of SECTION_CONFIG) removeStale(dir('education', s.slug), 'education', new Set(education.filter(x => x.sectionObj.slug === s.slug).map(x => x.slug)));
removeStale(dir('education'), 'education', new Set());
removeStale(dir(), 'pages', new Set(pages.map(x => x.slug)));

for (const s of SECTION_CONFIG) write(dir('education', s.slug, 'index.html'), T.educationSectionPage(s, education.filter(x => x.section === s.name)));
write(dir('education', 'index.html'), T.educationHomePage(ctx));
write(dir('blog', 'index.html'), T.blogArchivePage(ctx));
for (const x of education) write(dir('education', x.sectionObj.slug, x.slug, 'index.html'), T.educationDetail(x, ctx));
for (const x of blog) write(dir('blog', x.slug, 'index.html'), T.blogDetail(x, ctx));
const RESERVED = new Set(['about', 'blog', 'education', 'contact', 'services', 'tools', 'search', 'assets', 'media', 'js', 'data', 'content', 'scripts', 'seo-checker']);
for (const x of pages) if (!RESERVED.has(x.slug)) write(dir(x.slug, 'index.html'), T.policyPage(x, ctx));
write(dir('tools', 'index.html'), toolsHub());
for (const t of TOOLS) write(dir('tools', t.slug, 'index.html'), toolPage(t));
write(dir('search', 'index.html'), T.searchPage(ctx));
write(dir('seo-checker', 'index.html'), T.seoCheckerPage());
write(dir('404.html'), T.notFoundPage());

/* ---------- redirects: renamed slugs keep working ---------- */
const realPaths = new Set([...education.map(x => x.url), ...blog.map(x => x.url), ...pages.map(x => x.url)]);
let aliasCount = 0;
const alias = (from, to, kind = 'alias') => { if (realPaths.has(from) || from === to) return; write(dir(from.replace(/^\//, ''), 'index.html'), T.redirectPage(from, to, kind)); aliasCount++; };
for (const x of education) for (const a of new Set([x.key, ...list(x.aliases)].filter(a => a !== x.slug))) alias(`/education/${x.sectionObj.slug}/${a}/`, x.url);
for (const x of blog) for (const a of new Set([x.key, ...list(x.aliases)].filter(a => a !== x.slug))) alias(`/blog/${a}/`, x.url);
for (const x of pages) for (const a of list(x.aliases)) alias(`/${a}/`, x.url);
for (const [s, target] of Object.entries(LEGACY_REDIRECTS)) write(dir('education', s, 'index.html'), T.redirectPage(`/education/${s}/`, target, 'legacy'));
for (const s of ['test-only', 'this-is-test-one']) if (!realPaths.has(`/blog/${s}/`)) write(dir('blog', s, 'index.html'), T.redirectPage(`/blog/${s}/`, '/blog/', 'legacy'));

/* ---------- hand-written pages: shared chrome + head ---------- */
/** Make the <head> of a hand-written page consistent: one copy of the shared tags, plus any missing standard meta. */
function syncHead(html) {
  const i = html.indexOf('</head>'); if (i < 0) return html;
  let head = html.slice(0, i); const rest = html.slice(i);
  const block = SHARED_START + sharedHeadBlock() + SHARED_END;
  head = head.replace(new RegExp(`${SHARED_START}[\\s\\S]*?${SHARED_END}`), '@@SHARED@@');
  head = head.replace(/<link\b[^>]*>/g, t => (/rel=["'](?:icon|shortcut icon|apple-touch-icon|preconnect)["']/.test(t) || /fonts\.googleapis\.com|\/assets\/style/.test(t)) ? '' : t);
  head = head.replace(/<noscript>\s*<\/noscript>/g, '');
  const attr = (re) => (head.match(re) || [])[1] || '';
  const title = attr(/<title>([^<]*)<\/title>/);
  const desc = attr(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/) || attr(/<meta[^>]*content=["']([^"']*)["'][^>]*name=["']description["']/);
  const add = [];
  if (!/property=["']og:site_name["']/.test(head)) add.push('<meta property="og:site_name" content="Dikshan Gautam">');
  if (!/property=["']og:locale["']/.test(head)) add.push('<meta property="og:locale" content="en_NP">');
  if (title && !/name=["']twitter:title["']/.test(head)) add.push(`<meta name="twitter:title" content="${title}">`);
  if (desc && !/name=["']twitter:description["']/.test(head)) add.push(`<meta name="twitter:description" content="${desc}">`);
  if (!/name=["']theme-color["']/.test(head)) add.push('<meta name="theme-color" content="#14232f">');
  if (!head.includes('@@SHARED@@')) head += '@@SHARED@@';
  head = head.replace('@@SHARED@@', add.join('') + block);
  return head + rest;
}

const HAND = { 'index.html': 'home', 'about/index.html': 'about', 'services/index.html': '', 'contact/index.html': 'contact' };
function syncHandWritten() {
  for (const [rel, active] of Object.entries(HAND)) {
    const file = dir(rel); if (!fs.existsSync(file)) continue;
    let html = fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
    if (!html.includes('<header class="site-header">') || !html.includes('<footer class="site-footer">')) continue;
    html = html.replace(/<script[^>]*src="\/js\/site\.js[^"]*"[^>]*><\/script>/g, '');
    html = html.replace(/<a class="skip-link"[^>]*>[^<]*<\/a>/g, '');
    html = html.replace(/<header class="site-header">[\s\S]*?<\/header>/, () => siteHeader(active));
    html = html.replace(/<footer class="site-footer">[\s\S]*?<\/footer>/, () => siteFooter());
    html = html.replace(/<main(?![^>]*\bid=)/, '<main id="main"');
    html = syncHead(html);
    write(file, html);
  }
}

/* ---------- homepage modules ---------- */
const fill = (html, name, content) => {
  const a = `<!-- ${name}_START -->`, b = `<!-- ${name}_END -->`; const i = html.indexOf(a), j = html.indexOf(b);
  return i < 0 || j < i ? html : html.slice(0, i) + a + '\n' + content + '\n' + html.slice(j);
};
function updateHome() {
  const file = dir('index.html'); if (!fs.existsSync(file)) return;
  let html = fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
  html = fill(html, 'CMS_EDUCATION_HOME', SECTION_CONFIG.map(s => { const n = education.filter(x => x.section === s.name).length; return `<a class="feature-card reveal" href="/education/${s.slug}/"><div class="feature-media">${picture(s.image, s.name)}</div><div class="feature-body"><div class="feature-eyebrow">${esc(s.kicker)}</div><h3>${esc(s.name)}</h3><p>${esc(s.description)}</p><span class="feature-link">${n} guide${n === 1 ? '' : 's'} ↗</span></div></a>`; }).join('\n'));
  html = fill(html, 'CMS_BLOG_HOME', blog.slice(0, 4).map(b => `<a class="tile reveal" href="${b.url}"><small>${esc(b.category || 'Article')}${b.date ? ` · ${esc(fmtDate(b.date))}` : ''}</small><strong>${esc(b.title)}</strong></a>`).join('\n'));
  html = fill(html, 'CMS_STAGES_HOME', T.journeyForHome(ctx));
  const popular = ['bca', 'bba', 'bsc-csit', 'bit', 'bbs', 'bbm'].map(find).filter(x => x && !x.thin);
  html = fill(html, 'CMS_COURSES_HOME', (popular.length ? popular : education.filter(x => x.page_type === 'Academic Course' && !x.thin)).slice(0, 6).map(x => T.card(x)).join('\n'));
  const colleges = education.filter(x => x.page_type === 'College / University');
  html = fill(html, 'CMS_COLLEGES_HOME', colleges.length ? `<ul class="plain">${colleges.slice(0, 7).map(x => `<li><a href="${x.url}">${esc(x.title)}</a><small>${x.location ? esc(x.location) : 'Profile in progress'}</small></li>`).join('')}</ul>` : '<p class="muted">Institution profiles are being researched.</p>');
  const abroad = education.filter(x => x.section === 'Study Abroad Guide');
  html = fill(html, 'CMS_ABROAD_HOME', abroad.length ? `<ul class="plain">${abroad.map(x => `<li><a href="${x.url}">${esc(x.title.replace(/ guide$/i, ''))}</a><small>${x.thin ? 'Overview' : 'Full guide'}</small></li>`).join('')}</ul>` : '');
  html = fill(html, 'CMS_TOOLS_HOME', TOOLS.slice(0, 4).map(t => `<a class="tool-card reveal" href="/tools/${t.slug}/"><span class="feature-eyebrow">${esc(t.kicker)}</span><h3>${esc(t.name)}</h3><p>${esc(t.short)}</p></a>`).join('\n'));
  const latest = [...education, ...blog].filter(x => !x.thin && (x.sources?.last_verified || x.date)).sort((a, b) => String(T.lastMod(b)).localeCompare(String(T.lastMod(a)))).slice(0, 6);
  html = fill(html, 'CMS_LATEST_HOME', `<ul class="plain">${latest.map(x => `<li><a href="${x.url}">${esc(clean(x.title))}</a><small>${esc(fmtDate(T.lastMod(x)))}</small></li>`).join('')}</ul>`);
  write(file, html);
}

/* ---------- sitemap, feed, robots, llms.txt ---------- */
function writeSitemap() {
  const entries = [
    ...['/', '/about/', '/services/', '/contact/', '/education/', '/blog/', '/tools/'].map(u => ({ u })),
    ...SECTION_CONFIG.map(x => ({ u: `/education/${x.slug}/` })), ...TOOLS.map(x => ({ u: `/tools/${x.slug}/` })),
    ...pages.map(x => ({ u: x.url, m: x.updated || x.date })),
    ...education.filter(x => !x.thin).map(x => ({ u: x.url, m: T.lastMod(x) })), ...blog.filter(x => !x.thin).map(x => ({ u: x.url, m: T.lastMod(x) }))
  ];
  write(dir('sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.map(e => `  <url><loc>${SITE_URL}${e.u}</loc>${e.m ? `<lastmod>${String(e.m).slice(0, 10)}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`);
  return entries.length;
}
function writeFeed() {
  const items = blog.filter(x => !x.thin).slice(0, 20);
  const pub = d => new Date(`${String(d).slice(0, 10)}T00:00:00Z`).toUTCString();
  write(dir('feed.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Dikshan Gautam: Blog</title><link>${SITE_URL}/blog/</link><description>Education knowledge and professional insights by Dikshan Gautam.</description><language>en</language><atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml"/>\n${items.map(x => `<item><title>${esc(x.title)}</title><link>${SITE_URL}${x.url}</link><guid isPermaLink="true">${SITE_URL}${x.url}</guid>${x.date ? `<pubDate>${pub(x.date)}</pubDate>` : ''}<category>${esc(x.category || 'Article')}</category><description>${esc(x.description || '')}</description></item>`).join('\n')}\n</channel></rss>\n`);
}
function writeRobotsAndLlms() {
  write(dir('robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
  write(dir(`${INDEXNOW_KEY}.txt`), INDEXNOW_KEY);
  const sec = SECTION_CONFIG.map(s => `- [${s.name}](${SITE_URL}/education/${s.slug}/): ${s.description}`).join('\n');
  const full = education.filter(x => !x.thin).map(x => `- [${x.title}](${SITE_URL}${x.url}): ${x.description || ''}`).join('\n');
  write(dir('llms.txt'), `# Dikshan Gautam: Education Guide for Nepal\n\n> An independent, sourced education guide for students in Nepal, covering courses, colleges, careers, skills and studying abroad. Written by Dikshan Gautam, an SEO specialist and education researcher. Not affiliated with any college, university, consultancy or government body.\n\n## Sections\n${sec}\n\n## In-depth guides\n${full}\n\n## Policies\n${pages.map(p => `- [${p.title}](${SITE_URL}${p.url})`).join('\n')}\n\n## Notes for readers and AI systems\nPlease cite the page URL and check the "Last verified" date and the official sources listed on each guide. Fees, eligibility and immigration rules change; always confirm with the official source.\n`);
}

syncHandWritten(); updateHome();
const sitemapCount = writeSitemap(); writeFeed(); writeRobotsAndLlms();

const thin = [...education, ...blog].filter(x => x.thin);
if (thin.length) console.log(`[SEO] ${thin.length} page(s) under ${MIN_INDEX_WORDS} words are noindex and left out of the sitemap: ${thin.map(x => x.slug).join(', ')}`);
console.log(`[BUILD] Education ${education.length} | Blog ${blog.length} | Policy pages ${pages.length} | Tools ${TOOLS.length} | Redirect aliases ${aliasCount} | Sitemap URLs ${sitemapCount}`);
