'use client';

import React, { useEffect, useState } from 'react';
import { LootCard, ForgedLootItem } from '@/components/ui/LootCard';
import { ForgeSummary } from '@/components/ui/ForgeSummary';
import { ToolNotice } from '@/components/ui/ToolNotice';
import { useSound } from '@/components/context/SoundContext';
import { useGame } from '@/components/context/GameContext';
import { downloadAsZip } from '@/lib/zipHelper';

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
  const { awardForge } = useGame();
  const [zipping, setZipping] = useState(false);
  // Keep the failed item list with the error so a new result set hides stale errors.
  const [zipError, setZipError] = useState<{ items: ForgedLootItem[]; message: string } | null>(
    null
  );

  // Award every forged item, including ones hidden beyond the visible card limit.
  useEffect(() => {
    items.forEach((item) => {
      awardForge(item.id, item.originalSize, item.outputSize);
    });
  }, [items, awardForge]);

  if (items.length === 0) return null;

  const visible = items.slice(0, maxVisible);
  const hiddenCount = items.length - visible.length;
  const zipErrorMessage = zipError?.items === items ? zipError.message : null;

  const handleZip = async () => {
    playClick();
    setZipping(true);
    setZipError(null);
    try {
      await downloadAsZip(
        items.map((item) => ({ filename: item.outputName, blob: item.blob })),
        zipName
      );
    } catch (err) {
      console.error(err);
      setZipError({
        items,
        message: 'แพ็กไฟล์ ZIP ไม่สำเร็จ เบราว์เซอร์อาจมีหน่วยความจำไม่พอ ลองดาวน์โหลดทีละไฟล์',
      });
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

      {zipErrorMessage && <ToolNotice>{zipErrorMessage}</ToolNotice>}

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
