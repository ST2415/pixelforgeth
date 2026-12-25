import { describe, expect, it } from 'vitest';
import {
  imageDimensionsError,
  imageFormatLabel,
  isImageFile,
  isSupportedImageFile,
  knownImageMime,
  sameFormatMime,
} from '@/lib/imageForge';

describe('sameFormatMime', () => {
  it('keeps JPEG, PNG and WebP inputs in the same format', () => {
    expect(sameFormatMime({ type: 'image/jpeg', name: 'photo.jpg' })).toBe('image/jpeg');
    expect(sameFormatMime({ type: 'image/jpg', name: 'photo.jpg' })).toBe('image/jpeg');
    expect(sameFormatMime({ type: 'image/pjpeg', name: 'photo.jpeg' })).toBe('image/jpeg');
    expect(sameFormatMime({ type: 'image/png', name: 'icon.png' })).toBe('image/png');
    expect(sameFormatMime({ type: 'image/x-png', name: 'icon.png' })).toBe('image/png');
    expect(sameFormatMime({ type: 'image/webp', name: 'shot.webp' })).toBe('image/webp');
  });

  it('uses the file extension when the browser provides no useful MIME type', () => {
    expect(sameFormatMime({ type: '', name: 'photo.JPG' })).toBe('image/jpeg');
    expect(sameFormatMime({ type: 'application/octet-stream', name: 'photo.jpeg' })).toBe(
      'image/jpeg'
    );
    expect(sameFormatMime({ type: '', name: 'shot.webp' })).toBe('image/webp');
    expect(sameFormatMime({ type: '', name: 'icon.png' })).toBe('image/png');
  });

  it('falls back to PNG for unknown formats', () => {
    expect(sameFormatMime({ type: 'image/gif', name: 'anim.gif' })).toBe('image/png');
    expect(knownImageMime({ type: 'image/gif', name: 'anim.gif' })).toBeNull();
  });

  it('recognizes files by extension when the MIME type is missing', () => {
    expect(knownImageMime({ type: '', name: 'photo.jpg' })).toBe('image/jpeg');
    expect(knownImageMime({ type: '', name: 'icon.png' })).toBe('image/png');
    expect(knownImageMime({ type: '', name: 'shot.webp' })).toBe('image/webp');
  });
});

describe('isImageFile', () => {
  it('accepts any image MIME type', () => {
    expect(isImageFile({ type: 'image/jpeg', name: 'photo.jpg' })).toBe(true);
    expect(isImageFile({ type: 'image/gif', name: 'anim.gif' })).toBe(true);
    expect(isImageFile({ type: 'image/svg+xml', name: 'icon.svg' })).toBe(true);
  });

  it('recognizes image extensions when the browser sends no MIME or a generic one', () => {
    expect(isImageFile({ type: '', name: 'photo.JPG' })).toBe(true);
    expect(isImageFile({ type: 'application/octet-stream', name: 'photo.jpeg' })).toBe(true);
    expect(isImageFile({ type: 'binary/octet-stream', name: 'anim.gif' })).toBe(true);
    expect(isImageFile({ type: '', name: 'scan.bmp' })).toBe(true);
  });

  it('rejects non-images and misleading extensions on known non-image MIME types', () => {
    expect(isImageFile({ type: 'application/pdf', name: 'doc.pdf' })).toBe(false);
    expect(isImageFile({ type: 'text/plain', name: 'photo.jpg' })).toBe(false);
    expect(isImageFile({ type: '', name: 'notes.txt' })).toBe(false);
  });
});

describe('isSupportedImageFile', () => {
  it('accepts JPG, PNG and WebP with usable MIME or extension fallback', () => {
    expect(isSupportedImageFile({ type: 'image/jpeg', name: 'photo.jpg' })).toBe(true);
    expect(isSupportedImageFile({ type: '', name: 'photo.jpg' })).toBe(true);
    expect(isSupportedImageFile({ type: 'application/octet-stream', name: 'shot.webp' })).toBe(
      true
    );
  });

  it('rejects formats compress cannot keep unchanged', () => {
    expect(isSupportedImageFile({ type: 'image/gif', name: 'anim.gif' })).toBe(false);
    expect(isSupportedImageFile({ type: '', name: 'anim.gif' })).toBe(false);
  });
});

describe('imageFormatLabel', () => {
  it('uses the known output label when available', () => {
    expect(imageFormatLabel({ type: 'image/jpeg', name: 'photo.jpg' })).toBe('JPG');
    expect(imageFormatLabel({ type: 'application/octet-stream', name: 'photo.jpeg' })).toBe('JPG');
    expect(imageFormatLabel({ type: '', name: 'icon.png' })).toBe('PNG');
  });

  it('uses the MIME subtype or extension instead of a generic MIME label', () => {
    expect(imageFormatLabel({ type: 'image/gif', name: 'anim.gif' })).toBe('GIF');
    expect(imageFormatLabel({ type: 'image/svg+xml', name: 'icon.svg' })).toBe('SVG');
    expect(imageFormatLabel({ type: '', name: 'scan.bmp' })).toBe('BMP');
    expect(imageFormatLabel({ type: 'application/octet-stream', name: 'blob' })).toBe('IMAGE');
  });
});

describe('imageDimensionsError', () => {
  it('accepts dimensions within the shared limits', () => {
    expect(imageDimensionsError(1920, 1080)).toBeNull();
    expect(imageDimensionsError(10000, 10000)).toBeNull();
  });

  it('rejects invalid, oversized and too-many-pixel results', () => {
    expect(imageDimensionsError(0, 100)).toContain('ไม่ถูกต้อง');
    expect(imageDimensionsError(Number.NaN, 100)).toContain('ไม่ถูกต้อง');
    expect(imageDimensionsError(16385, 100)).toContain('16384');
    expect(imageDimensionsError(10001, 10001)).toContain('100 ล้านพิกเซล');
  });
});
