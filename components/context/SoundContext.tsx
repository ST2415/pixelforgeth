'use client';

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { soundEngine } from '@/lib/soundEffects';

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

export function SoundProvider({ children }: { children: React.ReactNode }) {
  const [sfxEnabled, setSfxEnabled] = useState(true);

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
    const next = !sfxEnabled;
    // This click is a user gesture: unlock audio and give feedback for the button.
    soundEngine.unlock();
    soundEngine.playClick();
    setSfxEnabled(next);
  }, [sfxEnabled]);

  const playHover = useCallback(() => {
    if (sfxEnabled) soundEngine.playHover();
  }, [sfxEnabled]);

  const playClick = useCallback(() => {
    if (sfxEnabled) soundEngine.playClick();
  }, [sfxEnabled]);

  const playHammer = useCallback(() => {
    if (sfxEnabled) soundEngine.playHammer();
  }, [sfxEnabled]);

  const playLevelUp = useCallback(() => {
    if (sfxEnabled) soundEngine.playLevelUp();
  }, [sfxEnabled]);

  const playFanfare = useCallback(() => {
    if (sfxEnabled) soundEngine.playFanfare();
  }, [sfxEnabled]);

  return (
    <SoundContext.Provider
      value={{
        sfxEnabled,
        toggleSfx,
        playHover,
        playClick,
        playHammer,
        playLevelUp,
        playFanfare,
      }}
    >
      {children}
    </SoundContext.Provider>
  );
}

export function useSound() {
  const ctx = useContext(SoundContext);
  if (!ctx) {
    throw new Error('useSound must be used inside SoundProvider');
  }
  return ctx;
}