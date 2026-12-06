import { SITE_URL, esc, absoluteUrl, inline, markdownToHtml, extractFaq, picture, fmtDate, readingMinutes, wordCount, plainText, list, ogImage, sized } from './util.mjs';
import { head, breadcrumbSchema, crumbs, pageShell } from './layout.mjs';
import { SHOW_DESCRIPTION_UNDER_TITLE, SECTION_CONFIG, STAGES, TOOLS, AUTHOR, WEBSITE_REF, MIN_INDEX_WORDS, BLOG_FALLBACK, PRO_CATEGORIES, EMAIL } from './config.mjs';

export const sectionByName = n => SECTION_CONFIG.find(s => s.name === n) || SECTION_CONFIG[0];
export const isThin = i => wordCount(plainText(i.body || '')) < MIN_INDEX_WORDS;
export const lastMod = i => i.sources?.last_verified || i.updated || i.date || '';
const faqField = v => String(v || '').split(/\n+/).map(l => l.trim()).filter(Boolean).map(l => { const i = l.indexOf('|'); return i > 0 ? { q: l.slice(0, i).trim(), a: l.slice(i + 1).trim() } : null; }).filter(x => x && x.q && x.a);
const faqBlock = items => items.length ? `<section class="faq-block" id="faq"><h2>Frequently asked questions</h2>${items.map(f => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('')}</section>` : '';
const lines = (v = '') => String(v).split(/\n+/).map(s => s.trim()).filter(Boolean);
const srcList = v => String(v || '').split(/[\n;]+/).map(s => s.trim()).filter(Boolean);

export function prepare(education, blog, pages) {
  for (const x of education) {
    // "Best ..." / "Top ..." ranking articles filed as a single college profile are treated as Best Colleges Guides.
    if (x.page_type === 'College / University' && /^\s*(best|top\s*\d*)\b/i.test(x.title || '')) x.page_type = 'Best Colleges Guide';
    // A pasted "Primary keyword" label at the start of the keyword field is ignored.
    if (x.search_strategy?.primary_keyword) x.search_strategy.primary_keyword = String(x.search_strategy.primary_keyword).replace(/^primary\s+keyword\b[\s:.-]*/i, '').trim();
  }
  for (const x of education) { x.sectionObj = sectionByName(x.section); x.url = `/education/${x.sectionObj.slug}/${x.slug}/`; x.thin = isThin(x); }
  for (const x of blog) { x.url = `/blog/${x.slug}/`; x.thin = isThin(x); }
  for (const x of pages) { x.url = `/${x.slug}/`; x.thin = false; }
  const find = (ref) => { const r = String(ref || '').trim().replace(/\/+$/, '').split('/').pop(); return education.find(e => e.slug === r || e.key === r); };
  const findBlog = (ref) => { const r = String(ref || '').trim().replace(/\/+$/, '').split('/').pop(); return blog.find(e => e.slug === r || e.key === r); };
  return { education, blog, pages, find, findBlog };
}

/* ---------- small components ---------- */
export const heroBlock = ({ crumbHtml = '', kicker = '', h1, lede = '', meta = '', actions = '', image = '', alt = '', extra = '', fit = '' }) => `<section class="hero${image ? '' : ' hero-plain'}">
<div class="container hero-content">${crumbHtml}${kicker ? `<div class="kicker">${kicker}</div>` : ''}<h1>${h1}</h1>${lede ? `<p class="hero-lede">${esc(lede)}</p>` : ''}${meta}${actions ? `<div class="hero-actions">${actions}</div>` : ''}${extra}</div>
${image ? `<div class="hero-media${fit && String(image).startsWith('/media/') ? ' is-' + fit : ''}">${picture(image, alt || '', { w: 1160, h: 430, sizes: '(max-width:1200px) 100vw, 1160px', eager: true })}</div>` : ''}</section>`;

export const card = (item, fallback) => {
  const s = item.sectionObj; const d = item.glance || {};
  return `<a class="feature-card reveal" href="${item.url}" data-card data-text="${esc((item.title + ' ' + (item.description || '') + ' ' + (item.programmes || '') + ' ' + (item.location || '')).toLowerCase())}" data-type="${esc(item.institution_type || '')}" data-location="${esc(item.location || '')}" data-affiliation="${esc(item.affiliation || '')}">
<div class="feature-media">${picture(item.featured_image || fallback || s.image, item.image_alt || item.title)}</div><div class="feature-body"><div class="feature-eyebrow">${esc(item.page_type || s.name)}${item.thin ? ' · <span class="badge">Short overview</span>' : ''}</div><h3>${esc(item.title)}</h3><p>${esc(item.description || '')}</p><span class="feature-link">Open guide ↗</span></div></a>`;
};
const articleCard = (x, tag = 'h3') => `<a class="article reveal" href="${x.url}" data-card data-cat="${esc(x.category || 'Article')}" data-text="${esc((x.title + ' ' + (x.description || '') + ' ' + (x.category || '')).toLowerCase())}">
<div class="article-media">${picture(x.featured_image || BLOG_FALLBACK, x.image_alt || x.title)}</div><div class="article-body"><span class="cat">${esc(x.category || 'Article')} · ${PRO_CATEGORIES.includes(x.category) ? 'Professional insight' : 'Education knowledge'}</span><${tag}>${esc(x.title)}</${tag}><p>${esc(x.description || '')}</p><span class="go">Read article ↗</span></div></a>`;

const authorBox = () => `<aside class="author-box" aria-label="About the author"><img src="/dikshan-mark-72.png" alt="Dikshan Gautam" width="56" height="56" loading="lazy"><div><strong>Written by <a href="/about/">Dikshan Gautam</a></strong><p>SEO specialist and education researcher in Nepal. Found an error? <a href="/contact/?topic=correction">Send a correction</a> and it will be reviewed under the <a href="/corrections-policy/">corrections policy</a>.</p></div></aside>`;

