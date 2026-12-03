import { esc, absoluteUrl, SITE_URL } from './util.mjs';
import { head, breadcrumbSchema, crumbs, pageShell } from './layout.mjs';
import { TOOLS, AUTHOR, WEBSITE_REF } from './config.mjs';
import { heroBlock } from './templates.mjs';

const num = (id, label, attrs = '', hint = '') => `<div class="field"><label for="${id}">${label}</label><input id="${id}" type="number" inputmode="decimal" step="any" ${attrs}>${hint ? `<small class="hint">${hint}</small>` : ''}</div>`;
const ccy = ['NPR', 'USD', 'AUD', 'NZD', 'GBP', 'EUR', 'CAD', 'KRW', 'INR', 'JPY', 'AED'];
const ccyOpts = sel => ccy.map(c => `<option${c === sel ? ' selected' : ''}>${c}</option>`).join('');

const BODY = {
  'gpa-percentage-calculator': () => `
<div class="tool-panel"><h2>1. Percentage to NEB grade</h2><div class="field-row">${num('pct', 'Percentage (0–100)', 'min="0" max="100"')}<div class="result" id="pct-out" aria-live="polite">Enter a percentage.</div></div>
<div class="table-wrap" tabindex="0" role="region" aria-label="Grading table"><table><thead><tr><th>Percentage</th><th>Grade</th><th>Grade point</th></tr></thead><tbody><tr><td>90 – 100</td><td>A+</td><td>4.0</td></tr><tr><td>80 – below 90</td><td>A</td><td>3.6</td></tr><tr><td>70 – below 80</td><td>B+</td><td>3.2</td></tr><tr><td>60 – below 70</td><td>B</td><td>2.8</td></tr><tr><td>50 – below 60</td><td>C+</td><td>2.4</td></tr><tr><td>40 – below 50</td><td>C</td><td>2.0</td></tr><tr><td>Below 40</td><td colspan="2">Lower bands differ by level and year; check the NEB notice</td></tr></tbody></table></div></div>
<div class="tool-panel"><h2>2. Credit-weighted GPA</h2><p class="small">Add each subject's grade point and credit hours. GPA = Σ(grade point × credit hours) ÷ Σ credit hours.</p>
<div id="gpa-rows"></div><div class="tool-actions"><button class="btn btn-ghost" type="button" id="gpa-add">+ Add subject</button><button class="btn btn-ghost" type="button" id="gpa-clear">Clear</button></div><div class="result" id="gpa-out" aria-live="polite">Add at least one subject.</div></div>
<div class="tool-panel"><h2>3. GPA to percentage (approximate)</h2><div class="field-row">${num('cg', 'GPA / CGPA', 'min="0" step="0.01"')}${num('cgmax', 'Scale maximum', 'min="1" value="4" step="0.5"', 'Usually 4.0 in Nepal')}</div><div class="result" id="cg-out" aria-live="polite">Enter a GPA.</div>
<p class="small"><strong>Estimate only.</strong> This simple proportional estimate (GPA ÷ scale × 100) is not an official conversion. Universities, boards and foreign credential evaluators each publish their own tables, so use the official one for applications.</p></div>`,

  'education-loan-emi-calculator': () => `
<div class="tool-panel"><div class="field-row">${num('emi-p', 'Loan amount (NPR)', 'min="0" value="1500000"')}${num('emi-r', 'Annual interest rate (%)', 'min="0" max="100" value="12" step="0.01"')}${num('emi-t', 'Repayment period', 'min="1" value="5"')}<div class="field"><label for="emi-u">Period unit</label><select id="emi-u"><option value="y">Years</option><option value="m">Months</option></select></div></div>
<div class="results-grid" aria-live="polite"><div class="result"><small>Monthly EMI</small><strong id="emi-out">–</strong></div><div class="result"><small>Total interest</small><strong id="emi-int">–</strong></div><div class="result"><small>Total payable</small><strong id="emi-tot">–</strong></div></div><p class="error" id="emi-err" role="alert"></p>
<h2>Yearly breakdown</h2><div class="table-wrap" tabindex="0" role="region" aria-label="Yearly repayment breakdown"><table><thead><tr><th>Year</th><th>Principal paid</th><th>Interest paid</th><th>Balance at year end</th></tr></thead><tbody id="emi-table"></tbody></table></div></div>`,

  'currency-converter': () => `
<div class="tool-panel"><div class="field-row">${num('fx-amt', 'Amount', 'min="0" value="1000"')}<div class="field"><label for="fx-from">From</label><select id="fx-from">${ccyOpts('USD')}</select></div><div class="field"><label for="fx-to">To</label><select id="fx-to">${ccyOpts('NPR')}</select></div><div class="field"><label>&nbsp;</label><button class="btn btn-ghost" type="button" id="fx-swap">Swap ⇄</button></div></div>
<div class="result big" id="fx-out" aria-live="polite">Loading rates…</div><p class="small" id="fx-meta"></p>
<details class="manual"><summary>Rates not loading? Enter a rate manually</summary><div class="field-row">${num('fx-manual', 'Rate: 1 unit of “From” equals how many “To”?', 'min="0"')}</div></details></div>`,

  'land-measurement-converter': () => `
<div class="tool-panel" id="land-root"><p>Type a value in any box and every other unit updates.</p><div id="land-fields"></div><div class="results-grid"><div class="result"><small>Hill system</small><strong id="land-hill">–</strong></div><div class="result"><small>Terai system</small><strong id="land-terai">–</strong></div></div><div class="tool-actions"><button class="btn btn-ghost" type="button" id="land-clear">Clear all</button></div></div>
<div class="table-wrap" tabindex="0" role="region" aria-label="Conversion factors"><table><caption>Conversion factors used</caption><thead><tr><th>Unit</th><th>System</th><th>Square feet</th><th>Relationship</th></tr></thead><tbody><tr><td>1 Ropani</td><td>Hill</td><td>5,476</td><td>16 Aana</td></tr><tr><td>1 Aana</td><td>Hill</td><td>342.25</td><td>4 Paisa</td></tr><tr><td>1 Paisa</td><td>Hill</td><td>85.5625</td><td>4 Daam</td></tr><tr><td>1 Daam</td><td>Hill</td><td>21.390625</td><td></td></tr><tr><td>1 Bigha</td><td>Terai</td><td>72,900</td><td>20 Kattha</td></tr><tr><td>1 Kattha</td><td>Terai</td><td>3,645</td><td>20 Dhur</td></tr><tr><td>1 Dhur</td><td>Terai</td><td>182.25</td><td></td></tr></tbody></table></div>`,

  'study-abroad-planner': () => `
<div class="tool-panel"><h2>Application checklist</h2><p class="small">A general list. Each country, university and visa category has its own requirements, so check the official ones. Ticks are saved in your browser only.</p>
<ul class="checklist" id="checklist">${['Passport valid for the whole stay (check the destination’s rule)', 'Academic transcripts and certificates (SEE, +2, bachelor’s)', 'English-language test result, if the university requires one', 'Statement of purpose or personal statement', 'Recommendation letters, if requested', 'CV / résumé', 'Proof of funds and financial documents', 'Application and visa fee payments', 'No Objection Certificate (NOC), where applicable to your plan', 'Medical or insurance documents, if required', 'Passport-size photographs to the required specification', 'Offer letter and any confirmation documents'].map((t, i) => `<li><label><input type="checkbox" data-check="c${i}"> ${t}</label></li>`).join('')}</ul><p class="small" id="check-progress" aria-live="polite"></p></div>
<div class="tool-panel"><h2>Budget estimator</h2><p class="small">Enter your own figures from official university and government pages. Nothing here is a quote.</p>
<div class="field-row"><div class="field"><label for="b-ccy">Currency of the costs below</label><select id="b-ccy">${ccyOpts('AUD')}</select></div>${num('b-rate', 'NPR per 1 unit of that currency', 'min="0"', 'Use the <a href="/tools/currency-converter/">currency converter</a> for today’s reference rate')}${num('b-years', 'Course length (years)', 'min="0.5" value="2" step="0.5"')}</div>
<div class="field-row">${num('b-tuition', 'Tuition per year', 'min="0" value="0"')}${num('b-living', 'Living costs per month', 'min="0" value="0"')}${num('b-ins', 'Health cover per year', 'min="0" value="0"')}</div>
<div class="field-row">${num('b-flight', 'Flights (total)', 'min="0" value="0"')}${num('b-fees', 'Application, visa & test fees (total)', 'min="0" value="0"')}${num('b-other', 'Other one-off costs', 'min="0" value="0"')}</div>
<div class="results-grid" aria-live="polite"><div class="result"><small>Total (selected currency)</small><strong id="b-total">–</strong></div><div class="result"><small>Total in NPR</small><strong id="b-npr">–</strong></div><div class="result"><small>Per year (average)</small><strong id="b-year">–</strong></div></div></div>`,

  'course-comparison': () => `
<div class="tool-panel"><p class="small">Details come from the “at a glance” tables in this site’s course guides. Open each guide for the full, sourced picture.</p><div class="field-row three"><div class="field"><label for="cmp-1">Course 1</label><select id="cmp-1" data-cmp></select></div><div class="field"><label for="cmp-2">Course 2</label><select id="cmp-2" data-cmp></select></div><div class="field"><label for="cmp-3">Course 3 (optional)</label><select id="cmp-3" data-cmp></select></div></div>
<div id="cmp-out" class="table-wrap" tabindex="0" role="region" aria-label="Comparison table"><p class="empty-state">Choose at least two courses.</p></div></div>`,

  'college-finder': () => `
<div class="tool-panel"><div class="filter-bar" id="cf-bar"><label class="sr-only" for="cf-q">Search institutions</label><input id="cf-q" type="search" placeholder="Search by name, place or programme…" autocomplete="off"><span id="cf-selects"></span><p class="filter-count" id="cf-count" aria-live="polite"></p></div><div id="cf-out" class="grid-3"></div><p class="small" id="cf-note"></p></div>`,

  'education-pathway': () => `
<div class="tool-panel"><p class="small">Options listed are commonly considered, not guaranteed. Eligibility depends on the university and college, so check each guide.</p>
<div class="path-steps" id="pw-steps" role="group" aria-label="Choose your stage"></div><div id="pw-choice" class="chips" role="group" aria-label="Choose a stream or direction"></div><div id="pw-out" class="grid-3" aria-live="polite"></div></div>`
};

