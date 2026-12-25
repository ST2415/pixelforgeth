'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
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

// ---- Saved profile as an external store ----
// localStorage is only read on the client (the server snapshot is the empty save), so
// hydration stays stable while a returning player's progress appears right after it.
const saveListeners = new Set<() => void>();
let cachedRawSave: string | null | undefined;
let cachedSave: SaveData = EMPTY_SAVE;
let saveWriteFailed = false;

function subscribeSave(onChange: () => void) {
  saveListeners.add(onChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === SAVE_KEY) onChange();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    saveListeners.delete(onChange);
    window.removeEventListener('storage', onStorage);
  };
}

function readSaveSnapshot(): SaveData {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(SAVE_KEY);
  } catch {
    // Storage can be blocked (private mode). Keep whatever is already in memory.
    return cachedSave;
  }
  // A failed write could not update storage, so don't let the old stored value
  // replace progress that only exists in memory for this visit.
  if (saveWriteFailed) return cachedSave;
  if (raw !== cachedRawSave) {
    cachedRawSave = raw;
    cachedSave = parseSave(raw);
  }
  return cachedSave;
}

function getServerSaveSnapshot(): SaveData {
  return EMPTY_SAVE;
}

function writeSaveSnapshot(next: SaveData) {
  const raw = JSON.stringify(next);
  cachedSave = next;
  try {
    window.localStorage.setItem(SAVE_KEY, raw);
    cachedRawSave = raw;
    saveWriteFailed = false;
  } catch {
    // Ignore: progress just won't persist, but it still counts for this visit.
    saveWriteFailed = true;
  }
  saveListeners.forEach((listener) => listener());
}

const subscribeHydration = () => () => {};
const getHydratedSnapshot = () => true;
const getServerHydratedSnapshot = () => false;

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

  useEffect(() => {
    soundRef.current = sound;
  }, [sound]);

  const save = useSyncExternalStore(
    subscribeSave,
    readSaveSnapshot,
    getServerSaveSnapshot
  );
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    getHydratedSnapshot,
    getServerHydratedSnapshot
  );
  const [toasts, setToasts] = useState<GameToast[]>([]);
  const [levelUp, setLevelUp] = useState<LevelInfo | null>(null);

  const awardedRef = useRef<Set<string>>(new Set());
  const toastIdRef = useRef(0);
  const timersRef = useRef<Set<number>>(new Set());
  const levelUpTimersRef = useRef<Set<number>>(new Set());

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current.delete(id);
      fn();
    }, ms);
    timersRef.current.add(id);
  }, []);

  // A batch can cross several levels at once; keep one banner and one fanfare.
  const clearLevelUpTimers = useCallback(() => {
    levelUpTimersRef.current.forEach((id) => {
      window.clearTimeout(id);
      timersRef.current.delete(id);
    });
    levelUpTimersRef.current.clear();
  }, []);

  const scheduleLevelUp = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current.delete(id);
      levelUpTimersRef.current.delete(id);
      fn();
    }, ms);
    timersRef.current.add(id);
    levelUpTimersRef.current.add(id);
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    const levelUpTimers = levelUpTimersRef.current;
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      timers.clear();
      levelUpTimers.clear();
    };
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
      const before = getLevelInfo(readSaveSnapshot().xp).level;
      writeSaveSnapshot(next);
      const after = getLevelInfo(next.xp);
      if (after.level > before) {
        clearLevelUpTimers();
        setLevelUp(after);
        scheduleLevelUp(() => soundRef.current.playFanfare(), 450);
        scheduleLevelUp(() => setLevelUp(null), 3200);
      }
    },
    [clearLevelUpTimers, scheduleLevelUp]
  );

  const awardForge = useCallback(
    (id: string, originalSize: number, outputSize: number) => {
      if (awardedRef.current.has(id)) return;
      awardedRef.current.add(id);

      const savedPercent = calculateSavedPercent(originalSize, outputSize);
      const rarity = getRarity(savedPercent);
      const gained = FORGE_BASE_XP + rarity.bonusXp;
      const current = readSaveSnapshot();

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

      const current = readSaveSnapshot();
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
