'use client';

import React from 'react';
import { formatBytes, calculateSavedPercent } from '@/lib/formatBytes';
import { useSound } from '@/components/context/SoundContext';

export interface ForgedLootItem {
  id: string;
  originalName: string;
  outputName: string;
  originalSize: number;
  outputSize: number;
  blob: Blob;
  previewUrl?: string;
  width?: number;
  height?: number;
}

interface LootCardProps {
  item: ForgedLootItem;
}

export function LootCard({ item }: LootCardProps) {
  const { playClick } = useSound();
  const savedPercent = calculateSavedPercent(item.originalSize, item.outputSize);
  const isCritical = savedPercent >= 50;

  const handleDownload = () => {
    playClick();
    const url = URL.createObjectURL(item.blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = item.outputName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="rpg-window p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div className="flex items-center gap-3.5 min-w-0 w-full sm:w-auto">
        {/* รูปตัวอย่างไอเทม */}
        {item.previewUrl ? (
          <img
            src={item.previewUrl}
            alt={item.outputName}
            className="w-16 h-16 object-cover bg-[#111218] border-2 border-[#36384a] shrink-0"
          />
        ) : (
          <div className="w-16 h-16 bg-[#111218] border-2 border-[#36384a] flex items-center justify-center text-2xl shrink-0">
            ✨
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="font-pixel text-[8px] px-1.5 py-0.5 bg-[#42a5f5] text-[#1d1f29]">
              RARE LOOT
            </span>
            {savedPercent > 0 ? (
              <span className="font-pixel text-[9px] px-2 py-0.5 bg-[#99ff88] text-[#1d1f29]">
                -{savedPercent}% {isCritical ? 'CRITICAL SUCCESS!' : 'SAVED'}
              </span>
            ) : (
              <span className="font-pixel text-[9px] px-2 py-0.5 bg-[#7ee4e3] text-[#1d1f29]">
                OPTIMIZED
              </span>
            )}
          </div>

          <p className="text-sm font-bold text-white truncate" title={item.outputName}>
            {item.outputName}
          </p>

          <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-[#a7b1c1]">
            <span className="line-through">{formatBytes(item.originalSize)}</span>
            <span className="text-[#ffd780]">➔</span>
            <span className="text-[#99ff88] font-bold">{formatBytes(item.outputSize)}</span>
            {item.width && item.height && (
              <span className="text-[#a7b1c1]">
                ({item.width}×{item.height}px)
              </span>
            )}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={handleDownload}
        className="pixel-btn-gold px-4 py-2.5 text-xs sm:text-sm font-bold shrink-0 w-full sm:w-auto text-center"
      >
        🎒 เก็บไอเทม (Download)
      </button>
    </div>
  );
}