const tocHtml = (h, cls) => h.length >= 4 ? `<nav class="toc ${cls}" aria-label="On this page"><div class="aside-label">On this page</div><ol>${h.map(x => `<li><a href="#${x.id}">${esc(x.text)}</a></li>`).join('')}</ol></nav>` : '';
const tocMobile = h => h.length >= 4 ? `<details class="toc-mobile"><summary>On this page (${h.length})</summary><ol>${h.map(x => `<li><a href="#${x.id}">${esc(x.text)}</a></li>`).join('')}</ol></details>` : '';

const cta = (kicker, h, p, href, label) => `<section class="section section-alt"><div class="container"><div class="cta-panel reveal"><div><div class="kicker">${kicker}</div><h2>${h}</h2></div><div><p>${p}</p><a class="btn btn-orange" href="${href}">${label}</a></div></div></div></section>`;

function sourcesBlock(item) {
  const urls = []; const add = v => { v = String(v || '').trim(); if (v && !urls.some(u => u.toLowerCase() === v.toLowerCase())) urls.push(v); };
  add(item.official_url); srcList(item.sources?.official_source).forEach(add); srcList(item.sources?.additional_sources).forEach(add);
  const link = v => /^https?:\/\//i.test(v) ? `<a href="${esc(v)}" target="_blank" rel="noopener noreferrer">${esc(v.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))}</a>` : esc(v);
  const verified = item.sources?.last_verified;
  return `<section class="sources" aria-labelledby="sources-h"><h2 id="sources-h">Sources &amp; verification</h2>
<p class="verify ${verified ? 'is-verified' : 'is-unverified'}">${verified ? `<strong>Last verified:</strong> ${esc(fmtDate(verified))}, as recorded by the author.` : '<strong>Not yet verified against official sources.</strong> Treat details as a starting point and confirm them with the institution or authority.'}</p>
${urls.length ? `<ul>${urls.map(u => `<li>${link(u)}</li>`).join('')}</ul>` : '<p>No official source links have been added to this page yet.</p>'}
<p class="small">Fees, eligibility, intakes and rules change. Confirm current details with the official source before you apply or pay. Spotted something wrong? <a href="/contact/?topic=correction&amp;page=${encodeURIComponent(item.url)}">Report a correction</a>. See our <a href="/research-methodology/">research methodology</a>.</p></section>`;
}

