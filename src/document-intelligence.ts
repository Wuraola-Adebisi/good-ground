import type { DocumentTermCategory, DocumentTermFinding } from './types';

const rules: Array<{ category: DocumentTermCategory; pattern: RegExp }> = [
  { category: 'rent', pattern: /\b(?:rent|rental amount|monthly rent|annual rent)\b/i },
  { category: 'deposit', pattern: /\b(?:caution deposit|security deposit|damage deposit|refundable deposit|deposit)\b/i },
  { category: 'fee', pattern: /\b(?:agency fee|legal fee|agreement fee|service charge|management fee|commission|non-refundable|administrative fee)\b/i },
  { category: 'payment_date', pattern: /\b(?:payable|due date|due (?:before|on|by|within)|payment date|on or before|in advance|within \d+ days|payment shall be made)\b/i },
  { category: 'obligation', pattern: /\b(?:(?:shall|must)\b(?!\s+not\b)|required to|responsible for|undertake|is obliged to)\b/i },
  { category: 'restriction', pattern: /\b(?:must not|shall not|not permitted|prohibited|no pets|subletting|sublet|alterations)\b/i },
  { category: 'notice', pattern: /\b(?:notice period|days'? notice|weeks'? notice|months'? notice|termination|terminate|renewal|vacate)\b/i },
  { category: 'maintenance', pattern: /\b(?:repairs?|maintenance|maintain|plumbing|electrical works|structural)\b/i },
];

export function extractDocumentTerms(text: string, extractedAt = new Date().toISOString()) {
  const normalised = text.replace(/\r\n?/g, '\n');
  const maxCharacters = 250_000;
  const truncated = normalised.length > maxCharacters;
  const source = truncated ? normalised.slice(0, maxCharacters) : normalised;
  const findings: DocumentTermFinding[] = [];
  const seen = new Set<string>();
  const lines = source.split('\n');
  for (let index = 0; index < lines.length && findings.length < 200; index++) {
    const excerpt = lines[index].trim().replace(/\s+/g, ' ');
    if (!excerpt || excerpt.length < 5) continue;
    for (const rule of rules) {
      if (!rule.pattern.test(excerpt)) continue;
      const key = rule.category + ':' + index;
      if (seen.has(key)) continue;
      seen.add(key);
      findings.push({
        id: key,
        category: rule.category,
        excerpt: excerpt.slice(0, 600),
        sourceReference: { kind: 'line', startLine: index + 1, endLine: index + 1 },
        matchType: 'keyword_match',
      });
    }
  }
  return { version: 1 as const, extractedAt, sourceMimeType: 'text/plain' as const, truncated, findings };
}

export function findingsForPdfPage(text: string, pageNumber: number, extractedAt: string, fromOcr = false): DocumentTermFinding[] {
  return extractDocumentTerms(text, extractedAt).findings.map(finding => ({
    ...finding,
    id: 'page-' + pageNumber + ':' + (fromOcr ? 'ocr:' : '') + finding.id,
    sourceReference: { kind: 'page' as const, page: pageNumber },
    matchType: fromOcr ? 'ocr_keyword_match' as const : 'keyword_match' as const,
  }));
}

const categoryOrder: DocumentTermCategory[] = [
  'rent', 'deposit', 'fee', 'payment_date', 'obligation', 'restriction', 'notice', 'maintenance',
];

export function groupDocumentFindings(findings: DocumentTermFinding[]): Array<[DocumentTermCategory, DocumentTermFinding[]]> {
  const grouped = new Map<DocumentTermCategory, DocumentTermFinding[]>();
  for (const finding of findings) {
    const matches = grouped.get(finding.category) ?? [];
    matches.push(finding);
    grouped.set(finding.category, matches);
  }
  return categoryOrder
    .filter(category => grouped.has(category))
    .map(category => [category, grouped.get(category)!]);
}
