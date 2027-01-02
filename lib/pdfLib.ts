/**
 * Loads pdf-lib and the PDF metadata sanitizer on demand. Keeping this behind
 * a dynamic import keeps pdf-lib out of the initial route bundle for PDF tools
 * until the user actually starts a job.
 */
export async function loadPdfLib() {
  const [{ PDFDocument }, { sanitizePdfMetadata }] = await Promise.all([
    import('pdf-lib'),
    import('@/lib/pdfMetadata'),
  ]);
  return { PDFDocument, sanitizePdfMetadata };
}

export type PdfLib = Awaited<ReturnType<typeof loadPdfLib>>;