function typePanel(item) {
  const t = item.page_type || '';
  if (t === 'College / University') {
    const rows = [['Location', item.location], ['Institution type', item.institution_type], ['University affiliation', item.affiliation], ['Programmes', item.programmes], ['Address', item.address], ['Phone', item.phone], ['Email', item.email]];
    const off = item.official_url ? `<a href="${esc(item.official_url)}" target="_blank" rel="noopener noreferrer">${esc(item.official_url.replace(/^https?:\/\/(www\.)?/, ''))}</a>` : '';
    return `<section class="profile-card" aria-label="Institution profile"><h2>Institution profile</h2><dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v ? esc(v) : '<span class="muted">Not yet verified</span>'}</dd></div>`).join('')}<div><dt>Official website</dt><dd>${off || '<span class="muted">Not added</span>'}</dd></div></dl><p class="small">Details are shown only where they have been checked. Confirm admissions, fees and programmes with the institution.</p></section>`;
  }
  const notes = {
    'Study Destination': 'General educational guidance only. This is not immigration, legal or financial advice. Visa rules, fees and deadlines change, so confirm them with the destination government and the university before you apply.',
    'Consultancy': 'This profile summarises what the consultancy says about itself and links to its official channels. It is independent research, not a recommendation or endorsement.',
    'Best Colleges Guide': 'This guide compares institutions using the criteria explained on the page. It is independent research, not an advertisement, and no college or university has paid to be included. Fees, intakes and admission rules change, so confirm them with each college.',
    'Career Guide': 'Career outcomes depend on many factors. This guide does not promise jobs, salaries or admission.',
    'Academic Course': 'Eligibility, fees and syllabus differ between universities and colleges and change between intakes. Confirm current details with the institution.',
    'Skill Course': 'Learning paths are suggestions, not guarantees of employment. Check any training provider independently before you pay.'
  };
  const extra = item.disclosure ? `<p><strong>Disclosure:</strong> ${esc(item.disclosure)}</p>` : '';
  return (notes[t] || extra) ? `<div class="notice" role="note">${notes[t] ? `<p>${esc(notes[t])}</p>` : ''}${extra}</div>` : '';
}

/* ---------- Education detail ---------- */
export function educationDetail(item, ctx) {
  const { education, blog, find, findBlog } = ctx; const section = item.sectionObj; const url = absoluteUrl(item.url);
  const title = item.seo?.title || `${item.title} | Dikshan Gautam`; const description = item.seo?.description || item.description || '';
  const hero = item.featured_image || section.image;
  const body = (item.body || '').replace(/^\s*#\s+[^\n]*\n/, '');
  const { html, headings } = markdownToHtml(body);
  const faqBody = extractFaq(body); const faqF = faqBody.length < 2 ? faqField(item.faq_items) : []; const faq = faqBody.length >= 2 ? faqBody : faqF;
  const answer = item.ai_content?.direct_answer || item.answer_summary || '';
  const facts = lines(item.ai_content?.key_facts);
  const parent = find(item.parent_slug);
  const sectionRef = String(item.parent_slug || '').includes(`/education/${section.slug}`) || !item.parent_slug;
  const relatedExplicit = list(item.related_education).map(find).filter(Boolean);
  const siblings = education.filter(x => x.section === item.section);
  const pillar = item.page_type === 'Best Colleges Guide';
  const related = relatedExplicit.length ? relatedExplicit : siblings.filter(x => x.slug !== item.slug).slice(0, 3);
  const featuredIn = item.page_type === 'College / University' ? education.filter(x => x.page_type === 'Best Colleges Guide' && list(x.related_education).some(r => find(r) === item)) : [];
  const hasBestGuides = education.some(x => x.page_type === 'Best Colleges Guide');
  const relBlog = (list(item.related_blog).map(findBlog).filter(Boolean).length ? list(item.related_blog).map(findBlog).filter(Boolean) : blog.filter(b => b.category === 'Education')).slice(0, 3);
  const idx = siblings.findIndex(x => x.slug === item.slug); const prev = siblings[idx - 1], next = siblings[idx + 1];
  const mod = lastMod(item);
  const crumbItems = [{ name: 'Home', url: '/' }, { name: 'Education', url: '/education/' }, { name: section.name, url: `/education/${section.slug}/` }, { name: item.title, url: item.url }];
  const schema = {
    '@context': 'https://schema.org', '@type': 'Article', headline: item.title, description, articleSection: item.section, author: AUTHOR, publisher: AUTHOR, isPartOf: WEBSITE_REF,
    inLanguage: 'en', isAccessibleForFree: true, mainEntityOfPage: { '@type': 'WebPage', '@id': url }, image: absoluteUrl(ogImage(hero)), wordCount: wordCount(plainText(html)),
    ...(item.search_strategy?.primary_keyword ? { keywords: [item.search_strategy.primary_keyword, ...list(item.search_strategy.secondary_keywords)].join(', ') } : {}),
    ...(item.date ? { datePublished: item.date } : {}), ...(mod ? { dateModified: mod } : {})
  };
  if (item.page_type === 'College / University') schema.about = { '@type': 'CollegeOrUniversity', name: item.title, ...(item.official_url ? { url: item.official_url } : {}), ...(item.location ? { address: { '@type': 'PostalAddress', addressLocality: item.location, addressCountry: 'NP' } } : {}) };
  else if (item.page_type === 'Academic Course') schema.about = { '@type': 'Thing', name: item.title.replace(/\s*(course )?in Nepal.*$/i, '') };
  const schemas = [breadcrumbSchema(crumbItems), schema];
  if (pillar && relatedExplicit.length) schemas.push({ '@context': 'https://schema.org', '@type': 'ItemList', name: item.title, itemListOrder: 'https://schema.org/ItemListOrderAscending', numberOfItems: relatedExplicit.length, itemListElement: relatedExplicit.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.title, url: absoluteUrl(x.url) })) });
  if (faq.length >= 1) schemas.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });
  const meta = `<div class="article-meta">${item.date ? `<span>Published ${esc(fmtDate(item.date))}</span>` : ''}${mod ? `<span>${item.sources?.last_verified ? 'Verified' : 'Updated'} ${esc(fmtDate(mod))}</span>` : ''}${item.thin ? '' : `<span>${readingMinutes(html)} min read</span>`}</div><p class="byline">By <a href="/about/">Dikshan Gautam</a> · independent research</p>`;
  const relatedHtml = related.length ? `<section class="section section-alt"><div class="container"><div class="section-head"><div><div class="kicker">${pillar ? 'Featured colleges' : 'Related education'}</div><h2>${pillar ? 'Colleges in this guide.' : 'Continue your research.'}</h2></div><p>${pillar ? 'Read the full profile of each college covered above.' : `More in ${esc(section.name.toLowerCase())}.`}</p></div><div class="grid-3">${related.map(x => card(x)).join('')}</div></div></section>` : '';
  const blogHtml = relBlog.length ? `<section class="section"><div class="container"><div class="section-head"><div><div class="kicker">From the blog</div><h2>Related reading.</h2></div></div><div class="grid-3">${relBlog.map(x => articleCard(x)).join('')}</div></div></section>` : '';
  const pn = (prev || next) ? `<nav class="prevnext" aria-label="More in ${esc(section.name)}">${prev ? `<a href="${prev.url}"><small>← Previous</small><span>${esc(prev.title)}</span></a>` : '<span></span>'}${next ? `<a class="next" href="${next.url}"><small>Next →</small><span>${esc(next.title)}</span></a>` : ''}</nav>` : '';
  const toolHint = { 'Academic Course': ['course-comparison', 'education-pathway'], 'College / University': ['college-finder'], 'Best Colleges Guide': ['college-finder'], 'Study Destination': ['study-abroad-planner', 'currency-converter', 'education-loan-emi-calculator'] }[item.page_type] || [];
  const tools = toolHint.length ? `<div class="aside-label">Useful tools</div>${toolHint.map(t => TOOLS.find(x => x.slug === t)).map(t => `<a href="/tools/${t.slug}/">${esc(t.name)} ↗</a>`).join('')}` : '';
  const aside = `<aside class="education-aside">${tocHtml(headings, 'toc-desktop')}<div class="aside-label">Research path</div><a href="/education/${section.slug}/">${esc(section.name)} ↗</a>${parent && !sectionRef ? `<div class="aside-label">Parent guide</div><a href="${parent.url}">${esc(parent.title)} ↗</a>` : ''}${featuredIn.length ? `<div class="aside-label">Featured in</div>${featuredIn.map(x => `<a href="${x.url}">${esc(x.title)} ↗</a>`).join('')}` : ''}${item.page_type === 'College / University' && hasBestGuides ? '<a href="/education/colleges-universities/#best-colleges">Best colleges guides ↗</a>' : ''}${tools}</aside>`;
  const bodyHtml = `${heroBlock({ crumbHtml: crumbs(crumbItems), kicker: esc(section.name) + (pillar ? ' · Best colleges guide' : ''), h1: inline(item.title), lede: item.subtitle || (SHOW_DESCRIPTION_UNDER_TITLE.education ? item.description : ''), meta, image: hero, alt: item.image_alt || item.title, fit: 'contain' })}
