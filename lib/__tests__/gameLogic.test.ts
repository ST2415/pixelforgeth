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
    expect(parseSave('null')).toEqual(EMPTY_SAVE);
    expect(parseSave('[]')).toEqual(EMPTY_SAVE);
  });

  it('ignores junk field types and only trusts boolean true for secret', () => {
    expect(
      parseSave('{"xp":"999","forged":null,"bytesSaved":true,"secret":"true"}')
    ).toEqual({ xp: 0, forged: 0, bytesSaved: 0, secret: false });
    expect(parseSave('{"xp":1e309,"forged":-1,"bytesSaved":0.9}')).toEqual({
      xp: 0,
      forged: 0,
      bytesSaved: 0,
      secret: false,
    });
  });
});

describe('level info', () => {
  it('computes levels and XP thresholds', () => {
    // XP curve: level N starts at 40 * (N - 1)^2.
    expect(xpForLevel(1)).toBe(0);
    expect(xpForLevel(2)).toBe(40);
    expect(xpForLevel(3)).toBe(160);
    expect(xpForLevel(4)).toBe(360);
    expect(xpForLevel(0)).toBe(0);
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
