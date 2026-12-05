// Renders pages of a generated PDF to images for the booklet editor (pdf.js, lazy-loaded).
import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export function openPdf(arrayBuffer) {
  return pdfjs.getDocument({ data: new Uint8Array(arrayBuffer) }).promise;
}

/** Render page `n` (1-based) to a JPEG data URL `widthPx` pixels wide. */
export async function renderPage(pdf, n, widthPx) {
  const page = await pdf.getPage(n);
  const base = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({ scale: widthPx / base.width });
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
  const url = canvas.toDataURL('image/jpeg', 0.86);
  page.cleanup();
  return url;
}
