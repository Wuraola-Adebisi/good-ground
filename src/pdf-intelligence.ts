import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { extractDocumentTerms } from './document-intelligence';
import type { DocumentTermFinding } from './types';

GlobalWorkerOptions.workerSrc = workerUrl;

export async function extractPdfTerms(blob: Blob, extractedAt = new Date().toISOString()) {
  const data = new Uint8Array(await blob.arrayBuffer());
  if (data.length < 8 || new TextDecoder('ascii').decode(data.slice(0, 5)) !== '%PDF-') {
    throw new Error('This file does not have a valid PDF header.');
  }

  const loadingTask = getDocument({ data, isEvalSupported: false, useSystemFonts: true });
  let pdfDocument: Awaited<typeof loadingTask.promise> | undefined;
  try {
    pdfDocument = await loadingTask.promise;
    const maxPages = 200;
    const maxCharacters = 250_000;
    const pageLimit = Math.min(pdfDocument.numPages, maxPages);
    const findings: DocumentTermFinding[] = [];
    let charactersRead = 0;
    let truncated = pdfDocument.numPages > maxPages;

    for (let pageNumber = 1; pageNumber <= pageLimit && charactersRead < maxCharacters && findings.length < 200; pageNumber++) {
      const page = await pdfDocument.getPage(pageNumber);
      const content = await page.getTextContent();
      const rows = new Map<number, Array<{ x: number; text: string }>>();
      for (const item of content.items) {
        if (!('str' in item) || typeof item.str !== 'string' || !item.str.trim()) continue;
        const y = Array.isArray(item.transform) ? Math.round(item.transform[5] / 2) * 2 : 0;
        const row = rows.get(y) ?? [];
        row.push({ x: Array.isArray(item.transform) ? item.transform[4] : 0, text: item.str });
        rows.set(y, row);
      }
      const pageText = [...rows.entries()]
        .sort((a, b) => b[0] - a[0])
        .map(([, row]) => row.sort((a, b) => a.x - b.x).map(part => part.text).join(' ').trim())
        .filter(Boolean)
        .join('\n');
      if (!pageText) continue;

      const remaining = maxCharacters - charactersRead;
      const boundedText = pageText.slice(0, remaining);
      if (boundedText.length < pageText.length) truncated = true;
      charactersRead += boundedText.length;
      const pageExtraction = extractDocumentTerms(boundedText, extractedAt);
      for (const finding of pageExtraction.findings) {
        if (findings.length >= 200) break;
        findings.push({
          ...finding,
          id: 'page-' + pageNumber + ':' + finding.id,
          sourceReference: { kind: 'page', page: pageNumber },
        });
      }
    }

    const noText = findings.length === 0 && charactersRead === 0;
    return {
      version: 1 as const,
      extractedAt,
      sourceMimeType: 'application/pdf' as const,
      truncated: truncated || charactersRead >= maxCharacters,
      noText,
      findings,
    };
  } finally {
    if (pdfDocument) await pdfDocument.destroy();
    else await loadingTask.destroy();
  }
}
