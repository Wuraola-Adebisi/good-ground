import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const outputDir = join(process.cwd(), 'dist');
const template = await readFile(join(outputDir, 'index.html'), 'utf8');

const pages = {
  '/inspection-checklist': {
    file: 'inspection-checklist.html',
    title: 'Rental viewing checklist for Nigeria | Good Ground',
    description: 'Use this practical rental viewing checklist to review building condition, water, electricity, surroundings, security, and tenancy paperwork.',
    robots: 'index, follow, max-image-preview:large',
  },
  '/contact': {
    file: 'contact.html',
    title: 'Contact Good Ground',
    description: 'Email hello@findgoodgrounds.com with questions, feedback or bug reports about Good Ground.',
    robots: 'index, follow, max-image-preview:large',
  },
  '/privacy': {
    file: 'privacy.html',
    title: 'Privacy policy | Good Ground',
    description: 'Understand how Good Ground handles locally stored property details, inspection notes, photos, and exported backups.',
    robots: 'index, follow, max-image-preview:large',
  },
  '/terms': {
    file: 'terms.html',
    title: 'Terms of use | Good Ground',
    description: 'Read the terms, intended use, and limitations of the Good Ground rental decision-support tool.',
    robots: 'index, follow, max-image-preview:large',
  },
  '/app': {
    file: 'app.html',
    title: 'Your housing workspace | Good Ground',
    description: 'Organise property details, inspection checks, costs, questions, photo evidence, and monthly housing budget comparisons.',
    robots: 'noindex, nofollow, noarchive',
  },
};

function escapeAttribute(value) {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

const origin = (template.match(/<link rel="canonical" href="([^"]*?)\/?"/) || [])[1] || '';

for (const [route, page] of Object.entries(pages)) {
  const title = escapeAttribute(page.title);
  const description = escapeAttribute(page.description);
  let html = template;
  html = html.replace(/<title>[^<]*<\/title>/, '<title>' + title + '</title>');
  html = html.replace(/(<meta name="description" content=")[^"]*(" \/>)/, '$1' + description + '$2');
  html = html.replace(/(<meta name="robots" content=")[^"]*(" \/>)/, '$1' + page.robots + '$2');
  html = html.replace(/(<meta name="googlebot" content=")[^"]*(" \/>)/, '$1' + page.robots + '$2');
  html = html.replace(/(<meta property="og:title" content=")[^"]*(" \/>)/, '$1' + title + '$2');
  html = html.replace(/(<meta property="og:description" content=")[^"]*(" \/>)/, '$1' + description + '$2');
  html = html.replace(/(<meta name="twitter:title" content=")[^"]*(" \/>)/, '$1' + title + '$2');
  html = html.replace(/(<meta name="twitter:description" content=")[^"]*(" \/>)/, '$1' + description + '$2');
  if (origin) {
    html = html.replace(/(<link rel="canonical" href=")[^"]*(")/, '$1' + origin + route + '$2');
    html = html.replace(/(<meta property="og:url" content=")[^"]*(")/, '$1' + origin + route + '$2');
  }
  await writeFile(join(outputDir, page.file), html, 'utf8');
}

if (origin) {
  const urls = ['/', ...Object.keys(pages).filter((route) => pages[route].robots.startsWith('index'))];
  const body = urls.map((route) => '  <url><loc>' + origin + (route === '/' ? '/' : route) + '</loc></url>').join('\n');
  await writeFile(join(outputDir, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + body + '\n</urlset>\n', 'utf8');
  await writeFile(join(outputDir, 'robots.txt'), 'User-agent: *\nAllow: /\nDisallow: /app\n\nSitemap: ' + origin + '/sitemap.xml\n', 'utf8');
}

console.log('Generated static SEO entry points for: ' + Object.keys(pages).join(', '));
