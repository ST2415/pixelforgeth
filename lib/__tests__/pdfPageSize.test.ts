import { describe, expect, it } from 'vitest';
import { PDF_MAX_PAGE_SIDE, fitImagePageSize } from '@/lib/pdfPageSize';

describe('fitImagePageSize', () => {
  it('keeps normal image dimensions as PDF points', () => {
    expect(fitImagePageSize(800, 600)).toEqual({ width: 800, height: 600, scaled: false });
    expect(fitImagePageSize(PDF_MAX_PAGE_SIDE, PDF_MAX_PAGE_SIDE)).toEqual({
      width: PDF_MAX_PAGE_SIDE,
      height: PDF_MAX_PAGE_SIDE,
      scaled: false,
    });
  });

  it('scales oversized pages down uniformly', () => {
    expect(fitImagePageSize(16384, 8192)).toEqual({ width: 14400, height: 7200, scaled: true });
    expect(fitImagePageSize(20000, 10000)).toEqual({ width: 14400, height: 7200, scaled: true });
  });

  it('handles square oversized images and invalid small dimensions', () => {
    expect(fitImagePageSize(16384, 16384)).toEqual({
      width: 14400,
      height: 14400,
      scaled: true,
    });
    expect(fitImagePageSize(0, 0)).toEqual({ width: 1, height: 1, scaled: false });
  });
});
