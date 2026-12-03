# Upgrade notes: December 2026

> **SEO safety:** existing titles, H1s, canonicals, descriptions (apart from truncation fixes), URLs and internal links are preserved. See **SEO-PRESERVATION-REPORT.md** for the page-by-page audit.

This upgrade works *inside* your existing architecture (static HTML + CSS + JS, Pages CMS, `scripts/build.mjs`
run by GitHub Actions). Nothing was moved to a framework, and no content was deleted.

## 1. Bugs found and fixed

| Problem | Effect | Fix |
|---|---|---|
| CMS slugs had been renamed (`bba` to `bba-in-nepal`, 11 guides + the land-converter post) but the homepage/listing links still used the old URLs | The next deploy deleted the old pages, so those links would have returned 404 and indexed URLs would have been lost | The build now creates a redirect page at every old filename-based URL (12 created). Homepage links are generated from content, so they always follow the current slug |
| The front-matter parser only read the **first line** of folded YAML values | Every CMS-edited page had a meta description cut mid-sentence ("...including eligibility,"), and `answer_summary`, direct answers and key facts were truncated | New YAML parser; full values are used |
| About page used ~36 CSS classes that did not exist in the live stylesheet | About page rendered half-unstyled | Rewritten About page + complete design system in `style-editorial.css` |
| `answer_summary`, `key_facts`, `sources`, `last_verified` were stored in the CMS but never shown | The best AEO/trust data was invisible | Now shown as Quick answer, Key facts, and Sources & verification |
| Imported tables carried inline orange styles | Clashed with the site palette | Stripped at build time; tables use the design system and scroll on mobile |
| 1-2 MB PNG hero/OG images; 75 KB logo shown at 34 px | Slow LCP; WhatsApp/Facebook ignore OG images that large | WebP copies + 1200x630 share images + 3 KB logo (`scripts/optimize-media.py`) |
| The workflow published the whole repo (`content/`, `scripts/`, `.md` files) | Raw Markdown duplicates were publicly reachable | Workflow publishes only an assembled `_site/` |

## 2. What is new

- **Pages:** Tools hub + 8 tools, Search, 6 policy pages (Editorial Policy, Research Methodology, Corrections Policy, Disclaimer, Privacy Policy, Terms), custom 404.
- **Templates:** guide pages (breadcrumb, byline, dates, reading time, quick answer, key facts, TOC, sources and verification status, author box, related, prev/next), college profile card, per-type disclaimers, blog archive with search + category filter + featured post, "Education knowledge" vs "Professional insight" labels.
- **SEO/AEO/GEO:** unique titles/descriptions, canonicals, Open Graph/Twitter, `Article`/`BlogPosting`/`BreadcrumbList`/`CollectionPage`/`ItemList`/`ProfilePage`/`Person`/`WebSite` (+SearchAction)/`WebApplication`, and **`FAQPage` generated only from real FAQ sections that are visible on the page** (13 pages, verified 0 mismatches). `sitemap.xml` (with `lastmod`), `robots.txt`, `feed.xml` (RSS), `llms.txt`, **IndexNow** key + post-deploy ping (Bing/Yandex).
- **Hooks (empty by default):** Google/Bing verification and GA4 in `scripts/lib/config.mjs` (`ANALYTICS`).
- **Quality gate:** `node scripts/check.mjs` checks links, canonicals, duplicate titles/descriptions, JSON-LD validity, alt text and sitemap consistency. It runs in CI (non-blocking).

## 3. Decisions you should know about

- **Thin pages are `noindex` and out of the sitemap** (29 pages under 150 words: the college/consultancy/skill/destination stubs and a few career pages). They stay reachable and searchable. Once you write them up, they index automatically. Change the threshold with `MIN_INDEX_WORDS`.
- **Unverified analytics claims were removed from public view.** The About page previously said "5x traffic", "average position 14 to 7" and "60% impressions". Per your brief these need verification, so they are preserved in an HTML comment in `about/index.html` (search for `UNVERIFIED METRICS`) and replaced with a plain statement.
- **No `Course` schema.** Your guides describe programmes; they are not a provider's course listing, and Google requires provider/offer data that would be invented.
- **The Land Converter post was recategorised from "Content" to "Education"** so it is not labelled a professional SEO insight.
- Redirects use `meta refresh` + canonical (GitHub Pages cannot send real HTTP 301s). Google treats instant meta refresh as a permanent redirect. For true 301s, put the site behind Cloudflare.

## 4. Please verify (I could not: no internet access in my environment)

1. **Official-source links I added to 7 destination stubs** (Australia, Canada, UK, USA, Germany, New Zealand, South Korea) come from my knowledge of well-known government/agency sites. Open each once. No "verified" date was recorded for them.
2. **NEB grade bands** in the GPA tool (A+ 90-100 = 4.0 ... C 40-50 = 2.0). Lower bands are deliberately not stated; check [neb.gov.np](https://neb.gov.np).
3. **Education pathway mapping** (which degrees are commonly considered after each +2 stream) is an editorial simplification; check against each guide's eligibility section.
4. **Currency converter** uses `open.er-api.com` (free, no key, needs attribution, which is shown). I tested the outage path but not a live response. Open the page after deploy and confirm a rate appears.
5. **Policy pages** are written to match what the site actually does today. Have them reviewed if you want legal assurance. In particular the Terms say they are governed by the laws of Nepal.
6. **About page:** name meaning ("Dikshan" from Sanskrit *diksha*/*dikshana*, initiation); no dates on the experience timeline (none were supplied); footer still says "a student and SEO specialist": confirm that wording is still true.
7. **All facts inside your long guides** (fees, eligibility, etc.) are unchanged and were not re-checked by me.
8. The 5 KIEC links and the KIEC disclosure (also added to the KIEC consultancy profile via the new `disclosure` field).

## 5. Deploying safely

1. Make a branch (e.g. `upgrade-2026`) and copy this folder's contents over your repository (keep your `.git`).
2. Run locally: `node scripts/build.mjs && node scripts/check.mjs` (Node 20). Expect "No errors".
3. Open a pull request or push to a branch first if you can; otherwise push to `main` once the local check is clean.
4. After the Action finishes, test: `/`, a guide, an **old URL** like `/education/academic-courses/bba/` (should forward to `/bba-in-nepal/`), `/search/?q=bca`, `/tools/`, `/sitemap.xml`, `/feed.xml`.
5. In Google Search Console: submit `https://dikshangautam.com.np/sitemap.xml`, then use URL Inspection on the homepage and 2-3 guides. In **Bing Webmaster Tools**: add the site, submit the sitemap (or import from Search Console).
6. Rollback: revert the merge commit; the previous build is restored by the next Action run.

## 6. Still to do (content, not code)

- Write up the 28 stub pages (colleges, universities, consultancies, destinations, skills). Fill the **Institution profile** fields in the CMS (location, type, affiliation, programmes) and the College finder filters appear automatically.
- Postgraduate guides (MBA, MCA, MIT, MBS, MA, MSc, MPhil, PhD) do not exist yet. Create them in the CMS under Academic Courses.
- Study-abroad pages beyond overviews: tuition, living costs, scholarships, visa pages with official links and a `last_verified` date.
- Add `sameAs` profile links (LinkedIn etc.) to the Person schema once you decide which to publish.
- Get a Search Console / Bing verification code and (optionally) GA4 ID into `ANALYTICS`.
- Consider self-hosting the section photos (currently hot-linked from Unsplash) and the two fonts.
- The old `assets/style.css` and `assets/style-premium.css` are unused. They are no longer published; delete when convenient.
