'use client';

import React, { useState, useEffect } from 'react';
import { PixelDropzone } from '@/components/ui/PixelDropzone';
import { PixelProgressBar } from '@/components/ui/PixelProgressBar';
import { ForgedLootItem } from '@/components/ui/LootCard';
import { ForgeResults } from '@/components/ui/ForgeResults';
import { ToolNotice } from '@/components/ui/ToolNotice';
import { useSound } from '@/components/context/SoundContext';
import { MIME_EXT, OutputMime, forgeImage } from '@/lib/imageForge';
import {
  MAX_CANVAS_PIXELS_LABEL,
  MAX_IMAGE_LABEL,
  partitionByInputLimit,
} from '@/lib/inputLimits';
import { maxBatchFilesLabel, partitionByBatchLimit } from '@/lib/limits';

type OutputFormat = 'original' | 'image/webp' | 'image/jpeg';

async function compressSingleImage(
  file: File,
  quality: number,
  maxWidth: number,
  outputFormat: OutputFormat
): Promise<ForgedLootItem> {
  let targetMime: OutputMime;
  if (outputFormat !== 'original') {
    targetMime = outputFormat;
  } else if (file.type === 'image/jpeg' || file.type === 'image/png' || file.type === 'image/webp') {
    targetMime = file.type;
  } else {
    targetMime = 'image/jpeg';
  }

  const forged = await forgeImage(file, {
    mime: targetMime,
    quality: quality / 100,
    resolveSize: (sourceWidth, sourceHeight) => {
      if (maxWidth > 0 && sourceWidth > maxWidth) {
        return {
          width: maxWidth,
          height: Math.max(1, Math.round(sourceHeight * (maxWidth / sourceWidth))),
        };
      }
      return { width: sourceWidth, height: sourceHeight };
    },
  });

  const baseName = file.name.replace(/\.[^/.]+$/, '');
  const outputName = `${baseName}_forged.${MIME_EXT[targetMime]}`;
  const previewUrl = URL.createObjectURL(forged.blob);

  return {
    id: `${file.name}-${Date.now()}-${Math.random()}`,
    originalName: file.name,
    outputName,
    originalSize: file.size,
    outputSize: forged.blob.size,
    blob: forged.blob,
    previewUrl,
    width: forged.width,
    height: forged.height,
  };
}

