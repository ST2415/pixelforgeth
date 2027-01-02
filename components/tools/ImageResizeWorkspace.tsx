'use client';

import React, { useEffect, useRef, useState } from 'react';
import { PixelDropzone } from '@/components/ui/PixelDropzone';
import { PixelProgressBar } from '@/components/ui/PixelProgressBar';
import { ForgedLootItem } from '@/components/ui/LootCard';
import { ForgeResults } from '@/components/ui/ForgeResults';
import { ToolHeader } from '@/components/ui/ToolHeader';
import { ToolNotice } from '@/components/ui/ToolNotice';
import { useSound } from '@/components/context/SoundContext';
import { hasExifGps } from '@/lib/exifGps';
import {
  MIME_EXT,
  MIME_LABEL,
  OutputMime,
  baseName,
  forgeImage,
  imageDimensionsError,
  isImageFile,
  readImageSize,
  sameFormatMime,
} from '@/lib/imageForge';
import {
  MAX_CANVAS_PIXELS_LABEL,
  MAX_IMAGE_LABEL,
  MAX_IMAGE_SIDE,
  partitionByInputLimit,
} from '@/lib/inputLimits';
import { maxBatchFilesLabel, partitionByBatchLimit } from '@/lib/limits';
import { revokePreviewUrls } from '@/lib/previewUrls';
import { useUnmountRef } from '@/components/tools/useUnmountRef';

type ResizeMode = 'fit' | 'percent' | 'exact';
type FormatChoice = 'keep' | OutputMime;

const MODES: { key: ResizeMode; label: string; hint: string }[] = [
  { key: 'fit', label: 'จำกัดขนาดสูงสุด', hint: 'ย่อให้ไม่เกินกรอบ รักษาสัดส่วน ไม่ขยายเกินต้นฉบับ' },
  { key: 'percent', label: 'ตามเปอร์เซ็นต์', hint: 'ย่อหรือขยายตามสัดส่วนของขนาดเดิม' },
  { key: 'exact', label: 'กำหนดขนาดเป๊ะ', hint: 'ได้ขนาดตามที่ระบุทุกไฟล์ (สัดส่วนอาจบิดเบี้ยว)' },
];

const PRESETS = [3840, 1920, 1280, 800, 400];

