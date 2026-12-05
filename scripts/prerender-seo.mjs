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
    description: 'Find product information and ways to get in touch with Good Ground.',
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
  await writeFile(join(outputDir, page.file), html, 'utf8');
}

console.log('Generated static SEO entry points for: ' + Object.keys(pages).join(', '));
