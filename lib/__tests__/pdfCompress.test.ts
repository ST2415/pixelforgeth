import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import {
  PdfCancelledError,
  chooseSanitizedFallback,
  compressPdfStructureOnly,
  keepSmallest,
  type PdfCompressedOutput,
} from '@/lib/pdfCompress';

async function makeSecretPdf(): Promise<File> {
  const doc = await PDFDocument.create();
  doc.addPage([200, 300]);
  doc.setTitle('Secret title');
  doc.setAuthor('Secret author');
  doc.setSubject('Secret subject');
  doc.setKeywords(['secret']);
  doc.setCreationDate(new Date('2020-01-02T03:04:05Z'));
  doc.setModificationDate(new Date('2021-02-03T04:05:06Z'));
  const bytes = await doc.save({ useObjectStreams: true });
  return new File([new Uint8Array(bytes)], 'secret.pdf', { type: 'application/pdf' });
}

async function readInfo(blob: Blob) {
  const reloaded = await PDFDocument.load(await blob.arrayBuffer(), { updateMetadata: false });
  return {
    title: reloaded.getTitle(),
    author: reloaded.getAuthor(),
    subject: reloaded.getSubject(),
    producer: reloaded.getProducer(),
    creator: reloaded.getCreator(),
    creationDate: reloaded.getCreationDate(),
    modificationDate: reloaded.getModificationDate(),
  };
}

function oversizedOutput(bytes: number): PdfCompressedOutput {
  const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
  return {
    outputName: 'secret_compressed.pdf',
    blob,
    outputSize: blob.size,
  };
}

describe('PDF Compress sanitized fallback', () => {
  it('never returns the original metadata-bearing file when no sanitized output is smaller', async () => {
    const original = await makeSecretPdf();
    // Simulate a rasterized pass that ended up larger than the tiny source PDF.
    const forged = oversizedOutput(original.size + 10_000);

    const result = await keepSmallest(original, forged);

    expect(result.blob).not.toBe(original);
    expect(result.outputSize).toBeLessThan(forged.outputSize);
    expect(result.note).toBeTruthy();
    const info = await readInfo(result.blob);
    expect(info.title).toBeUndefined();
    expect(info.author).toBeUndefined();
    expect(info.subject).toBeUndefined();
    expect(info.creationDate).toBeUndefined();
    expect(info.modificationDate).toBeUndefined();
    expect(info.producer).toBe('PIXELFORGETH');
    expect(info.creator).toBe('PIXELFORGETH');
  });

  it('returns the sanitized structure-only PDF even when it is larger than the original', async () => {
    const original = await makeSecretPdf();
    const structure = await compressPdfStructureOnly(original);
    const info = await readInfo(structure.blob);
    expect(info.title).toBeUndefined();
    expect(info.author).toBeUndefined();
    expect(info.creationDate).toBeUndefined();
    expect(info.producer).toBe('PIXELFORGETH');
    expect(info.creator).toBe('PIXELFORGETH');
  });

  it('chooses the smaller sanitized candidate when every candidate is larger than the original', () => {
    const rasterized = oversizedOutput(1_500);
    const structure = oversizedOutput(1_200);

    const chosen = chooseSanitizedFallback(1_000, rasterized, structure);
    expect(chosen.blob).toBe(structure.blob);
    expect(chosen.outputSize).toBe(1_200);
    expect(chosen.note).toContain('ไม่คืนไฟล์ต้นฉบับ');

    const fallbackOnly = chooseSanitizedFallback(1_000, rasterized, null);
    expect(fallbackOnly.blob).toBe(rasterized.blob);
    expect(fallbackOnly.outputSize).toBe(1_500);
    expect(fallbackOnly.note).toContain('Metadata');
  });

  it('keeps the sanitized rasterized output when the structure pass fails', async () => {
    // Not a valid PDF, so PDFDocument.load throws in structure mode.
    const invalid = new File([new Uint8Array([1, 2, 3, 4])], 'broken.pdf', {
      type: 'application/pdf',
    });
    const forged = oversizedOutput(4);

    const result = await keepSmallest(invalid, forged);
    expect(result.blob).toBe(forged.blob);
    expect(result.outputSize).toBe(forged.outputSize);
    expect(result.note).toContain('Metadata');
  });

  it('propagates cancellation from the structure pass', async () => {
    const original = await makeSecretPdf();
    const forged = oversizedOutput(original.size + 10_000);
    const controller = new AbortController();
    controller.abort();

    await expect(keepSmallest(original, forged, controller.signal)).rejects.toBeInstanceOf(
      PdfCancelledError
    );
  });
});
