import { describe, expect, it } from 'vitest';
import { PDFDict, PDFDocument, PDFName } from 'pdf-lib';
import { PDF_METADATA_PRODUCER, sanitizePdfMetadata } from '@/lib/pdfMetadata';

describe('sanitizePdfMetadata', () => {
  it('removes all Info entries including dates and custom fields, then stamps PixelForgeth', async () => {
    const doc = await PDFDocument.create();
    doc.addPage();
    doc.setTitle('Secret title');
    doc.setAuthor('Secret author');
    doc.setSubject('Secret subject');
    doc.setKeywords(['secret', 'metadata']);
    doc.setProducer('Other producer');
    doc.setCreator('Other creator');
    doc.setCreationDate(new Date('2020-01-02T03:04:05Z'));
    doc.setModificationDate(new Date('2021-02-03T04:05:06Z'));
    const info = doc.context.lookup(doc.context.trailerInfo.Info, PDFDict);
    info.set(PDFName.of('Company'), PDFName.of('SecretCompany'));

    sanitizePdfMetadata(doc);

    const bytes = await doc.save({ useObjectStreams: false });
    const reloaded = await PDFDocument.load(bytes, { updateMetadata: false });
    const reloadedInfo = reloaded.context.lookup(
      reloaded.context.trailerInfo.Info,
      PDFDict
    );

    expect(reloaded.getTitle()).toBeUndefined();
    expect(reloaded.getAuthor()).toBeUndefined();
    expect(reloaded.getSubject()).toBeUndefined();
    expect(reloaded.getKeywords()).toBeUndefined();
    expect(reloaded.getCreationDate()).toBeUndefined();
    expect(reloaded.getModificationDate()).toBeUndefined();
    expect(reloaded.getProducer()).toBe(PDF_METADATA_PRODUCER);
    expect(reloaded.getCreator()).toBe(PDF_METADATA_PRODUCER);
    expect(reloadedInfo.has(PDFName.of('Company'))).toBe(false);
    expect(reloadedInfo.keys()).toHaveLength(2);
  });

  it('clears metadata that pdf-lib adds while loading a source PDF', async () => {
    const source = await PDFDocument.create();
    source.addPage();
    source.setTitle('Loaded title');
    source.setAuthor('Loaded author');
    const sourceBytes = await source.save();

    const loaded = await PDFDocument.load(sourceBytes);
    expect(loaded.getProducer()).toContain('pdf-lib');
    expect(loaded.getModificationDate()).toBeInstanceOf(Date);

    sanitizePdfMetadata(loaded);

    const bytes = await loaded.save({ useObjectStreams: false });
    const reloaded = await PDFDocument.load(bytes, { updateMetadata: false });
    expect(reloaded.getTitle()).toBeUndefined();
    expect(reloaded.getAuthor()).toBeUndefined();
    expect(reloaded.getCreationDate()).toBeUndefined();
    expect(reloaded.getModificationDate()).toBeUndefined();
    expect(reloaded.getProducer()).toBe(PDF_METADATA_PRODUCER);
    expect(reloaded.getCreator()).toBe(PDF_METADATA_PRODUCER);
  });
});
