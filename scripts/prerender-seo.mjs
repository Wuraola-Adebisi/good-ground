import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const out = join(process.cwd(), 'dist');
const template = await readFile(join(out, 'index.html'), 'utf8');
const origin = (process.env.SITE_URL || 'https://www.findgoodgrounds.com').replace(/\/+$/, '');
const email = 'hello@findgoodgrounds.com';
const image = origin + '/og-image.png';
const today = new Date().toISOString().slice(0, 10);

const pages = {
  '/': {
    file: 'index.html', title: 'Good Ground | Make a better move with the full picture',
    description: 'Assess rental properties, record inspection evidence, understand upfront and recurring costs, and compare housing options with Good Ground.',
    robots: 'index, follow, max-image-preview:large',
    body: '<section><p class="eyebrow">A clearer way to choose where you live</p><h1>Make a better move, with the full picture.</h1><p class="lead">Compare the real cost of a place, keep your observations and unanswered questions together, and make a more informed rental decision.</p><p><a href="/app?start=property">Open your housing workspace</a> · <a href="/inspection-checklist">View the rental inspection checklist</a></p></section><section><h2>One place for the details that matter</h2><p>Good Ground is a renter-side housing decision workspace. It helps you organise information gathered while viewing places, understand what moving in will actually cost, and compare options without losing the details behind each decision.</p><ul><li><strong>Inspect and record:</strong> Practical checks for building condition, damp, visible cracks, water supply, electricity, ventilation, surroundings, access, security and tenancy details.</li><li><strong>Keep evidence together:</strong> Inspection responses, notes, photos, documents, links and written records in a dated evidence register.</li><li><strong>Understand the full cost:</strong> Separate rent, one-off fees, refundable deposits and recurring charges. Estimate upfront cash and compare monthly housing costs with a budget.</li><li><strong>Compare places:</strong> Review costs, observations, concerns and unanswered questions side by side.</li><li><strong>Review documents:</strong> Find potentially relevant terms in supported text and PDF records, with source references to help check the original.</li></ul></section><section><h2>How Good Ground works</h2><ol><li><strong>Add a place.</strong> Record its address, rent, property details, viewing date and source.</li><li><strong>Look closely.</strong> Use practical checks, save observations and flag anything that needs another look.</li><li><strong>Count the cost.</strong> Record upfront payments, deposits and recurring charges instead of relying on rent alone.</li><li><strong>Compare your options.</strong> Bring financial details and inspection records together before deciding.</li></ol></section><section><h2>Built around evidence, not property scores</h2><p>Good Ground does not turn incomplete information into a reassuring score. An unchecked item remains unknown. A concern stays visible. You can see what you recorded and what still needs an answer.</p><p>Property records are stored in your browser on the device you use. You can export a backup and restore it later. Records do not automatically sync between devices, and the workspace does not require an account.</p></section><section><h2>Frequently asked questions</h2><h3>Does Good Ground find properties for me?</h3><p>No. It helps you assess and compare places you have already found. It is not a property marketplace or agent directory.</p><h3>Does it verify a landlord or certify a property as safe?</h3><p>No. It helps organise observations and questions. It cannot verify identity, ownership, authority to rent or hidden building defects.</p><h3>What costs can I record?</h3><p>Rent, one-off fees, refundable deposits and recurring charges, then compare the monthly total with your housing budget.</p><h3>Where is my information stored?</h3><p>Records are saved in the browser on the device you use. They do not automatically move between devices. You can download and restore a backup.</p></section>'
  },
  '/inspection-checklist': {
    file: 'inspection-checklist.html', title: 'Rental viewing checklist for Nigeria | Good Ground',
    description: 'A practical rental viewing checklist for assessing building condition, damp, cracks, water, electricity, ventilation, access, security and tenancy details.',
    robots: 'index, follow, max-image-preview:large',
    body: '<section><p class="eyebrow">A practical viewing companion</p><h1>Rental property viewing checklist</h1><p class="lead">A structured way to look more closely at a rental, record what you can verify and keep follow-up questions visible.</p><p><a href="/app?start=property">Save your checks to a property</a> · <a href="/">Learn about Good Ground</a></p></section><section><h2>Building condition</h2><ul><li>Look for visible cracks, damp patches, mould, peeling paint and signs of water damage.</li><li>Check doors, windows, locks, floors, ceilings, stairs and shared areas.</li><li>Ask about recent repairs and recurring maintenance issues.</li></ul></section><section><h2>Water, electricity and ventilation</h2><ul><li>Test water availability and pressure where possible; ask about the source and storage.</li><li>Check sockets, switches, lighting and visible electrical fittings. Use a qualified electrician for technical checks.</li><li>Assess natural light, airflow, ventilation and drainage.</li></ul></section><section><h2>Surroundings, access and security</h2><ul><li>Consider road access, transport, noise, flooding indicators and nearby shared spaces.</li><li>Ask how access is controlled and what security arrangements are actually provided.</li><li>If possible, revisit at a different time to understand changing noise, traffic and activity.</li></ul></section><section><h2>Costs and tenancy details</h2><ul><li>Get a written breakdown of rent, agency, legal, caution, service and other charges.</li><li>Confirm which deposits are refundable, deduction conditions and the refund process.</li><li>Review the tenancy agreement, payment recipient, repair responsibilities, notice period and renewal terms.</li><li>Independently confirm the identity and authority of the person offering the property.</li></ul></section><section><h2>Record what you know and what you do not</h2><p>Mark a check only when you have actually looked into it. Record concerns and questions for follow-up. If you cannot verify something during the viewing, leave it unknown rather than treating it as a pass.</p><p>This checklist is an organisational aid, not a professional building inspection, legal review, identity check or property safety certification. Consider qualified professionals for technical or legal assessments.</p><p><a href="/app?start=property">Open Good Ground to create a property record</a></p></section>'
  },
  '/contact': {
    file: 'contact.html', title: 'Contact Good Ground',
    description: 'Contact Good Ground with product questions, feedback or questions about the rental inspection and housing decision workspace.',
    robots: 'index, follow, max-image-preview:large',
    body: '<section><p class="eyebrow">Get in touch</p><h1>Contact Good Ground</h1><p class="lead">Questions or feedback about the product or the rental decision workspace?</p><p>Email <a href="mailto:' + email + '">' + email + '</a>.</p><p>Good Ground helps you organise your own research and records. It does not provide property verification, legal advice or professional building inspections.</p><p><a href="/">Return to Good Ground</a></p></section>'
  },
  '/privacy': {
    file: 'privacy.html', title: 'Privacy policy | Good Ground',
    description: 'Read how Good Ground handles property details, inspection notes, costs, photos, evidence records and exported backups.',
    robots: 'index, follow, max-image-preview:large',
    body: '<section><p class="eyebrow">Good Ground · Privacy</p><h1>Privacy policy</h1><p class="updated">Last updated: 28 December 2026</p><p class="lead">This policy explains how the current Good Ground workspace handles information you enter.</p><h2>Information you enter</h2><p>You may enter property names and addresses, rent and fee details, inspection responses, notes, questions, photos and evidence records.</p><h2>Where records are stored</h2><p>Property records are stored in your browser on the device you use. You can use the workspace without creating an account. Records do not automatically sync between devices. Clearing browser data or storage failures may remove local records.</p><h2>Backups and attachments</h2><p>You can export a backup and restore it later. Backup files may contain addresses, personal notes, costs and photos. Keep them somewhere private and delete copies you no longer need.</p><h2>Website services</h2><p>The website is hosted by Vercel, which may receive basic technical information when your browser loads the site. Fonts are served from this site. If you use OCR on a scanned PDF, your browser may download the recognition engine and language data from jsDelivr; the document itself is processed in your browser. The app does not use analytics to track how you use it.</p><h2>Your choices</h2><p>Use the workspace data controls to export or delete local records. Only enter information you are comfortable storing in the browser you use. For website-level privacy questions, contact <a href="mailto:' + email + '">' + email + '</a>.</p><h2>Data protection</h2><p>Depending on applicable law and the circumstances, you may have rights relating to access, correction, deletion, restriction or objection. Find information about data protection in Nigeria through the <a href="https://ndpc.gov.ng/" rel="noopener noreferrer">Nigeria Data Protection Commission</a>.</p><h2>Changes</h2><p>This policy may be updated as the product develops. The date above indicates the latest revision.</p></section>'
  },
  '/terms': {
    file: 'terms.html', title: 'Terms of use | Good Ground',
    description: 'Read the terms, intended use and limitations of the Good Ground rental decision-support workspace.',
    robots: 'index, follow, max-image-preview:large',
    body: '<section><p class="eyebrow">Good Ground · Terms</p><h1>Terms of use</h1><p class="updated">Last updated: 28 December 2026</p><p class="lead">Good Ground is a decision-support workspace for people considering residential rentals. By using it, you agree to these terms.</p><h2>Informational use only</h2><p>The workspace helps you organise observations, questions, evidence and cost estimates. It does not provide property inspection, engineering, legal, financial or real-estate agency services.</p><h2>No verification or guarantee</h2><p>Good Ground does not verify landlords, agents, ownership, authority to rent, documents, payment recipients or property safety. Checklist responses reflect your own observations and are not professional assessments. The absence of a recorded concern does not mean a property is safe or suitable.</p><h2>Your decisions and records</h2><p>You are responsible for checking information independently, seeking qualified advice where appropriate, deciding whether to proceed with a rental and keeping exported backup files secure.</p><h2>Availability and data</h2><p>The workspace is provided on an as-available basis. Features may change. Local browser data may be lost because of device, browser or storage issues. Do not rely on the workspace as the only copy of important information.</p><h2>Acceptable use</h2><p>Do not use Good Ground unlawfully or to store information you do not have permission to collect.</p><h2>Contact</h2><p>Questions about these terms can be sent to <a href="mailto:' + email + '">' + email + '</a>.</p></section>'
  },
  '/app': {
    file: 'app.html', title: 'Your housing workspace | Good Ground',
    description: 'Organise property details, inspection checks, costs, questions, photo evidence and monthly housing budget comparisons.',
    robots: 'noindex, nofollow, noarchive',
    body: '<section><h1>Your housing workspace</h1><p>Good Ground needs JavaScript to open your interactive property records. Enable JavaScript and reload this page to continue.</p><p><a href="/">Read about Good Ground</a> · <a href="/privacy">Privacy policy</a> · <a href="/terms">Terms of use</a></p></section>'
  }
};

