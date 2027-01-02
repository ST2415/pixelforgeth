'use client';

import React, { useEffect, useRef, useState } from 'react';
import { PixelDropzone } from '@/components/ui/PixelDropzone';
import { PixelProgressBar } from '@/components/ui/PixelProgressBar';
import { ForgedLootItem } from '@/components/ui/LootCard';
import { ForgeResults } from '@/components/ui/ForgeResults';
import { ToolHeader } from '@/components/ui/ToolHeader';
import { ToolNotice } from '@/components/ui/ToolNotice';
import { useSound } from '@/components/context/SoundContext';
import {
  MIME_EXT,
  MIME_LABEL,
  OutputMime,
  baseName,
  fileExt,
  forgeImage,
  imageFormatLabel,
  isImageFile,
} from '@/lib/imageForge';
import {
  MAX_CANVAS_PIXELS_LABEL,
  MAX_IMAGE_LABEL,
  partitionByInputLimit,
} from '@/lib/inputLimits';
import { maxBatchFilesLabel, partitionByBatchLimit } from '@/lib/limits';
import { revokePreviewUrls } from '@/lib/previewUrls';
import { useUnmountRef } from '@/components/tools/useUnmountRef';

const FORMATS: OutputMime[] = ['image/jpeg', 'image/png', 'image/webp'];

