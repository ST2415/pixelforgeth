'use client';

import React, { useEffect, useRef, useState } from 'react';
import { PixelDropzone } from '@/components/ui/PixelDropzone';
import { PixelProgressBar } from '@/components/ui/PixelProgressBar';
import { ForgedLootItem } from '@/components/ui/LootCard';
import { ForgeResults } from '@/components/ui/ForgeResults';
import { ToolHeader } from '@/components/ui/ToolHeader';
import { ToolNotice } from '@/components/ui/ToolNotice';
import { useSound } from '@/components/context/SoundContext';
import { parsePageRanges, rangeLabel } from '@/lib/pdfRanges';
import { ENCRYPTED_PDF_MESSAGE, isEncryptedPdfError } from '@/lib/pdfErrors';
import { loadPdfLib } from '@/lib/pdfLib';
import { PDF_ACCEPT, isPdfFile } from '@/lib/fileTypes';
import {
  MAX_PDF_LABEL,
  exceedsInputLimit,
  inputTooLargeMessage,
} from '@/lib/inputLimits';
import { MAX_PDF_SPLIT_OUTPUT_FILES, singleFileNotice } from '@/lib/limits';
import { useUnmountRef } from '@/components/tools/useUnmountRef';

type SplitMode = 'each' | 'range' | 'chunk';

function tooManyOutputFiles(count: number): { error: string } {
  return {
    error: `แยกได้สูงสุด ${MAX_PDF_SPLIT_OUTPUT_FILES} ไฟล์ต่อครั้ง (การตั้งค่านี้จะได้ ${count} ไฟล์) ลองใช้โหมด "แบ่งทุก N หน้า" หรือระบุช่วงหน้าให้น้อยลง`,
  };
}

const MODES: { key: SplitMode; label: string; hint: string }[] = [
  { key: 'each', label: 'แยกทุกหน้า', hint: 'หนึ่งหน้าเป็นหนึ่งไฟล์ PDF' },
  { key: 'range', label: 'ดึงเฉพาะหน้า', hint: 'ระบุหน้าที่ต้องการ เช่น 1-3, 5, 8-10' },
  { key: 'chunk', label: 'แบ่งทุก N หน้า', hint: 'แบ่งเอกสารเป็นส่วนละเท่า ๆ กัน' },
];