<section class="section"><div class="container education-article-layout"><article class="prose" id="article">
${tocMobile(headings)}${answer ? `<div class="answer-box"><div class="label">Quick answer</div><p>${esc(answer)}</p></div>` : ''}${facts.length ? `<div class="facts-box"><div class="label">Key facts</div><ul>${facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul></div>` : ''}${item.thin ? '<p class="notice" role="note">This guide is a short overview and is still being expanded with eligibility, fees, colleges and official sources.</p>' : ''}${typePanel(item)}
${html}
${faqBlock(faqF)}${sourcesBlock(item)}${authorBox()}${pn}</article>${aside}</div></section>
${relatedHtml}${blogHtml}${cta('Keep researching', 'Need another education topic?', 'Browse every section of the Education guide, or search for a course, college or destination.', '/education/', 'Explore Education ↗')}`;
  return `<!doctype html><html lang="en">${head({ title, description, url, image: hero, schemas, publishedTime: item.date, modifiedTime: mod, robots: item.thin ? 'noindex,follow' : '', preload: hero, type: 'article' })}<body>
<!-- CMS-GENERATED: education/${esc(item.slug)} -->
${pageShell({ active: 'education', body: bodyHtml })}</body></html>`;
}

/* ---------- Education section pages ---------- */
const filterBar = (placeholder, selects = '') => `<div class="filter-bar" data-filter-root><label class="sr-only" for="flt-q">Filter this list</label><input id="flt-q" type="search" data-filter-q placeholder="${esc(placeholder)}" autocomplete="off">${selects}<p class="filter-count" data-filter-count aria-live="polite"></p></div>`;
const optSelect = (id, label, values) => values.length ? `<label class="sr-only" for="${id}">${label}</label><select id="${id}" data-filter-sel="${id.replace('flt-', '')}"><option value="">${label}: all</option>${[...new Set(values)].sort().map(v => `<option>${esc(v)}</option>`).join('')}</select>` : '';

const SECTION_TOOLS = { 'academic-courses': ['course-comparison', 'education-pathway'], 'colleges-universities': ['college-finder'], 'study-abroad-guide': ['study-abroad-planner', 'currency-converter', 'education-loan-emi-calculator'], 'career-guidance': ['education-pathway'], 'skill-courses': [], consultancy: [] };

export function educationSectionPage(section, items) {
  const url = absoluteUrl(`/education/${section.slug}/`);
  const crumbItems = [{ name: 'Home', url: '/' }, { name: 'Education', url: '/education/' }, { name: section.name, url: `/education/${section.slug}/` }];
  const schemas = [breadcrumbSchema(crumbItems), { '@context': 'https://schema.org', '@type': 'CollectionPage', name: section.title, description: section.description, url, isPartOf: WEBSITE_REF, mainEntity: { '@type': 'ItemList', itemListElement: items.filter(x => !x.thin).map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.title, url: absoluteUrl(x.url) })) } }];
  const isPlusTwo = i => section.slug === 'academic-courses' && (i.key.startsWith('plus-two-') || /^\+2\b/i.test(i.title || ''));
  const group = (kicker, title, desc, arr, id = '') => arr.length ? `<section class="course-group"${id ? ` id="${id}"` : ''}><div class="section-head"><div><div class="kicker">${esc(kicker)}</div><h2>${esc(title)}</h2></div><p>${esc(desc)}</p></div><div class="grid-3 cms-generated-grid">${arr.map(i => card(i)).join('')}</div></section>` : '';
  const isColleges = section.slug === 'colleges-universities';
  const bestGuides = isColleges ? items.filter(i => i.page_type === 'Best Colleges Guide') : [];
  const mainItems = isColleges ? items.filter(i => i.page_type !== 'Best Colleges Guide') : items;
  const mainHead = isColleges ? ['Institutions', 'College and university profiles', 'Independent profiles of colleges and universities in Nepal, with location, affiliation and programmes where verified.'] : ['In this section', 'Guides to read next.', 'Each guide links to related courses, institutions and supporting reading.'];
  let content;
  if (section.slug === 'academic-courses') content = group('+2 · School level', '+2 Courses', 'Explore +2 streams, subject choices and the study paths they can lead toward.', items.filter(isPlusTwo)) + group('Bachelor · Undergraduate', "Bachelor's Courses", 'Explore undergraduate degrees, what they involve and the questions to research before choosing a course.', items.filter(i => !isPlusTwo(i)));
  else content = `<div class="grid-3 cms-generated-grid">${mainItems.map(i => card(i)).join('') || '<div class="empty-state"><h3>Guides are on the way.</h3><p>This section is being written. Check back soon.</p></div>'}</div>`;
  const selects = section.slug === 'colleges-universities' ? optSelect('flt-location', 'Location', mainItems.map(i => i.location).filter(Boolean)) + optSelect('flt-type', 'Type', mainItems.map(i => i.institution_type).filter(Boolean)) + optSelect('flt-affiliation', 'Affiliation', mainItems.map(i => i.affiliation).filter(Boolean)) : '';
  const tools = (SECTION_TOOLS[section.slug] || []).map(s => TOOLS.find(t => t.slug === s));
  const toolsHtml = tools.length ? `<section class="section"><div class="container"><div class="section-head"><div><div class="kicker">Tools for this section</div><h2>Put the research to work.</h2></div></div><div class="grid-3">${tools.map(t => `<a class="tool-card" href="/tools/${t.slug}/"><span class="feature-eyebrow">${esc(t.kicker)}</span><h3>${esc(t.name)}</h3><p>${esc(t.short)}</p><span class="feature-link">Open tool ↗</span></a>`).join('')}</div></div></section>` : '';
  const body = `${heroBlock({ crumbHtml: crumbs(crumbItems), kicker: `${esc(section.kicker)} · Education`, h1: esc(section.title), lede: section.description, actions: `<a class="btn btn-primary" href="#education-list">Browse guides ↓</a>${bestGuides.length ? '<a class="btn btn-light" href="#best-colleges">Best colleges guides ↓</a>' : ''}<a class="btn btn-light" href="/search/">Search the site</a>`, image: section.image, alt: section.name })}
