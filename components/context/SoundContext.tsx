'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from 'react';
import { soundEngine } from '@/lib/soundEffects';

const SFX_STORAGE_KEY = 'pixelforgeth:sfx:v1';

interface SoundContextValue {
  sfxEnabled: boolean;
  toggleSfx: () => void;
  playHover: () => void;
  playClick: () => void;
  playHammer: () => void;
  playLevelUp: () => void;
  playFanfare: () => void;
}

const SoundContext = createContext<SoundContextValue | null>(null);

// ---- SFX preference stored in localStorage as a small external store ----
const sfxListeners = new Set<() => void>();
let cachedSfxRaw: string | null | undefined;
let cachedSfxEnabled = true;
let sfxWriteFailed = false;

function parseSfxPreference(raw: string | null): boolean {
  if (raw === null) return true;
  try {
    return JSON.parse(raw) !== false;
  } catch {
    return true;
  }
}

function subscribeSfx(onChange: () => void) {
  sfxListeners.add(onChange);
  if (typeof window === 'undefined') {
    return () => {
      sfxListeners.delete(onChange);
    };
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === SFX_STORAGE_KEY) onChange();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    sfxListeners.delete(onChange);
    window.removeEventListener('storage', onStorage);
  };
}

function readSfxSnapshot(): boolean {
  try {
    const raw = window.localStorage.getItem(SFX_STORAGE_KEY);
    // A failed write must not let stale storage overwrite this visit's toggle.
    if (sfxWriteFailed) return cachedSfxEnabled;
    if (raw !== cachedSfxRaw) {
      cachedSfxRaw = raw;
      cachedSfxEnabled = parseSfxPreference(raw);
    }
  } catch {
    // Storage can be blocked (private mode); keep the in-memory value.
  }
  return cachedSfxEnabled;
}

function getServerSfxSnapshot(): boolean {
  return true;
}

function writeSfxSnapshot(enabled: boolean) {
  const raw = JSON.stringify(enabled);
  cachedSfxEnabled = enabled;
  cachedSfxRaw = raw;
  try {
    window.localStorage.setItem(SFX_STORAGE_KEY, raw);
    sfxWriteFailed = false;
  } catch {
    // Ignore: the toggle still works for this visit.
    sfxWriteFailed = true;
  }
  sfxListeners.forEach((listener) => listener());
}

export function SoundProvider({ children }: { children: React.ReactNode }) {
  const sfxEnabled = useSyncExternalStore(
    subscribeSfx,
    readSfxSnapshot,
    getServerSfxSnapshot
  );
  const sfxEnabledRef = useRef(sfxEnabled);

  useEffect(() => {
    sfxEnabledRef.current = sfxEnabled;
  }, [sfxEnabled]);

  // Unlock the AudioContext on the first real pointer/keyboard gesture so later
  // click/hover/level-up sounds (including delayed ones) can play.
  useEffect(() => {
    const unlock = () => soundEngine.unlock();
    const opts = { capture: true, passive: true } as const;
    window.addEventListener('pointerdown', unlock, opts);
    window.addEventListener('touchstart', unlock, opts);
    window.addEventListener('touchend', unlock, opts);
    window.addEventListener('click', unlock, opts);
    window.addEventListener('keydown', unlock, true);
    return () => {
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('touchstart', unlock, true);
      window.removeEventListener('touchend', unlock, true);
      window.removeEventListener('click', unlock, true);
      window.removeEventListener('keydown', unlock, true);
    };
  }, []);

  const toggleSfx = useCallback(() => {
    const next = !sfxEnabledRef.current;
    // This click is a user gesture: unlock audio and give feedback for the button.
    soundEngine.unlock();
    soundEngine.playClick();
    sfxEnabledRef.current = next;
    writeSfxSnapshot(next);
  }, []);

  const playHover = useCallback(() => {
    if (sfxEnabledRef.current) soundEngine.playHover();
  }, []);

  const playClick = useCallback(() => {
    if (sfxEnabledRef.current) soundEngine.playClick();
  }, []);

  const playHammer = useCallback(() => {
    if (sfxEnabledRef.current) soundEngine.playHammer();
  }, []);

  const playLevelUp = useCallback(() => {
    if (sfxEnabledRef.current) soundEngine.playLevelUp();
  }, []);

  const playFanfare = useCallback(() => {
    if (sfxEnabledRef.current) soundEngine.playFanfare();
  }, []);

  const value = useMemo<SoundContextValue>(
    () => ({
      sfxEnabled,
      toggleSfx,
      playHover,
      playClick,
      playHammer,
      playLevelUp,
      playFanfare,
    }),
    [sfxEnabled, toggleSfx, playHover, playClick, playHammer, playLevelUp, playFanfare]
  );

  return <SoundContext.Provider value={value}>{children}</SoundContext.Provider>;
}

export function useSound() {
  const ctx = useContext(SoundContext);
  if (!ctx) {
    throw new Error('useSound must be used inside SoundProvider');
  }
  return ctx;
}
