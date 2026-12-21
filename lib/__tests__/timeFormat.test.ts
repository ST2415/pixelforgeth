import { describe, expect, it } from 'vitest';
import { formatClock, formatDuration } from '@/lib/timeFormat';

describe('formatClock', () => {
  it('formats under an hour as m:ss', () => {
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(41)).toBe('0:41');
    expect(formatClock(754)).toBe('12:34');
  });

  it('formats an hour or more as h:mm:ss', () => {
    expect(formatClock(3600)).toBe('1:00:00');
    expect(formatClock(3752)).toBe('1:02:32');
  });

  it('clamps negative and rounds down fractional seconds', () => {
    expect(formatClock(-5)).toBe('0:00');
    expect(formatClock(59.9)).toBe('0:59');
  });
});

describe('formatDuration', () => {
  it('formats seconds, minutes and hours', () => {
    expect(formatDuration(42)).toBe('42 วินาที');
    expect(formatDuration(200)).toBe('3 นาที 20 วินาที');
    expect(formatDuration(3900)).toBe('1 ชม. 5 นาที');
  });

  it('clamps negative values', () => {
    expect(formatDuration(-10)).toBe('0 วินาที');
  });
});
