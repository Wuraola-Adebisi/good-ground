export const MAX_BACKUP_BYTES = 50 * 1024 * 1024;
export function isBackupFileSizeAllowed(size: number): boolean { return Number.isSafeInteger(size) && size >= 0 && size <= MAX_BACKUP_BYTES; }

type AnyRecord = Record<string, unknown>;
const isRecord = (value: unknown): value is AnyRecord => typeof value === 'object' && value !== null && !Array.isArray(value);
const isText = (value: unknown): value is string => typeof value === 'string';
const validDate = (value: unknown) => { if (!isText(value) || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false; const date = new Date(value + 'T00:00:00.000Z'); return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value; };
const validTimestamp = (value: unknown) => isText(value) && !Number.isNaN(Date.parse(value));
const validDuration = (value: unknown) => ['month', 'quarter', 'half_year', 'year', 'custom'].includes(String(value));
const unique = (values: string[]) => new Set(values).size === values.length;
const validHttpUrl = (value: unknown) => { if (!isText(value)) return false; try { const parsed = new URL(value); return parsed.protocol === 'http:' || parsed.protocol === 'https:'; } catch { return false; } };
const validEvidenceAttachment = (mime: unknown, blob: unknown) => { if (!isText(mime) || !isText(blob)) return false; const allowed = ['application/pdf','text/plain','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/msword'].includes(mime) || mime.startsWith('image/'); if (!allowed) return false; const prefix = 'data:'+mime+';base64,'; return blob.startsWith(prefix) && /^[A-Za-z0-9+/]*={0,2}$/.test(blob.slice(prefix.length)); };
const validDocumentExtraction = (value: unknown) => {
  if (!isRecord(value) || value.version !== 1 || !validTimestamp(value.extractedAt) || !['text/plain','application/pdf'].includes(String(value.sourceMimeType)) || typeof value.truncated !== 'boolean' || (value.noText !== undefined && typeof value.noText !== 'boolean') || !Array.isArray(value.findings) || value.findings.length > 200) return false;
  const categories = ['rent','deposit','fee','payment_date','obligation','restriction','notice','maintenance'];
  const ocrPages = value.ocrPages ?? [];
  if (!Array.isArray(ocrPages) || ocrPages.length > 20 || !ocrPages.every(page => Number.isInteger(page) && Number(page) > 0) || !unique(ocrPages as number[])) return false;
  return value.findings.every(finding => {
    if (!isRecord(finding) || !isText(finding.id) || !categories.includes(String(finding.category)) || !isText(finding.excerpt) || finding.excerpt.length > 600 || !['keyword_match','ocr_keyword_match'].includes(String(finding.matchType)) || !isRecord(finding.sourceReference)) return false;
    if (finding.sourceReference.kind === 'line') return value.sourceMimeType === 'text/plain' && finding.matchType === 'keyword_match' && Number.isInteger(finding.sourceReference.startLine) && Number(finding.sourceReference.startLine) > 0 && finding.sourceReference.endLine === finding.sourceReference.startLine;
    if (finding.sourceReference.kind !== 'page' || value.sourceMimeType !== 'application/pdf' || !Number.isInteger(finding.sourceReference.page) || Number(finding.sourceReference.page) <= 0) return false;
    return finding.matchType !== 'ocr_keyword_match' || (ocrPages as number[]).includes(Number(finding.sourceReference.page));
  });
};

export function validateBackupPayload(value: unknown): string | null {
  if (!isRecord(value) || value.schemaVersion !== 1 || !Array.isArray(value.properties) || !Array.isArray(value.details)) return 'This is not a supported Good Ground backup.';
  const properties = value.properties;
  if (!properties.every(isRecord)) return 'The backup contains an invalid property record.';
  const propertyIds = properties.map(p => p.id);
  if (!propertyIds.every(isText) || !unique(propertyIds as string[])) return 'Every property must have a unique, valid ID.';
  for (const property of properties) {
    if (!isText(property.name) || !property.name.trim() || property.name.length > 90 || !isText(property.address) || !property.address.trim() || property.address.length > 180) return 'A property is missing a valid name or address.';
    if (!isText(property.propertyType) || typeof property.bedrooms !== 'number' || !Number.isInteger(property.bedrooms) || property.bedrooms < 0 || typeof property.rentAmount !== 'number' || !Number.isFinite(property.rentAmount) || property.rentAmount <= 0) return 'A property has an invalid type, bedroom count, or rent amount.';
    if (property.monthlyBudget !== undefined && (typeof property.monthlyBudget !== 'number' || !Number.isFinite(property.monthlyBudget) || property.monthlyBudget <= 0)) return 'A property has an invalid monthly housing budget.';
    if (!validDuration(property.rentDuration) || (property.rentDuration === 'custom' && (typeof property.rentPeriodMonths !== 'number' || !Number.isInteger(property.rentPeriodMonths) || property.rentPeriodMonths < 1 || property.rentPeriodMonths > 120)) || !validDate(property.inspectionDate) || !validTimestamp(property.createdAt) || !validTimestamp(property.updatedAt)) return 'A property has an invalid rent period or date.';
    if (!isText(property.notes)) return 'A property notes field is invalid.';
    for (const key of ['listingSource','listingUrl','contactName','contactPhone']) { const field = property[key]; if (field !== undefined && !isText(field)) return 'A property source or contact field is invalid.'; if (isText(field) && field.length > ({listingSource:100,listingUrl:500,contactName:100,contactPhone:40} as Record<string,number>)[key]) return 'A property source or contact field exceeds its allowed length.'; }
    if (isText(property.listingUrl) && property.listingUrl && !/^https?:\/\//i.test(property.listingUrl)) return 'A property source or contact field is invalid.';
    if (property.decisionStatus !== undefined && !['considering','viewed','shortlisted','ruled_out','secured'].includes(String(property.decisionStatus))) return 'A property decision status is invalid.';
  }
  if (value.details.length !== properties.length || !value.details.every(isRecord)) return 'The backup is missing property details or contains unexpected detail records.';
  const detailsIds = value.details.map(detail => detail.id);
  if (!detailsIds.every(isText) || !unique(detailsIds as string[]) || (detailsIds as string[]).some(id => !(propertyIds as string[]).includes(id))) return 'The backup contains duplicate or unmatched property details.';
  const seenCosts: string[] = [], seenNotes: string[] = [], seenPhotos: string[] = [], seenEvidence: string[] = [];
  for (const detail of value.details) {
    const id = detail.id as string;
    for (const key of ['answers', 'costs', 'notes', 'photos']) if (!Array.isArray(detail[key])) return 'A property detail section is malformed: ' + key + '.';
    const answers = detail.answers as AnyRecord[], costs = detail.costs as AnyRecord[], notes = detail.notes as AnyRecord[], photos = detail.photos as AnyRecord[], evidence = (Array.isArray(detail.evidence) ? detail.evidence : []) as AnyRecord[];
    if (!answers.every(isRecord) || !costs.every(isRecord) || !notes.every(isRecord) || !photos.every(isRecord) || !evidence.every(isRecord)) return 'The backup contains a malformed checklist, cost, note, or photo record.';
    const seenAnswerIds: string[] = [];
    for (const answer of answers) {
      if (answer.propertyId !== id || !isText(answer.itemId) || !['okay', 'concern', 'not_checked', 'not_applicable'].includes(String(answer.status)) || !isText(answer.note) || !validTimestamp(answer.updatedAt)) return 'A checklist response is invalid or belongs to another property.';
      seenAnswerIds.push(answer.itemId as string);
    }
    if (!unique(seenAnswerIds)) return 'The backup contains duplicate checklist responses for a property.';
    for (const cost of costs) {
      if (!isText(cost.id) || !isText(cost.label) || !cost.label.trim() || cost.propertyId !== id || typeof cost.amount !== 'number' || !Number.isFinite(cost.amount) || cost.amount <= 0 || !['upfront', 'recurring'].includes(String(cost.kind)) || typeof cost.refundable !== 'boolean' || !['once', 'monthly', 'yearly'].includes(String(cost.frequency)) || !isText(cost.note)) return 'A cost record is invalid or belongs to another property.';
      if ((cost.kind === 'recurring' && cost.frequency === 'once') || (cost.refundable && cost.kind !== 'upfront')) return 'A cost has an inconsistent payment type, frequency, or refundable status.';
      seenCosts.push(cost.id as string);
    }
    for (const note of notes) {
      if (!isText(note.id) || note.propertyId !== id || !isText(note.question) || !note.question.trim() || !isText(note.answer) || typeof note.resolved !== 'boolean' || !validTimestamp(note.createdAt)) return 'A follow-up question is invalid or belongs to another property.';
      seenNotes.push(note.id as string);
    }
    for (const photo of photos) {
      if (!isText(photo.id) || photo.propertyId !== id || !isText(photo.name) || !isText(photo.mimeType) || !photo.mimeType.startsWith('image/') || !isText(photo.caption) || (photo.includeInReport !== undefined && typeof photo.includeInReport !== 'boolean') || !validTimestamp(photo.createdAt) || !isText(photo.blob) || !/^data:image\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/]*={0,2}$/.test(photo.blob)) return 'A photo in the backup is invalid or belongs to another property.';
      seenPhotos.push(photo.id as string);
    }
    for (const item of evidence) {
      if (!isText(item.id) || item.propertyId !== id || !['document','link','note'].includes(String(item.kind)) || !isText(item.name) || !item.name.trim() || item.name.length > 120 || !isText(item.description) || item.description.length > 1000 || !isText(item.source) || item.source.length > 160 || !validDate(item.capturedAt)) return 'An evidence record is invalid or belongs to another property.';
      if (item.kind === 'link' && (!isText(item.url) || item.url.length > 2000 || !validHttpUrl(item.url))) return 'An evidence link is invalid.';
      if (item.kind === 'document' && !validEvidenceAttachment(item.mimeType, item.blob)) return 'An attached evidence document is invalid.';
      if (item.kind !== 'document' && (item.blob !== undefined || item.mimeType !== undefined || item.extraction !== undefined)) return 'A non-document evidence record contains an unexpected attachment.';
      if (item.extraction !== undefined && (!isRecord(item.extraction) || item.extraction.sourceMimeType !== item.mimeType || !validDocumentExtraction(item.extraction))) return 'A document extraction record is invalid.';
      seenEvidence.push(item.id as string);
    }
  }
  if (!unique(seenCosts) || !unique(seenNotes) || !unique(seenPhotos) || !unique(seenEvidence)) return 'The backup contains duplicate cost, question, photo, or evidence IDs.';
  return null;
}
