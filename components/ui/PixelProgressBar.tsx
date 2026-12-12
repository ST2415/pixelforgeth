'use client';

import React from 'react';

interface PixelProgressBarProps {
  progress: number; // 0 - 100
  statusText?: string;
}

const FLAVOR_TEXTS = [
  'กำลังเร่งไฟเตาหลอม...',
  'กำลังตีขึ้นรูปอณูพิกเซล...',
  'กำลังขัดเกลาความคมชัด...',
  'กำลังรีดน้ำหนักส่วนเกินออก...',
];

export function PixelProgressBar({ progress, statusText }: PixelProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));
  const totalSegments = 20;
  const filledSegments = Math.round((clamped / 100) * totalSegments);
  const dynamicMessage =
    statusText || FLAVOR_TEXTS[Math.min(FLAVOR_TEXTS.length - 1, Math.floor(clamped / 26))];

  return (
    <div className="rpg-window p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <span className="text-xs sm:text-sm font-bold text-[#ffd780] flex items-center gap-2">
          <span>⚒️</span>
          <span>{dynamicMessage}</span>
        </span>
        <span className="font-pixel text-xs text-[#99ff88]">{clamped}%</span>
      </div>

      <div className="w-full h-7 bg-[#111218] border-4 border-[#36384a] p-1 flex gap-1">
        {Array.from({ length: totalSegments }).map((_, idx) => {
          const isFilled = idx < filledSegments;
          return (
            <div
              key={idx}
              className={`flex-1 h-full transition-colors duration-75 ${
                isFilled ? 'bg-[#99ff88]' : 'bg-[#222431]'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}