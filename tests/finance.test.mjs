import test from 'node:test';
import assert from 'node:assert/strict';
import { rentMonthlyEquivalent, rentPeriodMonths, rentPeriodLabel, summarizeCosts, assessAffordability } from '../src/finance.ts';
import { isBackupFileSizeAllowed, MAX_BACKUP_BYTES, validateBackupPayload } from '../src/backup.ts';
import 'fake-indexeddb/auto';
const database = await import('../src/db.ts');

const property = (overrides = {}) => ({
  id: 'p1', name: 'Flat A', address: 'Yaba, Lagos', propertyType: 'Flat', bedrooms: 1,
  rentAmount: 1800000, rentDuration: 'year', inspectionDate: '2026-10-10',
  createdAt: '2026-10-10T10:00:00.000Z', updatedAt: '2026-10-10T10:00:00.000Z', notes: '',
  ...overrides,
});
const backup = () => ({ schemaVersion: 1, exportedAt: '2026-10-10T10:00:00.000Z', properties: [property()], details: [{ id: 'p1', answers: [], costs: [], notes: [], photos: [] }] });

test('rent durations normalise to months consistently', () => {
  assert.equal(rentPeriodMonths('month'), 1);
  assert.equal(rentPeriodMonths('quarter'), 3);
  assert.equal(rentPeriodMonths('half_year'), 6);
  assert.equal(rentPeriodMonths('year'), 12);
  assert.equal(rentMonthlyEquivalent(300000, 'quarter'), 100000);
  assert.equal(rentMonthlyEquivalent(600000, 'half_year'), 100000);
  assert.equal(rentMonthlyEquivalent(1200000, 'year'), 100000);
  assert.equal(rentMonthlyEquivalent(100000, 'month'), 100000);
  assert.equal(rentPeriodLabel('quarter'), 'every 3 months');
  assert.equal(rentMonthlyEquivalent(600000, 'custom', 2), 300000);
  assert.equal(rentPeriodLabel('custom', 2), 'every 2 months');
});
test('invalid rent amounts never produce invalid monthly totals', () => {
  assert.equal(rentMonthlyEquivalent(Number.NaN, 'year'), 0);
  assert.equal(rentMonthlyEquivalent(-50, 'month'), 0);
});
test('upfront deposits count toward cash due, not recurring monthly costs', () => {
  const summary = summarizeCosts(property(), [
    { id:'c1', propertyId:'p1', label:'Caution deposit', amount:150000, kind:'upfront', refundable:true, frequency:'once', note:'' },
    { id:'c2', propertyId:'p1', label:'Agency fee', amount:100000, kind:'upfront', refundable:false, frequency:'once', note:'' },
    { id:'c3', propertyId:'p1', label:'Service charge', amount:120000, kind:'recurring', refundable:false, frequency:'yearly', note:'' },
    { id:'c4', propertyId:'p1', label:'Waste', amount:5000, kind:'recurring', refundable:false, frequency:'monthly', note:'' },
  ]);
  assert.equal(summary.rentMonthly, 150000);
  assert.equal(summary.refundableUpfront, 150000);
  assert.equal(summary.nonRefundableUpfront, 100000);
  assert.equal(summary.upfrontTotal, 250000);
  assert.equal(summary.cashDueAtStart, 2050000);
  assert.equal(summary.recurringMonthly, 15000);
  assert.equal(summary.monthlyEquivalentTotal, 165000);
});
test('backup validator accepts multiple valid properties with separate details', () => {
  const payload = backup();
  payload.properties.push(property({ id:'p2', name:'Flat B', rentDuration:'quarter', rentAmount:450000 }));
  payload.details.push({ id:'p2', answers:[], costs:[], notes:[], photos:[] });
  assert.equal(validateBackupPayload(payload), null);
});
test('backup validator rejects missing fields, invalid durations and duplicate IDs', () => {
  assert.match(validateBackupPayload({ ...backup(), properties:[property({ address:'' })] }), /name or address/);
  assert.match(validateBackupPayload({ ...backup(), properties:[property({ rentDuration:'weekly' })] }), /rent period or date/);
  const payload=backup(); payload.properties.push(property({ name:'Duplicate ID' }));
  assert.match(validateBackupPayload(payload), /unique, valid ID/);
});
test('backup validator rejects cross-property records and malformed photo payloads', () => {
  const payload=backup();
  payload.details[0].notes.push({ id:'n1', propertyId:'another-property', question:'Who fixes this?', answer:'', resolved:false, createdAt:'2026-10-10T10:00:00.000Z' });
  assert.match(validateBackupPayload(payload), /follow-up question is invalid/);
  const withPhoto=backup();
  withPhoto.details[0].photos.push({ id:'ph1', propertyId:'p1', name:'proof.jpg', mimeType:'image/jpeg', caption:'', createdAt:'2026-10-10T10:00:00.000Z', blob:'data:text/html;base64,abc' });
  assert.match(validateBackupPayload(withPhoto), /photo in the backup is invalid/);
});


