// Shared helpers for scripts/build.mjs. No dependencies.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('../..', import.meta.url));
export const SITE_URL = 'https://dikshangautam.com.np';

export const esc = (v = '') => String(v)
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;').replaceAll("'", '&#39;');

export const slugify = (s = '') => String(s).toLowerCase()
  .replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70);

export const plainText = (html = '') => String(html)
  .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();

export const mdToPlain = (md = '') => String(md)
  .replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
  .replace(/[`*_>#]/g, '').replace(/\s+/g, ' ').trim();

export const wordCount = (t = '') => (String(t).match(/[\p{L}\p{N}']+/gu) || []).length;
export const readingMinutes = (t = '') => Math.max(1, Math.round(wordCount(plainText(t)) / 220));

export function fmtDate(d) {
  if (!d) return '';
  const dt = new Date(String(d).length <= 10 ? `${d}T00:00:00Z` : d);
  if (isNaN(dt)) return String(d);
  return `${dt.getUTCDate()} ${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][dt.getUTCMonth()]} ${dt.getUTCFullYear()}`;
}

export const absoluteUrl = (v = '') => !v ? '' : /^https?:\/\//i.test(v) ? v : `${SITE_URL}${v.startsWith('/') ? v : '/' + v}`;
export const isExternal = u => /^https?:\/\//i.test(u) && !u.startsWith(SITE_URL);
export const list = (v = '') => (Array.isArray(v) ? v : String(v ?? '').split(/[\n\r,;]+/)).map(x => String(x).trim()).filter(Boolean);

/* ---------------- YAML subset (what Pages CMS writes) ---------------- */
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

export function readCollection(folder) {
  if (!fs.existsSync(folder)) return [];
  return fs.readdirSync(folder).filter(n => n.endsWith('.md')).map(name => {
    const full = path.join(folder, name);
    const { data, body } = parseFrontmatter(fs.readFileSync(full, 'utf8'));
    const key = name.replace(/\.md$/, '');
    return { ...data, key, slug: data.slug || key, body, source: full };
  }).filter(x => String(x.published ?? 'true').toLowerCase() !== 'false')
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(a.title || '').localeCompare(String(b.title || '')));
}

/* ---------------- images ---------------- */
const dimCache = new Map();
export function imageSize(file) {
  if (dimCache.has(file)) return dimCache.get(file);
  let out = null;
  try {
    const b = fs.readFileSync(file);
    if (b.readUInt32BE(0) === 0x89504e47) out = { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
    else if (b[0] === 0xff && b[1] === 0xd8) {
      let p = 2;
      while (p < b.length) {
        if (b[p] !== 0xff) { p++; continue; }
        const mk = b[p + 1]; const len = b.readUInt16BE(p + 2);
        if (mk >= 0xc0 && mk <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(mk)) { out = { h: b.readUInt16BE(p + 5), w: b.readUInt16BE(p + 7) }; break; }
        p += 2 + len;
      }
    }
  } catch { /* ignore */ }
  dimCache.set(file, out);
  return out;
}
const localPath = url => url && url.startsWith('/') ? path.join(ROOT, decodeURI(url.split('?')[0])) : '';
const exists = url => { const p = localPath(url); return !!p && fs.existsSync(p); };

export function sized(url, w) {
  if (!/images\.unsplash\.com/.test(url || '')) return url;
  return url.replace(/([?&])w=\d+/, '$1w=' + w).replace(/([?&])q=\d+/, '$1q=75');
}

export function webpFor(url) {
  const m = (url || '').match(/^(\/media\/[^?]+)\.(jpe?g|png)$/i);
  return m && exists(`${m[1]}.webp`) ? `${m[1]}.webp` : '';
}

export function ogImage(url) {
  if (!url) return '/media/og-default.png';
  if (/images\.unsplash\.com/.test(url)) return sized(url, 1200);
  const m = url.match(/^\/media\/([^/?]+)\.(jpe?g|png|webp)$/i);
  if (m && exists(`/media/og/${m[1]}.jpg`)) return `/media/og/${m[1]}.jpg`;
  if (exists(url) && fs.statSync(localPath(url)).size < 300_000) return url;
  return '/media/og-default.png';
}

/** Responsive <img>/<picture>. eager=true for the LCP image. */
export function picture(url, alt, { w = 640, h = 420, sizes = '(max-width:760px) 100vw, 380px', eager = false, cls = '' } = {}) {
  const remote = /images\.unsplash\.com/.test(url || '');
  const lazy = eager ? 'fetchpriority="high" decoding="async"' : 'loading="lazy" decoding="async"';
  const c = cls ? ` class="${cls}"` : '';
  if (remote) {
    const srcset = `${esc(sized(url, 480))} 480w, ${esc(sized(url, 800))} 800w, ${esc(sized(url, 1200))} 1200w, ${esc(sized(url, 1600))} 1600w`;
    return `<img${c} ${lazy} width="${w}" height="${h}" alt="${esc(alt)}" src="${esc(sized(url, w))}" srcset="${srcset}" sizes="${sizes}">`;
  }
  const dim = imageSize(localPath(url));
  if (dim) { h = Math.round(w * dim.h / dim.w); }
  const img = `<img${c} ${lazy} width="${w}" height="${h}" alt="${esc(alt)}" src="${esc(url)}">`;
  const webp = webpFor(url);
  return webp ? `<picture><source type="image/webp" srcset="${esc(webp)}" sizes="${sizes}">${img}</picture>` : img;
}

/* ---------------- markdown ---------------- */
export function inline(text = '') {
  let s = esc(text);
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, url) => {
    alt = alt.trim() || decodeURIComponent(url.split('?')[0].split('/').pop().replace(/\.[a-z0-9]+$/i, '')).replace(/[-_]+/g, ' ');
    const u = url.replace(/&amp;/g, '&');
    return u.startsWith('/media/') ? picture(u, alt.replace(/&[a-z#0-9]+;/g, ''), { w: 960, h: 540, sizes: '(max-width:800px) 100vw, 740px' }) : `<img src="${url}" alt="${alt}" loading="lazy" decoding="async">`;
  });
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
    const ext = isExternal(url.replace(/&amp;/g, '&'));
    return `<a href="${url}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ''}>${label}</a>`;
  });
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_]+)__/g, '<strong>$1</strong>').replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
  return s;
}

