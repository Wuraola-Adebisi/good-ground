import test from 'node:test';
import assert from 'node:assert/strict';
import { findingsForPdfPage } from '../src/document-intelligence.ts';
import { validateBackupPayload } from '../src/backup.ts';

test('OCR term findings retain the original PDF page and identify OCR as the source', () => {
  const findings = findingsForPdfPage('The tenant shall pay rent of NGN 800,000 before 1 January.', 4, '2026-12-05T12:00:00.000Z', true);
  assert.ok(findings.length > 0);
  assert.ok(findings.every(finding => finding.sourceReference.kind === 'page' && finding.sourceReference.page === 4));
  assert.ok(findings.every(finding => finding.matchType === 'ocr_keyword_match'));
  assert.ok(findings.some(finding => finding.category === 'rent'));
});

test('searchable PDF findings remain distinct from OCR findings', () => {
  const findings = findingsForPdfPage('The refundable deposit is due before move-in.', 2, '2026-12-05T12:00:00.000Z');
  assert.ok(findings.length > 0);
  assert.ok(findings.every(finding => finding.sourceReference.kind === 'page' && finding.sourceReference.page === 2));
  assert.ok(findings.every(finding => finding.matchType === 'keyword_match'));
});

function ocrBackup() {
  return {
    schemaVersion: 1,
    exportedAt: '2026-12-05T12:00:00.000Z',
    properties: [{
      id: 'p1', name: 'Flat A', address: 'Yaba, Lagos', propertyType: 'Flat', bedrooms: 1,
      rentAmount: 1800000, rentDuration: 'year', inspectionDate: '2026-10-10',
      createdAt: '2026-10-10T10:00:00.000Z', updatedAt: '2026-10-10T10:00:00.000Z', notes: '',
    }],
    details: [{
      id: 'p1', answers: [], costs: [], notes: [], photos: [],
      evidence: [{
        id: 'e1', propertyId: 'p1', kind: 'document', name: 'Scanned tenancy agreement',
        description: '', source: 'Agent', capturedAt: '2026-10-10', mimeType: 'application/pdf',
        blob: 'data:application/pdf;base64,JVBERi0xLjQK',
        extraction: {
          version: 1, extractedAt: '2026-12-05T12:00:00.000Z', sourceMimeType: 'application/pdf',
          truncated: false, noText: false, ocrPages: [1],
          findings: [{
            id: 'page-1:ocr:rent:0', category: 'rent', excerpt: 'The tenant shall pay rent.',
            sourceReference: { kind: 'page', page: 1 }, matchType: 'ocr_keyword_match',
          }],
        },
      }],
    }],
  };
}

test('backup validation accepts OCR findings with a recorded OCR page', () => {
  assert.equal(validateBackupPayload(ocrBackup()), null);
});

test('backup validation rejects OCR findings without a matching OCR page', () => {
  const payload = ocrBackup();
  payload.details[0].evidence[0].extraction.ocrPages = [2];
  assert.notEqual(validateBackupPayload(payload), null);
});

import { groupDocumentFindings } from '../src/document-intelligence.ts';

test('document findings group by topic without changing their source references', () => {
  const findings = [
    ...findingsForPdfPage('The rent is payable monthly.', 1, '2026-12-05T12:00:00.000Z'),
    ...findingsForPdfPage('The refundable deposit is due before move-in.', 2, '2026-12-05T12:00:00.000Z'),
    ...findingsForPdfPage('The tenant shall keep the property clean.', 3, '2026-12-05T12:00:00.000Z'),
    ...findingsForPdfPage('The landlord shall carry out repairs.', 4, '2026-12-05T12:00:00.000Z'),
  ];
  const groups = groupDocumentFindings(findings);
  assert.deepEqual(groups.map(([category]) => category), ['rent', 'deposit', 'payment_date', 'obligation', 'maintenance']);
  const flattened = groups.flatMap(([, entries]) => entries);
  assert.deepEqual(flattened.map(entry => entry.id).sort(), findings.map(entry => entry.id).sort());
  assert.deepEqual([...new Set(flattened.map(entry => entry.sourceReference.page))].sort((a,b) => a-b), [1,2,3,4]);
});

test('document finding groups omit empty topics and keep stable topic order', () => {
  const findings = [
    ...findingsForPdfPage('The tenant must not sublet the property.', 5, '2026-12-05T12:00:00.000Z'),
    ...findingsForPdfPage('The tenant must give three months notice.', 6, '2026-12-05T12:00:00.000Z'),
  ];
  assert.deepEqual(groupDocumentFindings(findings).map(([category]) => category), ['obligation', 'restriction', 'notice']);
});

test('document term matching keeps prohibitions out of obligations and recognises plural repairs', () => {
  const prohibited = findingsForPdfPage('The tenant must not sublet the property.', 7, '2026-12-05T12:00:00.000Z');
  assert.deepEqual(prohibited.map(item => item.category), ['restriction']);
  const repairs = findingsForPdfPage('The landlord is responsible for repairs to the roof.', 8, '2026-12-05T12:00:00.000Z');
  assert.ok(repairs.some(item => item.category === 'maintenance'));
  assert.ok(repairs.some(item => item.category === 'obligation'));
});