test('property updates retain stable IDs and keep checklist, costs, notes, and photos linked', async () => {
  await database.deleteAllData();
  const p = property();
  await database.saveProperty(p);
  await database.saveAnswer({ propertyId:'p1', itemId:'water-flow', status:'concern', note:'Low pressure', updatedAt:'2026-10-10T10:00:00.000Z' });
  await database.saveCost({ id:'c1', propertyId:'p1', label:'Caution', amount:100000, kind:'upfront', refundable:true, frequency:'once', note:'' });
  await database.saveNote({ id:'n1', propertyId:'p1', question:'Who fixes the pump?', answer:'Landlord', resolved:false, createdAt:'2026-10-10T10:00:00.000Z' });
  await database.savePhoto({ id:'ph1', propertyId:'p1', name:'pump.jpg', mimeType:'image/jpeg', blob:new Blob(['photo'], {type:'image/jpeg'}), caption:'Pump', createdAt:'2026-10-10T10:00:00.000Z', includeInReport:true });
  await database.saveProperty({ ...p, address:'Updated address, Lagos', rentAmount:2100000, updatedAt:'2026-10-11T10:00:00.000Z' });
  assert.equal((await database.getProperties())[0].id, 'p1');
  assert.equal((await database.getProperties())[0].address, 'Updated address, Lagos');
  assert.equal((await database.getAnswers('p1'))[0].status, 'concern');
  assert.equal((await database.getCosts('p1'))[0].amount, 100000);
  assert.equal((await database.getNotes('p1'))[0].question, 'Who fixes the pump?');
  assert.equal((await database.getPhotos('p1'))[0].includeInReport, true);
});
test('checklist answers update in place instead of creating duplicates', async () => {
  await database.deleteAllData();
  const first = { propertyId:'p1', itemId:'water-flow', status:'concern', note:'Low pressure', updatedAt:'2026-10-10T10:00:00.000Z' };
  await database.saveAnswer(first);
  await database.saveAnswer({ ...first, status:'okay', updatedAt:'2026-10-10T11:00:00.000Z' });
  const answers = await database.getAnswers('p1');
  assert.equal(answers.length, 1);
  assert.equal(answers[0].status, 'okay');
  assert.equal(answers[0].note, 'Low pressure');
});
test('backup restoration merges multiple properties and restores photo blobs', async () => {
  await database.deleteAllData();
  const unrelated = property({ id:'existing', name:'Keep this property' });
  await database.saveProperty(unrelated);
  const p1 = property();
  const p2 = property({ id:'p2', name:'Flat B', rentDuration:'custom', rentPeriodMonths:2, rentAmount:400000 });
  const photo = { id:'ph1', propertyId:'p2', name:'meter.jpg', mimeType:'image/jpeg', blob:new Blob(['meter evidence'], {type:'image/jpeg'}), caption:'Meter', createdAt:'2026-10-10T10:00:00.000Z', includeInReport:false };
  await database.importBackupData([p1,p2], [
    { id:'p1', answers:[{propertyId:'p1',itemId:'water-flow',status:'okay',note:'Tap tested',updatedAt:'2026-10-10T10:00:00.000Z'}], costs:[], notes:[], photos:[] },
    { id:'p2', answers:[], costs:[{id:'c2',propertyId:'p2',label:'Agency',amount:80000,kind:'upfront',refundable:false,frequency:'once',note:''}], notes:[], photos:[photo] },
  ]);
  assert.deepEqual((await database.getProperties()).map(p=>p.id).sort(), ['existing','p1','p2']);
  assert.equal((await database.getAnswers('p1'))[0].note, 'Tap tested');
  assert.equal((await database.getCosts('p2'))[0].amount, 80000);
  const restoredPhoto = (await database.getPhotos('p2'))[0];
  assert.equal(restoredPhoto.includeInReport, false);
  assert.equal(await restoredPhoto.blob.text(), 'meter evidence');
});
test('failed multi-record import rolls back the whole IndexedDB transaction', async () => {
  await database.deleteAllData();
  await assert.rejects(database.importBackupData([property(), {}], []));
  assert.equal((await database.getProperties()).length, 0);
});
test('deleting a property removes its related records and delete-all clears every store', async () => {
  await database.deleteAllData();
  await database.saveProperty(property());
  await database.saveProperty(property({ id:'p2', name:'Flat B' }));
  await database.saveAnswer({propertyId:'p1',itemId:'water-flow',status:'concern',note:'',updatedAt:'2026-10-10T10:00:00.000Z'});
  await database.saveCost({id:'c1',propertyId:'p1',label:'Fee',amount:10000,kind:'upfront',refundable:false,frequency:'once',note:''});
  await database.saveNote({id:'n1',propertyId:'p1',question:'Who fixes this?',answer:'',resolved:false,createdAt:'2026-10-10T10:00:00.000Z'});
  await database.savePhoto({id:'ph1',propertyId:'p1',name:'issue.jpg',mimeType:'image/jpeg',blob:new Blob(['x'],{type:'image/jpeg'}),caption:'',createdAt:'2026-10-10T10:00:00.000Z'});
  await database.deleteProperty('p1');
  assert.deepEqual((await database.getProperties()).map(p=>p.id), ['p2']);
  assert.equal((await database.getAnswers('p1')).length, 0);
  assert.equal((await database.getCosts('p1')).length, 0);
  assert.equal((await database.getNotes('p1')).length, 0);
  assert.equal((await database.getPhotos('p1')).length, 0);
  await database.deleteAllData();
  assert.equal((await database.getProperties()).length, 0);
});

