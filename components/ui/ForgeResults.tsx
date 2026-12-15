'use client';

import React, { useState } from 'react';
import { LootCard, ForgedLootItem } from '@/components/ui/LootCard';
import { ForgeSummary } from '@/components/ui/ForgeSummary';
import { downloadAsZip } from '@/lib/zipHelper';
import { useSound } from '@/components/context/SoundContext';

interface ForgeResultsProps {
  items: ForgedLootItem[];
  zipName?: string;
  /** Long lists show only the first items on screen. The ZIP always has all of them. */
  maxVisible?: number;
  inputBytes?: number;
  outputBytes?: number;
  neutral?: boolean;
  unitLabel?: string;
}

/** Everything after a forge: summary banner, download-all button and the loot cards. */
export function ForgeResults({
  items,
  zipName = 'pixelforgeth_loot.zip',
  maxVisible = 12,
  inputBytes,
  outputBytes,
  neutral,
  unitLabel,
}: ForgeResultsProps) {
  const { playClick } = useSound();
  const [zipping, setZipping] = useState(false);

  if (items.length === 0) return null;

  const visible = items.slice(0, maxVisible);
  const hiddenCount = items.length - visible.length;

  const handleZip = async () => {
    playClick();
    setZipping(true);
    try {
      await downloadAsZip(
        items.map((item) => ({ filename: item.outputName, blob: item.blob })),
        zipName
      );
    } finally {
      setZipping(false);
    }
  };

  return (
    <section className="space-y-4" aria-label="ผลลัพธ์การหลอม">
      <ForgeSummary
        items={items}
        inputBytes={inputBytes}
        outputBytes={outputBytes}
        neutral={neutral}
        unitLabel={unitLabel}
      />

      {items.length > 1 && (
        <div className="rpg-panel p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-[#a7b1c1]">
            เก็บทีละชิ้น หรือเก็บยกกล่องทั้ง {items.length} ไฟล์เป็น ZIP
          </p>
          <button
            type="button"
            onClick={handleZip}
            disabled={zipping}
            className="pixel-btn-gold px-4 py-2.5 text-xs sm:text-sm font-bold"
          >
            {zipping ? '⏳ กำลังแพ็ก ZIP...' : '📦 เก็บยกกล่อง (ZIP)'}
          </button>
        </div>
      )}

      <div className="space-y-3">
        {visible.map((item) => (
          <LootCard key={item.id} item={item} />
        ))}
      </div>

      {hiddenCount > 0 && (
        <p className="text-xs text-[#a7b1c1] text-center">
          และอีก {hiddenCount} ไฟล์ — ดาวน์โหลดทั้งหมดได้ในไฟล์ ZIP
        </p>
      )}
    </section>
  );
}