<section class="section" id="education-list"><div class="container"><div class="section-head"><div><div class="kicker">${mainHead[0]}</div><h2>${mainHead[1]}</h2></div><p>${mainHead[2]} ${mainItems.length} page${mainItems.length === 1 ? '' : 's'} so far.</p></div>
${items.length > 5 || section.slug === 'colleges-universities' ? filterBar(`Filter ${section.name.toLowerCase()}…`, selects) : ''}<div data-filter-list>${content}</div><div class="empty-state" data-filter-empty hidden><h3>No matches.</h3><p>Try a different word, or <a href="/search/">search the whole site</a>.</p></div></div></section>
${bestGuides.length ? `<section class="section section-alt" id="best-colleges"><div class="container"><div class="section-head"><div><div class="kicker">Rankings and comparisons</div><h2>Best colleges in Nepal: guides, rankings and comparisons</h2></div><p>In-depth guides that compare colleges by programme, university affiliation, location, fees and admission, with the method explained on each page.</p></div><div class="grid-3">${bestGuides.map(i => card(i)).join('')}</div></div></section>` : ''}${toolsHtml}${cta('Need another topic?', 'Explore the wider Education guide.', 'Move between institutions, courses, careers, skills, destinations and consultancy research.', '/education/', 'View Education ↗')}`;
  return `<!doctype html><html lang="en">${head({ title: `${section.title} | Dikshan Gautam`, description: section.description, url, image: section.image, schemas, preload: section.image })}<body>
<!-- SITE-GENERATED: education-section/${section.slug} -->
${pageShell({ active: 'education', body, scripts: ['explore.js'] })}</body></html>`;
}

const journeyHtml = ctx => `<div class="stages">${STAGES.map(s => `<div class="stage reveal"><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p><ul>${s.keys.map(k => ctx.find(k)).filter(Boolean).map(x => `<li><a href="${x.url}">${esc(x.title.replace(/:.*$/, '').replace(/\s+(course )?in Nepal.*$/i, '').replace(/ guide$/i, ''))}</a></li>`).join('')}</ul></div>`).join('')}</div>`;
export const journeyForHome = journeyHtml;

export function educationHomePage(ctx) {
  const { education, blog } = ctx; const url = absoluteUrl('/education/'); const first = SECTION_CONFIG[1].image;
  const crumbItems = [{ name: 'Home', url: '/' }, { name: 'Education', url: '/education/' }];
  const schemas = [breadcrumbSchema(crumbItems), { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Education in Nepal', description: 'Practical guides to education in Nepal for Nepali students.', url, isPartOf: WEBSITE_REF, mainEntity: { '@type': 'ItemList', itemListElement: SECTION_CONFIG.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.name, url: absoluteUrl(`/education/${x.slug}/`) })) } }];
  const cards = SECTION_CONFIG.map(s => { const n = education.filter(x => x.section === s.name).length; return `<a class="feature-card reveal" href="/education/${s.slug}/"><div class="feature-media">${picture(s.image, s.name)}</div><div class="feature-body"><div class="feature-eyebrow">${esc(s.kicker)}</div><h3>${esc(s.name)}</h3><p>${esc(s.description)}</p><span class="feature-link">${n} guide${n === 1 ? '' : 's'} ↗</span></div></a>`; }).join('');
  const latest = education.filter(x => !x.thin).slice(0, 6);
  const body = `${heroBlock({ crumbHtml: crumbs(crumbItems), kicker: 'Education guide · Nepal', h1: 'Choose your college, course and career with confidence.', lede: 'Practical guides to colleges, courses, careers, skills, study abroad and consultancies in Nepal, with the details that matter kept in one place.', actions: '<a class="btn btn-primary" href="#sections">Explore sections ↓</a><a class="btn btn-light" href="/search/">Search guides</a>', image: first, alt: 'Students studying together' })}
<section class="section"><div class="container"><div class="section-head"><div><div class="kicker">Where are you now?</div><h2>Start from your stage.</h2></div></div>${journeyHtml(ctx)}</div></section>
<section class="section section-alt" id="sections"><div class="container"><div class="section-head"><div><div class="kicker">The guide</div><h2>Six sections that connect.</h2></div><p>Start in any section. Guides link onward to related courses, institutions and reading.</p></div><div class="education-grid-v3">${cards}</div></div></section>
${latest.length ? `<section class="section"><div class="container"><div class="section-head"><div><div class="kicker">In depth</div><h2>Our most complete guides.</h2></div><p>Long-form guides with eligibility, admission, career paths and FAQs.</p></div><div class="grid-3">${latest.map(x => card(x)).join('')}</div></div></section>` : ''}
<section class="section section-alt"><div class="container"><div class="section-head"><div><div class="kicker">Tools</div><h2>Calculators and planners.</h2></div><p>Free, private, and they run in your browser.</p></div><div class="grid-4">${TOOLS.slice(0, 4).map(t => `<a class="tool-card" href="/tools/${t.slug}/"><span class="feature-eyebrow">${esc(t.kicker)}</span><h3>${esc(t.name)}</h3><p>${esc(t.short)}</p></a>`).join('')}</div></div></section>
${blog.length ? `<section class="section"><div class="container"><div class="section-head"><div><div class="kicker">From the blog</div><h2>Related reading.</h2></div><p><a class="link-arrow" href="/blog/">All articles ↗</a></p></div><div class="grid-3">${blog.filter(b => b.category === 'Education').concat(blog.filter(b => b.category !== 'Education')).slice(0, 3).map(x => articleCard(x)).join('')}</div></div></section>` : ''}`;
  return `<!doctype html><html lang="en">${head({ title: 'Education in Nepal: Colleges, Courses & Careers | Dikshan Gautam', description: 'Free, sourced guides to colleges, courses, careers, skills, study abroad and consultancies in Nepal, written for Nepali students and their families.', url, image: first, schemas, preload: first })}<body>