/** Remove inline styling/comments from imported tables so they inherit the site design. */
function cleanTable(html) {
  const t = html.replace(/<!--[\s\S]*?-->/g, '').replace(/\s(style|bgcolor|width|height|align|valign|border|cellpadding|cellspacing)="[^"]*"/gi, '');
  return `<div class="table-wrap" tabindex="0" role="region" aria-label="Table">${t}</div>`;
}

export function markdownToHtml(markdown = '') {
  const lines = markdown.replaceAll('\r\n', '\n').split('\n');
  const headings = []; const used = new Set();
  let html = '', i = 0, inUl = false, inOl = false;
  const close = () => { if (inUl) { html += '</ul>'; inUl = false; } if (inOl) { html += '</ol>'; inOl = false; } };
  const hid = text => { let b = slugify(text) || 'section', id = b, n = 2; while (used.has(id)) id = `${b}-${n++}`; used.add(id); return id; };
  const rawStart = l => /^\s*<(table|div|section|figure|details|aside|blockquote|iframe|video|audio|pre)\b/i.test(l);
  const heading = (lvl, text) => {
    const id = hid(mdToPlain(text));
    if (lvl <= 2) headings.push({ level: 2, text: mdToPlain(text), id });
    return `<h${lvl <= 2 ? 2 : lvl} id="${id}">${inline(text)}</h${lvl <= 2 ? 2 : lvl}>`;
  };
  while (i < lines.length) {
    const line = lines[i];
    if (line.startsWith('```')) {
      close();
      const lang = line.slice(3).trim().toLowerCase(); const f = []; i++;
      while (i < lines.length && !lines[i].startsWith('```')) f.push(lines[i++]);
      i++;
      const txt = f.join('\n').trim();
      if (lang === 'html' || lang === 'xml' || (!lang && /^<(table|div|section|figure|details|aside|iframe|video|audio)\b/i.test(txt))) html += /^<table\b/i.test(txt) ? cleanTable(txt) : txt;
      else if (txt) html += `<pre><code>${esc(f.join('\n'))}</code></pre>`;
      continue;
    }
    if (rawStart(line)) {
      close(); const raw = [line]; i++;
      while (i < lines.length && lines[i].trim()) raw.push(lines[i++]);
      const r = raw.join('\n'); html += /^\s*<table\b/i.test(r) ? cleanTable(r) : r; continue;
    }
    if (!line.trim()) { close(); i++; continue; }
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) { close(); html += '<hr>'; i++; continue; }
    let m;
    if ((m = line.match(/^(#{1,4})\s+(.*)$/))) { close(); html += heading(m[1].length, m[2].trim()); i++; continue; }
    if (/^\|.*\|\s*$/.test(line) && /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(lines[i + 1] || '')) {
      close();
      const cells = r => r.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      const head = cells(line); i += 2; const rows = [];
      while (i < lines.length && /^\|.*\|\s*$/.test(lines[i])) rows.push(cells(lines[i++]));
      html += cleanTable(`<table><thead><tr>${head.map(c => `<th scope="col">${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
      continue;
    }
    if (/^>\s?/.test(line)) {
      close(); const q = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) q.push(inline(lines[i++].replace(/^>\s?/, '')));
      html += `<blockquote><p>${q.join('<br>')}</p></blockquote>`; continue;
    }
    if ((m = line.match(/^\s*[-*]\s+(.+)$/))) {
      if (inOl) { html += '</ol>'; inOl = false; }
      if (!inUl) { html += '<ul>'; inUl = true; }
      html += `<li>${inline(m[1])}</li>`; i++; continue;
    }
    if ((m = line.match(/^\s*\d+[.)]\s+(.+)$/))) {
      if (inUl) { html += '</ul>'; inUl = false; }
      if (!inOl) { html += '<ol>'; inOl = true; }
      html += `<li>${inline(m[1])}</li>`; i++; continue;
    }
    close();
    const para = [line]; i++;
    while (i < lines.length && lines[i].trim() && !/^(#{1,4})\s+/.test(lines[i]) && !/^\s*[-*]\s+/.test(lines[i]) && !/^\s*\d+[.)]\s+/.test(lines[i]) && !/^>\s?/.test(lines[i]) && !lines[i].startsWith('```') && !rawStart(lines[i]) && !/^\|.*\|\s*$/.test(lines[i])) para.push(lines[i++]);
    const p = para.join(' ').trim();
    if (p && p !== '&nbsp;') html += `<p>${inline(p)}</p>`;
  }
  close();
  return { html, headings };
}

/** Pull real Q&A pairs out of a "FAQ" section so schema always mirrors visible content. */
export function extractFaq(markdown = '') {
  const lines = markdown.replaceAll('\r\n', '\n').split('\n');
  const start = lines.findIndex(l => /^#{1,3}\s.*\b(FAQs?|Frequently asked)/i.test(l));
  if (start < 0) return [];
  const startLvl = lines[start].match(/^#+/)[0].length;
  const pairs = []; let q = null, a = [];
  const flush = () => { if (q && a.join(' ').trim()) pairs.push({ q, a: mdToPlain(a.join(' ')) }); q = null; a = []; };
  for (let i = start + 1; i < lines.length; i++) {
    const h = lines[i].match(/^(#{1,4})\s+(.*)$/);
    if (h) {
      if (h[1].length <= startLvl) break;
      flush(); q = mdToPlain(h[2]).replace(/^\d+[.)]\s*/, '');
    } else if (q && !/^\s*[`<]/.test(lines[i])) a.push(lines[i]);
  }
  flush();
  return pairs.filter(p => /\?$/.test(p.q) && p.a.length > 20).slice(0, 25);
}

/** Read the "at a glance" table (label/value rows) from an imported guide. */
export function extractGlance(markdown = '') {
  const clean = markdown.replace(/<!--[\s\S]*?-->/g, '');
  const rows = {};
  for (const m of clean.matchAll(/<tr[^>]*>\s*<t[dh][^>]*>([\s\S]*?)<\/t[dh]>\s*<t[dh][^>]*>([\s\S]*?)<\/t[dh]>\s*<\/tr>/gi)) {
    const k = plainText(m[1]); const v = plainText(m[2]);
    if (k && v && k.length < 45 && !/^particular$/i.test(k)) rows[k.toLowerCase()] = v;
    if (Object.keys(rows).length >= 30) break;
  }
  return rows;
}

export const write = (file, content) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, content, 'utf8'); };