const esc = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
function meta(html, key, value, attr) {
  const re = new RegExp('(<meta ' + attr + '="' + key + '"[^>]*content=")[^"]*(" ?/?>)', 'i');
  return html.replace(re, '$1' + esc(value) + '$2');
}
function jsonLd(route, page, canonical) {
  const graph = [
    { '@type': 'Organization', '@id': origin + '/#organization', name: 'Good Ground', url: origin + '/', email, logo: { '@type': 'ImageObject', url: image } },
    { '@type': 'WebSite', '@id': origin + '/#website', url: origin + '/', name: 'Good Ground', publisher: { '@id': origin + '/#organization' }, inLanguage: 'en-NG' },
    { '@type': 'SoftwareApplication', '@id': origin + '/#application', name: 'Good Ground', url: origin + '/', applicationCategory: 'LifestyleApplication', operatingSystem: 'Any device with a modern web browser', inLanguage: 'en-NG', description: 'A housing decision workspace that helps renters assess properties, organise inspection evidence, understand costs and compare places.', isAccessibleForFree: true, image, publisher: { '@id': origin + '/#organization' }, featureList: ['Guided property checks', 'Upfront and recurring cost breakdowns', 'Property comparison', 'Monthly housing budget comparison', 'Inspection notes and photo evidence', 'Evidence register and document text matching', 'Local data export and import'] },
    { '@type': route === '/contact' ? 'ContactPage' : 'WebPage', '@id': canonical + '#webpage', url: canonical, name: page.title, description: page.description, isPartOf: { '@id': origin + '/#website' }, about: { '@id': origin + '/#application' }, inLanguage: 'en-NG', dateModified: today }
  ];
  if (route === '/') graph.push({ '@type': 'FAQPage', '@id': origin + '/#faq', mainEntity: [
    { '@type': 'Question', name: 'Does Good Ground find properties for me?', acceptedAnswer: { '@type': 'Answer', text: 'No. Good Ground helps you assess and compare places you have already found. It is not a property marketplace or agent directory.' } },
    { '@type': 'Question', name: 'Does Good Ground verify a landlord or certify a property as safe?', acceptedAnswer: { '@type': 'Answer', text: 'No. It helps organise observations and questions. It cannot verify identity, ownership, authority to rent or hidden building defects.' } },
    { '@type': 'Question', name: 'What costs can I record?', acceptedAnswer: { '@type': 'Answer', text: 'Rent, one-off fees, refundable deposits and recurring charges can be recorded and compared with a housing budget.' } },
    { '@type': 'Question', name: 'Where is my information stored?', acceptedAnswer: { '@type': 'Answer', text: 'Records are saved in the browser on the device you use. They do not automatically move between devices. You can download and restore a backup.' } }
  ] });
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}
function render(route, page) {
  const canonical = origin + (route === '/' ? '/' : route);
  let html = template;
  html = html.replace(/<title>[\s\S]*?<\/title>/i, '<title>' + esc(page.title) + '</title>');
  html = meta(html, 'description', page.description, 'name');
  html = meta(html, 'robots', page.robots, 'name');
  html = meta(html, 'googlebot', page.robots, 'name');
  html = meta(html, 'og:title', page.title, 'property');
  html = meta(html, 'og:description', page.description, 'property');
  html = meta(html, 'og:url', canonical, 'property');
  html = meta(html, 'og:image', image, 'property');
  html = meta(html, 'twitter:title', page.title, 'name');
  html = meta(html, 'twitter:description', page.description, 'name');
  html = meta(html, 'twitter:image', image, 'name');
  html = html.replace(/<link rel="canonical" href="[^"]*" \/>/i, '<link rel="canonical" href="' + esc(canonical) + '" />');
  html = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/i, '<script type="application/ld+json">' + jsonLd(route, page, canonical) + '</script>');
  const fallback = '<div id="seo-fallback"><style>#seo-fallback{max-width:860px;margin:0 auto;padding:32px 24px 64px;font:16px/1.7 system-ui,-apple-system,"Segoe UI",sans-serif;color:#20251f}#seo-fallback a{color:#245c46;text-underline-offset:3px}#seo-fallback h1{font-size:clamp(2.2rem,6vw,4.5rem);line-height:1.08;letter-spacing:-.045em;max-width:780px}#seo-fallback h2{margin-top:2.5rem;font-size:1.6rem}#seo-fallback h3{margin-top:1.5rem;font-size:1.1rem}#seo-fallback .lead{font-size:1.2rem;max-width:720px;color:#4e574f}#seo-fallback .eyebrow,#seo-fallback .updated{font-size:.82rem;letter-spacing:.08em;text-transform:uppercase;color:#657267}#seo-fallback section{margin:2rem 0}#seo-fallback li{margin:.45rem 0}#seo-fallback footer{border-top:1px solid #e5e9e4;margin-top:4rem;padding-top:1.5rem;font-size:.9rem;color:#657267}#seo-fallback nav{display:flex;flex-wrap:wrap;gap:1rem;padding-bottom:1rem;border-bottom:1px solid #e5e9e4}#seo-fallback .brand{font-weight:700;margin-right:auto;color:inherit;text-decoration:none}</style><header><nav aria-label="Main navigation"><a class="brand" href="/">Good Ground</a><a href="/inspection-checklist">Inspection checklist</a><a href="/contact">Contact</a><a href="/app">Open workspace</a></nav></header><main>' + page.body + '</main><footer><p>Good Ground · Make a better move, with the full picture.</p><p><a href="/privacy">Privacy policy</a> · <a href="/terms">Terms of use</a> · <a href="/contact">Contact</a></p><p>Decision support, not a property safety certification or legal service.</p></footer></div>';
  if (html.includes('<div id="seo-fallback">')) {
    html = html.replace(/<div id="seo-fallback">[\\s\\S]*?<\\/div>/, fallback);
  } else {
    html = html.replace('<div id="root"></div>', fallback + '\\n    <div id="root"></div>');
  }
  html = html.replace('<noscript>Good Ground needs JavaScript to run. Please turn it on in your browser settings.</noscript>', '<noscript><p>Good Ground provides property information and a rental viewing guide. JavaScript is required for the interactive housing workspace.</p></noscript>');
  return html;
}
for (const [route, page] of Object.entries(pages)) await writeFile(join(out, page.file), render(route, page), 'utf8');
const indexable = Object.entries(pages).filter(([, page]) => page.robots.startsWith('index')).map(([route]) => route);
const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + indexable.map(route => '  <url><loc>' + origin + (route === '/' ? '/' : route) + '</loc><lastmod>' + today + '</lastmod></url>').join('\n') + '\n</urlset>\n';
await writeFile(join(out, 'sitemap.xml'), sitemap, 'utf8');
await writeFile(join(out, 'robots.txt'), 'User-agent: *\nAllow: /\n\nSitemap: ' + origin + '/sitemap.xml\n', 'utf8');
console.log('Generated crawlable HTML, route metadata, structured data, sitemap and robots.txt.');