<!-- SITE-GENERATED: education-home -->
${pageShell({ active: 'education', body })}</body></html>`;
}

/* ---------- Blog ---------- */
export function blogArchivePage(ctx) {
  const { blog } = ctx; const url = absoluteUrl('/blog/'); const cats = [...new Set(blog.map(b => b.category || 'Article'))];
  const crumbItems = [{ name: 'Home', url: '/' }, { name: 'Blog', url: '/blog/' }];
  const schemas = [breadcrumbSchema(crumbItems), { '@context': 'https://schema.org', '@type': 'Blog', name: 'Dikshan Gautam: Blog', url, publisher: AUTHOR, inLanguage: 'en', blogPost: blog.filter(b => !b.thin).slice(0, 20).map(b => ({ '@type': 'BlogPosting', headline: b.title, url: absoluteUrl(b.url), ...(b.date ? { datePublished: b.date } : {}) })) }];
  const featured = blog[0]; const rest = blog.slice(1);
  const body = `${heroBlock({ crumbHtml: crumbs(crumbItems), kicker: 'Journal · SEO · Web · Content', h1: 'Useful notes for search, websites and digital work.', lede: 'Practical articles designed to answer the next question, explain the system behind the page and give you something useful to apply.', image: BLOG_FALLBACK, alt: 'Notebook and laptop on a desk' })}
<section class="section"><div class="container">
${featured ? `<div class="section-head"><div><div class="kicker">Featured</div><h2>Latest article.</h2></div></div><a class="featured-article reveal" href="${featured.url}"><div class="article-media">${picture(featured.featured_image || BLOG_FALLBACK, featured.title, { w: 760, h: 440, sizes: '(max-width:900px) 100vw, 560px' })}</div><div class="article-body"><span class="cat">${esc(featured.category || 'Article')} · ${PRO_CATEGORIES.includes(featured.category) ? 'Professional insight' : 'Education knowledge'}</span><h2>${esc(featured.title)}</h2><p>${esc(featured.description || '')}</p><p class="small">${featured.date ? esc(fmtDate(featured.date)) + ' · ' : ''}${readingMinutes(featured.body)} min read</p><span class="go">Read article ↗</span></div></a>` : ''}
<div class="section-head" style="margin-top:3rem"><div><div class="kicker">All writing</div><h2>Browse the archive.</h2></div><p>Education articles are kept separate from professional notes on SEO, websites and content.</p></div>
<div class="filter-bar" data-filter-root><label class="sr-only" for="blog-q">Search articles</label><input id="blog-q" type="search" data-filter-q placeholder="Search articles…" autocomplete="off"><div class="chips" role="group" aria-label="Filter by category"><button type="button" class="chip is-on" data-chip="">All</button>${cats.map(c => `<button type="button" class="chip" data-chip="${esc(c)}">${esc(c)}</button>`).join('')}</div><p class="filter-count" data-filter-count aria-live="polite"></p></div>
<div class="grid-2 blog-grid cms-generated-grid" data-filter-list>${(rest.length ? rest : blog).map(x => articleCard(x, 'h3')).join('') || '<div class="empty-state"><h3>Articles are on the way.</h3></div>'}</div><div class="empty-state" data-filter-empty hidden><h3>No articles match.</h3><p>Try another word or category.</p></div></div></section>`;
  return `<!doctype html><html lang="en">${head({ title: 'SEO, Website & Digital Marketing Insights | Dikshan Gautam', description: 'Practical SEO, website and digital marketing insights by Dikshan Gautam, written to help readers understand search, websites, content and education research.', url, schemas, image: BLOG_FALLBACK, preload: BLOG_FALLBACK })}<body>