test('backup size guard accepts the maximum and rejects oversized or invalid sizes', () => {
  assert.equal(isBackupFileSizeAllowed(0), true);
  assert.equal(isBackupFileSizeAllowed(MAX_BACKUP_BYTES), true);
  assert.equal(isBackupFileSizeAllowed(MAX_BACKUP_BYTES + 1), false);
  assert.equal(isBackupFileSizeAllowed(-1), false);
  assert.equal(isBackupFileSizeAllowed(Number.POSITIVE_INFINITY), false);
});
test('backup validator accepts a valid photo and rejects duplicate photo IDs', () => {
  const payload=backup();
  const photo={id:'ph1',propertyId:'p1',name:'meter.jpg',mimeType:'image/jpeg',caption:'Meter',createdAt:'2026-10-10T10:00:00.000Z',blob:'data:image/jpeg;base64,SGVsbG8=',includeInReport:true};
  payload.details[0].photos.push(photo);
  assert.equal(validateBackupPayload(payload), null);
  payload.details[0].photos.push({...photo,propertyId:'p1'});
  assert.match(validateBackupPayload(payload), /duplicate cost, question, photo, or evidence IDs/);
});

test('affordability compares monthly housing costs against a positive budget', () => {
  assert.deepEqual(assessAffordability(165000, 200000), {
    monthlyCost: 165000,
    monthlyBudget: 200000,
    remaining: 35000,
    ratio: 0.825,
    status: 'within_budget',
  });
  assert.deepEqual(assessAffordability(220000, 200000), {
    monthlyCost: 220000,
    monthlyBudget: 200000,
    remaining: -20000,
    ratio: 1.1,
    status: 'over_budget',
  });
  assert.equal(assessAffordability(200000, undefined), null);
  assert.equal(assessAffordability(200000, 0), null);
  assert.equal(assessAffordability(-1, 200000), null);
});

test('backup validator preserves valid monthly housing budgets and rejects invalid values', () => {
  const payload = backup();
  payload.properties[0].monthlyBudget = 200000;
  assert.equal(validateBackupPayload(payload), null);
  payload.properties[0].monthlyBudget = 0;
  assert.match(validateBackupPayload(payload), /invalid monthly housing budget/);
});