export function CompressWorkspace() {
  const [files, setFiles] = useState<File[]>([]);
  const [quality, setQuality] = useState<number>(80);
  const [maxWidth, setMaxWidth] = useState<number>(0);
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('original');
  const [isCrafting, setIsCrafting] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [lootItems, setLootItems] = useState<ForgedLootItem[]>([]);
  const [failedNames, setFailedNames] = useState<string[]>([]);
  const [inputErrors, setInputErrors] = useState<string[]>([]);

  const { playClick, playHammer, playLevelUp } = useSound();

  // ล้าง Preview URLs เมื่อเคลียร์ข้อมูลหรือปิดหน้า
  useEffect(() => {
    return () => {
      lootItems.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
    };
  }, [lootItems]);

  const handleFilesSelected = (incoming: File[]) => {
    const images = incoming.filter((f) => f.type.startsWith('image/'));
    const skipped = incoming.length - images.length;
    const { accepted, messages } = partitionByInputLimit(images, 'image');
    const limited = partitionByBatchLimit(accepted, files.length, 'image');
    setInputErrors([
      ...(skipped > 0 ? [`ข้าม ${skipped} ไฟล์ที่ไม่ใช่รูปภาพ`] : []),
      ...messages,
      ...(limited.message ? [limited.message] : []),
    ]);
    setFiles((prev) => [...prev, ...limited.accepted]);
  };

  const handleStartCrafting = async () => {
    if (files.length === 0 || isCrafting) return;

    playHammer();
    setIsCrafting(true);
    setProgress(5);
    setLootItems([]);
    setFailedNames([]);
    setInputErrors([]);

    const results: ForgedLootItem[] = [];
    const failed: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      try {
        const forged = await compressSingleImage(file, quality, maxWidth, outputFormat);
        const keepsFormat =
          outputFormat === 'original' && ['image/jpeg', 'image/png', 'image/webp'].includes(file.type);

        if (keepsFormat && maxWidth === 0 && forged.outputSize >= file.size) {
          // Already well compressed: hand back the original so we never make it bigger.
          if (forged.previewUrl) URL.revokeObjectURL(forged.previewUrl);
          results.push({
            ...forged,
            outputName: file.name,
            outputSize: file.size,
            blob: file,
            previewUrl: URL.createObjectURL(file),
            note: 'ไฟล์นี้บีบอัดมาดีอยู่แล้ว จึงคงไฟล์เดิมไว้ให้',
          });
        } else {
          results.push(forged);
        }
        playHammer();
      } catch (err) {
        console.error(err);
        failed.push(file.name);
      }
      const pct = Math.round(((i + 1) / files.length) * 100);
      setProgress(pct);
    }

    setFailedNames(failed);
    setLootItems(results);
    setIsCrafting(false);
    if (results.length > 0) playLevelUp();
  };

  return (
    <div className="space-y-6">
      {/* Header ของหน้าเครื่องมือ */}
      <div className="rpg-panel p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="font-pixel text-[10px] px-2.5 py-1 bg-[#42a5f5] text-[#1d1f29]">
            IMAGE FORGE
          </span>
          <span className="font-pixel text-[10px] px-2.5 py-1 bg-[#99ff88] text-[#1d1f29]">
            100% CLIENT-SIDE
          </span>
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-white mt-2">
          🖼️ ย่อขนาดรูปภาพ (Compress Image)
        </h1>
        <p className="text-sm text-[#a7b1c1] mt-1">
          บีบอัดไฟล์ JPG, PNG และ WebP ทีละหลายไฟล์พร้อมกัน ปรับระดับคุณภาพและความกว้างสูงสุดได้ทันทีในเบราว์เซอร์
        </p>
      </div>

      {/* กล่องเตาหลอมลากวางไฟล์ */}
      <PixelDropzone
        accept="image/jpeg,image/png,image/webp"
        acceptLabel={`JPG, PNG, WebP (สูงสุด ${MAX_IMAGE_LABEL}/ไฟล์ • ${maxBatchFilesLabel('image')})`}
        files={files}
        onFilesSelected={handleFilesSelected}
        onRemoveFile={(idx) => setFiles((prev) => prev.filter((_, i) => i !== idx))}
        onClearAll={() => {
          setFiles([]);
          setLootItems([]);
          setFailedNames([]);
          setInputErrors([]);
        }}
        accentColor="#42a5f5"
      />

      <ToolNotice tone="info">
        ประมวลผลผ่าน Canvas ได้ไม่เกิน {MAX_CANVAS_PIXELS_LABEL} ต่อภาพ
        • อัปโหลดได้สูงสุด {maxBatchFilesLabel('image')} และไม่เกิน {MAX_IMAGE_LABEL}/ไฟล์
        • ภาพทุกไฟล์ถูกล้าง EXIF/GPS/Metadata ก่อนบันทึก
      </ToolNotice>

      {inputErrors.map((msg, i) => (
        <ToolNotice key={i}>{msg}</ToolNotice>
      ))}

      {failedNames.length > 0 && (
        <ToolNotice>เปิดหรือย่อไฟล์เหล่านี้ไม่สำเร็จ: {failedNames.join(', ')}</ToolNotice>
      )}

      {/* แผงปรับแต่งค่าการหลอม (Control Panel) */}
      <div className="rpg-window p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between border-b-2 border-[#36384a] pb-3">
          <h2 className="font-pixel text-xs text-[#ffd780]">⚒️ FORGE PARAMETERS</h2>
          <span className="text-xs text-[#a7b1c1]">ปรับแต่งค่าก่อนเริ่มตีเหล็ก</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* สไลเดอร์ปรับคุณภาพ */}
          <div className="bg-[#1d1f29] p-4 border-2 border-[#36384a]">
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="quality-slider" className="text-xs sm:text-sm font-bold text-white">
                ระดับคุณภาพ (Quality)
              </label>
              <span className="font-pixel text-xs text-[#ffd780]">{quality}%</span>
            </div>
            <input
              id="quality-slider"
              type="range"
              min={10}
              max={100}
              step={5}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="w-full pixel-slider"
            />
            <div className="flex justify-between text-[10px] text-[#a7b1c1] mt-1.5">
              <span>10% (เล็กสุด)</span>
              <span>80% (แนะนำ)</span>
              <span>100%</span>
            </div>
          </div>

          {/* ตัวเลือกความกว้างสูงสุด */}
          <div className="bg-[#1d1f29] p-4 border-2 border-[#36384a]">
            <label htmlFor="max-width-select" className="block text-xs sm:text-sm font-bold text-white mb-2">
              ความกว้างสูงสุด (Max Width)
            </label>
            <select
              id="max-width-select"
              value={maxWidth}
              onChange={(e) => {
                playClick();
                setMaxWidth(Number(e.target.value));
              }}
              className="w-full bg-[#272937] text-white text-sm px-3 py-2.5 border-2 border-[#36384a] focus:border-[#ffd780] focus:outline-none"
            >
              <option value={0}>ขนาดต้นฉบับ (Original Width)</option>
              <option value={1920}>Full HD (1920px)</option>
              <option value={1280}>HD Web (1280px)</option>
              <option value={800}>Medium (800px)</option>
              <option value={512}>Thumbnail (512px)</option>
            </select>
          </div>

          {/* ตัวเลือกนามสกุลไฟล์ปลายทาง */}
          <div className="bg-[#1d1f29] p-4 border-2 border-[#36384a]">
            <label htmlFor="format-select" className="block text-xs sm:text-sm font-bold text-white mb-2">
              นามสกุลไฟล์ผลลัพธ์
            </label>
            <select
              id="format-select"
              value={outputFormat}
              onChange={(e) => {
                playClick();
                setOutputFormat(e.target.value as OutputFormat);
              }}
              className="w-full bg-[#272937] text-white text-sm px-3 py-2.5 border-2 border-[#36384a] focus:border-[#ffd780] focus:outline-none"
            >
              <option value="original">คงนามสกุลเดิม (Keep Original)</option>
              <option value="image/webp">WebP (แนะนำสำหรับเว็บ เบาที่สุด)</option>
              <option value="image/jpeg">JPEG / JPG (มาตรฐานทั่วไป)</option>
            </select>
          </div>
        </div>

        {/* ปุ่มกดเริ่มตีเหล็ก */}
        <div className="pt-2">
          <button
            type="button"
            disabled={files.length === 0 || isCrafting}
            onClick={handleStartCrafting}
            className="pixel-btn-gold w-full py-4 px-6 text-sm sm:text-base font-bold flex items-center justify-center gap-3"
          >
            <span>🔥 เริ่มตีเหล็ก</span>
            <span className="font-pixel text-xs">(START CRAFTING)</span>
          </button>
        </div>
      </div>

      {/* หลอดพลังขณะประมวลผล */}
      {isCrafting && <PixelProgressBar progress={progress} />}

      {!isCrafting && <ForgeResults items={lootItems} zipName="pixelforgeth_compressed_images.zip" />}
    </div>
  );
}