export function ImageConvertWorkspace() {
  const [files, setFiles] = useState<File[]>([]);
  const [target, setTarget] = useState<OutputMime>('image/webp');
  const [quality, setQuality] = useState<number>(90);
  const [isCrafting, setIsCrafting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const [lootItems, setLootItems] = useState<ForgedLootItem[]>([]);

  const { playClick, playHammer, playLevelUp } = useSound();
  const unmountedRef = useUnmountRef();
  const cancelledRef = useRef(false);

  // Free the preview images when new results replace the old ones.
  useEffect(() => {
    return () => {
      revokePreviewUrls(lootItems);
    };
  }, [lootItems]);

  const handleFilesSelected = (incoming: File[]) => {
    const images = incoming.filter(isImageFile);
    const skipped = incoming.length - images.length;
    const { accepted, messages } = partitionByInputLimit(images, 'image');
    const limited = partitionByBatchLimit(accepted, files.length, 'image');
    setErrors([
      ...(skipped > 0 ? [`ข้าม ${skipped} ไฟล์ที่ไม่ใช่รูปภาพ`] : []),
      ...messages,
      ...(limited.message ? [limited.message] : []),
    ]);
    setFiles((prev) => [...prev, ...limited.accepted]);
    setLootItems([]);
  };

  const handleStart = async () => {
    if (files.length === 0 || isCrafting) return;

    playHammer();
    setIsCrafting(true);
    setProgress(5);
    setLootItems([]);
    setErrors([]);
    cancelledRef.current = false;

    const results: ForgedLootItem[] = [];
    const failed: string[] = [];
    const stopped = () => unmountedRef.current || cancelledRef.current;

    for (let i = 0; i < files.length; i++) {
      if (stopped()) break;
      const file = files[i];
      try {
        const forged = await forgeImage(file, { mime: target, quality: quality / 100 });
        if (stopped()) break;
        const ext = MIME_EXT[target];
        const sameExt = fileExt(file.name) === ext || (ext === 'jpg' && fileExt(file.name) === 'jpeg');

        results.push({
          id: `${file.name}-${Date.now()}-${i}`,
          originalName: file.name,
          outputName: `${baseName(file.name)}${sameExt ? '_forged' : ''}.${ext}`,
          originalSize: file.size,
          outputSize: forged.blob.size,
          blob: forged.blob,
          previewUrl: URL.createObjectURL(forged.blob),
          width: forged.width,
          height: forged.height,
          note: `${imageFormatLabel(file)} → ${MIME_LABEL[target]}`,
        });
        playHammer();
      } catch (err) {
        if (stopped()) break;
        failed.push(err instanceof Error ? err.message : `แปลง "${file.name}" ไม่สำเร็จ`);
      }
      if (stopped()) break;
      setProgress(Math.round(((i + 1) / files.length) * 100));
    }

    if (unmountedRef.current) {
      revokePreviewUrls(results);
      return;
    }
    if (cancelledRef.current) {
      revokePreviewUrls(results);
      setLootItems([]);
      setErrors(['ยกเลิกงานแล้ว']);
      setIsCrafting(false);
      return;
    }
    setErrors(failed);
    setLootItems(results);
    setIsCrafting(false);
    if (results.length > 0) playLevelUp();
  };

  const handleCancel = () => {
    cancelledRef.current = true;
  };

  const lossy = target !== 'image/png';

  return (
    <div className="space-y-6">
      <ToolHeader toolId="image-convert" />

      <PixelDropzone
        accept="image/*,.jpg,.jpeg,.png,.webp,.gif,.bmp,.avif,.svg"
        acceptLabel={`JPG, PNG, WebP, GIF, BMP (สูงสุด ${MAX_IMAGE_LABEL}/ไฟล์ • ${maxBatchFilesLabel('image')})`}
        files={files}
        disabled={isCrafting}
        onFilesSelected={handleFilesSelected}
        onRemoveFile={(idx) => {
          setFiles((prev) => prev.filter((_, i) => i !== idx));
          setLootItems([]);
          setErrors([]);
        }}
        onClearAll={() => {
          setFiles([]);
          setLootItems([]);
          setErrors([]);
        }}
        accentColor="#42a5f5"
      />

      <ToolNotice tone="info">
        แปลงภาพผ่าน Canvas ได้ไม่เกิน {MAX_CANVAS_PIXELS_LABEL}/ภาพ
        • อัปโหลดได้สูงสุด {maxBatchFilesLabel('image')} และไม่เกิน {MAX_IMAGE_LABEL}/ไฟล์
        • ภาพทุกไฟล์ถูกล้าง EXIF/GPS/Metadata ก่อนบันทึก
      </ToolNotice>

      {errors.map((msg, i) => (
        <ToolNotice key={i}>{msg}</ToolNotice>
      ))}

      <div className="rpg-window p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between border-b-2 border-[#36384a] pb-3">
          <h2 className="font-pixel text-xs text-[#ffd780]">⚒️ FORGE PARAMETERS</h2>
          <span className="text-xs text-[#a7b1c1]">เลือกฟอร์แมตที่ต้องการ</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-[#1d1f29] p-4 border-2 border-[#36384a]">
            <p className="text-xs sm:text-sm font-bold text-white mb-3" id="target-format-label">
              แปลงเป็น (Output Format)
            </p>
            <div className="flex flex-wrap gap-2" role="group" aria-labelledby="target-format-label">
              {FORMATS.map((mime) => (
                <button
                  key={mime}
                  type="button"
                  disabled={isCrafting}
                  aria-pressed={target === mime}
                  onClick={() => {
                    playClick();
                    setTarget(mime);
                  }}
                  className={`${target === mime ? 'pixel-btn-gold' : 'pixel-btn-secondary'} px-4 py-2 text-xs sm:text-sm font-bold`}
                >
                  {MIME_LABEL[mime]}
                </button>
              ))}
            </div>
            {target === 'image/jpeg' && (
              <p className="text-[11px] text-[#a7b1c1] mt-3">
                JPG ไม่มีความโปร่งใส พื้นหลังโปร่งใสจะถูกเติมเป็นสีขาว
              </p>
            )}
          </div>

          <div className="bg-[#1d1f29] p-4 border-2 border-[#36384a]">
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="convert-quality" className="text-xs sm:text-sm font-bold text-white">
                ระดับคุณภาพ (Quality)
              </label>
              <span className="font-pixel text-xs text-[#ffd780]">{lossy ? `${quality}%` : 'LOSSLESS'}</span>
            </div>
            <input
              id="convert-quality"
              type="range"
              min={10}
              max={100}
              step={5}
              value={quality}
              disabled={!lossy || isCrafting}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="w-full pixel-slider"
            />
            <p className="text-[11px] text-[#a7b1c1] mt-2">
              {lossy ? '90% คือค่าที่สมดุลระหว่างความคมชัดและขนาดไฟล์' : 'PNG เก็บภาพครบทุกพิกเซล จึงไม่มีตัวเลือกคุณภาพ'}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={files.length === 0 || isCrafting}
          onClick={handleStart}
          className="pixel-btn-gold w-full py-4 px-6 text-sm sm:text-base font-bold flex items-center justify-center gap-3"
        >
          <span>🔥 เริ่มหลอมเปลี่ยนฟอร์แมต</span>
          <span className="font-pixel text-xs">(CONVERT)</span>
        </button>
      </div>

      {isCrafting && <PixelProgressBar progress={progress} onCancel={handleCancel} />}

      {!isCrafting && (
        <ForgeResults items={lootItems} zipName="pixelforgeth_converted_images.zip" />
      )}
    </div>
  );
}