test('backup validator preserves property source, contact, and decision dossier fields', () => {
  const payload = backup();
  Object.assign(payload.properties[0], { listingSource:'Direct agent referral', listingUrl:'https://example.com/listing/1', contactName:'Property contact', contactPhone:'+2348000000000', decisionStatus:'shortlisted' });
  assert.equal(validateBackupPayload(payload), null);
  payload.properties[0].listingUrl = 'javascript:alert(1)';
  assert.match(validateBackupPayload(payload), /source or contact field/);
  payload.properties[0].listingUrl = 'https://example.com/listing/1';
  payload.properties[0].decisionStatus = 'verified';
  assert.match(validateBackupPayload(payload), /decision status is invalid/);
});

test('backup validator accepts evidence records and rejects unsafe external links', () => {
  const payload = backup();
  payload.details[0].evidence = [
    { id:'e1', propertyId:'p1', kind:'link', name:'Original listing', description:'Listing captured before viewing', source:'Property site', capturedAt:'2026-10-10', url:'https://example.com/listing' },
    { id:'e2', propertyId:'p1', kind:'document', name:'Tenancy draft', description:'Draft supplied by agent', source:'Agent', capturedAt:'2026-10-10', mimeType:'application/pdf', blob:'data:application/pdf;base64,JVBERi0=' },
    { id:'e3', propertyId:'p1', kind:'note', name:'Repair promise', description:'Agent said the leak would be fixed', source:'Viewing conversation', capturedAt:'2026-10-10' },
  ];
  assert.equal(validateBackupPayload(payload), null);
  payload.details[0].evidence[0].url = 'javascript:alert(1)';
  assert.match(validateBackupPayload(payload), /evidence link is invalid/);
  payload.details[0].evidence[0].url = 'https://example.com/listing';
  payload.details[0].evidence.push({...payload.details[0].evidence[2], id:'e3'});
  assert.match(validateBackupPayload(payload), /duplicate cost, question, photo, or evidence IDs/);
});

test('evidence records are persisted and removed with their property', async () => {
  const item = { id:'evidence-1', propertyId:'evidence-property', kind:'note', name:'Repair promise', description:'Agent confirmed repair in writing', source:'Agent message', capturedAt:'2026-10-10' };
  await database.saveProperty(property({id:'evidence-property'}));
  await database.saveEvidence(item);
  assert.deepEqual(await database.getEvidence('evidence-property'), [item]);
  await database.deleteProperty('evidence-property');
  assert.deepEqual(await database.getEvidence('evidence-property'), []);
});


test('document term extraction records matched lines and categories without rewriting source text', async () => {
  const { extractDocumentTerms } = await import('../src/document-intelligence.ts');
  const text = [
    'TENANCY AGREEMENT',
    'The annual rent shall be NGN 1,200,000 payable in advance on or before 1 January.',
    'The tenant shall pay a refundable caution deposit of NGN 100,000.',
    'The tenant must not sublet the premises or keep pets.',
    'The landlord is responsible for structural repairs.',
    'This agreement may be terminated by either party on one months notice.',
  ].join('\n');
  const result = extractDocumentTerms(text, '2026-12-05T12:00:00.000Z');
  assert.equal(result.version, 1);
  assert.equal(result.truncated, false);
  assert.ok(result.findings.some(f => f.category === 'rent' && f.sourceReference.startLine === 2));
  assert.ok(result.findings.some(f => f.category === 'deposit' && f.sourceReference.startLine === 3));
  assert.ok(result.findings.some(f => f.category === 'restriction' && f.sourceReference.startLine === 4));
  assert.ok(result.findings.some(f => f.category === 'maintenance' && f.sourceReference.startLine === 5));
  assert.ok(result.findings.some(f => f.category === 'notice' && f.sourceReference.startLine === 6));
  assert.equal(result.findings.find(f => f.category === 'rent').excerpt, text.split('\n')[1]);
  assert.ok(result.findings.every(f => f.matchType === 'keyword_match'));
});