<!-- SITE-GENERATED: blog-archive -->
${pageShell({ active: 'blog', body, scripts: ['explore.js'] })}</body></html>`;
}

export function blogDetail(item, ctx) {
  const { blog, find } = ctx; const url = absoluteUrl(item.url); const hero = item.featured_image || BLOG_FALLBACK;
  const title = item.seo?.title || `${item.title} | Dikshan Gautam`; const description = item.seo?.description || item.description || '';
  const body = (item.body || '').replace(/^\s*#\s+[^\n]*\n/, ''); const { html, headings } = markdownToHtml(body); const mod = lastMod(item);
  const crumbItems = [{ name: 'Home', url: '/' }, { name: 'Blog', url: '/blog/' }, { name: item.title, url: item.url }];
  const faqBody = extractFaq(body); const faqF = faqBody.length < 2 ? faqField(item.faq_items) : []; const faq = faqBody.length >= 2 ? faqBody : faqF; const answer = item.ai_content?.direct_answer || '';
  const schemas = [breadcrumbSchema(crumbItems), { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: item.title, description, articleSection: item.category || '', author: AUTHOR, publisher: AUTHOR, isPartOf: WEBSITE_REF, inLanguage: 'en', isAccessibleForFree: true, mainEntityOfPage: { '@type': 'WebPage', '@id': url }, image: absoluteUrl(ogImage(hero)), wordCount: wordCount(plainText(html)), ...(item.search_strategy?.primary_keyword ? { keywords: [item.search_strategy.primary_keyword, ...list(item.search_strategy.secondary_keywords)].join(', ') } : {}), ...(item.date ? { datePublished: item.date } : {}), ...(mod ? { dateModified: mod } : {}) }];
  if (faq.length >= 1) schemas.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });
  const related = [...blog.filter(b => b.slug !== item.slug && b.category === item.category), ...blog.filter(b => b.slug !== item.slug && b.category !== item.category)].slice(0, 3);
  const idx = blog.findIndex(b => b.slug === item.slug); const prev = blog[idx + 1], next = blog[idx - 1];
  const rel = list(item.related_education).map(find).filter(Boolean);
  const meta = `<div class="article-meta">${item.category ? `<span>${esc(item.category)}</span>` : ''}${item.date ? `<span>Published ${esc(fmtDate(item.date))}</span>` : ''}${item.sources?.last_verified ? `<span>Updated ${esc(fmtDate(item.sources.last_verified))}</span>` : ''}<span>${readingMinutes(html)} min read</span></div><p class="byline">By <a href="/about/">Dikshan Gautam</a></p>`;
  const srcs = srcList(item.sources?.official_source + '\n' + (item.sources?.additional_sources || ''));
  const bodyHtml = `${heroBlock({ crumbHtml: crumbs(crumbItems), kicker: `Journal · ${esc(item.category || 'Article')}`, h1: inline(item.title), lede: item.subtitle || (SHOW_DESCRIPTION_UNDER_TITLE.blog ? item.description : ''), meta, image: hero, alt: item.image_alt || item.title, fit: 'contain' })}
