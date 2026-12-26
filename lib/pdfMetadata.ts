import {
  PDFArray,
  PDFContext,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFObject,
  PDFRef,
  PDFStream,
} from 'pdf-lib';

export const PDF_METADATA_PRODUCER = 'PIXELFORGETH';

const KEY_METADATA = PDFName.of('Metadata');
const KEY_NAMES = PDFName.of('Names');
const KEY_EMBEDDED_FILES = PDFName.of('EmbeddedFiles');
const KEY_AF = PDFName.of('AF');
const KEY_ANNOTS = PDFName.of('Annots');
const KEY_SUBTYPE = PDFName.of('Subtype');
const KEY_FS = PDFName.of('FS');
const NAME_FILE_ATTACHMENT = PDFName.of('FileAttachment');

function resolveValue(
  context: PDFContext,
  value: PDFObject | undefined
): PDFObject | undefined {
  return value instanceof PDFRef ? context.lookup(value) : value;
}

function resolveDict(
  context: PDFContext,
  value: PDFObject | undefined
): PDFDict | undefined {
  const resolved = resolveValue(context, value);
  return resolved instanceof PDFDict ? resolved : undefined;
}

function resolveArray(
  context: PDFContext,
  value: PDFObject | undefined
): PDFArray | undefined {
  const resolved = resolveValue(context, value);
  return resolved instanceof PDFArray ? resolved : undefined;
}

/**
 * Deletes an attachment-shaped object tree (name tree, filespec, embedded file
 * stream) from the PDF context so pdf-lib will not serialize unreachable bytes.
 */
function deleteAttachmentTree(
  context: PDFContext,
  value: PDFObject | undefined,
  seen: Set<PDFRef>
): void {
  if (!value) return;
  if (value instanceof PDFRef) {
    if (seen.has(value)) return;
    seen.add(value);
    const resolved = context.lookup(value);
    if (resolved) deleteAttachmentTree(context, resolved, seen);
    context.delete(value);
    return;
  }
  if (value instanceof PDFDict) {
    for (const child of value.values()) deleteAttachmentTree(context, child, seen);
    return;
  }
  if (value instanceof PDFArray) {
    for (const child of value.asArray()) deleteAttachmentTree(context, child, seen);
  }
}

/** Removes XMP metadata streams (`/Metadata`) and associated files (`/AF`). */
function stripMetadataAndAssociatedFiles(context: PDFContext): void {
  const seenRefs = new Set<string>();
  const seenObjects = new Set<PDFObject>();

  const visit = (value: PDFObject | undefined): void => {
    if (!value) return;
    if (value instanceof PDFRef) {
      if (seenRefs.has(value.tag)) return;
      seenRefs.add(value.tag);
      visit(context.lookup(value));
      return;
    }
    if (seenObjects.has(value)) return;
    seenObjects.add(value);

    if (value instanceof PDFDict) {
      // Some malformed PDFs attach metadata to nested resource dictionaries or
      // annotations, so clear it from every reachable dictionary rather than
      // only catalog/pages.
      if (value.has(KEY_METADATA)) value.delete(KEY_METADATA);
      if (value.has(KEY_AF)) value.delete(KEY_AF);
      for (const child of value.values()) visit(child);
      return;
    }
    if (value instanceof PDFStream) {
      visit(value.dict);
      return;
    }
    if (value instanceof PDFArray) {
      for (const child of value.asArray()) visit(child);
    }
  };

  visit(context.trailerInfo.Root);
  visit(context.trailerInfo.Info);
  visit(context.trailerInfo.Encrypt);
  visit(context.trailerInfo.ID);
}

/** Removes catalog `/Names /EmbeddedFiles` entries and their embedded files. */
function stripEmbeddedFiles(pdfDoc: PDFDocument, seen: Set<PDFRef>): void {
  const { context } = pdfDoc;
  const catalog = pdfDoc.catalog;
  const namesValue = catalog.get(KEY_NAMES);
  const names = resolveDict(context, namesValue);
  if (!names || !names.has(KEY_EMBEDDED_FILES)) return;

  const embeddedFiles = names.get(KEY_EMBEDDED_FILES);
  names.delete(KEY_EMBEDDED_FILES);
  deleteAttachmentTree(context, embeddedFiles, seen);

  if (names.keys().length === 0) {
    catalog.delete(KEY_NAMES);
    if (namesValue instanceof PDFRef && !seen.has(namesValue)) {
      seen.add(namesValue);
      context.delete(namesValue);
    }
  }
}

