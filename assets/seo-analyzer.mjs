/* SEO analyzer for Dikshan Gautam's education guide.
   Pure JavaScript, no dependencies: runs in Node (CI + CLI) and in the browser (/seo-checker/).
   Checks follow Google Search Essentials and the SEO Starter Guide: people-first content, the words
   searchers use in prominent places, crawlable descriptive links, unique and up-to-date content.
   Keyword density is reported only to catch missing or stuffed keywords; Google gives no ideal density. */

/* YAML front-matter parser (same logic as scripts/lib/util.mjs, kept dependency-free for the browser). */
const unq = s => {
  s = s.trim();
  if (s.length > 1 && s[0] === '"' && s.endsWith('"')) return s.slice(1, -1).replace(/\\"/g, '"').replace(/\\n/g, '\n').replace(/\\\\/g, '\\');
  if (s.length > 1 && s[0] === "'" && s.endsWith("'")) return s.slice(1, -1).replace(/''/g, "'");
  return s;
};
const indentOf = l => l.match(/^ */)[0].length;
const blank = l => !l.trim() || l.trim().startsWith('#');

function parseMap(lines, i, indent) {
  const obj = {};
  while (i < lines.length) {
    const line = lines[i];
    if (blank(line)) { i++; continue; }
    const ind = indentOf(line);
    if (ind < indent) break;
    const m = line.match(/^(\s*)([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!m || ind > indent) { i++; continue; }
    const key = m[2]; let val = m[3].trim(); i++;
    if (val === '' || val.startsWith('#')) {
      let j = i; while (j < lines.length && blank(lines[j])) j++;
      if (j < lines.length && indentOf(lines[j]) > ind) {
        if (lines[j].trim().startsWith('- ')) {
          const arr = []; i = j;
          while (i < lines.length && (blank(lines[i]) || (indentOf(lines[i]) >= indentOf(lines[j]) && lines[i].trim().startsWith('- ')))) {
            if (!blank(lines[i])) arr.push(unq(lines[i].trim().slice(2)));
            i++;
          }
          obj[key] = arr;
        } else { const [child, ni] = parseMap(lines, j, indentOf(lines[j])); obj[key] = child; i = ni; }
      } else obj[key] = '';
    } else if (/^[>|][+-]?\s*$/.test(val)) {
      const fold = val[0] === '>'; const buf = [];
      while (i < lines.length && (blank(lines[i]) || indentOf(lines[i]) > ind)) { buf.push(lines[i].trim() === '' ? '' : lines[i].slice(Math.min(indentOf(lines[i]), ind + 2))); i++; }
      while (buf.length && buf.at(-1) === '') buf.pop();
      obj[key] = fold ? buf.join('\n').replace(/([^\n])\n(?!\n)/g, '$1 ').replace(/\n\n/g, '\n') : buf.join('\n');
    } else if (val.startsWith('[') && val.endsWith(']')) {
      obj[key] = val.slice(1, -1).split(',').map(unq).filter(Boolean);
    } else if ((val[0] === '"' && !(val.length > 1 && val.endsWith('"') && !val.endsWith('\\"'))) || (val[0] === "'" && !(val.length > 1 && val.endsWith("'")))) {
      const q = val[0]; let buf = val;
      while (i < lines.length && !buf.trimEnd().endsWith(q)) { buf += ' ' + lines[i].trim(); i++; }
      obj[key] = unq(buf);
    } else {
      let buf = val;
      while (i < lines.length && !blank(lines[i]) && indentOf(lines[i]) > ind) { buf += ' ' + lines[i].trim(); i++; }
      obj[key] = unq(buf);
    }
  }
  return [obj, i];
}

export function parseFrontmatter(raw) {
  const text = raw.replace(/^\uFEFF/, '').replaceAll('\r\n', '\n');
  if (!text.startsWith('---\n')) return { data: {}, body: text };
  const end = text.indexOf('\n---\n', 4);
  if (end < 0) return { data: {}, body: text };
  const [data] = parseMap(text.slice(4, end).split('\n'), 0, 0);
  return { data, body: text.slice(end + 5).trim() };
}


const list = v => String(v || '').split(/[\n,;]+/).map(s => s.trim()).filter(Boolean);

export function entryToInput(d, body, kind = 'education') {
  const ss = d.search_strategy || {}, ai = d.ai_content || {}, src = d.sources || {};
  return {
    kind, title: d.title || '', slug: d.slug || '', section: d.section || '',
    pageType: (d.page_type === 'College / University' && /^\s*(best|top\s*\d*)\b/i.test(d.title || '')) ? 'Best Colleges Guide' : (d.page_type || d.category || ''),
    imageAlt: d.image_alt || '', faqItems: d.faq_items || '', subtitle: d.subtitle || '', description: d.description || '',
    metaTitle: d.seo?.title || '', metaDescription: d.seo?.description || '',
    keyword: String(ss.primary_keyword || '').trim().replace(/^primary\s+keyword\b[\s:.-]*/i, '').trim(),
    keywordLabelPasted: /^primary\s+keyword\b/i.test(String(ss.primary_keyword || '').trim()), secondary: list(ss.secondary_keywords),
    intent: ss.search_intent || '', directAnswer: ai.direct_answer || d.answer_summary || '',
    keyFacts: ai.key_facts || '', keyEntities: list(ai.key_entities), keyQuestions: ai.key_questions || '',
    officialUrl: d.official_url || '', officialSource: src.official_source || '', lastVerified: src.last_verified || '',
    date: d.date || '', featuredImage: d.featured_image || '', related: list(d.related_education), relatedBlog: list(d.related_blog),
    parent: d.parent_slug || '', published: String(d.published ?? 'true').toLowerCase() !== 'false', body: body || ''
  };
}

/* ---------- text helpers ---------- */
const STOP = new Set('a an the of in on for to and or with by at from is are be how what why best top nepal'.split(' '));
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const norm = s => String(s || '').toLowerCase().replace(/&amp;/g, '&');
const wordsOf = t => (String(t).match(/[\p{L}\p{N}'’]+/gu) || []);
const countPhrase = (text, phrase) => {
  if (!phrase) return 0;
  const re = new RegExp('(?<![\\p{L}\\p{N}])' + esc(norm(phrase)).replace(/\s+/g, '\\s+') + '(?![\\p{L}\\p{N}])', 'giu');
  return (norm(text).match(re) || []).length;
};
const hasPhrase = (t, p) => countPhrase(t, p) > 0;
function syllables(w) {
  w = w.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 0;
  if (w.length <= 3) return 1;
  w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const m = w.match(/[aeiouy]{1,2}/g);
  return Math.max(1, m ? m.length : 1);
}
const stripInline = s => s.replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/<[^>]+>/g, ' ').replace(/[*_`>]/g, '').replace(/\s+/g, ' ').trim();

export function parseBody(md) {
  // keep fenced HTML (tables) but drop fenced code
  let raw = String(md).replaceAll('\r\n', '\n').replace(/```(\w*)\n([\s\S]*?)```/g, (m, lang, inner) =>
    (lang === 'html' || /^\s*<(table|div|section|figure|details)\b/i.test(inner)) ? '\n' + inner + '\n' : '\n');
  const lines = raw.split('\n');
  const headings = [], paras = [];
  let listBlocks = 0, inList = false, tables = (raw.match(/<table\b/gi) || []).length;
  let inMdTable = false, buf = [];
  // Join wrapped lines, but treat a new line that starts a fresh sentence (capital or bold) after a line with no end punctuation as a sentence break.
  const flush = () => { if (buf.length) { paras.push(buf.reduce((a, l, i) => i === 0 ? l : a + (/[.!?:;,]$/.test(a.trim()) || !/^(\*\*|[A-Z0-9])/.test(l) ? ' ' : '. ') + l, '')); buf = []; } };
  for (const line of lines) {
    const h = line.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/);
    const hh = line.match(/<h([1-6])[^>]*>(.*?)<\/h\1>/i);
    if (h || hh) {
      flush(); inList = false;
      const lvl = h ? h[1].length : +hh[1];
      headings.push({ raw: lvl, level: lvl === 1 ? 2 : lvl, text: stripInline(h ? h[2] : hh[2]) });
      continue;
    }
    if (/^\s*\|.*\|\s*$/.test(line)) { flush(); if (!inMdTable && /^\s*\|?\s*:?-{2,}/.test(line)) { } inMdTable = true; continue; }
    if (inMdTable) { inMdTable = false; tables++; }
    if (/^\s*([-*+]|\d+[.)])\s+/.test(line)) { flush(); if (!inList) listBlocks++; inList = true; continue; }
    inList = false;
    if (!line.trim()) { flush(); continue; }
    if (/^\s*</.test(line) && !/^\s*<(a|strong|em|b|i|span)\b/i.test(line)) { flush(); continue; }
    buf.push(line.trim());
  }
  flush();
  if (inMdTable) tables++;
  const paragraphs = paras.map(stripInline).filter(p => wordsOf(p).length >= 3);
  const sentences = paragraphs.flatMap(p => p.split(/(?<=[.!?])\s+(?=[A-Z0-9"“(])/)).filter(s => wordsOf(s).length >= 2);
  const links = [];
  for (const m of raw.matchAll(/(?<!!)\[([^\]]+)\]\(([^)\s]+)[^)]*\)/g)) links.push({ text: m[1], url: m[2] });
  for (const m of raw.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>(.*?)<\/a>/gis)) links.push({ text: stripInline(m[2]), url: m[1] });
  const images = [];
  for (const m of raw.matchAll(/!\[([^\]]*)\]\(([^)\s]+)/g)) images.push({ alt: m[1], src: m[2] });
  for (const m of raw.matchAll(/<img\b[^>]*>/gi)) images.push({ alt: (m[0].match(/alt=["']([^"']*)["']/i) || [, ''])[1], src: (m[0].match(/src=["']([^"']*)["']/i) || [, ''])[1] });
  const plain = stripInline(raw.replace(/^#{1,6}\s+.*$/gm, ' '));
  const wordsAll = wordsOf(stripInline(raw));
  return { headings, paragraphs, sentences, links, images, listBlocks, tables, plain, words: wordsAll.length, raw };
}

const isInternal = u => /^\/(?!\/)/.test(u) || /dikshangautam\.com\.np/i.test(u) || /^#/.test(u);
const PILLAR = new Set(['Best Colleges Guide', 'Pillar / Section guide']);

export function analyzeEntry(inp, ctx = {}) {
  const now = ctx.now ? new Date(ctx.now) : new Date();
  const p = parseBody(inp.body);
  const pillar = PILLAR.has(inp.pageType), best = inp.pageType === 'Best Colleges Guide';
  const blog = inp.kind === 'blog';
  const T = pillar ? { min: 1500, low: 800, h2: 6, links: 6 } : { min: 600, low: 300, h2: 3, links: 3 };
  const checks = [];
  const add = (group, id, status, label, msg, w = 1) => checks.push({ group, id, status, label, msg, w });
  const title = inp.metaTitle || inp.title, desc = inp.metaDescription || inp.description;
  const kw = inp.keyword;
  const h2h3 = p.headings.filter(h => h.level === 2 || h.level === 3);

  /* ---- Keyword ---- */
  const G1 = 'Keyword';
  if (inp.keywordLabelPasted) add(G1, 'kw-label', 'fail', 'Keyword field holds a label', 'The Primary keyword value starts with the words "Primary keyword". Remove them in the CMS so only the keyword is stored. (Checked below as "' + kw + '".)', 1.5);
  if (!kw) {
    add(G1, 'kw-set', 'fail', 'Primary keyword is set', 'Add a primary keyword in Search Strategy. Use the words a student would actually type into Google.', 3);
  } else {
    add(G1, 'kw-set', 'pass', 'Primary keyword is set', `"${kw}"`, 1);
    const pos = norm(title).indexOf(norm(kw));
    add(G1, 'kw-title', pos < 0 ? 'fail' : pos > title.length * 0.6 ? 'warn' : 'pass', 'Keyword in the SEO title',
      pos < 0 ? 'Add the keyword to the SEO title.' : pos > title.length * 0.6 ? 'Present, but move it nearer the start of the title.' : 'Found near the start of the title.', 2);
    add(G1, 'kw-h1', hasPhrase(inp.title, kw) ? 'pass' : 'warn', 'Keyword in the page heading (H1)', hasPhrase(inp.title, kw) ? 'The visible page title uses the keyword.' : 'The page title (your H1) does not contain the keyword.', 1);
    add(G1, 'kw-meta', hasPhrase(desc, kw) ? 'pass' : 'fail', 'Keyword in the meta description', hasPhrase(desc, kw) ? 'Found.' : 'Add the keyword naturally to the meta description. Google bolds matches in results.', 2);
    const toks = norm(kw).split(/\W+/).filter(t => t && !STOP.has(t));
    const hit = toks.filter(t => norm(inp.slug).includes(t)).length;
    add(G1, 'kw-slug', !toks.length || hit / toks.length >= 0.6 ? 'pass' : 'warn', 'Keyword in the URL slug', !toks.length || hit / toks.length >= 0.6 ? 'The slug reflects the keyword.' : `Slug "${inp.slug}" misses most keyword terms. Do not change a live URL; use this for new pages.`, 1);
    const first = wordsOf(p.plain).slice(0, 100).join(' ');
    add(G1, 'kw-intro', hasPhrase(first, kw) || hasPhrase(inp.directAnswer, kw) ? 'pass' : 'warn', 'Keyword in the first 100 words', hasPhrase(first, kw) || hasPhrase(inp.directAnswer, kw) ? 'Found in the opening.' : 'Mention the keyword in the first paragraph so readers and Google see the topic at once.', 1);
    const inHead = h2h3.filter(h => hasPhrase(h.text, kw) || norm(kw).split(/\W+/).filter(t => t && !STOP.has(t)).every(t => norm(h.text).includes(t))).length;
    add(G1, 'kw-heading', inHead ? 'pass' : 'warn', 'Keyword in a subheading (H2/H3)', inHead ? `${inHead} subheading(s) use it.` : 'Use the keyword, or a close variation, in at least one H2 or H3.', 1);
    const occ = countPhrase(p.raw, kw), kwWords = wordsOf(kw).length, dens = p.words ? (occ * kwWords / p.words) * 100 : 0;
    add(G1, 'kw-density', occ < 2 && p.words >= 300 ? 'warn' : dens > 3 ? 'warn' : 'pass', 'Keyword usage',
      `${occ} use(s), about ${dens.toFixed(2)}% of the text. Google sets no ideal density; this only flags a missing or stuffed keyword.` + (dens > 3 ? ' That is high: reword some mentions.' : occ < 2 && p.words >= 300 ? ' Use it a couple more times, naturally.' : ''), 1);
    const imgWithKw = p.images.some(i => hasPhrase(i.alt, kw));
    if (p.images.length) add(G1, 'kw-alt', imgWithKw ? 'pass' : 'info', 'Keyword in an image alt text', imgWithKw ? 'Found.' : 'Optional: describe one image using the keyword if it fits naturally.', 0);
    const sib = ctx.siblingKeywords || {};
    const clash = Object.entries(sib).filter(([s, k]) => s !== inp.slug && norm(k) === norm(kw)).map(([s]) => s);
    add(G1, 'kw-unique', clash.length ? 'fail' : 'pass', 'Keyword is unique across the site', clash.length ? `Also the primary keyword of: ${clash.join(', ')}. Two pages competing for one keyword hurt each other.` : 'No other page targets it.', 2);
  }
  if (inp.secondary.length) {
    const found = inp.secondary.filter(k => hasPhrase(p.raw, k)), r = found.length / inp.secondary.length;
    const missing = inp.secondary.filter(k => !hasPhrase(p.raw, k));
    add(G1, 'kw-secondary', r >= 0.7 ? 'pass' : r >= 0.4 ? 'warn' : 'fail', 'Secondary keywords covered', `${found.length}/${inp.secondary.length} appear in the text.` + (missing.length ? ` Missing: ${missing.slice(0, 6).join(', ')}.` : ''), 1);
  } else if (kw) add(G1, 'kw-secondary', 'warn', 'Secondary keywords covered', 'Add secondary keywords (related searches) in Search Strategy.', 1);
  if (inp.intent) add(G1, 'intent', 'pass', 'Search intent defined', inp.intent, 0.5); else if (kw) add(G1, 'intent', 'warn', 'Search intent defined', 'Choose the intent (informational, commercial investigation...) so the page matches what people want.', 0.5);

  /* ---- Title & snippet ---- */
  const G2 = 'Title & snippet';
  const tl = title.length;
  add(G2, 'title-len', tl >= 30 && tl <= 60 ? 'pass' : tl >= 20 && tl <= 70 ? 'warn' : 'fail', 'SEO title length', `${tl} characters. Aim for 30 to 60 so it is not cut off. Google may also rewrite titles.`, 1);
  add(G2, 'title-set', inp.metaTitle ? 'pass' : 'warn', 'Custom SEO title set', inp.metaTitle ? 'Yes.' : 'Falls back to the page title. Write a specific SEO title.', 0.5);
  const dl = desc.length;
  add(G2, 'meta-len', dl >= 110 && dl <= 160 ? 'pass' : dl >= 70 && dl <= 180 ? 'warn' : 'fail', 'Meta description length', `${dl} characters. Aim for 110 to 160.`, 2);
  const firstP = (p.paragraphs[0] || '').trim();
  const dupDesc = firstP && (norm(firstP) === norm(inp.description) || norm(firstP) === norm(desc));
  add(G2, 'meta-dup', dupDesc ? 'fail' : 'pass', 'Body adds more than the description', dupDesc ? 'The first paragraph is identical to the meta description. Write real content.' : 'The body is different from the description.', 2);
  const yr = now.getFullYear();
  if (best || /\bbest\b|\btop\b/i.test(inp.title)) {
    const hasYear = /\b20\d\d\b/.test(title);
    add(G2, 'title-year', hasYear && title.includes(String(yr)) ? 'pass' : hasYear ? 'warn' : 'warn', '"Best" pages show the current year', hasYear ? (title.includes(String(yr)) ? 'Year is current.' : `The year in the title is not ${yr}. Update it with the content.`) : `Add ${yr} to the title: searchers look for current rankings.`, 1);
  }
  add(G2, 'slug-len', inp.slug && inp.slug.length <= 75 ? 'pass' : 'warn', 'URL slug is short and readable', `"${inp.slug}" (${(inp.slug || '').length} characters).`, 0.5);

  /* ---- Content & structure ---- */
  const G3 = 'Content & structure';
  add(G3, 'words', p.words >= T.min ? 'pass' : p.words >= T.low ? 'warn' : 'fail', 'Depth of content', `${p.words} words. ${pillar ? 'Pillar pages usually need 1,500+ words to cover a topic fully' : 'Aim for at least 600 words, more if the topic needs it'}. Quality matters more than length.`, 3);
  const h2n = p.headings.filter(h => h.level === 2).length;
  add(G3, 'h2', h2n >= T.h2 ? 'pass' : h2n >= 1 ? 'warn' : 'fail', 'Clear section headings (H2)', `${h2n} H2 heading(s). Aim for ${T.h2}+ so readers can scan.`, 2);
  const deep = p.headings.filter(h => h.raw >= 4).length;
  const skipped = p.headings.some((h, i) => i && h.level - p.headings[i - 1].level > 1);
  add(G3, 'hierarchy', deep || skipped ? 'warn' : 'pass', 'Heading hierarchy', deep ? 'Your site renders only H1 to H3. Replace #### headings.' : skipped ? 'A heading level is skipped (for example H2 to H4).' : 'Headings are in order.', 1);
  const h1body = p.headings.filter(h => h.raw === 1).length;
  if (h1body) add(G3, 'h1-body', 'info', 'No duplicate H1 in the body', `${h1body} "#" heading(s) in the body. The site shows them as H2, but "##" is clearer.`, 0);
  const dupH = p.headings.filter((h, i) => p.headings.findIndex(x => norm(x.text) === norm(h.text)) !== i).length;
  add(G3, 'dup-headings', dupH ? 'warn' : 'pass', 'Headings are unique', dupH ? `${dupH} repeated heading(s).` : 'No repeats.', 0.5);
  // longest stretch of text between headings
  const secs = []; { let cur = 0; for (const line of p.raw.split('\n')) { if (/^#{1,6}\s/.test(line)) { secs.push(cur); cur = 0; } else cur += wordsOf(line).length; } secs.push(cur); }
  const longest = Math.max(0, ...secs);
  add(G3, 'section-len', longest <= 350 ? 'pass' : longest <= 600 ? 'warn' : 'fail', 'Text is broken up', `Longest stretch without a heading: ${longest} words.`, 1);
  const longP = p.paragraphs.filter(x => wordsOf(x).length > 120).length;
  add(G3, 'para-len', longP === 0 ? 'pass' : longP <= 2 ? 'warn' : 'fail', 'Paragraphs are short', longP ? `${longP} paragraph(s) over 120 words.` : 'No very long paragraphs.', 1);
  const structured = p.listBlocks + p.tables;
  add(G3, 'lists', structured >= (pillar ? 3 : 1) || p.words < 400 ? 'pass' : 'warn', 'Lists and tables', `${p.listBlocks} list(s), ${p.tables} table(s). Structured content is easier to scan and quote.`, 1);
  const qHeads = h2h3.filter(h => /\?$/.test(h.text.trim()) || /^(what|why|how|when|where|which|who|is|are|can|do|does|should)\b/i.test(h.text.trim())).length;
  const faqHead = p.headings.some(h => /faq|frequently asked|common questions/i.test(h.text));
  const faqF = String(inp.faqItems || '').split(/\n+/).filter(l => l.includes('|')).length;
  add(G3, 'faq', (faqHead && qHeads >= 3) || faqF >= 3 ? 'pass' : qHeads >= 2 || faqHead ? 'warn' : p.words >= 600 ? 'warn' : 'info', 'Questions people ask (FAQ)', `${qHeads} question-style heading(s)${faqHead ? ', FAQ section found' : ''}. Answer real follow-up questions under their own headings. FAQ rich results no longer show in Google, but the content still helps readers and AI answers.`, 1);
  if (h2n >= 3) {
    const last = p.headings.filter(h => h.level === 2).slice(-1)[0].text;
    add(G3, 'wrap', /conclusion|next step|summary|takeaway|final|decid|choose|verify|sources/i.test(last) ? 'pass' : 'info', 'Ends with next steps', 'Close with what the reader should do next.', 0);
  }

  /* ---- Readability ---- */
  const G4 = 'Readability';
  const sw = wordsOf(p.sentences.join(' ')), syl = sw.reduce((a, w) => a + syllables(w), 0);
  const asl = p.sentences.length ? sw.length / p.sentences.length : 0;
  const flesch = sw.length ? 206.835 - 1.015 * asl - 84.6 * (syl / sw.length) : 0;
  if (p.sentences.length >= 5) {
    add(G4, 'flesch', flesch >= 40 ? 'pass' : flesch >= 20 ? 'warn' : 'fail', 'Reading ease (Flesch)', `${Math.round(flesch)} out of 100. ${flesch >= 40 ? 'Good for education content, which uses long official terms.' : 'Hard to read. Prefer shorter sentences and everyday words where you can; official names are fine.'}`, 1);
    const longS = p.sentences.filter(s => wordsOf(s).length > 20).length / p.sentences.length * 100;
    add(G4, 'long-sent', longS <= 25 ? 'pass' : longS <= 35 ? 'warn' : 'fail', 'Sentence length', `${longS.toFixed(0)}% of sentences are over 20 words (keep below 25%). Average ${asl.toFixed(1)} words.`, 1);
  } else add(G4, 'flesch', 'info', 'Reading ease', 'Not enough text to measure yet.', 0);
  add(G4, 'read-time', 'info', 'Reading time', `About ${Math.max(1, Math.round(p.words / 220))} minute(s).`, 0);

  /* ---- Links & media ---- */
  const G5 = 'Links & media';
  const internal = p.links.filter(l => isInternal(l.url)), external = p.links.filter(l => /^https?:/i.test(l.url) && !isInternal(l.url));
  const auto = inp.related.length + inp.relatedBlog.length;
  add(G5, 'internal', internal.length >= T.links ? 'pass' : internal.length + auto >= 2 ? 'warn' : 'fail', 'Internal links', `${internal.length} in the text, plus ${auto} related page(s) added by the site. Link to related guides with descriptive anchors (aim for ${T.links}+ in the text).`, 2);
  add(G5, 'related', inp.related.length ? 'pass' : 'warn', 'Related Education pages set', inp.related.length ? `${inp.related.length} related slug(s).` : 'Fill "Related Education slugs" to build topic clusters.', 1);
  add(G5, 'external', external.length || inp.officialUrl || inp.officialSource ? 'pass' : 'fail', 'Links to authoritative sources', external.length ? `${external.length} external link(s) in the text.` : inp.officialUrl || inp.officialSource ? 'Official source is set.' : 'Link to the official university, board or institution website.', 2);
  const bad = p.links.filter(l => /^(click here|here|read more|link|this|more|this link)$/i.test(l.text.trim()));
  add(G5, 'anchors', bad.length ? 'warn' : 'pass', 'Descriptive link text', bad.length ? `${bad.length} link(s) say "${bad[0].text}". Describe where the link goes.` : 'Link text is descriptive.', 1);
  if (ctx.knownPaths) {
    const broken = internal.map(l => l.url.split('#')[0].split('?')[0]).filter(u => u.startsWith('/') && !ctx.knownPaths.has(u.endsWith('/') ? u : u + '/') && !/\.\w{2,4}$/.test(u));
    add(G5, 'broken', broken.length ? 'fail' : 'pass', 'No broken internal links', broken.length ? `Check: ${[...new Set(broken)].slice(0, 4).join(', ')}` : 'All internal links resolve.', 2);
  }
  if (ctx.knownSlugs && inp.related.length) {
    const miss = inp.related.filter(s => !ctx.knownSlugs.has(s));
    add(G5, 'related-ok', miss.length ? 'fail' : 'pass', 'Related slugs exist', miss.length ? `Unknown slug(s): ${miss.join(', ')}` : 'All found.', 1.5);
  }
  add(G5, 'feat-img', inp.featuredImage ? 'pass' : 'warn', 'Featured image', inp.featuredImage ? 'Set.' : 'Add a featured image: it is used on cards and when the page is shared.', 1);
  if (inp.featuredImage) add(G5, 'img-alt', inp.imageAlt ? 'pass' : 'warn', 'Featured image alt text', inp.imageAlt ? 'Set.' : 'Add a one-sentence description in "Featured image alt text". Until then the page title is used.', 0.5);
  if (/unsplash\.com/.test(inp.featuredImage)) add(G5, 'img-host', 'warn', 'Image is hosted by a third party', 'Download it into /media and upload it through the CMS so the page does not depend on Unsplash.', 0.5);
  const noAlt = p.images.filter(i => !i.alt.trim()).length;
  add(G5, 'alt', noAlt ? 'fail' : 'pass', 'Images have alt text', p.images.length ? (noAlt ? `${noAlt} of ${p.images.length} image(s) have no alt text.` : `All ${p.images.length} image(s) described.`) : 'No images in the text.', 1);
  if (pillar && p.words >= 1000) add(G5, 'inline-img', p.images.length ? 'pass' : 'info', 'Visuals in the article', p.images.length ? 'Has images.' : 'Long pages read better with a chart, table or image.', 0);

  /* ---- Trust & answer engines ---- */
  const G6 = 'Trust & AI readiness';
  const needsSource = !blog;
  add(G6, 'source', inp.officialUrl || inp.officialSource ? 'pass' : needsSource ? 'fail' : 'warn', 'Official source cited', inp.officialUrl || inp.officialSource ? 'Yes.' : 'Fill in the official source. It is the strongest trust signal for education facts.', 2);
  let age = null; if (inp.lastVerified) age = Math.floor((now - new Date(inp.lastVerified)) / 864e5);
  add(G6, 'verified', age === null ? (needsSource ? 'fail' : 'warn') : age <= 180 ? 'pass' : age <= 365 ? 'warn' : 'fail', 'Facts were checked recently',
    age === null ? 'Set "Last verified". Pages show it, and it feeds dateModified in the schema.' : `Last verified ${age} day(s) ago${age > 180 ? '. Re-check fees, dates and requirements.' : '.'}`, 1.5);
  const da = wordsOf(inp.directAnswer).length;
  add(G6, 'answer', da >= 25 && da <= (pillar ? 120 : 90) ? 'pass' : da ? 'warn' : 'fail', 'Direct answer written', da ? `${da} words. Aim for 25 to ${pillar ? 120 : 90}: a clear answer search engines and AI assistants can quote.` : 'Write a short direct answer to the main question.', 2);
  add(G6, 'facts', inp.keyFacts ? 'pass' : 'warn', 'Key facts listed', inp.keyFacts ? 'Yes.' : 'List the verified facts (duration, affiliation, eligibility) in Key facts.', 0.5);
  if (inp.keyEntities.length) { const f = inp.keyEntities.filter(e => hasPhrase(p.raw, e)).length; add(G6, 'entities', f / inp.keyEntities.length >= 0.6 ? 'pass' : 'warn', 'Key entities mentioned', `${f}/${inp.keyEntities.length} appear in the text.`, 0.5); }
  const nums = (p.plain.match(/\b\d[\d,.]*\b/g) || []).length;
  add(G6, 'specifics', p.words < 400 || nums >= 6 ? 'pass' : 'warn', 'Concrete details', `${nums} number/date value(s). Specific figures (duration, fees, intake, deadlines) make a page useful.`, 1);
  add(G6, 'verify-note', /verify|official|confirm|check with/i.test(p.plain) || p.words < 300 ? 'pass' : 'warn', 'Tells readers to verify details', 'Fees and rules change. Say where readers should confirm.', 0.5);
  if (pillar) {
    add(G6, 'method', p.headings.some(h => /how we|method|criteria|how to choose|ranking|how we chose|how to compare|what to look/i.test(h.text)) ? 'pass' : 'fail', 'Explains how colleges were chosen', 'A ranking needs a visible method (criteria, sources, date). Add a section like "How we chose these colleges".', 2);
    add(G6, 'compare', p.tables >= 1 ? 'pass' : 'warn', 'Comparison table', p.tables ? 'Has a table.' : 'Add a table comparing colleges (affiliation, programmes, location, fees).', 1.5);
    add(G6, 'featured', inp.related.length >= 5 ? 'pass' : 'warn', 'Linked college profiles', `${inp.related.length} college profile slug(s) in Related Education. Add the profile for each college listed, in ranked order.`, 2);
    add(G6, 'independence', /independent|not sponsored|no paid|not paid|unbiased|editorial/i.test(p.plain) ? 'pass' : 'info', 'States independence', 'Say whether any listing is paid. It builds trust.', 0);
  }

  /* ---- Technical ---- */
  const G7 = 'Technical';
  add(G7, 'index', p.words >= 150 ? 'pass' : 'fail', 'Page is eligible for the index', p.words >= 150 ? 'Long enough to be indexed and listed in the sitemap.' : `Under 150 words: the site sets this page to noindex and leaves it out of the sitemap until it is written.`, 2);
  add(G7, 'published', inp.published ? 'pass' : 'info', 'Published', inp.published ? 'Live.' : 'Draft: this page is not generated yet.', 0);
  const parentUrl = /^https?:|^\//i.test(inp.parent), parentMissing = inp.parent && !parentUrl && ctx.knownSlugs && !ctx.knownSlugs.has(inp.parent);
  add(G7, 'parent', parentUrl || parentMissing ? 'warn' : 'pass', 'Parent page link works', parentUrl ? 'Parent slug holds a URL. The site matches it to another Education page by slug, so no parent link is shown. Use a page slug, or leave it blank.' : parentMissing ? `No Education page has the slug "${inp.parent}".` : inp.parent ? 'Linked.' : 'No parent set (optional).', 0.5);
  add(G7, 'auto', 'info', 'Handled automatically by the site', 'Canonical tag, Open Graph, Twitter card, breadcrumb and Article schema, sitemap and author byline.', 0);

  /* ---- scoring ---- */
  const val = { pass: 1, warn: 0.5, fail: 0 };
  const groups = [];
  for (const g of [G1, G2, G3, G4, G5, G6, G7]) {
    const cs = checks.filter(c => c.group === g);
    if (!cs.length) continue;
    const sc = cs.filter(c => c.status !== 'info');
    const wt = sc.reduce((a, c) => a + c.w, 0), got = sc.reduce((a, c) => a + val[c.status] * c.w, 0);
    groups.push({ name: g, score: wt ? Math.round(got / wt * 100) : 100, checks: cs });
  }
  const sc = checks.filter(c => c.status !== 'info');
  const total = sc.reduce((a, c) => a + c.w, 0), got = sc.reduce((a, c) => a + val[c.status] * c.w, 0);
  const score = total ? Math.round(got / total * 100) : 0;
  const grade = score >= 85 ? 'Great' : score >= 70 ? 'Good' : score >= 50 ? 'Needs work' : 'Poor';
  const priorities = checks.filter(c => c.status === 'fail').sort((a, b) => b.w - a.w).concat(checks.filter(c => c.status === 'warn').sort((a, b) => b.w - a.w)).slice(0, 5);
  return { score, grade, groups, priorities, stats: { words: p.words, headings: p.headings.length, h2: h2n, links: p.links.length, internal: internal.length, external: external.length, images: p.images.length, flesch: Math.round(flesch), pillar } };
}
