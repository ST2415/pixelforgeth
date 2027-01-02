import { loadPdfLib } from '@/lib/pdfLib';

/** The user pressed Cancel while a PDF job was running. */
export class PdfCancelledError extends Error {
  constructor() {
    super('Cancelled');
    this.name = 'PdfCancelledError';
  }
}

export function throwIfPdfCancelled(signal?: AbortSignal) {
  if (signal?.aborted) throw new PdfCancelledError();
}

export interface PdfCompressedOutput {
  outputName: string;
  blob: Blob;
  outputSize: number;
  note?: string;
}

/** Copies the document structure, strips metadata and saves a text-preserving PDF. */
export async function compressPdfStructureOnly(
  file: File,
  signal?: AbortSignal
): Promise<PdfCompressedOutput> {
  throwIfPdfCancelled(signal);
  const { PDFDocument, sanitizePdfMetadata } = await loadPdfLib();
  throwIfPdfCancelled(signal);
  const arrayBuffer = await file.arrayBuffer();
  throwIfPdfCancelled(signal);
  // Encrypted PDFs are rejected: pdf-lib cannot decrypt them, and ignoring the
  // encryption flag would save a corrupted file.
  const pdfDoc = await PDFDocument.load(arrayBuffer);
  throwIfPdfCancelled(signal);

  // ล้าง Metadata ส่วนเกิน (รวมวันที่สร้าง/แก้ไข) เพื่อลดขนาดไฟล์โครงสร้าง
  sanitizePdfMetadata(pdfDoc);

  const bytes = await pdfDoc.save({ useObjectStreams: true });
  throwIfPdfCancelled(signal);
  const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
  const baseName = file.name.replace(/\.pdf$/i, '');

  return {
    outputName: `${baseName}_forged.pdf`,
    blob,
    outputSize: blob.size,
    note: 'คงข้อความเดิมและล้าง Metadata แล้ว',
  };
}

/**
 * Picks the best sanitized candidate when neither output is smaller than the
 * original. The original file is never returned here: its metadata was not
 * stripped, so a slightly larger clean file is safer than a hidden metadata leak.
 */
export function chooseSanitizedFallback(
  originalSize: number,
  rasterized: PdfCompressedOutput,
  structure: PdfCompressedOutput | null
): PdfCompressedOutput {
  const candidates: PdfCompressedOutput[] = structure
    ? [rasterized, structure]
    : [rasterized];
  const smallest = candidates.reduce((best, item) =>
    item.outputSize < best.outputSize ? item : best
  );

  if (structure && smallest === structure && structure.outputSize < originalSize) {
    return {
      ...smallest,
      note: 'ไฟล์ข้อความย่อเป็นภาพแล้วไม่เล็กลง จึงใช้โหมดคงข้อความแทน',
    };
  }

  return {
    ...smallest,
    note: 'ล้าง Metadata แล้วแต่ไฟล์ยังใหญ่กว่าเดิมเล็กน้อย จึงเลือกไฟล์ที่ล้าง Metadata แล้วที่เล็กที่สุด (ไม่คืนไฟล์ต้นฉบับ)',
  };
}

/**
 * In rasterize mode a PDF made of page pictures can end up bigger than the
 * original (for example, a text-only document). Try the light structure mode
 * as well, but always return a metadata-sanitized output. If the structure
 * pass fails we keep the sanitized rasterized output instead of the original.
 */
export async function keepSmallest(
  file: File,
  forged: PdfCompressedOutput,
  signal?: AbortSignal
): Promise<PdfCompressedOutput> {
  if (forged.outputSize < file.size) return forged;

  throwIfPdfCancelled(signal);
  let structure: PdfCompressedOutput | null = null;
  try {
    structure = await compressPdfStructureOnly(file, signal);
  } catch (err) {
    if (err instanceof PdfCancelledError || signal?.aborted) throw new PdfCancelledError();
    // Structure mode could not parse/save the file: the rasterized output is
    // already sanitized, so keep that rather than falling back to the original.
  }

  throwIfPdfCancelled(signal);
  return chooseSanitizedFallback(file.size, forged, structure);
}
