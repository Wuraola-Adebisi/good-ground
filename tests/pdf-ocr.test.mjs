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
