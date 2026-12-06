import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ROOT, SITE_URL, esc, absoluteUrl, ogImage } from './util.mjs';
import { SECTION_CONFIG, TOOLS, POLICY_FOOTER, SITE_NAME, EMAIL, OG_DEFAULT, ANALYTICS } from './config.mjs';

const assetHash = f => { try { return crypto.createHash('md5').update(fs.readFileSync(path.join(ROOT, f))).digest('hex').slice(0, 8); } catch { return '1'; } };
export const CSS_HREF = () => `/assets/style-editorial.css?v=${assetHash('assets/style-editorial.css')}`;
export const JS_SRC = (f = 'site.js') => `/js/${f}?v=${assetHash('js/' + f)}`;

const FONTS = 'https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,600;1,6..72,400&family=Source+Sans+3:wght@400;600;700&display=swap';

/** Tags shared by every page. Also injected into hand-written pages between markers. */
export function sharedHeadBlock() {
  const A = ANALYTICS;
  return [
    A.googleVerification ? `<meta name="google-site-verification" content="${esc(A.googleVerification)}">` : '',
    A.bingVerification ? `<meta name="msvalidate.01" content="${esc(A.bingVerification)}">` : '',
    A.ga4 ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(A.ga4)}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${esc(A.ga4)}')</script>` : '',
    '<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png"><link rel="shortcut icon" href="/favicon.ico"><link rel="apple-touch-icon" href="/apple-touch-icon.png">',
    `<link rel="alternate" type="application/rss+xml" title="${esc(SITE_NAME)} blog" href="/feed.xml">`,
    '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
    `<link rel="stylesheet" href="${FONTS}" media="print" onload="this.media='all'"><noscript><link rel="stylesheet" href="${FONTS}"></noscript>`,
    `<link rel="stylesheet" href="${CSS_HREF()}">`,
    "<script>document.documentElement.className+=' js'</script>"
  ].filter(Boolean).join('');
}
export const SHARED_START = '<!--SHARED-HEAD-START-->', SHARED_END = '<!--SHARED-HEAD-END-->';

