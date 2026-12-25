import { describe, expect, it } from 'vitest';
import { hasExifGps } from '@/lib/exifGps';

function segment(marker: number, payload: number[]): number[] {
  const length = payload.length + 2;
  return [0xff, marker, (length >> 8) & 0xff, length & 0xff, ...payload];
}

function tiffWithTags(tags: number[], littleEndian = true): number[] {
  const bytes: number[] = [];
  const write16 = (value: number) => {
    bytes.push(littleEndian ? value & 0xff : (value >> 8) & 0xff);
    bytes.push(littleEndian ? (value >> 8) & 0xff : value & 0xff);
  };
  const write32 = (value: number) => {
    if (littleEndian) {
      bytes.push(value & 0xff, (value >> 8) & 0xff, (value >> 16) & 0xff, (value >> 24) & 0xff);
    } else {
      bytes.push((value >> 24) & 0xff, (value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff);
    }
  };

  // Byte order, TIFF magic, IFD0 offset (8)
  bytes.push(littleEndian ? 0x49 : 0x4d, littleEndian ? 0x49 : 0x4d);
  write16(42);
  write32(8);

  // IFD0 entries
  write16(tags.length);
  for (const tag of tags) {
    write16(tag);
    write16(3); // SHORT
    write32(1);
    write32(0);
  }
  write32(0); // next IFD
  return bytes;
}

function jpegWith(appSegments: number[][], scanTail: number[] = []): Uint8Array {
  const bytes = [0xff, 0xd8];
  for (const seg of appSegments) bytes.push(...seg);
  bytes.push(...scanTail);
  bytes.push(0xff, 0xd9);
  return Uint8Array.from(bytes);
}

function mockFile(bytes: Uint8Array, type = 'image/jpeg', name = 'photo.jpg'): File {
  const copy = bytes.slice();
  return {
    type,
    name,
    slice: () => ({ arrayBuffer: async () => copy.buffer }),
  } as unknown as File;
}

const exifSegment = (tiff: number[]) =>
  segment(0xe1, [0x45, 0x78, 0x69, 0x66, 0x00, 0x00, ...tiff]);

describe('hasExifGps', () => {
  it('finds the GPS IFD pointer in little-endian and big-endian TIFF headers', async () => {
    const little = jpegWith([exifSegment(tiffWithTags([0x010f, 0x8825], true))]);
    const big = jpegWith([exifSegment(tiffWithTags([0x010f, 0x8825], false))]);
    await expect(hasExifGps(mockFile(little))).resolves.toBe(true);
    await expect(hasExifGps(mockFile(big))).resolves.toBe(true);
  });

  it('returns false for EXIF without a GPS entry', async () => {
    const bytes = jpegWith([exifSegment(tiffWithTags([0x010f, 0x0112]))]);
    await expect(hasExifGps(mockFile(bytes))).resolves.toBe(false);
  });

  it('keeps scanning past non-EXIF APP1 segments', async () => {
    const xmp = segment(0xe1, [0x68, 0x74, 0x74, 0x70]); // "http" XMP header
    const app0 = segment(0xe0, [0x4a, 0x46, 0x49, 0x46, 0x00]);
    const bytes = jpegWith([app0, xmp, exifSegment(tiffWithTags([0x8825]))]);
    await expect(hasExifGps(mockFile(bytes))).resolves.toBe(true);
  });

  it('handles fill bytes before markers', async () => {
    const bytes = jpegWith([
      [0xff, 0xff, ...segment(0xe1, [0x45, 0x78, 0x69, 0x66, 0, 0, ...tiffWithTags([0x8825])])],
    ]);
    await expect(hasExifGps(mockFile(bytes))).resolves.toBe(true);
  });

  it('does not throw on truncated or damaged EXIF segments', async () => {
    const full = exifSegment(tiffWithTags([0x8825]));
    const truncated = jpegWith([full.slice(0, 12)]);
    const damaged = Uint8Array.from([0xff, 0xd8, 0xff, 0xe1, 0x00, 0x00]);
    await expect(hasExifGps(mockFile(truncated))).resolves.toBe(false);
    await expect(hasExifGps(mockFile(damaged))).resolves.toBe(false);
  });

  it('returns false for non-JPEG files without a JPEG extension', async () => {
    const bytes = jpegWith([exifSegment(tiffWithTags([0x8825]))]);
    await expect(hasExifGps(mockFile(bytes, 'image/png', 'photo.png'))).resolves.toBe(false);
    await expect(hasExifGps(mockFile(bytes, 'application/pdf', 'photo.pdf'))).resolves.toBe(false);
  });

  it('recognizes JPEG by extension when the MIME type is missing', async () => {
    const bytes = jpegWith([exifSegment(tiffWithTags([0x8825]))]);
    await expect(hasExifGps(mockFile(bytes, '', 'PHOTO.JPG'))).resolves.toBe(true);
    await expect(hasExifGps(mockFile(bytes, 'application/octet-stream', 'photo.jpeg'))).resolves.toBe(true);
  });

  it('returns false for truncated TIFF directories and invalid byte order', async () => {
    const truncatedIfd = jpegWith([
      exifSegment([0x49, 0x49, 42, 0, 8, 0, 0, 0, 0xff, 0xff]),
    ]);
    const badOrder = jpegWith([exifSegment([0x00, 0x00, 42, 0, 8, 0, 0, 0])]);
    await expect(hasExifGps(mockFile(truncatedIfd))).resolves.toBe(false);
    await expect(hasExifGps(mockFile(badOrder))).resolves.toBe(false);
  });
});
