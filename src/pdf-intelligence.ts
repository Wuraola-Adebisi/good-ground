import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { extractDocumentTerms } from './document-intelligence';
import type { DocumentTermFinding } from './types';

GlobalWorkerOptions.workerSrc = workerUrl;

type OcrWorker = {
  recognize: (image: HTMLCanvasElement) => Promise<{ data: { text: string } }>;
  terminate: () => Promise<void>;
};
type TesseractModule = {
  createWorker: (
    languages: string,
    oem: number,
    options: {
      workerPath: string;
      corePath: string;
      langPath: string;
      gzip: boolean;
      logger: (message: { status?: string; progress?: number }) => void;
    },
  ) => Promise<OcrWorker>;
};

const OCR_MAX_PAGES = 20;
const OCR_MAX_PAGE_PIXELS = 12_000_000;
const MAX_PAGES = 200;
const MAX_CHARACTERS = 250_000;

export function findingsForPdfPage(text: string, pageNumber: number, extractedAt: string, fromOcr = false): DocumentTermFinding[] {
  return extractDocumentTerms(text, extractedAt).findings.map(finding => ({
    ...finding,
    id: 'page-' + pageNumber + ':' + (fromOcr ? 'ocr:' : '') + finding.id,
    sourceReference: { kind: 'page' as const, page: pageNumber },
    matchType: fromOcr ? 'ocr_keyword_match' as const : 'keyword_match' as const,
  }));
}

async function createOcrWorker(onProgress?: (message: string) => void): Promise<OcrWorker> {
  onProgress?.('Loading the OCR engine…');
  const moduleUrl = 'https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.esm.min.js';
  const tesseract = await import(/* @vite-ignore */ moduleUrl) as unknown as TesseractModule;
  return tesseract.createWorker('eng', 1, {
    workerPath: 'https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/worker.min.js',
    corePath: 'https://cdn.jsdelivr.net/npm/tesseract.js-core@7.0.0',
    langPath: 'https://cdn.jsdelivr.net/npm/@tesseract.js-data/eng@1.0.0/4.0.0_best_int',
    gzip: true,
    logger: message => {
      if (!message.status) return;
      const percent = typeof message.progress === 'number' ? ' ' + Math.round(message.progress * 100) + '%' : '';
      onProgress?.(message.status + percent);
    },
  });
}

export async function extractPdfTerms(
  blob: Blob,
  extractedAt = new Date().toISOString(),
  onProgress?: (message: string) => void,
) {
  const data = new Uint8Array(await blob.arrayBuffer());
  if (data.length < 8 || new TextDecoder('ascii').decode(data.slice(0, 5)) !== '%PDF-') {
    throw new Error('This file does not have a valid PDF header.');
  }

  const loadingTask = getDocument({ data, useSystemFonts: true });
  let ocrWorker: OcrWorker | undefined;
  try {
    const pdfDocument = await loadingTask.promise;
    const pageLimit = Math.min(pdfDocument.numPages, MAX_PAGES);
    const findings: DocumentTermFinding[] = [];
    const ocrPages: number[] = [];
    let charactersRead = 0;
    let truncated = pdfDocument.numPages > MAX_PAGES;

    for (let pageNumber = 1; pageNumber <= pageLimit && charactersRead < MAX_CHARACTERS && findings.length < 200; pageNumber++) {
      onProgress?.('Checking page ' + pageNumber + ' of ' + pageLimit + '…');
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
      let pageText = [...rows.entries()]
        .sort((a, b) => b[0] - a[0])
        .map(([, row]) => row.sort((a, b) => a.x - b.x).map(part => part.text).join(' ').trim())
        .filter(Boolean)
        .join('\n');

      if (!pageText.trim()) {
        if (ocrPages.length >= OCR_MAX_PAGES) {
          truncated = true;
          continue;
        }
        ocrWorker ??= await createOcrWorker(onProgress);
        ocrPages.push(pageNumber);
        const baseViewport = page.getViewport({ scale: 1 });
        const scale = Math.min(2, Math.sqrt(OCR_MAX_PAGE_PIXELS / (baseViewport.width * baseViewport.height)));
        const viewport = page.getViewport({ scale: Math.max(1, scale) });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const context = canvas.getContext('2d', { alpha: false });
        if (!context) throw new Error('Canvas rendering is unavailable in this browser.');
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvas, canvasContext: context, viewport, background: '#ffffff' }).promise;
        try {
          const recognised = await ocrWorker.recognize(canvas);
          pageText = recognised.data.text.trim();
        } finally {
          canvas.width = 0;
          canvas.height = 0;
        }
      }

      if (!pageText.trim()) continue;
      const remaining = MAX_CHARACTERS - charactersRead;
      const boundedText = pageText.slice(0, remaining);
      if (boundedText.length < pageText.length) truncated = true;
      charactersRead += boundedText.length;
      const pageFindings = findingsForPdfPage(boundedText, pageNumber, extractedAt, ocrPages.includes(pageNumber));
      for (const finding of pageFindings) {
        if (findings.length >= 200) break;
        findings.push(finding);
      }
    }

    return {
      version: 1 as const,
      extractedAt,
      sourceMimeType: 'application/pdf' as const,
      truncated: truncated || charactersRead >= MAX_CHARACTERS,
      noText: charactersRead === 0,
      ocrPages,
      findings,
    };
  } finally {
    if (ocrWorker) await ocrWorker.terminate();
    await loadingTask.destroy();
  }
}