<section class="section"><div class="container education-article-layout"><article class="prose" id="article">${tocMobile(headings)}${answer ? `<div class="answer-box"><div class="label">Quick answer</div><p>${esc(answer)}</p></div>` : ''}${html}
${faqBlock(faqF)}${srcs.length ? `<section class="sources"><h2>Sources</h2><ul>${srcs.map(u => `<li>${/^https?:\/\//.test(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(u)}</a>` : esc(u)}</li>`).join('')}</ul></section>` : ''}${authorBox()}
<nav class="prevnext" aria-label="More articles">${prev ? `<a href="${prev.url}"><small>← Older</small><span>${esc(prev.title)}</span></a>` : '<span></span>'}${next ? `<a class="next" href="${next.url}"><small>Newer →</small><span>${esc(next.title)}</span></a>` : ''}</nav></article>
<aside class="education-aside">${tocHtml(headings, 'toc-desktop')}<div class="aside-label">Journal</div><a href="/blog/">All articles ↗</a>${rel.map(r => `<div class="aside-label">Related guide</div><a href="${r.url}">${esc(r.title)} ↗</a>`).join('')}${item.slug === 'land-converter-nepal' ? '<div class="aside-label">Tool</div><a href="/tools/land-measurement-converter/">Land converter tool ↗</a>' : ''}</aside></div></section>
${related.length ? `<section class="section section-alt"><div class="container"><div class="section-head"><div><div class="kicker">Keep reading</div><h2>Related articles.</h2></div></div><div class="grid-3">${related.map(x => articleCard(x)).join('')}</div></div></section>` : ''}`;
  return `<!doctype html><html lang="en">${head({ title, description, url, type: 'article', image: hero, schemas, publishedTime: item.date, modifiedTime: mod, robots: item.thin ? 'noindex,follow' : '', preload: hero })}<body>
<!-- CMS-GENERATED: blog/${esc(item.slug)} -->
${pageShell({ active: 'blog', body: bodyHtml })}</body></html>`;
}

/* ---------- Policy / static CMS pages ---------- */
export function policyPage(item, ctx) {
  const url = absoluteUrl(item.url); const { html, headings } = markdownToHtml(item.body || ''); const mod = item.updated || item.date || '';
  const crumbItems = [{ name: 'Home', url: '/' }, { name: item.title, url: item.url }];
  const schemas = [breadcrumbSchema(crumbItems), { '@context': 'https://schema.org', '@type': 'WebPage', name: item.title, description: item.description || '', url, isPartOf: WEBSITE_REF, inLanguage: 'en', ...(mod ? { dateModified: mod } : {}) }];
  const others = ctx.pages.filter(p => p.slug !== item.slug);
  const body = `${heroBlock({ crumbHtml: crumbs(crumbItems), kicker: 'Policies & transparency', h1: esc(item.title), lede: item.description, meta: mod ? `<div class="article-meta"><span>Last updated ${esc(fmtDate(mod))}</span></div>` : '' })}
<section class="section"><div class="container education-article-layout"><article class="prose" id="article">${tocMobile(headings)}${html}${authorBox()}</article><aside class="education-aside">${tocHtml(headings, 'toc-desktop')}<div class="aside-label">Related policies</div>${others.map(p => `<a href="${p.url}">${esc(p.title)} ↗</a>`).join('')}<a href="/contact/">Contact &amp; corrections ↗</a></aside></div></section>`;
  return `<!doctype html><html lang="en">${head({ title: item.seo?.title || `${item.title} | Dikshan Gautam`, description: item.description || '', url, schemas })}<body>
<!-- CMS-GENERATED: pages/${esc(item.slug)} -->
${pageShell({ active: '', body })}</body></html>`;
}

/* ---------- Search page ---------- */
export function searchPage(ctx) {
  const url = absoluteUrl('/search/');
  const body = `${heroBlock({ crumbHtml: crumbs([{ name: 'Home', url: '/' }, { name: 'Search', url: '/search/' }]), kicker: 'Search', h1: 'Search courses, colleges, guides and articles.', lede: 'Search runs in your browser across every page published on this site.' })}
<section class="section"><div class="container narrow"><form class="search-form" role="search" action="/search/" method="get"><label class="sr-only" for="q">Search</label><input id="q" name="q" type="search" placeholder="Try: BCA, +2 Science, Australia, loan…" autocomplete="off" autofocus><button class="btn btn-primary" type="submit">Search</button></form>
<p class="small" id="search-status" aria-live="polite"></p><div id="search-results" class="results"></div>
<noscript><p>Search needs JavaScript. Browse instead: ${SECTION_CONFIG.map(s => `<a href="/education/${s.slug}/">${esc(s.name)}</a>`).join(' · ')}.</p></noscript>
<div id="search-suggest" class="suggest"><h2>Popular starting points</h2><ul class="plain">${['bca', 'bba', 'plus-two-science', 'study-australia', 'career-after-plus-two'].map(k => ctx.find(k)).filter(Boolean).map(x => `<li><a href="${x.url}">${esc(x.title)}</a><small>${esc(x.sectionObj.name)}</small></li>`).join('')}</ul></div></div></section>`;
  return `<!doctype html><html lang="en">${head({ title: 'Search | Dikshan Gautam', description: 'Search education guides, courses, colleges, careers and articles on Dikshan Gautam.', url, robots: 'noindex,follow' })}<body>
<!-- SITE-GENERATED: search -->
${pageShell({ active: '', body, scripts: ['explore.js'] })}</body></html>`;
}

export function seoCheckerPage() {
  const url = absoluteUrl('/seo-checker/');
  const body = `<section class="section"><div class="container"><div class="kicker">Writing tool</div><h1>SEO checker</h1>
<p class="lead" style="max-width:60ch;margin-top:1rem">Score a guide like an SEO plugin would: keyword use, title and description, headings, readability, links, trust and answer-readiness. Keep it open beside Pages CMS and re-check as you write.</p>
<div class="chk-grid"><div class="chk-in">
<div class="field"><label for="slug">Load a saved page</label><div class="chk-row"><select id="kind" aria-label="Collection"><option value="education">Education</option><option value="blog">Blog</option></select><input id="slug" placeholder="slug, e.g. bca" autocomplete="off"><button class="btn btn-ghost" id="load" type="button">Load</button></div>
<p class="chk-note" id="status">Loads the last saved version from GitHub. After saving in Pages CMS it can take a few minutes to update.</p></div>
<div class="field"><label for="md">Or paste the whole file (including the --- front matter)</label><textarea id="md" rows="16" spellcheck="false"></textarea></div>
<div class="field"><label for="kw">Primary keyword (optional: overrides the file)</label><input id="kw" placeholder="e.g. BCA course in Nepal" autocomplete="off"></div>
<button class="btn btn-primary" id="run" type="button">Analyze</button></div>
<div id="out" aria-live="polite"><p class="chk-note">Load a page or paste a draft, then press Analyze.</p></div></div></div></section>
<link rel="stylesheet" href="/assets/seo-checker.css"><script type="module" src="/js/seo-checker.js"></script>`;
  return `<!doctype html><html lang="en">${head({ title: 'SEO checker | Dikshan Gautam', description: 'A private writing tool that scores a guide for keyword use, headings, readability, links and trust.', url, robots: 'noindex,nofollow' })}<body>
<!-- SITE-GENERATED: seo-checker -->
${pageShell({ active: '', body })}</body></html>`;
}

export function notFoundPage() {
  const body = `<section class="section"><div class="container narrow"><div class="kicker">Error 404</div><h1>That page is not here.</h1><p class="lead">The link may be old, or the page may have moved. Try a search, or start from one of the sections below.</p><form class="search-form" role="search" action="/search/" method="get"><label class="sr-only" for="q">Search</label><input id="q" name="q" type="search" placeholder="Search guides, courses, colleges…"><button class="btn btn-primary" type="submit">Search</button></form><ul class="plain" style="margin-top:2rem">${SECTION_CONFIG.map(s => `<li><a href="/education/${s.slug}/">${esc(s.name)}</a><small>${esc(s.kicker)}</small></li>`).join('')}<li><a href="/blog/">Blog</a><small>Articles</small></li><li><a href="/tools/">Tools</a><small>Calculators</small></li><li><a href="/">Home</a><small>Start page</small></li><li><a href="/contact/">Contact</a><small>Report a broken link</small></li></ul></div></section>`;
  return `<!doctype html><html lang="en">${head({ title: 'Page not found | Dikshan Gautam', description: 'The page you requested could not be found.', url: SITE_URL + '/404.html', robots: 'noindex,follow' })}<body>
<!-- SITE-GENERATED: 404 -->
${pageShell({ active: '', body })}</body></html>`;
}

export function redirectPage(from, target, kind = 'alias') {
  const dest = absoluteUrl(target);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="${kind === 'legacy' ? 'noindex,follow' : 'follow'}"><meta http-equiv="refresh" content="0;url=${esc(target)}"><link rel="canonical" href="${esc(dest)}"><title>Page moved | Dikshan Gautam</title></head><body><!-- SITE-GENERATED: ${kind}-redirect${from} --><p>This page has moved. <a href="${esc(target)}">Continue to the new page</a>.</p><script>location.replace(${JSON.stringify(target)});</script></body></html>`;
}

export { articleCard, EMAIL };
