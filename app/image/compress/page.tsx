'use client';

import React, { useState, useEffect } from 'react';
import { PixelDropzone } from '@/components/ui/PixelDropzone';
import { PixelProgressBar } from '@/components/ui/PixelProgressBar';
import { LootCard, ForgedLootItem } from '@/components/ui/LootCard';
import { downloadAsZip } from '@/lib/zipHelper';
import { useSound } from '@/components/context/SoundContext';

type OutputFormat = 'original' | 'image/webp' | 'image/jpeg';

async function compressSingleImage(
  file: File,
  quality: number,
  maxWidth: number,
  outputFormat: OutputFormat
): Promise<ForgedLootItem> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      let targetWidth = img.width;
      let targetHeight = img.height;

      if (maxWidth > 0 && targetWidth > maxWidth) {
        const ratio = maxWidth / targetWidth;
        targetWidth = maxWidth;
        targetHeight = Math.round(img.height * ratio);
      }

      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Canvas context unavailable'));
        return;
      }

      let targetMime = file.type;
      if (outputFormat !== 'original') {
        targetMime = outputFormat;
      } else if (!['image/jpeg', 'image/png', 'image/webp'].includes(targetMime)) {
        targetMime = 'image/jpeg';
      }

      // เติมพื้นหลังสีขาวเมื่อบันทึกเป็น JPEG เพื่อป้องกันพื้นหลังโปร่งใสกลายเป็นสีดำ
      if (targetMime === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetWidth, targetHeight);
      }

      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
      URL.revokeObjectURL(objectUrl);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Failed to compress image'));
            return;
          }

          const extMap: Record<string, string> = {
            'image/jpeg': 'jpg',
            'image/png': 'png',
            'image/webp': 'webp',
          };
          const newExt = extMap[targetMime] || 'jpg';
          const baseName = file.name.replace(/\.[^/.]+$/, '');
          const outputName = `${baseName}_forged.${newExt}`;
          const previewUrl = URL.createObjectURL(blob);

          resolve({
            id: `${file.name}-${Date.now()}-${Math.random()}`,
            originalName: file.name,
            outputName,
            originalSize: file.size,
            outputSize: blob.size,
            blob,
            previewUrl,
            width: targetWidth,
            height: targetHeight,
          });
        },
        targetMime,
        quality / 100
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Unable to load ${file.name}`));
    };

    img.src = objectUrl;
  });
}

export default function CompressImagePage() {
  const [files, setFiles] = useState<File[]>([]);
  const [quality, setQuality] = useState<number>(80);
  const [maxWidth, setMaxWidth] = useState<number>(0);
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('original');
  const [isCrafting, setIsCrafting] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [lootItems, setLootItems] = useState<ForgedLootItem[]>([]);

  const { playClick, playHammer, playLevelUp } = useSound();

  // คืนหน่วยความจำ Preview URLs เมื่อรายการเปลี่ยนหรือออกจากหน้า
  useEffect(() => {
    return () => {
      lootItems.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
    };
  }, [lootItems]);

  const handleFilesSelected = (incoming: File[]) => {
    const validImages = incoming.filter((f) => f.type.startsWith('image/'));
    setFiles((prev) => [...prev, ...validImages]);
  };

  const handleStartCrafting = async () => {
    if (files.length === 0 || isCrafting) return;

    playHammer();
    setIsCrafting(true);
    setProgress(5);
    setLootItems([]);

    const results: ForgedLootItem[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      try {
        const forged = await compressSingleImage(file, quality, maxWidth, outputFormat);
        results.push(forged);
        playHammer();
      } catch (err) {
        console.error(err);
      }
      const pct = Math.round(((i + 1) / files.length) * 100);
      setProgress(pct);
    }

    setTimeout(() => {
      setLootItems(results);
      setIsCrafting(false);
      playLevelUp();
    }, 250);
  };

  const handleDownloadAllZip = async () => {
    if (lootItems.length === 0) return;
    playClick();
    await downloadAsZip(
      lootItems.map((item) => ({
        filename: item.outputName,
        blob: item.blob,
      })),
      'pixelforgeth_compressed_images.zip'
    );
  };

  return (
    <div className="space-y-6">
      {/* หัวข้อเครื่องมือประจำสายช่างภาพ */}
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
        acceptLabel="JPG, PNG, WebP"
        files={files}
        onFilesSelected={handleFilesSelected}
        onRemoveFile={(idx) => setFiles((prev) => prev.filter((_, i) => i !== idx))}
        onClearAll={() => {
          setFiles([]);
          setLootItems([]);
        }}
        accentColor="#42a5f5"
      />

      {/* แผงปรับแต่งค่าการหลอม */}
      <div className="rpg-window p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between border-b-2 border-[#36384a] pb-3">
          <h2 className="font-pixel text-xs text-[#ffd780]">⚒️ FORGE PARAMETERS</h2>
          <span className="text-xs text-[#a7b1c1]">ปรับแต่งค่าก่อนเริ่มตีเหล็ก</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* สไลเดอร์ปรับคุณภาพ 10% - 100% */}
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

      {/* กล่องสมบัติแสดงผลลัพธ์ (Loot Box Output) */}
      {lootItems.length > 0 && !isCrafting && (
        <section className="space-y-4">
          <div className="rpg-panel p-4 flex flex-wrap items-center justify-between gap-3 border-[#99ff88]">
            <div className="flex items-center gap-2.5">
              <span className="text-xl">🏆</span>
              <div>
                <h2 className="font-pixel text-xs text-[#99ff88]">
                  LEVEL UP! CRAFTING COMPLETE ({lootItems.length} ITEMS)
                </h2>
                <p className="text-xs text-[#a7b1c1]">
                  หลอมไอเทมเสร็จสมบูรณ์ เลือกเก็บทีละชิ้นหรือเก็บยกกล่อง ZIP ได้เลย
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownloadAllZip}
              className="pixel-btn-gold px-4 py-2.5 text-xs sm:text-sm font-bold"
            >
              📦 เก็บยกกล่อง (ZIP)
            </button>
          </div>

          <div className="space-y-3">
            {lootItems.map((item) => (
              <LootCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}