export function ImageResizeWorkspace() {
  const [files, setFiles] = useState<File[]>([]);
  const [mode, setMode] = useState<ResizeMode>('fit');
  const [maxWidthText, setMaxWidthText] = useState<string>('1920');
  const [maxHeightText, setMaxHeightText] = useState<string>('');
  const [allowUpscale, setAllowUpscale] = useState<boolean>(false);
  const [firstMeta, setFirstMeta] = useState<{
    file: File;
    size: { width: number; height: number } | null;
  } | null>(null);
  const [unchangedCount, setUnchangedCount] = useState(0);
  const [percent, setPercent] = useState<number>(50);
  const [exactWidthText, setExactWidthText] = useState<string>('800');
  const [exactHeightText, setExactHeightText] = useState<string>('600');
  const [format, setFormat] = useState<FormatChoice>('keep');
  const [quality, setQuality] = useState<number>(85);
  const [isCrafting, setIsCrafting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const [lootItems, setLootItems] = useState<ForgedLootItem[]>([]);
  const [gpsCleaned, setGpsCleaned] = useState(0);
  const resultIdRef = useRef(0);

  const { playClick, playHammer, playLevelUp } = useSound();
  const unmountedRef = useUnmountRef();
  const cancelledRef = useRef(false);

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
    setGpsCleaned(0);
    setUnchangedCount(0);
  };

  const toInt = (text: string) => {
    const n = parseInt(text, 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  };
  const maxWidth = toInt(maxWidthText);
  const maxHeight = toInt(maxHeightText);
  const exactWidth = toInt(exactWidthText);
  const exactHeight = toInt(exactHeightText);

  // Read the size of the first image so we can show a live preview of the result.
  const firstFile = files[0];
  useEffect(() => {
    let alive = true;
    if (firstFile) {
      readImageSize(firstFile).then((size) => {
        if (alive) setFirstMeta({ file: firstFile, size });
      });
    }
    return () => {
      alive = false;
    };
  }, [firstFile]);

  // Only show a preview when the dimensions belong to the current first file.
  const activeFirstSize =
    firstFile && firstMeta && firstMeta.file === firstFile ? firstMeta.size : null;

  const resolveSize = (w: number, h: number) => {
    if (mode === 'percent') {
      return { width: (w * percent) / 100, height: (h * percent) / 100 };
    }
    if (mode === 'exact') {
      return { width: exactWidth, height: exactHeight };
    }
    // fit: shrink to fit the box, never enlarge
    const limitW = maxWidth > 0 ? maxWidth : Infinity;
    const limitH = maxHeight > 0 ? maxHeight : Infinity;
    const ratio = Math.min(allowUpscale ? Infinity : 1, limitW / w, limitH / h);
    return { width: w * ratio, height: h * ratio };
  };

  const validate = (): string | null => {
    if (mode === 'fit') {
      if (maxWidth <= 0 && maxHeight <= 0) {
        return 'กรุณาระบุความกว้างสูงสุดหรือความสูงสูงสุดอย่างน้อย 1 ค่า';
      }
      if (allowUpscale && (maxWidth > MAX_IMAGE_SIDE || maxHeight > MAX_IMAGE_SIDE)) {
        return `ความกว้างและความสูงต้องไม่เกิน ${MAX_IMAGE_SIDE}px ต่อด้าน`;
      }
    }
    if (mode === 'exact') {
      if (exactWidth < 1 || exactHeight < 1) return 'ความกว้างและความสูงต้องมากกว่า 0';
      return imageDimensionsError(exactWidth, exactHeight);
    }
    return null;
  };

  const handleStart = async () => {
    if (files.length === 0 || isCrafting) return;

    const problem = validate();
    if (problem) {
      setErrors([problem]);
      return;
    }

    playHammer();
    setIsCrafting(true);
    setProgress(5);
    setLootItems([]);
    setErrors([]);
    setGpsCleaned(0);
    setUnchangedCount(0);
    cancelledRef.current = false;

    const results: ForgedLootItem[] = [];
    const failed: string[] = [];
    let gpsCount = 0;
    let unchanged = 0;
    const stopped = () => unmountedRef.current || cancelledRef.current;

    for (let i = 0; i < files.length; i++) {
      if (stopped()) break;
      const file = files[i];
      try {
        const hadGps = await hasExifGps(file);
        if (stopped()) break;
        const mime: OutputMime = format === 'keep' ? sameFormatMime(file) : format;
        const forged = await forgeImage(file, {
          mime,
          quality: quality / 100,
          resolveSize,
        });
        if (stopped()) break;

        if (hadGps) gpsCount += 1;
        const resized =
          forged.width !== forged.sourceWidth || forged.height !== forged.sourceHeight;
        if (!resized) unchanged += 1;

        results.push({
          id: `${file.name}-${++resultIdRef.current}-${i}`,
          originalName: file.name,
          outputName: `${baseName(file.name)}_${forged.width}x${forged.height}.${MIME_EXT[mime]}`,
          originalSize: file.size,
          outputSize: forged.blob.size,
          blob: forged.blob,
          previewUrl: URL.createObjectURL(forged.blob),
          width: forged.width,
          height: forged.height,
          note: [
            resized ? `จาก ${forged.sourceWidth}×${forged.sourceHeight}px` : 'ขนาดเดิม (ไม่ต้องย่อ)',
            hadGps ? 'ล้างพิกัด GPS แล้ว' : 'ล้าง EXIF แล้ว',
          ].join(' • '),
        });
        playHammer();
      } catch (err) {
        if (stopped()) break;
        failed.push(err instanceof Error ? err.message : `ปรับขนาด "${file.name}" ไม่สำเร็จ`);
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
      setGpsCleaned(0);
      setUnchangedCount(0);
      setIsCrafting(false);
      return;
    }
    setErrors(failed);
    setGpsCleaned(gpsCount);
    setUnchangedCount(unchanged);
    setLootItems(results);
    setIsCrafting(false);
    if (results.length > 0) playLevelUp();
  };

  const handleCancel = () => {
    cancelledRef.current = true;
  };

  // Quality only applies to lossy output formats (JPG/WebP), including "keep"
  // when at least one queued file will be written as JPG/WebP.
  const lossyOutput =
    format === 'image/jpeg' ||
    format === 'image/webp' ||
    (format === 'keep' &&
      (files.length === 0 || files.some((f) => sameFormatMime(f) !== 'image/png')));
  const numberInput =
    'w-full bg-[#272937] text-white text-sm px-3 py-2.5 border-2 border-[#36384a] focus:border-[#ffd780] focus:outline-hidden';

  return (
    <div className="space-y-6">
      <ToolHeader toolId="image-resize" />

      <PixelDropzone
        accept="image/*,.jpg,.jpeg,.png,.webp"
        acceptLabel={`JPG, PNG, WebP (สูงสุด ${MAX_IMAGE_LABEL}/ไฟล์ • ${maxBatchFilesLabel('image')})`}
        files={files}
        disabled={isCrafting}
        onFilesSelected={handleFilesSelected}
        onRemoveFile={(idx) => {
          // Do not clear firstMeta here: if the same File object becomes first again,
          // the effect keyed on the first file will not rerun.
          setFiles((prev) => prev.filter((_, i) => i !== idx));
          setLootItems([]);
          setErrors([]);
          setGpsCleaned(0);
          setUnchangedCount(0);
        }}
        onClearAll={() => {
          setFiles([]);
          setFirstMeta(null);
          setLootItems([]);
          setErrors([]);
          setGpsCleaned(0);
          setUnchangedCount(0);
        }}
        accentColor="#42a5f5"
      />

      {errors.map((msg, i) => (
        <ToolNotice key={i}>{msg}</ToolNotice>
      ))}

      <div className="rpg-window p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between border-b-2 border-[#36384a] pb-3">
          <h2 className="font-pixel text-xs text-[#ffd780]">⚒️ FORGE PARAMETERS</h2>
          <span className="text-xs text-[#a7b1c1]">เลือกวิธีปรับขนาด</span>
        </div>

        <div className="bg-[#1d1f29] p-4 border-2 border-[#36384a] space-y-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="วิธีปรับขนาด">
            {MODES.map((m) => (
              <button
                key={m.key}
                type="button"
                disabled={isCrafting}
                aria-pressed={mode === m.key}
                onClick={() => {
                  playClick();
                  setMode(m.key);
                }}
                className={`${mode === m.key ? 'pixel-btn-gold' : 'pixel-btn-secondary'} px-3 py-2 text-xs sm:text-sm font-bold`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-[#a7b1c1]">{MODES.find((m) => m.key === mode)?.hint}</p>

          {activeFirstSize && (
            <div className="bg-[#272937] border-2 border-[#36384a] px-3 py-2 text-xs sm:text-sm text-white">
              {(() => {
                const t = validate() ? null : resolveSize(activeFirstSize.width, activeFirstSize.height);
                const w = t ? Math.max(1, Math.round(t.width)) : null;
                const h = t ? Math.max(1, Math.round(t.height)) : null;
                const limitProblem = w !== null && h !== null ? imageDimensionsError(w, h) : null;
                const same =
                  !limitProblem && w === activeFirstSize.width && h === activeFirstSize.height;
                return (
                  <>
                    ภาพแรก <strong>{activeFirstSize.width}×{activeFirstSize.height}px</strong>
                    {w !== null && h !== null && (
                      <>
                        {' '}
                        → ผลลัพธ์{' '}
                        <strong
                          className={
                            limitProblem ? 'text-[#ff8a4c]' : same ? 'text-[#ffd780]' : 'text-[#99ff88]'
                          }
                        >
                          {w}×{h}px
                        </strong>
                      </>
                    )}
                    {limitProblem && (
                      <span className="block text-[11px] text-[#ff8a4c] mt-1">⚠️ {limitProblem}</span>
                    )}
                    {same && !limitProblem && (
                      <span className="block text-[11px] text-[#ffd780] mt-1">
                        ⚠️ ค่าที่ตั้งไว้ไม่ทำให้ภาพเปลี่ยนขนาด ลองลดค่าลง หรือติ๊ก &quot;ขยายภาพได้&quot; / ใช้โหมดตามเปอร์เซ็นต์
                      </span>
                    )}
                  </>
                );
              })()}
            </div>
          )}

          {mode === 'fit' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="max-w" className="block text-xs font-bold text-white mb-2">
                    ความกว้างสูงสุด (px)
                  </label>
                  <input
                    id="max-w"
                    type="number"
                    min={0}
                    disabled={isCrafting}
                    value={maxWidthText}
                    onChange={(e) => setMaxWidthText(e.target.value)}
                    className={numberInput}
                  />
                </div>
                <div>
                  <label htmlFor="max-h" className="block text-xs font-bold text-white mb-2">
                    ความสูงสูงสุด (px) — 0 = ไม่จำกัด
                  </label>
                  <input
                    id="max-h"
                    type="number"
                    min={0}
                    disabled={isCrafting}
                    value={maxHeightText}
                    placeholder="ไม่จำกัด"
                    onChange={(e) => setMaxHeightText(e.target.value)}
                    className={numberInput}
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] text-[#a7b1c1]">ขนาดยอดนิยม:</span>
                {PRESETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    disabled={isCrafting}
                    onClick={() => {
                      playClick();
                      setMaxWidthText(String(p));
                    }}
                    className="pixel-btn-secondary px-2.5 py-1 text-[11px] font-bold"
                  >
                    {p}px
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 text-xs sm:text-sm text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowUpscale}
                  disabled={isCrafting}
                  onChange={(e) => setAllowUpscale(e.target.checked)}
                  className="w-4 h-4 accent-[#ffd780]"
                />
                ขยายภาพได้ ถ้าภาพเล็กกว่าขนาดที่ตั้ง (ภาพอาจเบลอ)
              </label>
            </div>
          )}

          {mode === 'percent' && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="resize-percent" className="text-xs sm:text-sm font-bold text-white">
                  ขนาดเทียบกับต้นฉบับ
                </label>
                <span className="font-pixel text-xs text-[#ffd780]">{percent}%</span>
              </div>
              <input
                id="resize-percent"
                type="range"
                min={10}
                max={200}
                step={5}
                disabled={isCrafting}
                value={percent}
                onChange={(e) => setPercent(Number(e.target.value))}
                className="w-full pixel-slider"
              />
            </div>
          )}

          {mode === 'exact' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="exact-w" className="block text-xs font-bold text-white mb-2">
                  ความกว้าง (px)
                </label>
                <input
                  id="exact-w"
                  type="number"
                  min={1}
                  disabled={isCrafting}
                  value={exactWidthText}
                  onChange={(e) => setExactWidthText(e.target.value)}
                  className={numberInput}
                />
              </div>
              <div>
                <label htmlFor="exact-h" className="block text-xs font-bold text-white mb-2">
                  ความสูง (px)
                </label>
                <input
                  id="exact-h"
                  type="number"
                  min={1}
                  disabled={isCrafting}
                  value={exactHeightText}
                  onChange={(e) => setExactHeightText(e.target.value)}
                  className={numberInput}
                />
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-[#1d1f29] p-4 border-2 border-[#36384a]">
            <label htmlFor="resize-format" className="block text-xs sm:text-sm font-bold text-white mb-2">
              ฟอร์แมตผลลัพธ์
            </label>
            <select
              id="resize-format"
              value={format}
              disabled={isCrafting}
              onChange={(e) => setFormat(e.target.value as FormatChoice)}
              className="w-full bg-[#272937] text-white text-sm px-3 py-2.5 border-2 border-[#36384a] focus:border-[#ffd780] focus:outline-hidden"
            >
              <option value="keep">เหมือนไฟล์เดิม</option>
              <option value="image/jpeg">{MIME_LABEL['image/jpeg']}</option>
              <option value="image/png">{MIME_LABEL['image/png']}</option>
              <option value="image/webp">{MIME_LABEL['image/webp']}</option>
            </select>
          </div>

          <div className="bg-[#1d1f29] p-4 border-2 border-[#36384a]">
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="resize-quality" className="text-xs sm:text-sm font-bold text-white">
                ระดับคุณภาพ (Quality)
              </label>
              <span className="font-pixel text-xs text-[#ffd780]">{quality}%</span>
            </div>
            <input
              id="resize-quality"
              type="range"
              min={10}
              max={100}
              step={5}
              value={quality}
              disabled={!lossyOutput || isCrafting}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="w-full pixel-slider"
            />
          </div>
        </div>

        <ToolNotice tone="info">
          ภาพใหม่ถูกวาดลงผืนผ้าใบเปล่า จึงล้างข้อมูล EXIF ทั้งหมดอัตโนมัติ ทั้งพิกัด GPS ชื่อรุ่นกล้อง และวันเวลาที่ถ่าย
          • ขนาดผลลัพธ์ไม่เกิน {MAX_CANVAS_PIXELS_LABEL} • อัปโหลดได้สูงสุด {maxBatchFilesLabel('image')} และไม่เกิน {MAX_IMAGE_LABEL}/ไฟล์
        </ToolNotice>

        <button
          type="button"
          disabled={files.length === 0 || isCrafting}
          onClick={handleStart}
          className="pixel-btn-gold w-full py-4 px-6 text-sm sm:text-base font-bold flex items-center justify-center gap-3"
        >
          <span>🔥 เริ่มปรับขนาดและล้างข้อมูล</span>
          <span className="font-pixel text-xs">(RESIZE)</span>
        </button>
      </div>

      {isCrafting && <PixelProgressBar progress={progress} onCancel={handleCancel} />}

      {!isCrafting && lootItems.length > 0 && unchangedCount > 0 && (
        <ToolNotice>
          {unchangedCount} ไฟล์ไม่ถูกเปลี่ยนขนาด เพราะเล็กกว่าที่ตั้งไว้อยู่แล้ว (ล้าง EXIF ให้แล้วเท่านั้น)
          ลองลดค่าความกว้าง/สูง ติ๊ก &quot;ขยายภาพได้&quot; หรือใช้โหมดตามเปอร์เซ็นต์
        </ToolNotice>
      )}

      {!isCrafting && lootItems.length > 0 && gpsCleaned > 0 && (
        <ToolNotice tone="info">
          พบพิกัด GPS ในรูป {gpsCleaned} ไฟล์ และถูกลบออกจากไฟล์ใหม่เรียบร้อยแล้ว
        </ToolNotice>
      )}

      {!isCrafting && (
        <ForgeResults items={lootItems} zipName="pixelforgeth_resized_images.zip" />
      )}
    </div>
  );
}