/** Removes page FileAttachment annotations and their embedded files. */
function stripFileAttachmentAnnotations(
  pdfDoc: PDFDocument,
  seen: Set<PDFRef>
): void {
  const { context } = pdfDoc;

  for (const page of pdfDoc.getPages()) {
    const annotsValue = page.node.get(KEY_ANNOTS);
    const annots = resolveArray(context, annotsValue);
    if (!annots) continue;

    let removed = false;
    for (let i = annots.size() - 1; i >= 0; i--) {
      const item = annots.get(i);
      const annot = resolveDict(context, item);
      if (!annot) continue;
      const subtype = resolveValue(context, annot.get(KEY_SUBTYPE));
      if (subtype !== NAME_FILE_ATTACHMENT) continue;

      for (const key of [KEY_FS, KEY_AF]) {
        const attached = annot.get(key);
        if (!attached) continue;
        annot.delete(key);
        deleteAttachmentTree(context, attached, seen);
      }

      annots.remove(i);
      removed = true;
      if (item instanceof PDFRef && !seen.has(item)) {
        seen.add(item);
        context.delete(item);
      }
    }

    if (removed && annots.size() === 0) {
      page.node.delete(KEY_ANNOTS);
      if (annotsValue instanceof PDFRef && !seen.has(annotsValue)) {
        seen.add(annotsValue);
        context.delete(annotsValue);
      }
    }
  }
}

function randomFileIdentifier(): string {
  const bytes = new Uint8Array(16);
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}

/**
 * Replaces trailer `/ID` with fresh file identifiers so outputs cannot be
 * correlated with source documents through their original PDF identifier.
 */
function regenerateTrailerId(context: PDFContext): void {
  const id = PDFHexString.of(randomFileIdentifier());
  context.trailerInfo.ID = context.obj([id, id]);
}

/**
 * pdf-lib serializes every object in the context, including objects no longer
 * referenced after deleting metadata or attachments. Sweep anything that is
 * not reachable from the trailer so removed bytes cannot remain in the output.
 */
function sweepUnreachableObjects(context: PDFContext): void {
  const reachable = new Set<string>();
  const seenObjects = new Set<PDFObject>();

  const visit = (value: PDFObject | undefined): void => {
    if (!value) return;
    if (value instanceof PDFRef) {
      if (reachable.has(value.tag)) return;
      reachable.add(value.tag);
      visit(context.lookup(value));
      return;
    }
    if (seenObjects.has(value)) return;
    seenObjects.add(value);

    if (value instanceof PDFDict) {
      for (const child of value.values()) visit(child);
      return;
    }
    if (value instanceof PDFStream) {
      visit(value.dict);
      return;
    }
    if (value instanceof PDFArray) {
      for (const child of value.asArray()) visit(child);
    }
  };

  visit(context.trailerInfo.Root);
  visit(context.trailerInfo.Info);
  visit(context.trailerInfo.Encrypt);
  visit(context.trailerInfo.ID);

  for (const [ref] of context.enumerateIndirectObjects()) {
    if (!reachable.has(ref.tag)) context.delete(ref);
  }
}

/**
 * Clears every entry in the PDF Info dictionary (title, author, subject,
 * keywords, CreationDate, ModDate, custom fields), removes XMP metadata
 * streams and embedded files/attachments, replaces trailer `/ID`, and stamps
 * PixelForgeth as the producer and creator. Call this right before saving an
 * output PDF: pdf-lib otherwise leaves its own producer and dates in
 * loaded/created files and structure-preserving jobs would keep hidden
 * document metadata.
 */
export function sanitizePdfMetadata(pdfDoc: PDFDocument): void {
  const { context } = pdfDoc;
  const info = context.lookup(context.trailerInfo.Info);
  if (info instanceof PDFDict) {
    for (const key of info.keys()) info.delete(key);
  } else {
    context.trailerInfo.Info = context.register(context.obj({}));
  }

  const seen = new Set<PDFRef>();
  stripEmbeddedFiles(pdfDoc, seen);
  stripFileAttachmentAnnotations(pdfDoc, seen);
  stripMetadataAndAssociatedFiles(context);

  pdfDoc.setProducer(PDF_METADATA_PRODUCER);
  pdfDoc.setCreator(PDF_METADATA_PRODUCER);
  regenerateTrailerId(context);
  sweepUnreachableObjects(context);
}
