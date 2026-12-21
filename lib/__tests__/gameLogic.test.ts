import { describe, expect, it } from 'vitest';
import {
  EMPTY_SAVE,
  MAX_LEVEL,
  getLevelInfo,
  getRarity,
  parseSave,
  xpForLevel,
} from '@/lib/gameLogic';

describe('parseSave', () => {
  it('sanitizes untrusted or malformed saved data', () => {
    expect(
      parseSave('{"xp":-5,"forged":12.9,"bytesSaved":"oops","secret":"yes"}')
    ).toEqual({ xp: 0, forged: 12, bytesSaved: 0, secret: false });
  });

  it('falls back to an empty save for missing or invalid JSON', () => {
    expect(parseSave(null)).toEqual(EMPTY_SAVE);
    expect(parseSave('{not json')).toEqual(EMPTY_SAVE);
  });
});

describe('level info', () => {
  it('computes levels and XP thresholds', () => {
    expect(xpForLevel(1)).toBe(0);
    expect(getLevelInfo(0).level).toBe(1);
    expect(getLevelInfo(40)).toMatchObject({
      level: 2,
      floorXp: 40,
      nextXp: 160,
      intoLevel: 0,
      pct: 0,
    });
    expect(getLevelInfo(100).pct).toBe(50);
  });

  it('caps progress at the maximum level', () => {
    const info = getLevelInfo(10_000_000);
    expect(info.level).toBe(MAX_LEVEL);
    expect(info.pct).toBe(100);
  });
});

describe('getRarity', () => {
  it('maps saved percentages to rarity tiers', () => {
    expect(getRarity(-10).key).toBe('common');
    expect(getRarity(10).key).toBe('uncommon');
    expect(getRarity(50).key).toBe('epic');
    expect(getRarity(90).key).toBe('legendary');
  });
});
