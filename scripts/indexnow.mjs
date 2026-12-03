// Notify IndexNow search engines (Bing, Yandex, Seznam, Naver...) that URLs are new or changed.
// Runs after deploy in GitHub Actions. Never fails the deploy.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { INDEXNOW_KEY } from './lib/config.mjs';

const SITE = 'https://dikshangautam.com.np';
const sitemap = fs.readFileSync(fileURLToPath(new URL('../sitemap.xml', import.meta.url)), 'utf8');
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
try {
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: new URL(SITE).host, key: INDEXNOW_KEY, keyLocation: `${SITE}/${INDEXNOW_KEY}.txt`, urlList })
  });
  console.log(`IndexNow: submitted ${urlList.length} URLs, HTTP ${res.status}`);
} catch (e) {
  console.log('IndexNow request failed (ignored):', e.message);
}