export function head({ title, description, url, type = 'website', image = '', schemas = [], publishedTime = '', modifiedTime = '', robots = '', preload = '', extra = '' }) {
  const og = absoluteUrl(ogImage(image || OG_DEFAULT));
  const parts = [
    '<meta charset="utf-8">', '<meta name="viewport" content="width=device-width,initial-scale=1">',
    `<title>${esc(title)}</title>`, `<meta name="description" content="${esc(description)}">`,
    `<meta name="robots" content="${robots || 'index,follow,max-image-preview:large'}">`,
    `<meta name="author" content="${esc(SITE_NAME)}">`, `<link rel="canonical" href="${esc(url)}">`,
    `<meta property="og:title" content="${esc(title)}">`, `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:url" content="${esc(url)}">`, `<meta property="og:type" content="${type}">`,
    `<meta property="og:site_name" content="${esc(SITE_NAME)}">`, '<meta property="og:locale" content="en_NP">',
    `<meta property="og:image" content="${esc(og)}">`,
    '<meta name="twitter:card" content="summary_large_image">', `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(description)}">`, `<meta name="twitter:image" content="${esc(og)}">`,
    publishedTime ? `<meta property="article:published_time" content="${esc(publishedTime)}">` : '',
    modifiedTime ? `<meta property="article:modified_time" content="${esc(modifiedTime)}">` : '',
    '<meta name="theme-color" content="#14232f">',
    preload ? preloadTag(preload) : '',
    SHARED_START + sharedHeadBlock() + SHARED_END,
    extra,
    ...schemas.map(x => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, '\\u003c')}</script>`)
  ];
  return `<head>${parts.filter(Boolean).join('')}</head>`;
}

function preloadTag(url) {
  if (/images\.unsplash\.com/.test(url)) return `<link rel="preload" as="image" href="${esc(url.replace(/([?&])w=\d+/, '$1w=1200').replace(/([?&])q=\d+/, '$1q=75'))}" fetchpriority="high">`;
  const m = url.match(/^(\/media\/[^?]+)\.(jpe?g|png)$/i);
  return m && fs.existsSync(path.join(ROOT, `${m[1]}.webp`)) ? `<link rel="preload" as="image" href="${esc(m[1])}.webp" type="image/webp" fetchpriority="high">` : '';
}

export function breadcrumbSchema(items) {
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.name, item: absoluteUrl(x.url) })) };
}

/** Visible breadcrumb; the last item is the current page. */
export function crumbs(items) {
  return `<nav class="breadcrumb" aria-label="Breadcrumb"><ol>${items.map((x, i) => i === items.length - 1
    ? `<li aria-current="page"><span>${esc(x.name)}</span></li>` : `<li><a href="${esc(x.url)}">${esc(x.name)}</a></li>`).join('')}</ol></nav>`;
}

const secLinks = (cls = '') => SECTION_CONFIG.map(s => `<a${cls} href="/education/${s.slug}/">${esc(s.name)}</a>`).join('');
const toolLinks = (cls = '') => TOOLS.map(t => `<a${cls} href="/tools/${t.slug}/">${esc(t.name)}</a>`).join('');
const searchIcon = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

export function siteHeader(active = '') {
  const a = k => (active === k ? ' active' : '');
  const cur = k => (active === k ? ' aria-current="page"' : '');
  return `<a class="skip-link" href="#main">Skip to content</a><header class="site-header">
<div class="container header-inner">
<a class="brand" href="/"><img alt="Dikshan Gautam logo" src="/dikshan-mark-72.png" width="34" height="34"/><span class="brand-word">Dikshan <em>Gautam</em></span></a>
<nav aria-label="Primary navigation" class="nav">
<a class="${a('home').trim()}" href="/"${cur('home')}>Home</a>
<div class="dropdown"><button class="${a('education').trim()}" aria-expanded="false" aria-haspopup="true" type="button">Education <span aria-hidden="true">▾</span></button>
<div class="dropdown-panel">${secLinks()}<a href="/education/"><strong>All of Education</strong></a></div></div>
<div class="dropdown"><button class="${a('tools').trim()}" aria-expanded="false" aria-haspopup="true" type="button">Tools <span aria-hidden="true">▾</span></button>
<div class="dropdown-panel">${toolLinks()}<a href="/tools/"><strong>All tools</strong></a></div></div>
<a class="${a('blog').trim()}" href="/blog/"${cur('blog')}>Blog</a><a class="${a('about').trim()}" href="/about/"${cur('about')}>About</a><a class="${a('contact').trim()}" href="/contact/"${cur('contact')}>Contact</a>
</nav>
<div class="header-actions"><a class="icon-btn" href="/search/" aria-label="Search the site">${searchIcon}</a>
<button aria-expanded="false" aria-controls="mobile-nav" aria-label="Open menu" class="menu-btn" type="button">Menu</button></div>
</div>
<div class="mobile-nav container" id="mobile-nav">
<a href="/search/">Search the site</a><a href="/">Home</a>
<div class="mobile-group"><button class="mobile-toggle" type="button" aria-expanded="false">Education <span aria-hidden="true">▾</span></button>
<div class="mobile-sub">${secLinks()}<a href="/education/">All of Education</a></div></div>
<div class="mobile-group"><button class="mobile-toggle" type="button" aria-expanded="false">Tools <span aria-hidden="true">▾</span></button>
<div class="mobile-sub">${toolLinks()}<a href="/tools/">All tools</a></div></div>
<a href="/blog/">Blog</a><a href="/about/">About</a><a href="/contact/">Contact</a>
</div></header>`;
}

let policyTitles = {};
export const setPolicyTitles = t => { policyTitles = t; };

export function siteFooter() {
  const pol = POLICY_FOOTER.filter(s => policyTitles[s]).map(s => `<a href="/${s}/">${esc(policyTitles[s])}</a>`).join('');
  return `<footer class="site-footer"><div class="container footer-top">
<div class="footer-brand"><a class="brand" href="/"><img alt="Dikshan Gautam logo" src="/dikshan-mark-72.png" width="34" height="34" loading="lazy"/><span class="brand-word">Dikshan <em>Gautam</em></span></a><p>An independent education guide for Nepali students, built by Dikshan Gautam, a student and SEO specialist in Nepal.</p>
<p class="footer-note">Not affiliated with, or endorsed by, any college, university, consultancy or government body unless a page says so.</p></div>
<div class="footer-col"><div class="footer-label">Education</div>${secLinks()}</div>
<div class="footer-col"><div class="footer-label">Tools</div>${TOOLS.slice(0, 6).map(t => `<a href="/tools/${t.slug}/">${esc(t.name)}</a>`).join('')}<a href="/tools/">All tools ↗</a></div>
<div class="footer-col"><div class="footer-label">Site</div><a href="/about/">About</a><a href="/blog/">Blog</a><a href="/services/">Work with me</a><a href="/contact/">Contact &amp; corrections</a><a href="/search/">Search</a>${pol}<a href="/feed.xml">RSS feed</a></div>
</div><div class="container footer-bottom"><span>© <span data-year="">2026</span> ${esc(SITE_NAME)} · <a class="footer-mail" href="mailto:${EMAIL}">${EMAIL}</a></span><span>Education guide for Nepal · Information is for guidance only</span></div></footer><script src="${JS_SRC()}" defer></script>`;
}

export const pageShell = ({ active, body, scripts = [] }) =>
  `${siteHeader(active)}<main id="main">${body}</main>${siteFooter()}${scripts.map(s => `<script src="${JS_SRC(s)}" defer></script>`).join('')}`;
