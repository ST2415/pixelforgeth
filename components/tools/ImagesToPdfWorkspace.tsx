'use client';

import React, { useRef, useState } from 'react';
import { PixelDropzone } from '@/components/ui/PixelDropzone';
import { PixelProgressBar } from '@/components/ui/PixelProgressBar';
import { ForgedLootItem } from '@/components/ui/LootCard';
import { ForgeResults } from '@/components/ui/ForgeResults';
import { ToolHeader } from '@/components/ui/ToolHeader';
import { ToolNotice } from '@/components/ui/ToolNotice';
import { useSound } from '@/components/context/SoundContext';
import { forgeImage, isImageFile, sameFormatMime, type OutputMime } from '@/lib/imageForge';
import { MAX_CANVAS_PIXELS_LABEL, MAX_IMAGE_LABEL, partitionByInputLimit } from '@/lib/inputLimits';
import { maxBatchFilesLabel, partitionByBatchLimit } from '@/lib/limits';
import { PDF_MAX_PAGE_SIDE, fitImagePageSize } from '@/lib/pdfPageSize';
import { loadPdfLib } from '@/lib/pdfLib';
import { useUnmountRef } from '@/components/tools/useUnmountRef';

export function ImagesToPdfWorkspace() {
  const [files, setFiles] = useState<File[]>([]);
  const [outputName, setOutputName] = useState<string>('images_forged.pdf');
  const [isCrafting, setIsCrafting] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [lootItem, setLootItem] = useState<ForgedLootItem | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [inputErrors, setInputErrors] = useState<string[]>([]);

  const { playHammer, playLevelUp } = useSound();
  const unmountedRef = useUnmountRef();
  const cancelledRef = useRef(false);

  const handleFilesSelected = (incoming: File[]) => {
    const images = incoming.filter(isImageFile);
    const skipped = incoming.length - images.length;
    const { accepted, messages } = partitionByInputLimit(images, 'image');
    const limited = partitionByBatchLimit(accepted, files.length, 'image');
    setErrorMsg(null);
    setLootItem(null);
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
    cancelledRef.current = false;

    const stopIfCancelled = () => {
      if (unmountedRef.current) return true;
      if (!cancelledRef.current) return false;
      setErrorMsg('ยกเลิกงานแล้ว');
      setIsCrafting(false);
      return true;
    };

    try {
      const { PDFDocument, sanitizePdfMetadata } = await loadPdfLib();
      if (stopIfCancelled()) return;
      const pdfDoc = await PDFDocument.create();
      let totalInputBytes = 0;
      let scaledPages = 0;
      const failed: string[] = [];

      for (let i = 0; i < files.length; i++) {
        if (stopIfCancelled()) return;
        const file = files[i];
        try {
          // PDF embeds JPEG/PNG only: keep PNG for transparency, and re-encode WebP as JPEG.
          const sourceMime = sameFormatMime(file);
          const mime: OutputMime = sourceMime === 'image/webp' ? 'image/jpeg' : sourceMime;
          // Drawing on a fresh canvas strips EXIF/GPS and all other metadata before embedding.
          const forged = await forgeImage(file, { mime, quality: 0.92 });
          if (stopIfCancelled()) return;
          const bytes = new Uint8Array(await forged.blob.arrayBuffer());
          if (stopIfCancelled()) return;
          // Use the actual produced type (and dimensions) instead of trusting the input name/type.
          const embedded =
            forged.blob.type === 'image/png'
              ? await pdfDoc.embedPng(bytes)
              : await pdfDoc.embedJpg(bytes);
          if (stopIfCancelled()) return;

          const pageSize = fitImagePageSize(embedded.width, embedded.height);
          if (pageSize.scaled) scaledPages += 1;
          const page = pdfDoc.addPage([pageSize.width, pageSize.height]);
          page.drawImage(embedded, {
            x: 0,
            y: 0,
            width: pageSize.width,
            height: pageSize.height,
          });

          totalInputBytes += file.size;
          playHammer();
        } catch (err) {
          if (stopIfCancelled()) return;
          console.error(err);
          failed.push(`${file.name}: ${err instanceof Error ? err.message : 'อ่านรูปภาพไม่ได้'}`);
        }
        setProgress(Math.round(((i + 1) / files.length) * 90));
      }

      if (stopIfCancelled()) return;

      if (pdfDoc.getPageCount() === 0) {
        setErrorMsg(
          failed.length > 0
            ? `ไม่สามารถสร้าง PDF ได้:\n${failed.join('\n')}`
            : 'ไม่สามารถสร้าง PDF ได้'
        );
        setIsCrafting(false);
        return;
      }

      sanitizePdfMetadata(pdfDoc);
      const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
      if (stopIfCancelled()) return;
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
      const cleanName = (outputName.trim() || 'images_forged').replace(/\.pdf$/i, '') + '.pdf';

      setProgress(100);
      setLootItem({
        id: `img2pdf-${Date.now()}`,
        originalName: `${files.length - failed.length} images`,
        outputName: cleanName,
        originalSize: totalInputBytes,
        outputSize: blob.size,
        blob,
        note:
          scaledPages > 0
            ? `ภาพขนาดใหญ่ ${scaledPages} ใบถูกย่อหน้ากระดาษให้ไม่เกิน ${PDF_MAX_PAGE_SIDE.toLocaleString('en-US')} pt`
            : undefined,
      });
      if (failed.length > 0) {
        setErrorMsg(`ข้ามรูปภาพที่ไม่สำเร็จ ${failed.length} ไฟล์:\n${failed.join('\n')}`);
      }
      setIsCrafting(false);
      playLevelUp();
    } catch (err) {
      if (stopIfCancelled()) return;
      console.error(err);
      setErrorMsg('สร้างไฟล์ PDF ไม่สำเร็จ กรุณารีเฟรชหน้าแล้วลองใหม่อีกครั้ง');
      setIsCrafting(false);
    }
  };

  const handleCancel = () => {
    cancelledRef.current = true;
  };

  return (
    <div className="space-y-6">
      <ToolHeader toolId="pdf-img-to-pdf" />

      <ToolNotice tone="info">
        อัปโหลดได้สูงสุด {maxBatchFilesLabel('image')} และไม่เกิน {MAX_IMAGE_LABEL}/ไฟล์
        ภาพทุกใบจะถูกวาดลง Canvas ใหม่ (จำกัดไม่เกิน {MAX_CANVAS_PIXELS_LABEL}) เพื่อล้าง EXIF/GPS/Metadata
        ก่อนฝังลง PDF — PNG คงความโปร่งใส ส่วน WebP จะถูกแปลงเป็น JPEG
      </ToolNotice>

      <PixelDropzone
        accept="image/*,.jpg,.jpeg,.png,.webp"
        acceptLabel={`JPG, PNG, WebP (สูงสุด ${MAX_IMAGE_LABEL}/ไฟล์ • ${maxBatchFilesLabel('image')})`}
        files={files}
        disabled={isCrafting}
        onFilesSelected={handleFilesSelected}
        onRemoveFile={(idx) => {
          setFiles((prev) => prev.filter((_, i) => i !== idx));
          setLootItem(null);
          setErrorMsg(null);
          setInputErrors([]);
        }}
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

      {errorMsg && (
        <ToolNotice>
          <span className="whitespace-pre-line">{errorMsg}</span>
        </ToolNotice>
      )}

      <div className="rpg-window p-5 sm:p-6 space-y-4">
        <div className="bg-[#1d1f29] p-4 border-2 border-[#36384a]">
          <label htmlFor="img2pdf-name" className="block text-xs sm:text-sm font-bold text-white mb-2">
            ชื่อไฟล์ PDF ผลลัพธ์
          </label>
          <input
            id="img2pdf-name"
            type="text"
            value={outputName}
            disabled={isCrafting}
            onChange={(e) => setOutputName(e.target.value)}
            placeholder="images_forged.pdf"
            className="w-full bg-[#272937] text-white text-sm px-3 py-2.5 border-2 border-[#36384a] focus:border-[#ffd780] focus:outline-hidden"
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

      {isCrafting && <PixelProgressBar progress={progress} onCancel={handleCancel} />}

      {lootItem && !isCrafting && <ForgeResults items={[lootItem]} />}
    </div>
  );
}
