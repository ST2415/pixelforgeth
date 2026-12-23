'use client';

import React, { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { PixelDropzone } from '@/components/ui/PixelDropzone';
import { PixelProgressBar } from '@/components/ui/PixelProgressBar';
import { ForgedLootItem } from '@/components/ui/LootCard';
import { ForgeResults } from '@/components/ui/ForgeResults';
import { ToolNotice } from '@/components/ui/ToolNotice';
import { useSound } from '@/components/context/SoundContext';
import { MAX_PDF_LABEL, partitionByInputLimit } from '@/lib/inputLimits';
import { maxBatchFilesLabel, partitionByBatchLimit } from '@/lib/limits';
import { ENCRYPTED_PDF_MESSAGE, isEncryptedPdfError } from '@/lib/pdfErrors';

export default function MergePdfPage() {
  const [files, setFiles] = useState<File[]>([]);
  const [outputName, setOutputName] = useState<string>('merged_forged.pdf');
  const [isCrafting, setIsCrafting] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [lootItem, setLootItem] = useState<ForgedLootItem | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { playHammer, playLevelUp } = useSound();

  const handleFilesSelected = (incoming: File[]) => {
    const pdfs = incoming.filter(
      (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
    );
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
  };

  const handleMergePdf = async () => {
    if (files.length < 2 || isCrafting) return;

    setErrorMsg(null);
    playHammer();
    setIsCrafting(true);
    setProgress(5);
    setLootItem(null);

    try {
      const mergedPdf = await PDFDocument.create();
      let totalInputBytes = 0;

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        totalInputBytes += file.size;

        const arrayBuffer = await file.arrayBuffer();
        const srcPdf = await PDFDocument.load(arrayBuffer);
        const copiedPages = await mergedPdf.copyPages(srcPdf, srcPdf.getPageIndices());
        copiedPages.forEach((page) => mergedPdf.addPage(page));

        playHammer();
        setProgress(Math.round(((i + 1) / files.length) * 85));
      }

      const bytes = await mergedPdf.save({ useObjectStreams: true });
      const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
      const cleanName = (outputName.trim() || 'merged_forged').replace(/\.pdf$/i, '') + '.pdf';

      setProgress(100);
      setLootItem({
        id: `merge-${Date.now()}`,
        originalName: `${files.length} PDF files`,
        outputName: cleanName,
        originalSize: totalInputBytes,
        outputSize: blob.size,
        blob,
      });
      setIsCrafting(false);
      playLevelUp();
    } catch (err) {
      console.error(err);
      setErrorMsg(
        isEncryptedPdfError(err)
          ? ENCRYPTED_PDF_MESSAGE
          : 'รวมไฟล์ PDF ไม่สำเร็จ ไฟล์อาจเสียหายหรือมีโครงสร้างที่ไม่รองรับ'
      );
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
          📜 รวมไฟล์ PDF (Merge PDF)
        </h1>
        <p className="text-sm text-[#a7b1c1] mt-1">
          ผสานไฟล์ PDF ตั้งแต่ 2 ไฟล์ขึ้นไปตามลำดับที่เลือกให้เป็นเล่มเดียวในเบราว์เซอร์
        </p>
      </div>

      <PixelDropzone
        accept="application/pdf,.pdf"
        acceptLabel={`PDF (สูงสุด ${MAX_PDF_LABEL}/ไฟล์ • ${maxBatchFilesLabel('pdf')}, เลือกอย่างน้อย 2 ไฟล์)`}
        files={files}
        onFilesSelected={handleFilesSelected}
        onRemoveFile={(idx) => setFiles((prev) => prev.filter((_, i) => i !== idx))}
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
            onChange={(e) => setOutputName(e.target.value)}
            placeholder="merged_forged.pdf"
            className="w-full bg-[#272937] text-white text-sm px-3 py-2.5 border-2 border-[#36384a] focus:border-[#ffd780] focus:outline-none"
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

      {isCrafting && <PixelProgressBar progress={progress} />}

      {lootItem && !isCrafting && <ForgeResults items={[lootItem]} neutral unitLabel="ไฟล์" />}
    </div>
  );
}