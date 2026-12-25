// Tiny EXIF reader. It only answers one question: does this JPEG hold GPS data?
// (IFD0 tag 0x8825 is the pointer to the GPS block.)

function isJpegFile(file: Pick<File, 'type' | 'name'>): boolean {
  const type = file.type.trim().toLowerCase();
  if (type === 'image/jpeg' || type === 'image/jpg' || type === 'image/pjpeg') return true;
  if (!type || type === 'application/octet-stream' || type === 'binary/octet-stream') {
    return /\.jpe?g$/i.test(file.name);
  }
  return false;
}

export async function hasExifGps(file: File): Promise<boolean> {
  if (!isJpegFile(file)) return false;

  try {
    const buffer = await file.slice(0, 256 * 1024).arrayBuffer();
    const view = new DataView(buffer);
    if (view.byteLength < 4 || view.getUint16(0) !== 0xffd8) return false;

    let offset = 2;
    while (offset + 1 < view.byteLength) {
      if (view.getUint8(offset) !== 0xff) return false;

      // Skip fill 0xFF bytes before the actual marker.
      let markerPos = offset + 1;
      while (markerPos < view.byteLength && view.getUint8(markerPos) === 0xff) markerPos++;
      if (markerPos + 1 > view.byteLength) return false;
      const marker = view.getUint8(markerPos);

      if (marker === 0xda || marker === 0xd9) return false; // start of image data / end of image

      // Standalone markers without a length field.
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) {
        offset = markerPos + 1;
        continue;
      }

      // The marker needs a 2-byte length field at markerPos + 1.
      if (markerPos + 3 > view.byteLength) return false;
      const length = view.getUint16(markerPos + 1);
      if (length < 2) return false;

      const segmentStart = markerPos + 3;
      const segmentEnd = markerPos + 1 + length;
      if (segmentEnd > view.byteLength) return false; // segment extends past our slice

      // APP1 segment that starts with "Exif\0\0"
      if (
        marker === 0xe1 &&
        length >= 8 &&
        view.getUint32(segmentStart) === 0x45786966 &&
        ifd0HasGps(view, segmentStart + 6)
      ) {
        return true;
      }

      offset = segmentEnd;
    }
  } catch {
    // damaged file: treat as "no GPS"
  }
  return false;
}

function ifd0HasGps(view: DataView, tiffStart: number): boolean {
  if (tiffStart + 8 > view.byteLength) return false;
  const byteOrder = view.getUint16(tiffStart);
  const little = byteOrder === 0x4949;
  if (!little && byteOrder !== 0x4d4d) return false;

  const ifdOffset = view.getUint32(tiffStart + 4, little);
  const ifdStart = tiffStart + ifdOffset;
  if (ifdStart < 0 || ifdStart + 2 > view.byteLength) return false;

  const entryCount = view.getUint16(ifdStart, little);
  for (let i = 0; i < entryCount; i++) {
    const entry = ifdStart + 2 + i * 12;
    if (entry + 12 > view.byteLength) return false;
    if (view.getUint16(entry, little) === 0x8825) return true;
  }
  return false;
}
