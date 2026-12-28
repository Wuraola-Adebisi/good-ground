# Good Ground

Good Ground is a housing decision workspace for people comparing places to live.

It starts with the practical work renters need to do before committing: recording property details, documenting what they observe, understanding upfront and recurring costs, tracking unanswered questions, and comparing options side by side.

## Product principles

- Evidence and transparency over opaque property scores.
- Help people assess places they have found anywhere; do not depend on a listings marketplace.
- Separate upfront cash, recurring charges, and refundable deposits.
- An unchecked item is not a passing result.
- Make uncertainty visible. Do not imply that a checklist, automated analysis, or user report certifies a property, person, document, or neighbourhood.

## Current foundation

The current codebase is the first Good Ground foundation, carried forward from Before You Rent. It includes a public move-in cost calculator whose figures carry into a new property, guided property checks with a note on each check, property records, cost breakdowns, notes, photo evidence, follow-up questions, tailored checks, comparison, monthly housing budget checks, local data storage, export/import, and optional cloud backup infrastructure.

## Stack

React, TypeScript, Vite, IndexedDB (`idb`), and Lucide icons. Optional cloud backup uses Amazon Cognito, API Gateway HTTP API, AWS Lambda, and a private Amazon S3 bucket.

## Local development

```bash
npm install
npm run dev
```

## Development direction

Good Ground will grow from a rental inspection companion into a renter-side housing intelligence product. The current workspace supports property source and contact records, decision status tracking, inspection checklists, photo evidence, a dated evidence register for documents, links, and written records, deterministic text-term matching for `.txt` and PDF attachments, including OCR for scanned pages, cost breakdowns, monthly budget checks, and side-by-side comparisons. Text matching identifies possible rent, deposit, fee, payment, obligation, restriction, notice, and maintenance references with source line numbers for text files and page numbers for PDFs. Searchable PDF text is extracted directly; pages without a text layer can be rendered and OCR-processed in English in the browser. OCR uses Tesseract.js and downloads its engine and English language data from jsDelivr on first use; the PDF contents remain in the browser. OCR is limited to 20 pages per document, while PDF processing is limited to 200 pages and 250,000 extracted characters. OCR may misread names, numbers, and dates, so every result must be checked against the original page. Word files can be stored as evidence but are not parsed yet. Matches are grouped by topic in the evidence register while retaining each original excerpt and line or page reference. Groups are a navigation aid, not a summary or legal conclusion. Matches are not legal interpretation or document verification. Verification and neighbourhood intelligence will only be introduced when reliable data sources and operational processes support them.

## Fonts and site URL

The interface uses Geist and Geist Mono, self-hosted from `public/fonts` under the SIL Open Font License (see `GEIST-LICENSE.txt`). The subsets cover Latin, Latin Extended (including the naira sign) and Vietnamese (which includes the Yoruba letters). There are no photographs; visuals are line drawings and product views built in code.

Production SEO defaults to `https://www.findgoodgrounds.com`; set `SITE_URL` in Vercel only if the canonical domain changes. The production build emits crawlable HTML for the homepage, inspection checklist, contact, privacy and terms routes, unique route metadata, JSON-LD structured data, a sitemap and robots directives. The interactive `/app` workspace is marked `noindex` but remains crawlable so search engines can read that directive. `npm run build` runs `scripts/verify-seo.mjs` to check generated HTML, canonical URLs, structured data, robots, sitemap, the 404 page and the security contact file. Vercel applies HSTS, clickjacking and MIME-sniffing protections, a restrictive referrer policy, and explicit noindex response headers to the private workspace. GitHub Actions audits dependencies on every push and pull request; Dependabot checks npm packages and workflow actions weekly. Vulnerability findings at high severity or above fail CI. See [SECURITY.md](SECURITY.md) for private vulnerability reporting and supported-version guidance.