test('document term extraction handles empty input, normalises line endings and caps input size', async () => {
  const { extractDocumentTerms } = await import('../src/document-intelligence.ts');
  assert.equal(extractDocumentTerms('\r\n  ').findings.length, 0);
  const result = extractDocumentTerms('Rent is due.\r\nDeposit is refundable.');
  assert.equal(result.findings[0].sourceReference.startLine, 1);
  const long = extractDocumentTerms('x'.repeat(250001));
  assert.equal(long.truncated, true);
});


test('backup validator accepts valid text extraction and rejects malformed source references', () => {
  const payload = backup();
  payload.details[0].evidence = [{
    id:'e1', propertyId:'p1', kind:'document', name:'Tenancy terms.txt', description:'', source:'Agent', capturedAt:'2026-10-10',
    mimeType:'text/plain', blob:'data:text/plain;base64,UmVudCBkdWU=',
    extraction:{version:1,extractedAt:'2026-12-05T12:00:00.000Z',sourceMimeType:'text/plain',truncated:false,findings:[
      {id:'rent:0',category:'rent',excerpt:'Rent is due monthly.',sourceReference:{kind:'line',startLine:1,endLine:1},matchType:'keyword_match'}
    ]}
  }];
  assert.equal(validateBackupPayload(payload), null);
  payload.details[0].evidence[0].extraction.findings[0].sourceReference.startLine = 0;
  assert.match(validateBackupPayload(payload), /document extraction record is invalid/);
});

test('evidence storage preserves extracted document terms', async () => {
  await database.deleteAllData();
  const item = { id:'extract-1', propertyId:'extract-property', kind:'document', name:'Terms.txt', description:'', source:'Agent', capturedAt:'2026-10-10', mimeType:'text/plain', blob:new Blob(['Rent is due monthly.'],{type:'text/plain'}), extraction:{version:1,extractedAt:'2026-12-05T12:00:00.000Z',sourceMimeType:'text/plain',truncated:false,findings:[{id:'rent:0',category:'rent',excerpt:'Rent is due monthly.',sourceReference:{kind:'line',startLine:1,endLine:1},matchType:'keyword_match'}]} };
  await database.saveProperty(property({id:'extract-property'}));
  await database.saveEvidence(item);
  const restored = (await database.getEvidence('extract-property'))[0];
  assert.equal(restored.extraction.findings[0].category, 'rent');
  assert.equal(restored.extraction.findings[0].sourceReference.startLine, 1);
});


test('PDF evidence extraction backups preserve positive page references', () => {
  const payload = backup();
  payload.details[0].evidence = [{
    id: 'e1', propertyId: 'p1', kind: 'document', name: 'Tenancy agreement', description: '', source: 'Agent', capturedAt: '2026-10-10',
    mimeType: 'application/pdf', blob: 'data:application/pdf;base64,JVBERi0xLjQK',
    extraction: { version: 1, extractedAt: '2026-10-10T10:00:00.000Z', sourceMimeType: 'application/pdf', truncated: false, noText: false, findings: [{ id: 'page-1:rent:0', category: 'rent', excerpt: 'Rent is due before the first day of each month.', sourceReference: { kind: 'page', page: 1 }, matchType: 'keyword_match' }] },
  }];
  assert.equal(validateBackupPayload(payload), null);
});

test('PDF evidence extraction backups reject invalid page references and mismatched MIME types', () => {
  const payload = backup();
  payload.details[0].evidence = [{
    id: 'e1', propertyId: 'p1', kind: 'document', name: 'Tenancy agreement', description: '', source: 'Agent', capturedAt: '2026-10-10',
    mimeType: 'application/pdf', blob: 'data:application/pdf;base64,JVBERi0xLjQK',
    extraction: { version: 1, extractedAt: '2026-10-10T10:00:00.000Z', sourceMimeType: 'application/pdf', truncated: false, findings: [{ id: 'page-0:rent:0', category: 'rent', excerpt: 'Rent is due.', sourceReference: { kind: 'page', page: 0 }, matchType: 'keyword_match' }] },
  }];
  assert.notEqual(validateBackupPayload(payload), null);
  payload.details[0].evidence[0].extraction.findings[0].sourceReference.page = 1;
  payload.details[0].evidence[0].extraction.sourceMimeType = 'text/plain';
  assert.notEqual(validateBackupPayload(payload), null);
});
