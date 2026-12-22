import { DS } from './strings.js';

/** Build and save a one-page plan ('sheet' or 'zine') with the user's booklet texts. */
export async function downloadSheet(model, layout, custom) {
  const { buildSheetPdf, sheetFileName } = await import('../lib/sheetPdf.js');
  const doc = await buildSheetPdf(model, layout, DS.sheetTexts, custom);
  doc.save(sheetFileName(model, layout));
}
