'use client';

import React from 'react';
import type { ForgedLootItem } from '@/components/ui/LootCard';
import { calculateSavedPercent, formatBytes } from '@/lib/formatBytes';
import { getRarity } from '@/lib/gameLogic';
import { useCountUp } from '@/components/game/useCountUp';

interface ForgeSummaryProps {
  items: ForgedLootItem[];
  /** Use these totals instead of adding up the items (for tools that split one file). */
  inputBytes?: number;
  outputBytes?: number;
  /** Do not talk about size savings (merge, split, convert...). */
  neutral?: boolean;
  unitLabel?: string;
}

const SEGMENTS = 20;

/** The big result banner, for example: "ลดน้ำหนักได้ 500 MB (81%)!" */
export function ForgeSummary({
  items,
  inputBytes,
  outputBytes,
  neutral = false,
  unitLabel = 'ไอเทม',
}: ForgeSummaryProps) {
  const totalIn = inputBytes ?? items.reduce((sum, i) => sum + i.originalSize, 0);
  const totalOut = outputBytes ?? items.reduce((sum, i) => sum + i.outputSize, 0);
  const savedBytes = Math.max(0, totalIn - totalOut);
  const savedPercent = calculateSavedPercent(totalIn, totalOut);
  const reduced = !neutral && totalIn > 0 && savedBytes > 0 && savedPercent >= 1;

  // Numbers count up when the banner appears (hooks must run before any return).
  const bytesShown = useCountUp(reduced ? savedBytes : 0);
  const percentShown = useCountUp(reduced ? savedPercent : 0);

  if (items.length === 0) return null;

  const rarity = reduced ? getRarity(savedPercent) : null;
  const color = rarity ? rarity.color : '#ffd780';
  const label = rarity ? `${rarity.label} FORGE` : 'FORGE COMPLETE';

  const finalHeadline = reduced
    ? `ลดน้ำหนักได้ ${formatBytes(savedBytes)} (${savedPercent}%)!`
    : `หลอมสำเร็จ ${items.length} ${unitLabel}!`;

  const afterSegments = Math.min(
    SEGMENTS,
    Math.max(1, Math.round((totalOut / Math.max(1, totalIn)) * SEGMENTS))
  );

  return (
    <div
      className="rpg-window pf-summary p-5 sm:p-6 space-y-4"
      style={{ '--rarity': color, borderColor: color } as React.CSSProperties}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className="font-pixel text-[10px] px-2.5 py-1 text-[#1d1f29]"
          style={{ backgroundColor: color }}
        >
          🏆 {label}
        </span>
        <span className="font-pixel text-[9px] text-[#a7b1c1]">
          {items.length} {items.length === 1 ? 'ITEM' : 'ITEMS'}
        </span>
      </div>

      <div>
        <span className="sr-only">{finalHeadline}</span>
        <p className="text-2xl sm:text-3xl font-bold text-white leading-snug" aria-hidden="true">
          {reduced ? (
            <>
              ลดน้ำหนักได้{' '}
              <span style={{ color }}>
                {formatBytes(bytesShown)} ({percentShown}%)
              </span>
              !
            </>
          ) : (
            finalHeadline
          )}
        </p>
        <p className="text-xs sm:text-sm text-[#a7b1c1] mt-2">
          {totalIn > 0 ? (
            <>
              ก่อน <strong className="text-white">{formatBytes(totalIn)}</strong> → หลัง{' '}
              <strong style={{ color }}>{formatBytes(totalOut)}</strong>
              {!reduced && totalOut > totalIn && ' (ไฟล์ใหม่ใหญ่ขึ้นเล็กน้อยตามธรรมชาติของงานนี้)'}
            </>
          ) : (
            <>
              ขนาดรวม <strong style={{ color }}>{formatBytes(totalOut)}</strong>
            </>
          )}
        </p>
      </div>

      {reduced && (
        <div className="space-y-1.5" aria-hidden="true">
          <div className="flex items-center gap-3">
            <span className="font-pixel text-[8px] text-[#a7b1c1] w-12 shrink-0">BEFORE</span>
            <div className="pf-summary-bar">
              {Array.from({ length: SEGMENTS }).map((_, i) => (
                <div key={i} style={{ backgroundColor: '#4f526b' }} />
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-pixel text-[8px] w-12 shrink-0" style={{ color }}>
              AFTER
            </span>
            <div className="pf-summary-bar">
              {Array.from({ length: SEGMENTS }).map((_, i) => (
                <div
                  key={i}
                  className={i < afterSegments ? 'pf-seg-in' : ''}
                  style={{
                    backgroundColor: i < afterSegments ? color : 'transparent',
                    animationDelay: `${i * 35}ms`,
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
