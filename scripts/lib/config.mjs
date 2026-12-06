// Central site configuration. Edit here, not inside templates.
import { SITE_URL } from './util.mjs';

export const SITE_NAME = 'Dikshan Gautam';
// Search & analytics hooks. Leave empty until you have the real values; nothing is injected while a value is empty.
//   googleVerification : Google Search Console > Settings > Ownership verification > HTML tag > the content="..." value
//   bingVerification   : Bing Webmaster Tools > Verify ownership > HTML meta tag > the content="..." value
//   ga4                : Google Analytics 4 measurement ID, like G-XXXXXXXXXX
// If you add ga4, also update content/pages/privacy-policy.md (it currently says no analytics are used).
export const ANALYTICS = { googleVerification: '', bingVerification: '', ga4: '' };
export const SITE_TAGLINE = 'Independent education guide for Nepal';
export const EMAIL = 'hello@dikshangautam.com.np';
export const PERSON_ID = `${SITE_URL}/#person`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
export const INDEXNOW_KEY = '9c5efa08f47580782a1be9dae231b110';
// Pages with fewer words than this stay reachable but are kept out of search indexes and the sitemap until written properly.
export const MIN_INDEX_WORDS = 150;
export const OG_DEFAULT = '/media/og-default.png';
export const BLOG_FALLBACK = 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=2400&q=88';

export const AUTHOR = { '@type': 'Person', '@id': PERSON_ID, name: SITE_NAME, url: `${SITE_URL}/about/` };
export const WEBSITE_REF = { '@type': 'WebSite', '@id': WEBSITE_ID, url: `${SITE_URL}/`, name: `${SITE_NAME}: Education Guide for Nepal` };

