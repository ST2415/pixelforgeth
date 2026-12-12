'use client';

import React from 'react';
import Link from 'next/link';
import { PixelAnvilIcon } from '@/components/ui/PixelAnvilIcon';
import { useSound } from '@/components/context/SoundContext';

export function RpgHeader() {
  const { sfxEnabled, toggleSfx, playClick } = useSound();

  return (
    <header className="bg-[#222431] border-b-4 border-[#36384a] sticky top-0 z-40">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* โลโก้และชื่อแบรนด์ */}
        <Link
          href="/"
          onClick={playClick}
          className="flex items-center gap-3 group focus:outline-none"
        >
          <div className="bg-[#1d1f29] p-1.5 border-2 border-[#36384a] group-hover:border-[#ffd780] transition-colors">
            <PixelAnvilIcon size={32} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-pixel text-sm sm:text-base text-[#ffd780] tracking-wider">
                PIXELFORGETH
              </span>
              <span className="hidden md:inline-block font-pixel text-[9px] px-1.5 py-0.5 bg-[#36384a] text-[#7ee4e3]">
                LV.16
              </span>
            </div>
            <p className="text-[11px] text-[#a7b1c1] hidden sm:block">
              โรงตีเหล็กจัดการไฟล์สารพัดประโยชน์ • pixelforgeth.com
            </p>
          </div>
        </Link>

        {/* แถบสถานะ RPG ขวา */}
        <div className="flex items-center gap-3 sm:gap-4">
          {/* หลอดพลัง PRIVACY SHIELD */}
          <div className="hidden md:flex flex-col gap-1 bg-[#1d1f29] px-3 py-1.5 border-2 border-[#36384a]">
            <div className="flex items-center justify-between gap-3">
              <span className="font-pixel text-[9px] text-[#99ff88]">
                PRIVACY SHIELD: 100%
              </span>
              <span className="font-pixel text-[8px] text-[#a7b1c1]">LOCAL ONLY</span>
            </div>
            <div className="w-44 h-2.5 bg-[#111218] border border-[#36384a] p-[1px] flex gap-[2px]">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="flex-1 h-full bg-[#99ff88]" />
              ))}
            </div>
          </div>

          {/* ปุ่มเปิด/ปิดเสียง 8-bit */}
          <button
            type="button"
            onClick={toggleSfx}
            className="pixel-btn-secondary px-3 py-2 flex items-center gap-2 text-xs font-bold"
            aria-label="Toggle 8-bit sound effects"
          >
            <span>{sfxEnabled ? '🔊' : '🔇'}</span>
            <span className="font-pixel text-[10px] text-[#ffd780]">
              SFX: {sfxEnabled ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}