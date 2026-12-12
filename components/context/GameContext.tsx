'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { calculateSavedPercent } from '@/lib/formatBytes';
import {
  EMPTY_SAVE,
  FORGE_BASE_XP,
  LevelInfo,
  SAVE_KEY,
  SaveData,
  getLevelInfo,
  getRarity,
  parseSave,
} from '@/lib/gameLogic';
import { useSound } from '@/components/context/SoundContext';

export interface GameToast {
  id: number;
  text: string;
  color: string;
}

interface GameContextValue {
  xp: number;
  forged: number;
  bytesSaved: number;
  level: LevelInfo;
  hydrated: boolean;
  toasts: GameToast[];
  levelUp: LevelInfo | null;
  /** Gives XP for one forged file. Safe to call twice with the same id. */
  awardForge: (id: string, originalSize: number, outputSize: number) => void;
}

const GameContext = createContext<GameContextValue | null>(null);

const KONAMI = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a',
];

export function GameProvider({ children }: { children: React.ReactNode }) {
  const sound = useSound();
  const soundRef = useRef(sound);
  soundRef.current = sound;

  const [save, setSave] = useState<SaveData>(EMPTY_SAVE);
  const [hydrated, setHydrated] = useState(false);
  const [toasts, setToasts] = useState<GameToast[]>([]);
  const [levelUp, setLevelUp] = useState<LevelInfo | null>(null);

  const saveRef = useRef<SaveData>(EMPTY_SAVE);
  const awardedRef = useRef<Set<string>>(new Set());
  const toastIdRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  const schedule = useCallback((fn: () => void, ms: number) => {
    timersRef.current.push(window.setTimeout(fn, ms));
  }, []);

  // Load the saved profile once, after the first render (keeps SSR and client the same).
  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(SAVE_KEY);
    } catch {
      // Storage can be blocked (private mode). The game still works for this visit.
    }
    const parsed = parseSave(raw);
    saveRef.current = parsed;
    setSave(parsed);
    setHydrated(true);
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, []);

  const pushToast = useCallback(
    (text: string, color: string) => {
      const id = ++toastIdRef.current;
      setToasts((prev) => [...prev.slice(-3), { id, text, color }]);
      schedule(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 2800);
    },
    [schedule]
  );

  const commit = useCallback(
    (next: SaveData) => {
      const before = getLevelInfo(saveRef.current.xp).level;
      saveRef.current = next;
      setSave(next);
      try {
        window.localStorage.setItem(SAVE_KEY, JSON.stringify(next));
      } catch {
        // Ignore: progress just won't persist.
      }
      const after = getLevelInfo(next.xp);
      if (after.level > before) {
        setLevelUp(after);
        schedule(() => soundRef.current.playFanfare(), 450);
        schedule(() => setLevelUp(null), 3200);
      }
    },
    [schedule]
  );

  const awardForge = useCallback(
    (id: string, originalSize: number, outputSize: number) => {
      if (awardedRef.current.has(id)) return;
      awardedRef.current.add(id);

      const savedPercent = calculateSavedPercent(originalSize, outputSize);
      const rarity = getRarity(savedPercent);
      const gained = FORGE_BASE_XP + rarity.bonusXp;
      const current = saveRef.current;

      commit({
        ...current,
        xp: current.xp + gained,
        forged: current.forged + 1,
        bytesSaved: current.bytesSaved + Math.max(0, originalSize - outputSize),
      });
      pushToast(`+${gained} XP  ${rarity.label}`, rarity.color);
    },
    [commit, pushToast]
  );

  // Secret: the classic Konami code toggles rainbow mode (and gives XP once).
  useEffect(() => {
    let pos = 0;
    const onKey = (e: KeyboardEvent) => {
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      pos = key === KONAMI[pos] ? pos + 1 : key === KONAMI[0] ? 1 : 0;
      if (pos !== KONAMI.length) return;
      pos = 0;

      const root = document.documentElement;
      const turnedOn = !root.classList.contains('rainbow-mode');
      root.classList.toggle('rainbow-mode');

      const current = saveRef.current;
      if (!current.secret) {
        commit({ ...current, xp: current.xp + 25, secret: true });
        pushToast('SECRET FOUND!  +25 XP', '#c792ff');
      } else {
        pushToast(turnedOn ? 'RAINBOW MODE: ON' : 'RAINBOW MODE: OFF', '#c792ff');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [commit, pushToast]);

  const level = useMemo(() => getLevelInfo(save.xp), [save.xp]);

  const value = useMemo<GameContextValue>(
    () => ({
      xp: save.xp,
      forged: save.forged,
      bytesSaved: save.bytesSaved,
      level,
      hydrated,
      toasts,
      levelUp,
      awardForge,
    }),
    [save, level, hydrated, toasts, levelUp, awardForge]
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) {
    throw new Error('useGame must be used inside GameProvider');
  }
  return ctx;
}
