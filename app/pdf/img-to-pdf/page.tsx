'use client';

import React, { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { PixelDropzone } from '@/components/ui/PixelDropzone';
import { PixelProgressBar } from '@/components/ui/PixelProgressBar';
import { ForgedLootItem } from '@/components/ui/LootCard';
import { ForgeResults } from '@/components/ui/ForgeResults';
import { ToolNotice } from '@/components/ui/ToolNotice';
import { useSound } from '@/components/context/SoundContext';
import { forgeImage, sameFormatMime, type OutputMime } from '@/lib/imageForge';
import { MAX_CANVAS_PIXELS_LABEL, MAX_IMAGE_LABEL, partitionByInputLimit } from '@/lib/inputLimits';
import { maxBatchFilesLabel, partitionByBatchLimit } from '@/lib/limits';

export default function ImagesToPdfPage() {
  const [files, setFiles] = useState<File[]>([]);
  const [outputName, setOutputName] = useState<string>('images_forged.pdf');
  const [isCrafting, setIsCrafting] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [lootItem, setLootItem] = useState<ForgedLootItem | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [inputErrors, setInputErrors] = useState<string[]>([]);

  const { playHammer, playLevelUp } = useSound();

  const handleFilesSelected = (incoming: File[]) => {
    const images = incoming.filter((f) => f.type.startsWith('image/'));
    const skipped = incoming.length - images.length;
    const { accepted, messages } = partitionByInputLimit(images, 'image');
    const limited = partitionByBatchLimit(accepted, files.length, 'image');
    setErrorMsg(null);
    setInputErrors([
      ...(skipped > 0 ? [`ข้าม ${skipped} ไฟล์ที่ไม่ใช่รูปภาพ`] : []),
      ...messages,
      ...(limited.message ? [limited.message] : []),
    ]);
    setFiles((prev) => [...prev, ...limited.accepted]);
  };

  const handleConvertToPdf = async () => {
    if (files.length === 0 || isCrafting) return;

    setErrorMsg(null);
    playHammer();
    setIsCrafting(true);
    setProgress(5);
    setLootItem(null);
    setInputErrors([]);

    try {
      const pdfDoc = await PDFDocument.create();
      let totalInputBytes = 0;

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        totalInputBytes += file.size;

        // PDF embeds JPEG/PNG only: keep PNG for transparency, and re-encode WebP as JPEG.
        const sourceMime = sameFormatMime(file);
        const mime: OutputMime = sourceMime === 'image/webp' ? 'image/jpeg' : sourceMime;
        // Drawing on a fresh canvas strips EXIF/GPS and all other metadata before embedding.
        const forged = await forgeImage(file, { mime, quality: 0.92 });
        const bytes = new Uint8Array(await forged.blob.arrayBuffer());
        // Use the actual produced type (and dimensions) instead of trusting the input name/type.
        const embedded =
          forged.blob.type === 'image/png'
            ? await pdfDoc.embedPng(bytes)
            : await pdfDoc.embedJpg(bytes);

        const page = pdfDoc.addPage([embedded.width, embedded.height]);
        page.drawImage(embedded, {
          x: 0,
          y: 0,
          width: embedded.width,
          height: embedded.height,
        });

        playHammer();
        setProgress(Math.round(((i + 1) / files.length) * 90));
      }

      const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
      const cleanName = (outputName.trim() || 'images_forged').replace(/\.pdf$/i, '') + '.pdf';

      setProgress(100);
      setLootItem({
        id: `img2pdf-${Date.now()}`,
        originalName: `${files.length} images`,
        outputName: cleanName,
        originalSize: totalInputBytes,
        outputSize: blob.size,
        blob,
      });
      setIsCrafting(false);
      playLevelUp();
    } catch (err) {
      console.error(err);
      setErrorMsg(err instanceof Error ? err.message : 'สร้างไฟล์ PDF ไม่สำเร็จ');
      setIsCrafting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rpg-panel p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="font-pixel text-[10px] px-2.5 py-1 bg-[#7ee4e3] text-[#1d1f29]">
            PDF TOME
          </span>
          <span className="font-pixel text-[10px] px-2.5 py-1 bg-[#99ff88] text-[#1d1f29]">
            100% CLIENT-SIDE
          </span>
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-white mt-2">
          📜 แปลงรูปภาพเป็น PDF (Images to PDF)
        </h1>
        <p className="text-sm text-[#a7b1c1] mt-1">
          รวมรูปภาพ JPG, PNG, WebP หลายรูปให้กลายเป็นไฟล์ PDF เล่มเดียวในเบราว์เซอร์
          โดยวาดภาพใหม่ทุกใบเพื่อล้างข้อมูล EXIF, พิกัด GPS และ Metadata ก่อนฝังลง PDF
        </p>
      </div>

      <ToolNotice tone="info">
        อัปโหลดได้สูงสุด {maxBatchFilesLabel('image')} และไม่เกิน {MAX_IMAGE_LABEL}/ไฟล์
        ภาพทุกใบจะถูกวาดลง Canvas ใหม่ (จำกัดไม่เกิน {MAX_CANVAS_PIXELS_LABEL}) เพื่อล้าง EXIF/GPS/Metadata
        ก่อนฝังลง PDF — PNG คงความโปร่งใส ส่วน WebP จะถูกแปลงเป็น JPEG
      </ToolNotice>

      <PixelDropzone
        accept="image/jpeg,image/png,image/webp"
        acceptLabel={`JPG, PNG, WebP (สูงสุด ${MAX_IMAGE_LABEL}/ไฟล์ • ${maxBatchFilesLabel('image')})`}
        files={files}
        onFilesSelected={handleFilesSelected}
        onRemoveFile={(idx) => setFiles((prev) => prev.filter((_, i) => i !== idx))}
        onClearAll={() => {
          setFiles([]);
          setLootItem(null);
          setErrorMsg(null);
          setInputErrors([]);
        }}
        accentColor="#7ee4e3"
      />

      {inputErrors.map((msg, i) => (
        <ToolNotice key={i}>{msg}</ToolNotice>
      ))}

      {errorMsg && <ToolNotice>{errorMsg}</ToolNotice>}

      <div className="rpg-window p-5 sm:p-6 space-y-4">
        <div className="bg-[#1d1f29] p-4 border-2 border-[#36384a]">
          <label htmlFor="img2pdf-name" className="block text-xs sm:text-sm font-bold text-white mb-2">
            ชื่อไฟล์ PDF ผลลัพธ์
          </label>
          <input
            id="img2pdf-name"
            type="text"
            value={outputName}
            onChange={(e) => setOutputName(e.target.value)}
            placeholder="images_forged.pdf"
            className="w-full bg-[#272937] text-white text-sm px-3 py-2.5 border-2 border-[#36384a] focus:border-[#ffd780] focus:outline-none"
          />
        </div>

        <button
          type="button"
          disabled={files.length === 0 || isCrafting}
          onClick={handleConvertToPdf}
          className="pixel-btn-gold w-full py-4 px-6 text-sm sm:text-base font-bold flex items-center justify-center gap-3"
        >
          <span>🔥 หลอมรูปภาพเป็น PDF</span>
          <span className="font-pixel text-xs">(IMAGES TO PDF)</span>
        </button>
      </div>

      {isCrafting && <PixelProgressBar progress={progress} />}

      {lootItem && !isCrafting && <ForgeResults items={[lootItem]} />}
    </div>
  );
}