export function PdfSplitWorkspace() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [mode, setMode] = useState<SplitMode>('each');
  const [rangeText, setRangeText] = useState<string>('1-3');
  const [separateRanges, setSeparateRanges] = useState<boolean>(false);
  const [chunkSize, setChunkSize] = useState<number>(5);
  const [isCrafting, setIsCrafting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lootItems, setLootItems] = useState<ForgedLootItem[]>([]);
  const readIdRef = useRef(0);
  const cancelledRef = useRef(false);
  const unmountedRef = useUnmountRef();

  const { playClick, playHammer, playLevelUp } = useSound();

  useEffect(() => {
    return () => {
      readIdRef.current += 1;
    };
  }, []);

  const handleFilesSelected = async (incoming: File[]) => {
    const readId = ++readIdRef.current;
    setErrorMsg(null);
    setLootItems([]);
    setPageCount(0);

    const pdfs = incoming.filter(isPdfFile);
    const skipped = incoming.length - pdfs.length;
    const notices = [
      ...(skipped > 0 ? [`ข้าม ${skipped} ไฟล์ที่ไม่ใช่ PDF`] : []),
      ...(pdfs.length > 1 ? [singleFileNotice()] : []),
    ];
    const pdf = pdfs[0];
    if (!pdf) {
      setFile(null);
      setErrorMsg('กรุณาเลือกไฟล์ PDF');
      return;
    }
    if (exceedsInputLimit(pdf, 'pdf')) {
      setFile(null);
      setErrorMsg([...notices, inputTooLargeMessage(pdf, 'pdf')].join(' '));
      return;
    }
    setFile(pdf);
    setErrorMsg(notices.length > 0 ? notices.join(' ') : null);

    const pdfLib = await loadPdfLib().catch(() => null);
    if (readId !== readIdRef.current) return;
    if (!pdfLib) {
      setFile(null);
      setErrorMsg('โหลดตัวประมวลผล PDF ไม่สำเร็จ กรุณารีเฟรชหน้าแล้วลองใหม่อีกครั้ง');
      return;
    }
    try {
      const doc = await pdfLib.PDFDocument.load(await pdf.arrayBuffer());
      if (readId !== readIdRef.current) return;
      setPageCount(doc.getPageCount());
    } catch (err) {
      if (readId !== readIdRef.current) return;
      setFile(null);
      setErrorMsg(
        isEncryptedPdfError(err) ? ENCRYPTED_PDF_MESSAGE : 'อ่านไฟล์ PDF นี้ไม่ได้ ไฟล์อาจเสียหาย'
      );
    }
  };

  const buildPlan = (): { groups: number[][]; names: string[] } | { error: string } => {
    const base = (file?.name ?? 'document').replace(/\.pdf$/i, '');

    if (mode === 'each') {
      if (pageCount > MAX_PDF_SPLIT_OUTPUT_FILES) return tooManyOutputFiles(pageCount);
      const groups = Array.from({ length: pageCount }, (_, i) => [i + 1]);
      return { groups, names: groups.map((g) => `${base}_p${g[0]}.pdf`) };
    }

    if (mode === 'chunk') {
      if (!Number.isInteger(chunkSize) || chunkSize < 1) {
        return { error: 'จำนวนหน้าต่อไฟล์ต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป' };
      }
      const groupCount = Math.ceil(pageCount / chunkSize);
      if (groupCount > MAX_PDF_SPLIT_OUTPUT_FILES) return tooManyOutputFiles(groupCount);
      const groups: number[][] = [];
      for (let start = 1; start <= pageCount; start += chunkSize) {
        const end = Math.min(pageCount, start + chunkSize - 1);
        groups.push(Array.from({ length: end - start + 1 }, (_, i) => start + i));
      }
      return {
        groups,
        names: groups.map((g, i) => `${base}_part${i + 1}_p${rangeLabel(g)}.pdf`),
      };
    }

    const parsed = parsePageRanges(rangeText, pageCount);
    if (parsed.error) return { error: parsed.error };

    if (separateRanges) {
      if (parsed.ranges.length > MAX_PDF_SPLIT_OUTPUT_FILES) {
        return tooManyOutputFiles(parsed.ranges.length);
      }
      return {
        groups: parsed.ranges,
        names: parsed.ranges.map((g) => `${base}_p${rangeLabel(g)}.pdf`),
      };
    }
    const merged = parsed.ranges.flat();
    return { groups: [merged], names: [`${base}_selected_pages.pdf`] };
  };

  const handleStart = async () => {
    if (!file || pageCount === 0 || isCrafting) return;

    const plan = buildPlan();
    if ('error' in plan) {
      setErrorMsg(plan.error);
      return;
    }

    setErrorMsg(null);
    playHammer();
    setIsCrafting(true);
    setProgress(5);
    setLootItems([]);
    cancelledRef.current = false;

    try {
      const { PDFDocument, sanitizePdfMetadata } = await loadPdfLib();
      const source = await PDFDocument.load(await file.arrayBuffer());
      if (unmountedRef.current) return;
      if (cancelledRef.current) {
        setErrorMsg('ยกเลิกงานแล้ว');
        return;
      }
      const results: ForgedLootItem[] = [];

      for (let i = 0; i < plan.groups.length; i++) {
        if (unmountedRef.current) return;
        if (cancelledRef.current) {
          setErrorMsg('ยกเลิกงานแล้ว');
          return;
        }
        const pages = plan.groups[i];
        const out = await PDFDocument.create();
        const copied = await out.copyPages(
          source,
          pages.map((p) => p - 1)
        );
        copied.forEach((page) => out.addPage(page));
        sanitizePdfMetadata(out);

        const bytes = await out.save({ useObjectStreams: true });
        if (unmountedRef.current) return;
        if (cancelledRef.current) {
          setErrorMsg('ยกเลิกงานแล้ว');
          return;
        }
        const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });

        results.push({
          id: `split-${Date.now()}-${i}`,
          originalName: file.name,
          outputName: plan.names[i],
          originalSize: 0, // a part has no "original size" of its own
          outputSize: blob.size,
          blob,
          note: `หน้า ${pages.length > 8 ? rangeLabel(pages) : pages.join(', ')} (${pages.length} หน้า)`,
        });

        if (i % 5 === 0) playHammer();
        setProgress(Math.round(((i + 1) / plan.groups.length) * 100));
        // let the browser repaint between big files
        await new Promise((r) => setTimeout(r, 0));
      }

      if (unmountedRef.current) return;
      if (cancelledRef.current) {
        setErrorMsg('ยกเลิกงานแล้ว');
        return;
      }
      setLootItems(results);
      playLevelUp();
    } catch (err) {
      if (unmountedRef.current) return;
      if (cancelledRef.current) {
        setErrorMsg('ยกเลิกงานแล้ว');
        return;
      }
      console.error(err);
      setErrorMsg(
        isEncryptedPdfError(err)
          ? ENCRYPTED_PDF_MESSAGE
          : 'แยกหน้า PDF ไม่สำเร็จ ไฟล์อาจเสียหายหรือมีโครงสร้างที่ไม่รองรับ'
      );
    } finally {
      if (!unmountedRef.current) setIsCrafting(false);
    }
  };

  const handleCancel = () => {
    cancelledRef.current = true;
  };

  const numberInput =
    'w-full bg-[#272937] text-white text-sm px-3 py-2.5 border-2 border-[#36384a] focus:border-[#ffd780] focus:outline-hidden';

  return (
    <div className="space-y-6">
      <ToolHeader toolId="pdf-split" />

      <PixelDropzone
        accept={PDF_ACCEPT}
        acceptLabel={`PDF (สูงสุด ${MAX_PDF_LABEL}, ทีละ 1 ไฟล์)`}
        multiple={false}
        files={file ? [file] : []}
        disabled={isCrafting}
        onFilesSelected={handleFilesSelected}
        onRemoveFile={() => {
          readIdRef.current += 1;
          setFile(null);
          setPageCount(0);
          setLootItems([]);
        }}
        onClearAll={() => {
          readIdRef.current += 1;
          setFile(null);
          setPageCount(0);
          setLootItems([]);
          setErrorMsg(null);
        }}
        accentColor="#7ee4e3"
      />

      {errorMsg && <ToolNotice>{errorMsg}</ToolNotice>}

      {file && pageCount > 0 && (
        <ToolNotice tone="info">
          เอกสารนี้มี <strong>{pageCount}</strong> หน้า
        </ToolNotice>
      )}

      <div className="rpg-window p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between border-b-2 border-[#36384a] pb-3">
          <h2 className="font-pixel text-xs text-[#ffd780]">⚒️ FORGE PARAMETERS</h2>
          <span className="text-xs text-[#a7b1c1]">เลือกวิธีแยกหน้า</span>
        </div>

        <div className="bg-[#1d1f29] p-4 border-2 border-[#36384a] space-y-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="วิธีแยกหน้า">
            {MODES.map((m) => (
              <button
                key={m.key}
                type="button"
                disabled={isCrafting}
                aria-pressed={mode === m.key}
                onClick={() => {
                  playClick();
                  setMode(m.key);
                  setErrorMsg(null);
                }}
                className={`${mode === m.key ? 'pixel-btn-gold' : 'pixel-btn-secondary'} px-3 py-2 text-xs sm:text-sm font-bold`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-[#a7b1c1]">{MODES.find((m) => m.key === mode)?.hint}</p>

          {mode === 'range' && (
            <div className="space-y-3">
              <div>
                <label htmlFor="page-range" className="block text-xs font-bold text-white mb-2">
                  หน้าที่ต้องการ
                </label>
                <input
                  id="page-range"
                  type="text"
                  value={rangeText}
                  disabled={isCrafting}
                  onChange={(e) => setRangeText(e.target.value)}
                  placeholder="1-3, 5, 8-10"
                  className={numberInput}
                />
              </div>
              <label className="flex items-center gap-2 text-xs sm:text-sm text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={separateRanges}
                  disabled={isCrafting}
                  onChange={(e) => setSeparateRanges(e.target.checked)}
                  className="w-4 h-4 accent-[#ffd780]"
                />
                แยกแต่ละช่วงเป็นคนละไฟล์
              </label>
            </div>
          )}

          {mode === 'chunk' && (
            <div>
              <label htmlFor="chunk-size" className="block text-xs font-bold text-white mb-2">
                จำนวนหน้าต่อไฟล์
              </label>
              <input
                id="chunk-size"
                type="number"
                min={1}
                disabled={isCrafting}
                value={chunkSize}
                onChange={(e) => setChunkSize(Math.floor(Number(e.target.value)))}
                className={numberInput}
              />
            </div>
          )}
        </div>

        <button
          type="button"
          disabled={!file || pageCount === 0 || isCrafting}
          onClick={handleStart}
          className="pixel-btn-gold w-full py-4 px-6 text-sm sm:text-base font-bold flex items-center justify-center gap-3"
        >
          <span>🔥 เริ่มแยกหน้า</span>
          <span className="font-pixel text-xs">(SPLIT PDF)</span>
        </button>
      </div>

      {isCrafting && <PixelProgressBar progress={progress} onCancel={handleCancel} />}

      {!isCrafting && (
        <ForgeResults
          items={lootItems}
          zipName="pixelforgeth_split_pdf.zip"
          inputBytes={file?.size}
          neutral
          unitLabel="ไฟล์"
        />
      )}
    </div>
  );
}
