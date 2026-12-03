# SEO preservation report

Compared against your uploaded project (hand-written pages) and against what your **previous build script produced** (CMS-generated pages), page by page, for title, meta description, H1, canonical, robots, structured-data types, internal links, sitemap and URLs.

## Unchanged (identical to before)
- **Titles, H1s and canonicals of every existing page**: Home, About, Services, Contact, Blog archive, Education hub, all 6 section pages, every guide and every blog post.
- **Home / About / Services**: title, meta description, H1, canonical, robots are byte-for-byte the same as your uploaded files.
- **No URL was removed.** All 67 pages in your upload still resolve.
- **Sitemap**: every URL from the previous sitemap is still listed; 15 new URLs were added (tools, policy pages, new destination).
- **Internal links**: no page lost a link it had before (checked, redirect-aware). Several pages gained contextual links.
- **Structured data**: no schema type was removed from any page; new types were added.

## Changed on purpose (all are fixes or additions)
| Change | Why |
|---|---|
| 18 guide pages: meta descriptions are now complete | The old parser cut folded CMS values after the first line, so descriptions ended mid-sentence |
| BBM guide H1 is complete | Same truncation bug ("...Eligibility &") |
| Contact page gets a meta description | It had none |
| 11 old guide URLs (`/bba/`, `/bbm/`, `/plus-two-science/` ...) and 1 old blog URL now redirect to the renamed URLs | Your CMS slugs were renamed; without this the next deploy would 404 them. Redirect = `meta refresh` + canonical (GitHub Pages cannot send HTTP 301) |
| 2 old test posts redirect to /blog/ | They are removed by the build |
| Added: FAQPage schema from visible FAQ sections, Article/BlogPosting `about`/`wordCount`, `og:site_name`/`og:locale`, `max-image-preview` kept as before | Additive |

## Your decision
If you would rather keep the **old** URLs (`/bba/` instead of `/bba-in-nepal/`) for pages that were already indexed, change the slug back in the CMS and put the new slug in **Old slugs to redirect here**. The build handles either direction.
