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

const homepage = await readFile(join(out, 'index.html'), 'utf8');
assert.match(homepage, /Good Ground is a renter-side housing decision workspace/, 'homepage must explain the product before JavaScript runs');
assert.match(homepage, /Inspection responses, notes, photos, documents, links and written records/, 'homepage must describe the evidence people can keep together');
assert.match(homepage, /Estimate upfront cash and compare monthly housing costs with a budget/, 'homepage must explain the cost tools');
assert.match(homepage, /Frequently asked questions/, 'homepage must answer common product questions in static HTML');
assert.doesNotMatch(homepage, /JavaScript is required for the interactive housing workspace/, 'homepage must not present a JavaScript-required message as its only explanation');

const packageJson = JSON.parse(await readFile(join(process.cwd(), 'package.json'), 'utf8'));
assert.match(packageJson.scripts.build, /node scripts\/prerender-seo\.mjs/, 'the full build must generate static route content before deployment');

const app = await readFile(join(out, 'app.html'), 'utf8');
assert.match(app, /<meta name="robots" content="noindex, nofollow, noarchive"/, 'workspace must not be indexed');

const robots = await readFile(join(out, 'robots.txt'), 'utf8');
assert.doesNotMatch(robots, /Disallow:\s*\/app/, 'workspace must remain crawlable so crawlers can see its noindex directive');
assert.match(robots, /Sitemap: https:\/\/www\.findgoodgrounds\.com\/sitemap\.xml/, 'robots.txt must declare the production sitemap');

const notFound = await readFile(join(out, '404.html'), 'utf8');
assert.match(notFound, /<meta name="robots" content="noindex, nofollow"/, '404 page must not be indexed');
assert.match(notFound, /<h1>This page isn't here\.<\/h1>/, '404 page must explain the missing route');

const security = await readFile(join(out, '.well-known', 'security.txt'), 'utf8');
assert.match(security, /^Contact: mailto:hello@findgoodgrounds\.com/m, 'security.txt must publish a contact');
assert.match(security, /^Expires: \d{4}-\d{2}-\d{2}T/m, 'security.txt must have an expiry');
assert.match(security, /^Canonical: https:\/\/www\.findgoodgrounds\.com\/\.well-known\/security\.txt/m, 'security.txt must identify its canonical URL');

const sitemap = await readFile(join(out, 'sitemap.xml'), 'utf8');
for (const [, canonical] of routes) assert.ok(sitemap.includes('<loc>' + canonical + '</loc>'), 'sitemap must include ' + canonical);
assert.ok(!sitemap.includes('/app'), 'sitemap must not include the private workspace');

console.log('SEO verification passed: crawlable route HTML, unique metadata, canonicals, structured data, robots and sitemap.');
