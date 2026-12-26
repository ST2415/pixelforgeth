import { describe, expect, it } from 'vitest';
import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFRef,
} from 'pdf-lib';
import { PDF_METADATA_PRODUCER, sanitizePdfMetadata } from '@/lib/pdfMetadata';

function lookupDict(doc: PDFDocument, value: unknown): PDFDict | undefined {
  if (!value) return undefined;
  const resolved = doc.context.lookup(value as PDFRef);
  return resolved instanceof PDFDict ? resolved : undefined;
}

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

  it('replaces trailer /ID with fresh file identifiers', async () => {
    const doc = await PDFDocument.create();
    doc.addPage();
    const sourceIdA = 'A1B2C3D4E5F60718293A4B5C6D7E8F90';
    const sourceIdB = '0F1E2D3C4B5A69788796A5B4C3D2E1F0';
    doc.context.trailerInfo.ID = doc.context.obj([
      PDFHexString.of(sourceIdA),
      PDFHexString.of(sourceIdB),
    ]);

    sanitizePdfMetadata(doc);

    const bytes = await doc.save({ useObjectStreams: false });
    const raw = new TextDecoder('latin1').decode(bytes);
    expect(raw).not.toContain(sourceIdA);
    expect(raw).not.toContain(sourceIdB);

    const reloaded = await PDFDocument.load(bytes, { updateMetadata: false });
    const idArray = reloaded.context.lookup(
      reloaded.context.trailerInfo.ID,
      PDFArray
    );
    expect(idArray.size()).toBe(2);
    const id = idArray.lookup(0, PDFHexString).asString();
    expect(id).toMatch(/^[0-9A-F]{32}$/);
    expect(id).not.toBe(sourceIdA);
    expect(id).not.toBe(sourceIdB);
    expect(idArray.lookup(1, PDFHexString).asString()).toBe(id);
  });

  it('strips XMP metadata, embedded files, associated files and file attachments without removing regular annotations', async () => {
    const source = await PDFDocument.create();
    const page = source.addPage([200, 200]);
    const { context } = source;

    // XMP metadata streams attached to the catalog and page.
    source.catalog.set(
      PDFName.of('Metadata'),
      context.register(context.stream('SecretCatalogXmpMetadata'))
    );
    page.node.set(
      PDFName.of('Metadata'),
      context.register(context.stream('SecretPageXmpMetadata'))
    );

    // Embedded file via pdf-lib's attachment API (also writes /Names and /AF).
    await source.attach(
      new TextEncoder().encode('SecretEmbeddedPayload'),
      'secret-attachment.txt',
      { mimeType: 'text/plain' }
    );

    // Materialize the lazy attachment so the loaded doc matches PDFs opened by tools.
    const sourceBytes = await source.save({ useObjectStreams: false });
    const doc = await PDFDocument.load(sourceBytes, { updateMetadata: false });
    const loadedContext = doc.context;
    const loadedCatalog = doc.catalog;
    const loadedPage = doc.getPage(0);

    // Keep a non-attachment name tree entry to prove only EmbeddedFiles is removed.
    const names = lookupDict(
      doc,
      loadedCatalog.get(PDFName.of('Names'))
    );
    expect(names).toBeInstanceOf(PDFDict);
    names?.set(PDFName.of('Dests'), loadedContext.obj({ Names: [] }));

    // Page-level associated file.
    loadedPage.node.set(
      PDFName.of('AF'),
      loadedContext.obj([
        loadedContext.register(
          loadedContext.stream('SecretPageAssociatedFile')
        ),
      ])
    );

    // FileAttachment annotation with a file spec, embedded payload and appearance.
    const annotationPayloadRef = loadedContext.register(
      loadedContext.stream('SecretAnnotationPayload')
    );
    const annotationFileSpecRef = loadedContext.register(
      loadedContext.obj({
        Type: 'Filespec',
        F: 'note.txt',
        UF: 'note.txt',
        EF: { F: annotationPayloadRef },
      })
    );
    const attachmentAnnot = loadedContext.obj({
      Type: 'Annot',
      Subtype: 'FileAttachment',
      Rect: [10, 10, 30, 30],
      FS: annotationFileSpecRef,
    });
    const appearanceRef = loadedContext.register(
      loadedContext.stream('SecretAnnotationAppearance')
    );
    attachmentAnnot.set(
      PDFName.of('AP'),
      loadedContext.obj({ N: appearanceRef })
    );
    const attachmentAnnotRef = loadedContext.register(attachmentAnnot);

    const linkAssociatedFileRef = loadedContext.register(
      loadedContext.stream('SecretLinkAssociatedFile')
    );
    const linkAnnotRef = loadedContext.register(
      loadedContext.obj({
        Type: 'Annot',
        Subtype: 'Link',
        Rect: [0, 0, 20, 20],
        AF: [linkAssociatedFileRef],
      })
    );
    loadedPage.node.set(
      PDFName.of('Annots'),
      loadedContext.obj([attachmentAnnotRef, linkAnnotRef])
    );

    sanitizePdfMetadata(doc);

    const bytes = await doc.save({ useObjectStreams: false });
    const raw = new TextDecoder('latin1').decode(bytes);
    for (const marker of [
      'SecretCatalogXmpMetadata',
      'SecretPageXmpMetadata',
      'SecretPageAssociatedFile',
      'SecretAnnotationPayload',
      'SecretAnnotationAppearance',
      'SecretLinkAssociatedFile',
    ]) {
      expect(raw).not.toContain(marker);
    }

    const reloaded = await PDFDocument.load(bytes, { updateMetadata: false });
    expect(reloaded.getPageCount()).toBe(1);
    const reloadedPage = reloaded.getPage(0);
    expect(reloaded.catalog.get(PDFName.of('Metadata'))).toBeUndefined();
    expect(reloadedPage.node.get(PDFName.of('Metadata'))).toBeUndefined();
    expect(reloaded.catalog.get(PDFName.of('AF'))).toBeUndefined();
    expect(reloadedPage.node.get(PDFName.of('AF'))).toBeUndefined();

    const reloadedNames = lookupDict(
      reloaded,
      reloaded.catalog.get(PDFName.of('Names'))
    );
    expect(reloadedNames?.has(PDFName.of('EmbeddedFiles'))).toBe(false);
    expect(reloadedNames?.has(PDFName.of('Dests'))).toBe(true);

    const annotsValue = reloadedPage.node.get(PDFName.of('Annots'));
    expect(annotsValue).toBeDefined();
    const annots = reloaded.context.lookup(annotsValue, PDFArray);
    expect(annots.size()).toBe(1);
    const keptAnnot = lookupDict(reloaded, annots.get(0));
    expect(keptAnnot?.get(PDFName.of('Subtype'))?.toString()).toBe('/Link');
    expect(keptAnnot?.get(PDFName.of('AF'))).toBeUndefined();

    const objects = reloaded.context
      .enumerateIndirectObjects()
      .map(([, object]) => object);
    for (const type of ['/EmbeddedFile', '/Filespec']) {
      expect(
        objects.some(
          (object) =>
            object instanceof PDFDict &&
            object.get(PDFName.of('Type'))?.toString() === type
        )
      ).toBe(false);
    }
    expect(
      objects.some(
        (object) =>
          object instanceof PDFDict &&
          object.get(PDFName.of('Subtype'))?.toString() === '/FileAttachment'
      )
    ).toBe(false);

    expect(reloaded.getProducer()).toBe(PDF_METADATA_PRODUCER);
    expect(reloaded.getCreator()).toBe(PDF_METADATA_PRODUCER);
  });
});
