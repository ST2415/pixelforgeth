import { PDFDict, PDFDocument } from 'pdf-lib';

export const PDF_METADATA_PRODUCER = 'PIXELFORGETH';

/**
 * Clears every entry in the PDF Info dictionary (title, author, subject,
 * keywords, CreationDate, ModDate, custom fields) and stamps PixelForgeth as
 * the producer and creator. Call this right before saving an output PDF:
 * pdf-lib otherwise leaves its own producer and dates in loaded/created files.
 */
export function sanitizePdfMetadata(pdfDoc: PDFDocument): void {
  const { context } = pdfDoc;
  const info = context.lookup(context.trailerInfo.Info);
  if (info instanceof PDFDict) {
    for (const key of info.keys()) info.delete(key);
  } else {
    context.trailerInfo.Info = context.register(context.obj({}));
  }
  pdfDoc.setProducer(PDF_METADATA_PRODUCER);
  pdfDoc.setCreator(PDF_METADATA_PRODUCER);
}
