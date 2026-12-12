'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CATEGORY_META, ToolCategory } from '@/lib/toolsRegistry';
import { PixelDropzone } from './PixelDropzone';
import { useSound } from '@/components/context/SoundContext';

interface ReadyToForgePlaceholderProps {
  titleTh: string;
  titleEn: string;
  description: string;
  category: ToolCategory;
  accept: string;
  acceptLabel: string;
}

export function ReadyToForgePlaceholder({
  titleTh,
  titleEn,
  description,
  category,
  accept,
  acceptLabel,
}: ReadyToForgePlaceholderProps) {
  const meta = CATEGORY_META[category];
  const [files, setFiles] = useState<File[]>([]);
  const { playClick } = useSound();

  return (
    <div className="space-y-6">
      {/* หัวข้อเครื่องมือ */}
      <div className="rpg-panel p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span
            className="font-pixel text-[10px] px-2.5 py-1 text-[#1d1f29]"
            style={{ backgroundColor: meta.color }}
          >
            {meta.nameEn}
          </span>
          <span className="font-pixel text-[10px] px-2.5 py-1 bg-[#36384a] text-[#ffd780] border border-[#ffd780]">
            [READY TO FORGE]
          </span>
        </div>

        <h1 className="text-xl sm:text-2xl font-bold text-white mt-2">
          {meta.icon} {titleTh}{' '}
          <span className="font-pixel text-xs text-[#a7b1c1] ml-1">({titleEn})</span>
        </h1>
        <p className="text-sm text-[#a7b1c1] mt-1">{description}</p>
      </div>

      {/* เตาหลอม Dropzone */}
      <PixelDropzone
        accept={accept}
        acceptLabel={acceptLabel}
        files={files}
        onFilesSelected={(incoming) => setFiles((prev) => [...prev, ...incoming])}
        onRemoveFile={(idx) => setFiles((prev) => prev.filter((_, i) => i !== idx))}
        onClearAll={() => setFiles([])}
        accentColor={meta.color}
      />

      {/* แผงแจ้งสถานะเตาหลอม */}
      <div className="rpg-window p-6 text-center space-y-4">
        <div className="inline-block font-pixel text-xs px-3 py-1.5 bg-[#1d1f29] border-2 border-[#ffd780] text-[#ffd780]">
          ⚒️ STATION STATUS: [READY TO FORGE]
        </div>
        <p className="text-sm text-[#a7b1c1] max-w-xl mx-auto">
          เตาหลอมสำหรับเครื่องมือ <strong className="text-white">{titleTh}</strong> พร้อมเชื่อมต่อเอนจินประมวลผลฝั่ง Client-side แล้ว สามารถทดลองใช้งานเครื่องมือย่อขนาดรูปภาพที่เปิดให้ใช้งานจริงได้ทันที
        </p>
        <div>
          <Link
            href="/image/compress"
            onClick={playClick}
            className="pixel-btn-gold inline-block px-5 py-3 text-sm font-bold"
          >
            🔥 ไปที่เตาหลอมย่อขนาดรูปภาพ (เปิดใช้งานแล้ว)
          </Link>
        </div>
      </div>
    </div>
  );
}