const NOTES = {
  'gpa-percentage-calculator': `<h2>Assumptions</h2><p>The grade table shows the NEB grade-point bands from A+ (4.0) to C (2.0). Bands below that, and any later revisions, are published by the <a href="https://neb.gov.np" target="_blank" rel="noopener noreferrer">National Examination Board</a>, so check its current notice. Credit-weighted GPA is the standard weighted mean. Nothing you enter is sent anywhere.</p>`,
  'education-loan-emi-calculator': `<h2>How it is calculated</h2><p>This uses the standard reducing-balance formula: <code>EMI = P × r × (1 + r)ⁿ ÷ ((1 + r)ⁿ − 1)</code>, where P is the loan amount, r the monthly rate (annual rate ÷ 12 ÷ 100) and n the number of monthly instalments. With a 0% rate the loan is simply divided evenly.</p><p>Banks may add processing fees, change rates over time, or allow a moratorium during study. Ask the lender for its schedule. This is an estimate, not an offer.</p>`,
  'currency-converter': `<h2>Where the rates come from</h2><p>Rates are fetched in your browser from the free <a href="https://www.exchangerate-api.com" target="_blank" rel="noopener noreferrer">ExchangeRate-API</a> open endpoint, which updates about once a day. They are mid-market reference rates, not what a bank or money changer will offer you. If the service is unavailable the tool shows an error instead of a made-up number; you can enter a rate manually.</p>`,
  'land-measurement-converter': `<h2>About these units</h2><p>Nepal uses two traditional systems: the Hill system (Ropani, Aana, Paisa, Daam) and the Terai system (Bigha, Kattha, Dhur). Factors above are the commonly used customary values. For legal transactions or land records, verify with the Land Revenue or Survey Office. Read the full guide: <a href="/blog/land-converter-nepal/">Nepal land converter explained</a>.</p>`,
  'study-abroad-planner': `<h2>Before you rely on this</h2><p>This planner is general guidance, not immigration, legal or financial advice. Confirm requirements with the university and the destination government. Read the country guides in the <a href="/education/study-abroad-guide/">Study Abroad Guide</a>.</p>`,
  'course-comparison': `<h2>About this comparison</h2><p>Values are read from the summary tables inside each course guide, written from official university pages and other sources listed on each guide. Where a table does not state a value, it shows “Not stated”. Programmes differ between universities, so always confirm with the college.</p>`,
  'college-finder': `<h2>About the directory</h2><p>Filters appear only for details that have been verified and recorded on institution profiles. The directory grows as profiles are researched; it is not a complete list of institutions in Nepal.</p>`,
  'education-pathway': `<h2>About the pathway explorer</h2><p>The mapping between streams and degrees is editorial and simplified. Real eligibility depends on subjects studied, grades, entrance tests and the university. Read the eligibility section of each guide before deciding.</p>`
};

