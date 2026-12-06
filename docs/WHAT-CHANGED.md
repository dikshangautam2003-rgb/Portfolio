# What changed in this version

Your `content/` folder (all blogs, guides, policies) is **unchanged**. Only code, CMS settings and generated pages differ.

## New optional fields in Pages CMS (Blog and Education)
- **Subtitle**: a line shown under the title. Empty = nothing shown. (The meta description is separate and only goes to Google.)
- **Featured image alt text**: one sentence describing the image. Empty = the page title is used.
- **FAQ (one per line)**: write `Question? | Answer.` per line. Creates a visible FAQ section and FAQ structured data.
- **Page type: Best Colleges Guide** (new option). Titles starting "Best ..." or "Top ..." filed as "College / University" are treated as this type automatically.

## Switches
`scripts/lib/config.mjs` > `SHOW_DESCRIPTION_UNDER_TITLE = { blog: false, education: true }` controls whether the description
also appears under the title. Blog: off. Education: on.

## Tools
`/seo-checker/` (private), `node scripts/seo-check.mjs`, and an SEO table in each GitHub Actions run summary. See `docs/SEO-CHECKER.md`.
Best colleges pillar pages: see `docs/BEST-COLLEGES-GUIDE.md`.

## Accessibility / SEO
Every image now has alt text (logos included; body images without alt use their file name). Every guide and article has
Article/BlogPosting structured data; FAQPage is added wherever the page has FAQs.
