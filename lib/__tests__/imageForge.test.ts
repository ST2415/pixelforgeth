import { describe, expect, it } from 'vitest';
import { knownImageMime, sameFormatMime } from '@/lib/imageForge';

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