export const toolPage = tool => {
  const url = absoluteUrl(`/tools/${tool.slug}/`);
  const crumbItems = [{ name: 'Home', url: '/' }, { name: 'Tools', url: '/tools/' }, { name: tool.name, url: `/tools/${tool.slug}/` }];
  const schemas = [breadcrumbSchema(crumbItems), { '@context': 'https://schema.org', '@type': 'WebApplication', name: tool.name, description: tool.desc, url, applicationCategory: 'EducationalApplication', operatingSystem: 'Any (web browser)', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'NPR' }, creator: AUTHOR, isPartOf: WEBSITE_REF, inLanguage: 'en' }];
  const more = TOOLS.filter(t => t.slug !== tool.slug).slice(0, 3);
  const body = `${heroBlock({ crumbHtml: crumbs(crumbItems), kicker: `Tool · ${esc(tool.kicker)}`, h1: esc(tool.name), lede: tool.desc })}
<section class="section"><div class="container narrow tool" data-tool="${tool.slug}">${BODY[tool.slug]()}<noscript><p class="notice">This tool needs JavaScript to run in your browser.</p></noscript><div class="prose tool-notes">${NOTES[tool.slug]}</div></div></section>
<section class="section section-alt"><div class="container"><div class="section-head"><div><div class="kicker">More tools</div><h2>Keep planning.</h2></div></div><div class="grid-3">${more.map(t => `<a class="tool-card" href="/tools/${t.slug}/"><span class="feature-eyebrow">${esc(t.kicker)}</span><h3>${esc(t.name)}</h3><p>${esc(t.short)}</p></a>`).join('')}</div></div></section>`;
  return `<!doctype html><html lang="en">${head({ title: `${tool.name} | Dikshan Gautam`, description: tool.desc, url, schemas })}<body>
<!-- SITE-GENERATED: tool/${tool.slug} -->
${pageShell({ active: 'tools', body, scripts: ['tools.js'] })}</body></html>`;
};

