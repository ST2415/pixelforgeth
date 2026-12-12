'use client';

import React from 'react';
import { useGame } from '@/components/context/GameContext';

const BURST = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * Math.PI * 2;
  const radius = i % 2 === 0 ? 150 : 110;
  return {
    dx: Math.round(Math.cos(angle) * radius),
    dy: Math.round(Math.sin(angle) * radius),
    color: ['#ffd780', '#7ee4e3', '#99ff88', '#ff8a4c'][i % 4],
  };
});

/** XP toasts (bottom right) and the level-up banner. Neither blocks clicks. */
export function GameOverlays() {
  const { toasts, levelUp } = useGame();

  return (
    <>
      <div className="pf-toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pf-toast font-pixel"
            style={{ '--toast': t.color } as React.CSSProperties}
          >
            {t.text}
          </div>
        ))}
      </div>

      {levelUp && (
        <div className="pf-levelup" role="status">
          <div className="pf-levelup-card">
            {BURST.map((b, i) => (
              <span
                key={i}
                className="pf-spark pf-spark-slow"
                style={
                  {
                    '--dx': `${b.dx}px`,
                    '--dy': `${b.dy}px`,
                    backgroundColor: b.color,
                  } as React.CSSProperties
                }
              />
            ))}
            <p className="font-pixel text-[10px] text-[#7ee4e3] mb-3">NEW RANK UNLOCKED</p>
            <p className="font-pixel text-2xl sm:text-4xl text-[#ffd780] leading-tight">LEVEL UP!</p>
            <p className="font-pixel text-sm text-white mt-4">LV.{levelUp.level}</p>
            <p className="text-sm text-[#99ff88] mt-2 font-bold">{levelUp.title}</p>
          </div>
        </div>
      )}
    </>
  );
}
