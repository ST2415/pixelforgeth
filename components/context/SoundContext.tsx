'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';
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

  const toggleSfx = useCallback(() => {
    setSfxEnabled((prev) => {
      const next = !prev;
      if (next) {
        soundEngine.playClick();
      }
      return next;
    });
  }, []);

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