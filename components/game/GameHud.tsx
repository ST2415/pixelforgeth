'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useGame } from '@/components/context/GameContext';
import { MAX_LEVEL } from '@/lib/gameLogic';

const SEGMENTS = 10;

/** Player status in the header: level, title and a live XP bar. */
export function GameHud() {
  const { level, hydrated } = useGame();
  const [flash, setFlash] = useState(false);
  const prevXp = useRef<number | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    const prev = prevXp.current;
    prevXp.current = level.xp;
    if (prev === null || level.xp <= prev) return;

    setFlash(true);
    const t = window.setTimeout(() => setFlash(false), 650);
    return () => window.clearTimeout(t);
  }, [hydrated, level.xp]);

  const filled = Math.floor((level.pct / 100) * SEGMENTS);
  const hasPartial = filled < SEGMENTS && level.pct / 10 > filled;
  const isMaxLevel = level.level >= MAX_LEVEL;

  return (
    <div
      className={`pf-hud ${flash ? 'is-flash' : ''}`}
      style={{ visibility: hydrated ? 'visible' : 'hidden' }}
    >
      <div className="pf-hud-level">
        <span className="font-pixel text-[11px] text-[#ffd780]">LV.{level.level}</span>
        <span className="hidden xl:block text-[11px] text-[#a7b1c1]">{level.title}</span>
      </div>

      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-3">
          <span className="font-pixel text-[8px] text-[#7ee4e3]">XP</span>
          <span className="font-pixel text-[8px] text-[#a7b1c1]">
            {isMaxLevel ? 'MAX' : `${level.intoLevel}/${level.needed}`}
          </span>
        </div>
        <div
          className="pf-hud-bar"
          role="progressbar"
          aria-label={`ค่าประสบการณ์ เลเวล ${level.level}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={level.pct}
        >
          {Array.from({ length: SEGMENTS }).map((_, i) => (
            <div
              key={i}
              className={`pf-hud-seg ${i < filled ? 'is-full' : ''} ${
                i === filled && hasPartial ? 'is-part' : ''
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
