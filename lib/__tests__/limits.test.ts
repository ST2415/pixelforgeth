import { describe, expect, it } from 'vitest';
import { DEFAULT_ASSET_MANIFEST, sanitizeAssetBase } from '@/lib/assetManifest';
import {
  MAX_BATCH_FILES,
  MAX_PDF_SPLIT_OUTPUT_FILES,
  maxBatchFilesLabel,
  partitionByBatchLimit,
  singleFileNotice,
} from '@/lib/limits';

describe('batch limits', () => {
  it('caps incoming files at the per-run limit and reports the overflow', () => {
    const incoming = Array.from({ length: 60 }, (_, i) => `file-${i}`);
    const result = partitionByBatchLimit(incoming, 0, 'image');

    expect(result.accepted).toHaveLength(MAX_BATCH_FILES.image);
    expect(result.rejected).toHaveLength(10);
    expect(result.message).toContain('50');
    expect(result.message).toContain('10');
  });

  it('counts files already queued and allows an exact fit without a notice', () => {
    const partial = partitionByBatchLimit(['a', 'b', 'c'], 49, 'pdf');
    expect(partial.accepted).toEqual(['a']);
    expect(partial.rejected).toEqual(['b', 'c']);
    expect(partial.message).toContain('มีอยู่แล้ว 49');

    const exact = partitionByBatchLimit(['a'], 49, 'video');
    expect(exact.accepted).toEqual(['a']);
    expect(exact.rejected).toEqual([]);
    expect(exact.message).toBeNull();
  });

  it('provides Thai UI labels and single-file notices', () => {
    expect(maxBatchFilesLabel('video')).toContain('50');
    expect(singleFileNotice()).toContain('1 ไฟล์');
    expect(MAX_PDF_SPLIT_OUTPUT_FILES).toBeGreaterThan(0);
  });
});

describe('asset manifest bases', () => {
  it('keeps same-origin absolute paths and rejects unsafe or missing values', () => {
    expect(sanitizeAssetBase('/ffmpeg/abc123/', DEFAULT_ASSET_MANIFEST.ffmpegBase)).toBe(
      '/ffmpeg/abc123'
    );
    expect(sanitizeAssetBase('https://evil.test/ffmpeg', '/ffmpeg')).toBe('/ffmpeg');
    expect(sanitizeAssetBase('//evil.test/ffmpeg', '/ffmpeg')).toBe('/ffmpeg');
    expect(sanitizeAssetBase(undefined, '/pdfjs')).toBe('/pdfjs');
    expect(sanitizeAssetBase('/ffmpeg/../legal', '/ffmpeg')).toBe('/ffmpeg');
    expect(sanitizeAssetBase('/ffmpeg\\..\\legal', '/ffmpeg')).toBe('/ffmpeg');
    expect(sanitizeAssetBase('/ffmpeg/hash?next=/evil', '/ffmpeg')).toBe('/ffmpeg');
    expect(sanitizeAssetBase('/ffmpeg/hash#fragment', '/ffmpeg')).toBe('/ffmpeg');
    expect(sanitizeAssetBase('/', '/ffmpeg')).toBe('/ffmpeg');
    expect(sanitizeAssetBase('relative/path', '/ffmpeg')).toBe('/ffmpeg');
  });
});