export const toolsHub = () => {
  const url = absoluteUrl('/tools/'); const crumbItems = [{ name: 'Home', url: '/' }, { name: 'Tools', url: '/tools/' }];
  const schemas = [breadcrumbSchema(crumbItems), { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Education tools and calculators', url, isPartOf: WEBSITE_REF, mainEntity: { '@type': 'ItemList', itemListElement: TOOLS.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, url: absoluteUrl(`/tools/${t.slug}/`) })) } }];
  const body = `${heroBlock({ crumbHtml: crumbs(crumbItems), kicker: 'Tools', h1: 'Calculators and planners for students.', lede: 'Free tools that run in your browser. Nothing you type is sent to a server.' })}
<section class="section"><div class="container"><div class="grid-3">${TOOLS.map(t => `<a class="tool-card reveal" href="/tools/${t.slug}/"><span class="feature-eyebrow">${esc(t.kicker)}</span><h2>${esc(t.name)}</h2><p>${esc(t.desc)}</p><span class="feature-link">Open tool ↗</span></a>`).join('')}</div></div></section>`;
  return `<!doctype html><html lang="en">${head({ title: 'Education Tools & Calculators for Nepali Students | Dikshan Gautam', description: 'Free tools for students in Nepal: course comparison, college finder, GPA calculator, education loan EMI, currency and land converters, and a study-abroad planner.', url, schemas })}<body>
<!-- SITE-GENERATED: tools-hub -->
${pageShell({ active: 'tools', body })}</body></html>`;
};
