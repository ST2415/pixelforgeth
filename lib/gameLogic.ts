// Game rules for PixelForgeth: levels, titles, loot rarity and the saved profile.

export const SAVE_KEY = 'pixelforgeth:save:v1';
export const MAX_LEVEL = 99;
const XP_BASE = 40; // XP needed for level N = 40 * (N - 1)^2
export const FORGE_BASE_XP = 10;

export interface SaveData {
  xp: number;
  forged: number;
  bytesSaved: number;
  secret: boolean;
}

export const EMPTY_SAVE: SaveData = { xp: 0, forged: 0, bytesSaved: 0, secret: false };

export interface LevelInfo {
  level: number;
  title: string;
  xp: number;
  floorXp: number;
  nextXp: number;
  intoLevel: number;
  needed: number;
  pct: number;
}

export function xpForLevel(level: number): number {
  const l = Math.max(1, level) - 1;
  return XP_BASE * l * l;
}

export function getTitle(level: number): string {
  if (level <= 2) return 'ช่างฝึกหัด';
  if (level <= 4) return 'ช่างตีเหล็ก';
  if (level <= 7) return 'ช่างฝีมือ';
  if (level <= 11) return 'ช่างเอก';
  return 'ปรมาจารย์ทั่งทอง';
}

export function getLevelInfo(xp: number): LevelInfo {
  const safe = Math.max(0, Math.floor(xp));
  const level = Math.min(MAX_LEVEL, Math.floor(Math.sqrt(safe / XP_BASE)) + 1);
  const floorXp = xpForLevel(level);
  const nextXp = xpForLevel(level + 1);
  const intoLevel = safe - floorXp;
  const needed = nextXp - floorXp;
  const pct = level >= MAX_LEVEL ? 100 : Math.min(100, Math.round((intoLevel / needed) * 100));
  return { level, title: getTitle(level), xp: safe, floorXp, nextXp, intoLevel, needed, pct };
}

export type RarityKey = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export interface Rarity {
  key: RarityKey;
  label: string;
  color: string;
  minSaved: number; // minimum % of size saved
  bonusXp: number;
}

export const RARITIES: Rarity[] = [
  { key: 'common', label: 'COMMON', color: '#a7b1c1', minSaved: -Infinity, bonusXp: 0 },
  { key: 'uncommon', label: 'UNCOMMON', color: '#99ff88', minSaved: 10, bonusXp: 3 },
  { key: 'rare', label: 'RARE', color: '#42a5f5', minSaved: 30, bonusXp: 7 },
  { key: 'epic', label: 'EPIC', color: '#c792ff', minSaved: 50, bonusXp: 12 },
  { key: 'legendary', label: 'LEGENDARY', color: '#ffd780', minSaved: 75, bonusXp: 20 },
];

export function getRarity(savedPercent: number): Rarity {
  let result = RARITIES[0];
  for (const r of RARITIES) {
    if (savedPercent >= r.minSaved) result = r;
  }
  return result;
}

function safeNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0;
}

export function parseSave(raw: string | null): SaveData {
  if (!raw) return { ...EMPTY_SAVE };
  try {
    const data = JSON.parse(raw) as Partial<SaveData>;
    return {
      xp: Math.floor(safeNumber(data.xp)),
      forged: Math.floor(safeNumber(data.forged)),
      bytesSaved: Math.floor(safeNumber(data.bytesSaved)),
      secret: data.secret === true,
    };
  } catch {
    return { ...EMPTY_SAVE };
  }
}
