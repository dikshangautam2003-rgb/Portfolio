# SEO checker: how to use it

Pages CMS (the hosted version) cannot run a live analyzer inside its editor; custom panels need a self-hosted copy.
This gives you the same analysis in three places instead.

1. **In the browser: `/seo-checker/`** (not in the menu, `noindex`). Type a slug and press Load, or paste a whole `.md`
   file. It re-scores as you edit. Add `?slug=bca` to the URL to open a page directly. Keep it open beside Pages CMS.
   Saved pages load from GitHub and can lag a few minutes after you save.
2. **After every deploy:** open the GitHub Actions run, then **Summary**. A table lists every page with its score and what to fix first.
3. **On your computer:** `node scripts/seo-check.mjs` (all pages) or `node scripts/seo-check.mjs --slug bca` (full checklist).

## What it checks (7 groups)
Keyword (title, H1, meta, slug, first 100 words, subheadings, usage, secondary keywords, sitewide uniqueness) ·
Title and snippet (lengths, duplicate of body, year on "best" pages) · Content and structure (depth, H2s, hierarchy,
section length, paragraphs, lists/tables, FAQ) · Readability (Flesch, sentence length) · Links and media (internal, official
sources, anchor text, broken links, alt text, image hosting) · Trust and AI readiness (official source, last verified,
direct answer, key facts, entities, concrete figures, method section for rankings) · Technical (indexable, parent link).

## How to read it
- **Fix** = do first. **Improve** = worth doing. **Note** = information only.
- Keyword density is shown only to catch a missing or stuffed keyword. Google publishes no ideal density.
- A score is a checklist of good practice, not a ranking prediction. Helpful, accurate, original content comes first.
- Thresholds live at the top of the `analyzeEntry` function in `assets/seo-analyzer.mjs`.
