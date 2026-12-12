'use client';

import React from 'react';
import Link from 'next/link';
import { useGame } from '@/components/context/GameContext';
import { useSound } from '@/components/context/SoundContext';
import { formatBytes } from '@/lib/formatBytes';
import { useCountUp } from './useCountUp';

/** Player progress on the home page, saved in this browser only. */
export function QuestLog() {
  const { forged, bytesSaved, level, hydrated } = useGame();
  const { playClick } = useSound();
  const forgedShown = useCountUp(hydrated ? forged : 0);
  const savedShown = useCountUp(hydrated ? bytesSaved : 0);
  const xpShown = useCountUp(hydrated ? level.xp : 0);

  return (
    <section className="space-y-4" aria-label="บันทึกภารกิจของเจ้า">
      <div className="pf-stats-grid">
        <div className="rpg-window pf-stat-card">
          <div className="pf-stat-icon">⚒️</div>
          <div>
            <p className="font-pixel text-lg text-[#ffd780]">{forgedShown}</p>
            <p className="text-xs text-[#a7b1c1] mt-1">ไอเทมที่ตีสำเร็จ</p>
          </div>
        </div>
        <div className="rpg-window pf-stat-card">
          <div className="pf-stat-icon">🪶</div>
          <div>
            <p className="font-pixel text-lg text-[#99ff88]">{formatBytes(savedShown)}</p>
            <p className="text-xs text-[#a7b1c1] mt-1">น้ำหนักที่รีดออกได้</p>
          </div>
        </div>
        <div className="rpg-window pf-stat-card">
          <div className="pf-stat-icon">⭐</div>
          <div>
            <p className="font-pixel text-lg text-[#7ee4e3]">{xpShown} XP</p>
            <p className="text-xs text-[#a7b1c1] mt-1">
              LV.{level.level} {level.title}
            </p>
          </div>
        </div>
      </div>

      {hydrated && forged === 0 && (
        <Link
          href="/image/compress"
          onClick={playClick}
          className="rpg-ribbon pf-first-quest"
        >
          <span className="flex items-center gap-3 min-w-0">
            <span className="font-pixel text-[9px] px-2 py-1 bg-[#ffd780] text-[#1d1f29] shrink-0">
              QUEST
            </span>
            <span className="text-sm text-white">ภารกิจแรก: ย่อรูปภาพ 1 ไฟล์ เพื่อรับ XP แรกของเจ้า</span>
          </span>
          <span className="font-pixel text-[10px] text-[#ffd780] shrink-0">▶</span>
        </Link>
      )}
    </section>
  );
}
