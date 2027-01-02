'use client';

import React, { useRef, useState } from 'react';
import { PixelDropzone } from '@/components/ui/PixelDropzone';
import { PixelProgressBar } from '@/components/ui/PixelProgressBar';
import { ForgedLootItem } from '@/components/ui/LootCard';
import { ForgeResults } from '@/components/ui/ForgeResults';
import { ToolHeader } from '@/components/ui/ToolHeader';
import { ToolNotice } from '@/components/ui/ToolNotice';
import { useSound } from '@/components/context/SoundContext';
import { MAX_PDF_LABEL, partitionByInputLimit } from '@/lib/inputLimits';
import { maxBatchFilesLabel, partitionByBatchLimit } from '@/lib/limits';
import { ENCRYPTED_PDF_MESSAGE, isEncryptedPdfError } from '@/lib/pdfErrors';
import { loadPdfLib } from '@/lib/pdfLib';
import { PDF_ACCEPT, isPdfFile } from '@/lib/fileTypes';
import { useUnmountRef } from '@/components/tools/useUnmountRef';

export function MergePdfWorkspace() {
  const [files, setFiles] = useState<File[]>([]);
  const [outputName, setOutputName] = useState<string>('merged_forged.pdf');
  const [isCrafting, setIsCrafting] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [lootItem, setLootItem] = useState<ForgedLootItem | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { playHammer, playLevelUp } = useSound();
  const unmountedRef = useUnmountRef();
  const cancelledRef = useRef(false);

  const handleFilesSelected = (incoming: File[]) => {
    const pdfs = incoming.filter(isPdfFile);
    const skipped = incoming.length - pdfs.length;
    const { accepted, messages } = partitionByInputLimit(pdfs, 'pdf');
    const limited = partitionByBatchLimit(accepted, files.length, 'pdf');
    const notices = [
      ...(skipped > 0 ? [`ข้าม ${skipped} ไฟล์ที่ไม่ใช่ PDF`] : []),
      ...messages,
      ...(limited.message ? [limited.message] : []),
    ];
    setErrorMsg(notices.length > 0 ? notices.join(' ') : null);
    setFiles((prev) => [...prev, ...limited.accepted]);
    setLootItem(null);
  };

  const handleMergePdf = async () => {
    if (files.length < 2 || isCrafting) return;

    setErrorMsg(null);
    playHammer();
    setIsCrafting(true);
    setProgress(5);
    setLootItem(null);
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
      const mergedPdf = await PDFDocument.create();
      let totalInputBytes = 0;
      let mergedFiles = 0;
      const skipped: string[] = [];

      for (let i = 0; i < files.length; i++) {
        if (stopIfCancelled()) return;
        const file = files[i];
        try {
          const arrayBuffer = await file.arrayBuffer();
          if (stopIfCancelled()) return;
          const srcPdf = await PDFDocument.load(arrayBuffer);
          if (stopIfCancelled()) return;
          const copiedPages = await mergedPdf.copyPages(srcPdf, srcPdf.getPageIndices());
          if (stopIfCancelled()) return;
          copiedPages.forEach((page) => mergedPdf.addPage(page));
          totalInputBytes += file.size;
          mergedFiles += 1;
          playHammer();
        } catch (err) {
          if (stopIfCancelled()) return;
          // Keep going with the remaining files so one bad PDF does not sink the batch.
          skipped.push(
            `${file.name}: ${
              isEncryptedPdfError(err)
                ? ENCRYPTED_PDF_MESSAGE
                : 'อ่านไฟล์ไม่ได้ ไฟล์อาจเสียหายหรือมีโครงสร้างที่ไม่รองรับ'
            }`
          );
        }
        setProgress(Math.round(((i + 1) / files.length) * 85));
      }

      if (stopIfCancelled()) return;
      if (mergedFiles === 0) {
        setErrorMsg(`รวมไฟล์ PDF ไม่สำเร็จ:\n${skipped.join('\n')}`);
        setIsCrafting(false);
        return;
      }

      sanitizePdfMetadata(mergedPdf);
      const bytes = await mergedPdf.save({ useObjectStreams: true });
      if (stopIfCancelled()) return;
      const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
      const cleanName = (outputName.trim() || 'merged_forged').replace(/\.pdf$/i, '') + '.pdf';

      setProgress(100);
      setLootItem({
        id: `merge-${Date.now()}`,
        originalName: `${mergedFiles} PDF files`,
        outputName: cleanName,
        originalSize: totalInputBytes,
        outputSize: blob.size,
        blob,
        note: skipped.length > 0 ? `ข้าม ${skipped.length} ไฟล์ที่ไม่สามารถอ่านได้` : undefined,
      });
      if (skipped.length > 0) {
        setErrorMsg(`ข้ามไฟล์ PDF เหล่านี้:\n${skipped.join('\n')}`);
      }
      setIsCrafting(false);
      playLevelUp();
    } catch (err) {
      if (stopIfCancelled()) return;
      console.error(err);
      setErrorMsg(
        isEncryptedPdfError(err)
          ? ENCRYPTED_PDF_MESSAGE
          : 'รวมไฟล์ PDF ไม่สำเร็จ ไฟล์อาจเสียหายหรือมีโครงสร้างที่ไม่รองรับ'
      );
      setIsCrafting(false);
    }
  };

  const handleCancel = () => {
    cancelledRef.current = true;
  };

  return (
    <div className="space-y-6">
      <ToolHeader toolId="pdf-merge" />

      <PixelDropzone
        accept={PDF_ACCEPT}
        acceptLabel={`PDF (สูงสุด ${MAX_PDF_LABEL}/ไฟล์ • ${maxBatchFilesLabel('pdf')}, เลือกอย่างน้อย 2 ไฟล์)`}
        files={files}
        disabled={isCrafting}
        onFilesSelected={handleFilesSelected}
        onRemoveFile={(idx) => {
          setFiles((prev) => prev.filter((_, i) => i !== idx));
          setLootItem(null);
          setErrorMsg(null);
        }}
        onClearAll={() => {
          setFiles([]);
          setLootItem(null);
          setErrorMsg(null);
        }}
        accentColor="#7ee4e3"
      />

      <ToolNotice tone="info">
        อัปโหลดได้สูงสุด {maxBatchFilesLabel('pdf')} และไม่เกิน {MAX_PDF_LABEL}/ไฟล์
        • ต้องเลือกอย่างน้อย 2 ไฟล์ • ไฟล์ถูกโหลดเข้า memory ทั้งไฟล์
      </ToolNotice>

      {errorMsg && <ToolNotice>{errorMsg}</ToolNotice>}

      <div className="rpg-window p-5 sm:p-6 space-y-4">
        <div className="bg-[#1d1f29] p-4 border-2 border-[#36384a]">
          <label htmlFor="merged-name" className="block text-xs sm:text-sm font-bold text-white mb-2">
            ชื่อไฟล์ผลลัพธ์
          </label>
          <input
            id="merged-name"
            type="text"
            value={outputName}
            disabled={isCrafting}
            onChange={(e) => setOutputName(e.target.value)}
            placeholder="merged_forged.pdf"
            className="w-full bg-[#272937] text-white text-sm px-3 py-2.5 border-2 border-[#36384a] focus:border-[#ffd780] focus:outline-hidden"
          />
        </div>

        <button
          type="button"
          disabled={files.length < 2 || isCrafting}
          onClick={handleMergePdf}
          className="pixel-btn-gold w-full py-4 px-6 text-sm sm:text-base font-bold flex items-center justify-center gap-3"
        >
          <span>🔥 ผสานคัมภีร์ PDF</span>
          <span className="font-pixel text-xs">
            ({files.length < 2 ? 'NEED 2+ FILES' : 'MERGE PDF'})
          </span>
        </button>
      </div>

      {isCrafting && <PixelProgressBar progress={progress} onCancel={handleCancel} />}

      {lootItem && !isCrafting && <ForgeResults items={[lootItem]} neutral unitLabel="ไฟล์" />}
    </div>
  );
}
