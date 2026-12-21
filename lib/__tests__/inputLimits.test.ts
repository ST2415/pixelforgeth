import { describe, expect, it } from 'vitest';
import {
  exceedsInputLimit,
  inputTooLargeMessage,
  MAX_IMAGE_BYTES,
  MAX_IMAGE_LABEL,
  MAX_PDF_BYTES,
  MAX_PDF_LABEL,
  MAX_VIDEO_BYTES,
  MAX_VIDEO_LABEL,
  partitionByInputLimit,
} from '@/lib/inputLimits';

describe('input limits', () => {
  it('accepts files at the limit and rejects anything larger', () => {
    expect(exceedsInputLimit({ size: MAX_IMAGE_BYTES }, 'image')).toBe(false);
    expect(exceedsInputLimit({ size: MAX_IMAGE_BYTES + 1 }, 'image')).toBe(true);
    expect(exceedsInputLimit({ size: MAX_PDF_BYTES }, 'pdf')).toBe(false);
    expect(exceedsInputLimit({ size: MAX_PDF_BYTES + 1 }, 'pdf')).toBe(true);
    expect(exceedsInputLimit({ size: MAX_VIDEO_BYTES }, 'video')).toBe(false);
    expect(exceedsInputLimit({ size: MAX_VIDEO_BYTES + 1 }, 'video')).toBe(true);
  });

  it('builds a clear Thai message with the file size and limit', () => {
    const message = inputTooLargeMessage({ name: 'scan.pdf', size: 250 * 1024 * 1024 }, 'pdf');
    expect(message).toContain('scan.pdf');
    expect(message).toContain('250 MB');
    expect(message).toContain(MAX_PDF_LABEL);
  });

  it('partitions files and keeps the order of accepted files', () => {
    const files = [
      { name: 'ok-1.jpg', size: 1024 },
      { name: 'huge.png', size: MAX_IMAGE_BYTES + 1 },
      { name: 'ok-2.webp', size: MAX_IMAGE_BYTES },
    ];
    const result = partitionByInputLimit(files, 'image');

    expect(result.accepted.map((f) => f.name)).toEqual(['ok-1.jpg', 'ok-2.webp']);
    expect(result.rejected.map((f) => f.name)).toEqual(['huge.png']);
    expect(result.messages).toHaveLength(1);
    expect(result.messages[0]).toContain('huge.png');
    expect(result.messages[0]).toContain(MAX_IMAGE_LABEL);
    expect(MAX_VIDEO_LABEL).toBe('10GB');
  });
});
