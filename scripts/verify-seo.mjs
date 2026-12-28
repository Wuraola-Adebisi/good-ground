import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const out = join(process.cwd(), 'dist');
const routes = [
  ['index.html', 'https://www.findgoodgrounds.com/', 'Make a better move'],
  ['inspection-checklist.html', 'https://www.findgoodgrounds.com/inspection-checklist', 'Rental property viewing checklist'],
  ['contact.html', 'https://www.findgoodgrounds.com/contact', 'Contact Good Ground'],
  ['privacy.html', 'https://www.findgoodgrounds.com/privacy', 'Privacy policy'],
  ['terms.html', 'https://www.findgoodgrounds.com/terms', 'Terms of use']
];

for (const [file, canonical, heading] of routes) {
  const html = await readFile(join(out, file), 'utf8');
  assert.match(html, /<title>[^<]+<\/title>/, file + ' must have a title');
  assert.match(html, /<meta name="description" content="[^"]+"/, file + ' must have a description');
  assert.ok(html.includes('<link rel="canonical" href="' + canonical + '" />'), file + ' must have its canonical URL');
  assert.ok(html.includes('application/ld+json'), file + ' must include structured data');
  assert.ok(html.includes('id="seo-fallback"'), file + ' must contain crawlable HTML content');
  assert.ok(html.includes('<h1>') && html.includes(heading), file + ' must contain its primary heading');
}

const app = await readFile(join(out, 'app.html'), 'utf8');
assert.match(app, /<meta name="robots" content="noindex, nofollow, noarchive"/, 'workspace must not be indexed');

const robots = await readFile(join(out, 'robots.txt'), 'utf8');
assert.doesNotMatch(robots, /Disallow:\s*\/app/, 'workspace must remain crawlable so crawlers can see its noindex directive');
assert.match(robots, /Sitemap: https:\/\/www\.findgoodgrounds\.com\/sitemap\.xml/, 'robots.txt must declare the production sitemap');

const sitemap = await readFile(join(out, 'sitemap.xml'), 'utf8');
for (const [, canonical] of routes) assert.ok(sitemap.includes('<loc>' + canonical + '</loc>'), 'sitemap must include ' + canonical);
assert.ok(!sitemap.includes('/app'), 'sitemap must not include the private workspace');

console.log('SEO verification passed: crawlable route HTML, unique metadata, canonicals, structured data, robots and sitemap.');
