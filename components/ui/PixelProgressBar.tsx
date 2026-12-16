'use client';

import React from 'react';

interface PixelProgressBarProps {
  progress: number; // 0 - 100
  statusText?: string;
  /** Small text under the bar, for example the time left. */
  detailText?: string;
  /** Shows a Cancel button for long jobs. */
  onCancel?: () => void;
}

const FLAVOR_TEXTS = [
  'กำลังเร่งไฟเตาหลอม...',
  'กำลังตีขึ้นรูปอณูพิกเซล...',
  'กำลังขัดเกลาความคมชัด...',
  'กำลังรีดน้ำหนักส่วนเกินออก...',
];

// The metal heats up as the work goes on: red-orange, then gold, then done (green).
function heatColor(position: number): string {
  if (position < 0.4) return '#ff8a4c';
  if (position < 0.8) return '#ffd780';
  return '#99ff88';
}

export function PixelProgressBar({ progress, statusText, detailText, onCancel }: PixelProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));
  const totalSegments = 20;
  const filledSegments = Math.round((clamped / 100) * totalSegments);
  const dynamicMessage =
    statusText || FLAVOR_TEXTS[Math.min(FLAVOR_TEXTS.length - 1, Math.floor(clamped / 26))];

  return (
    <div className="rpg-window p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <span className="text-xs sm:text-sm font-bold text-[#ffd780] flex items-center gap-2">
          <span className="pf-hammer" aria-hidden="true">
            ⚒️
          </span>
          <span>{dynamicMessage}</span>
        </span>
        <span className="font-pixel text-xs" style={{ color: heatColor(clamped / 100) }}>
          {clamped}%
        </span>
      </div>

      <div
        className="w-full h-7 bg-[#111218] border-4 border-[#36384a] p-1 flex gap-1"
        role="progressbar"
        aria-label="ความคืบหน้าการหลอม"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
      >
        {Array.from({ length: totalSegments }).map((_, idx) => {
          const isFilled = idx < filledSegments;
          const isTip = isFilled && idx === filledSegments - 1 && clamped < 100;
          return (
            <div
              key={idx}
              className={`flex-1 h-full ${isTip ? 'pf-seg-tip' : ''}`}
              style={{
                backgroundColor: isFilled ? heatColor(idx / totalSegments) : '#222431',
              }}
            />
          );
        })}
      </div>

      {(detailText || onCancel) && (
        <div className="flex flex-wrap items-center justify-between gap-3 mt-3">
          <span className="text-xs text-[#a7b1c1]">{detailText}</span>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="pixel-btn-secondary px-3 py-1.5 text-xs font-bold text-[#ff8a4c]"
            >
              ✖ ยกเลิก
            </button>
          )}
        </div>
      )}
    </div>
  );
}