export const SECTION_CONFIG = [
  { slug: 'colleges-universities', name: 'Colleges & Universities', kicker: 'Institutions', title: 'Colleges & universities in Nepal.',
    description: 'Research +2 institutions and bachelor colleges and universities before you shortlist where to study.',
    image: 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=2400&q=88' },
  { slug: 'academic-courses', name: 'Academic Courses', kicker: 'Courses', title: 'Academic courses in Nepal.',
    description: 'Research +2 streams and bachelor courses with clear information about subjects, course structure and next steps.',
    image: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=2400&q=88' },
  { slug: 'career-guidance', name: 'Career Guidance', kicker: 'Direction', title: 'Career guidance for Nepali students.',
    description: 'Research subjects, courses, skills and realistic next steps before choosing a career direction.',
    image: 'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=2400&q=88' },
  { slug: 'skill-courses', name: 'Skill Courses', kicker: 'Skills', title: 'Skill courses for practical learning.',
    description: 'Find practical learning paths for Python, web development, data, digital marketing, design and creative skills.',
    image: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=2400&q=88' },
  { slug: 'study-abroad-guide', name: 'Study Abroad Guide', kicker: 'Destinations', title: 'Study abroad guides for Nepali students.',
    description: 'Research destinations, applications, finances and requirements carefully, then verify current details with official sources.',
    image: 'https://images.unsplash.com/photo-1523482580672-f109ba8cb9be?auto=format&fit=crop&w=2400&q=88' },
  { slug: 'consultancy', name: 'Consultancy', kicker: 'Research', title: 'Education consultancy profiles to research.',
    description: 'Independent profiles that organize what a consultancy says it offers, with official links so you can verify current information yourself.',
    image: 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=2400&q=88' }
];

// Old public Education URLs kept as lightweight redirects.
export const LEGACY_REDIRECTS = {
  'plus-two-neb': '/education/academic-courses/', 'bachelors': '/education/academic-courses/', 'courses': '/education/academic-courses/',
  'study-abroad': '/education/study-abroad-guide/', 'admissions': '/education/', 'scholarships': '/education/'
};

// Student journey. "keys" are content filenames (content/education/<key>.md), so they keep working if a slug is renamed.
export const STAGES = [
  { id: 'after-see', title: 'After SEE', text: 'Choose a +2 stream that matches your subjects and goals.', keys: ['plus-two-science', 'plus-two-management', 'plus-two-humanities', 'plus-two-law'] },
  { id: 'after-plus-two', title: 'After +2', text: "Match a bachelor's degree to your stream, budget and goals.", keys: ['bca', 'bba', 'bsc-csit', 'bit', 'career-after-plus-two'] },
  { id: 'after-bachelors', title: "After your bachelor's", text: 'Work, specialise or study abroad. Compare before you decide.', keys: ['career-after-bachelors', 'how-to-choose-career'] },
  { id: 'abroad', title: 'Studying abroad', text: 'Research destinations, costs and requirements from official sources.', keys: ['study-australia', 'study-canada', 'study-uk', 'study-germany'] },
  { id: 'skills', title: 'Professional skills', text: 'Build practical skills alongside or after your degree.', keys: ['digital-marketing', 'data-analytics', 'web-development', 'python'] }
];

// Pathway explorer: editorial, "commonly considered" options only. Eligibility always depends on the university.
export const PATHWAYS = {
  see: { label: 'After SEE', options: [
    { id: 'science', label: '+2 Science', key: 'plus-two-science' }, { id: 'management', label: '+2 Management', key: 'plus-two-management' },
    { id: 'humanities', label: '+2 Humanities', key: 'plus-two-humanities' }, { id: 'law', label: '+2 Law', key: 'plus-two-law' }] },
  plus2: { label: 'After +2', options: [
    { id: 'science', label: 'Science stream', keys: ['bsc-csit', 'bit', 'be', 'bsc', 'bca', 'barch'] },
    { id: 'management', label: 'Management stream', keys: ['bba', 'bbs', 'bbm', 'bim', 'bhm', 'bca'] },
    { id: 'humanities', label: 'Humanities stream', keys: ['ba', 'bsw', 'bbs', 'bbm', 'bhm'] },
    { id: 'law', label: 'Law stream', keys: ['ba', 'bsw'] }] },
  bachelors: { label: "After a bachelor's", options: [
    { id: 'work', label: 'Start working', keys: ['career-after-bachelors', 'how-to-choose-career'] },
    { id: 'abroad', label: 'Study abroad', keys: ['study-australia', 'study-canada', 'study-uk', 'study-usa', 'study-germany', 'study-new-zealand'] },
    { id: 'skills', label: 'Add a practical skill', keys: ['digital-marketing', 'data-analytics', 'web-development', 'python', 'excel', 'ui-ux', 'video-editing'] }] }
};

export const TOOLS = [
  { slug: 'course-comparison', name: 'Course comparison', short: 'Compare up to three programmes side by side.', kicker: 'Compare', desc: 'Compare academic programmes in Nepal side by side: duration, eligibility, entrance process and study areas, taken from the guides on this site.' },
  { slug: 'college-finder', name: 'College finder', short: 'Search and filter institution profiles.', kicker: 'Find', desc: 'Search and filter colleges and universities profiled on this site by location, affiliation and programmes.' },
  { slug: 'education-pathway', name: 'Education pathway explorer', short: 'See options after SEE, +2 and your bachelor\'s.', kicker: 'Plan', desc: 'An interactive map of commonly considered education pathways after SEE, +2 and a bachelor\'s degree in Nepal.' },
  { slug: 'gpa-percentage-calculator', name: 'GPA & percentage calculator', short: 'Weighted GPA, grade lookup and scale converter.', kicker: 'Calculate', desc: 'Convert percentage to NEB grade points, calculate a credit-weighted GPA and estimate a percentage from any GPA scale, with the assumptions explained.' },
  { slug: 'education-loan-emi-calculator', name: 'Education loan EMI calculator', short: 'Estimate monthly payments and total interest.', kicker: 'Finance', desc: 'Estimate the monthly instalment, total interest and yearly repayment breakdown of an education loan.' },
  { slug: 'currency-converter', name: 'Currency converter', short: 'NPR and major study-abroad currencies.', kicker: 'Finance', desc: 'Convert between NPR and major study-abroad currencies using daily exchange rates, with a manual rate option.' },
  { slug: 'land-measurement-converter', name: 'Land measurement converter', short: 'Ropani, Aana, Bigha, Kattha, Dhur and more.', kicker: 'Convert', desc: 'Convert Ropani, Aana, Paisa, Daam, Bigha, Kattha and Dhur into square feet, square metres, acres and hectares.' },
  { slug: 'study-abroad-planner', name: 'Study abroad planner', short: 'Document checklist and budget estimator.', kicker: 'Plan', desc: 'A document checklist and a budget estimator to organise your study-abroad application and costs.' }
];

export const POLICY_FOOTER = ['editorial-policy', 'research-methodology', 'corrections-policy', 'disclaimer', 'privacy-policy', 'terms-and-conditions'];

// Blog: these categories are "Professional insights"; everything else counts as education knowledge.
export const PRO_CATEGORIES = ['SEO & Search', 'Website', 'Content', 'Digital Marketing', 'Strategy'];

// Show the short description as a visible line under the page title?  (The meta description in <head> is separate and always used for Google.)
// An optional "Subtitle" field in the CMS is always shown when filled in.
export const SHOW_DESCRIPTION_UNDER_TITLE = { blog: false, education: true };
