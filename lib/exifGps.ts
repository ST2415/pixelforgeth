// Tiny EXIF reader. It only answers one question: does this JPEG hold GPS data?
// (IFD0 tag 0x8825 is the pointer to the GPS block.)

export async function hasExifGps(file: File): Promise<boolean> {
  if (!/^image\/(?:jpe?g|pjpeg)$/i.test(file.type)) return false;

  try {
    const buffer = await file.slice(0, 256 * 1024).arrayBuffer();
    const view = new DataView(buffer);
    if (view.byteLength < 4 || view.getUint16(0) !== 0xffd8) return false;

    let offset = 2;
    while (offset + 4 < view.byteLength) {
      if (view.getUint8(offset) !== 0xff) return false;
      const marker = view.getUint8(offset + 1);
      const length = view.getUint16(offset + 2);

      // APP1 segment that starts with "Exif\0\0"
      if (marker === 0xe1 && view.getUint32(offset + 4) === 0x45786966) {
        return ifd0HasGps(view, offset + 10);
      }
      if (marker === 0xda) return false; // start of image data
      offset += 2 + length;
    }
  } catch {
    // damaged file: treat as "no GPS"
  }
  return false;
}

function ifd0HasGps(view: DataView, tiffStart: number): boolean {
  const byteOrder = view.getUint16(tiffStart);
  const little = byteOrder === 0x4949;
  if (!little && byteOrder !== 0x4d4d) return false;

  const ifdOffset = view.getUint32(tiffStart + 4, little);
  const entryCount = view.getUint16(tiffStart + ifdOffset, little);

  for (let i = 0; i < entryCount; i++) {
    const entry = tiffStart + ifdOffset + 2 + i * 12;
    if (entry + 12 > view.byteLength) return false;
    if (view.getUint16(entry, little) === 0x8825) return true;
  }
  return false;
}
