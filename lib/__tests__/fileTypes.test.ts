import { describe, expect, it } from 'vitest';
import { isPdfFile, isVideoFile } from '@/lib/fileTypes';

describe('isPdfFile', () => {
  it('accepts PDFs by MIME type even when the name has no .pdf extension', () => {
    expect(isPdfFile({ type: 'application/pdf', name: 'doc.pdf' })).toBe(true);
    expect(isPdfFile({ type: 'application/pdf', name: 'doc' })).toBe(true);
    expect(isPdfFile({ type: '', name: 'DOC.PDF' })).toBe(true);
    expect(isPdfFile({ type: 'application/octet-stream', name: 'scan.pdf' })).toBe(true);
  });

  it('rejects other files', () => {
    expect(isPdfFile({ type: 'image/png', name: 'photo.png' })).toBe(false);
    expect(isPdfFile({ type: 'text/plain', name: 'notes.txt' })).toBe(false);
  });
});

describe('isVideoFile', () => {
  it('accepts video MIME types and known extensions', () => {
    expect(isVideoFile({ type: 'video/mp4', name: 'clip.mp4' })).toBe(true);
    expect(isVideoFile({ type: '', name: 'clip.mp4' })).toBe(true);
    expect(
      isVideoFile({ type: 'application/octet-stream', name: 'clip.m4v' })
    ).toBe(true);
    expect(isVideoFile({ type: '', name: 'clip.MKV' })).toBe(true);
  });

  it('rejects non-video files', () => {
    expect(isVideoFile({ type: 'audio/mpeg', name: 'song.mp3' })).toBe(false);
    expect(isVideoFile({ type: 'image/png', name: 'photo.png' })).toBe(false);
    expect(isVideoFile({ type: 'text/plain', name: 'notes.txt' })).toBe(false);
  });
});
