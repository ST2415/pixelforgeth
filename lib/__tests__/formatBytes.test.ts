import { describe, expect, it } from 'vitest';
import { formatBytes, calculateSavedPercent } from '@/lib/formatBytes';

describe('formatBytes', () => {
  it('formats zero and binary units', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(1024)).toBe('1 KB');
    expect(formatBytes(1572864)).toBe('1.5 MB');
    expect(formatBytes(1024 ** 3)).toBe('1 GB');
    expect(formatBytes(1024 ** 4)).toBe('1 TB');
  });

  it('supports a custom precision', () => {
    expect(formatBytes(1536, 0)).toBe('2 KB');
    expect(formatBytes(1536, 2)).toBe('1.5 KB');
  });

  it('guards invalid sizes and clamps the unit index', () => {
    expect(formatBytes(-1)).toBe('0 B');
    expect(formatBytes(Number.NaN)).toBe('0 B');
    expect(formatBytes(Number.POSITIVE_INFINITY)).toBe('0 B');
    expect(formatBytes(1024 ** 5)).toBe('1024 TB');
  });
});

describe('calculateSavedPercent', () => {
  it('rounds the saved percentage', () => {
    expect(calculateSavedPercent(1000, 250)).toBe(75);
    expect(calculateSavedPercent(300, 200)).toBe(33);
  });

  it('handles a zero or invalid original size', () => {
    expect(calculateSavedPercent(0, 100)).toBe(0);
    expect(calculateSavedPercent(1000, Number.NaN)).toBe(0);
    expect(calculateSavedPercent(Number.POSITIVE_INFINITY, 100)).toBe(0);
  });
});
