import { describe, expect, it } from 'vitest';
import { parsePageRanges, rangeLabel } from '@/lib/pdfRanges';

describe('parsePageRanges', () => {
  it('parses single pages and ranges', () => {
    expect(parsePageRanges('1-3, 5, 8-10', 10)).toEqual({
      ranges: [[1, 2, 3], [5], [8, 9, 10]],
      error: null,
    });
  });

  it('accepts extra whitespace and duplicate pages', () => {
    expect(parsePageRanges('  2 , 2  ', 5)).toEqual({
      ranges: [[2], [2]],
      error: null,
    });
  });

  it('rejects empty, malformed, out-of-range and reversed input', () => {
    expect(parsePageRanges('   ', 10).error).not.toBeNull();
    expect(parsePageRanges('abc', 10).error).not.toBeNull();
    expect(parsePageRanges('0', 10).error).not.toBeNull();
    expect(parsePageRanges('11', 10).error).not.toBeNull();
    expect(parsePageRanges('5-3', 10).error).not.toBeNull();
  });
});

describe('rangeLabel', () => {
  it('labels single pages and continuous ranges', () => {
    expect(rangeLabel([4])).toBe('4');
    expect(rangeLabel([2, 3, 4])).toBe('2-4');
  });
});
