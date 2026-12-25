'use client';

import React, { useEffect, useRef, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { PixelDropzone } from '@/components/ui/PixelDropzone';
import { PixelProgressBar } from '@/components/ui/PixelProgressBar';
import { ForgedLootItem } from '@/components/ui/LootCard';
import { ForgeResults } from '@/components/ui/ForgeResults';
import { ToolHeader } from '@/components/ui/ToolHeader';
import { ToolNotice } from '@/components/ui/ToolNotice';
import { useSound } from '@/components/context/SoundContext';
import { getAssetManifest } from '@/lib/assetManifest';
import {
  MAX_CANVAS_PIXELS,
  MAX_CANVAS_PIXELS_LABEL,
  MAX_PDF_LABEL,
  partitionByInputLimit,
} from '@/lib/inputLimits';
import { maxBatchFilesLabel, partitionByBatchLimit } from '@/lib/limits';
import { ENCRYPTED_PDF_MESSAGE, isEncryptedPdfError } from '@/lib/pdfErrors';
import { PDF_ACCEPT, isPdfFile } from '@/lib/fileTypes';
import { useUnmountRef } from '@/components/tools/useUnmountRef';

type PdfCompressMode = 'rasterize' | 'structure';

/** User-facing failure while rasterizing a page (limit or Canvas problem). */
class PdfRasterizeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PdfRasterizeError';
  }
}

/** The user pressed Cancel while a PDF job was running. */
class PdfCancelledError extends Error {
  constructor() {
    super('Cancelled');
    this.name = 'PdfCancelledError';
  }
}

function throwIfPdfCancelled(signal?: AbortSignal) {
  if (signal?.aborted) throw new PdfCancelledError();
}

async function compressPdfStructureOnly(
  file: File,
  signal?: AbortSignal
): Promise<ForgedLootItem> {
  throwIfPdfCancelled(signal);
  const arrayBuffer = await file.arrayBuffer();
  throwIfPdfCancelled(signal);
  // Encrypted PDFs are rejected: pdf-lib cannot decrypt them, and ignoring the
  // encryption flag would save a corrupted file.
  const pdfDoc = await PDFDocument.load(arrayBuffer);
  throwIfPdfCancelled(signal);

  // ล้าง Metadata ส่วนเกินเพื่อลดขนาดไฟล์โครงสร้าง
  pdfDoc.setTitle('');
  pdfDoc.setAuthor('');
  pdfDoc.setSubject('');
  pdfDoc.setKeywords([]);
  pdfDoc.setProducer('PIXELFORGETH');
  pdfDoc.setCreator('PIXELFORGETH');

  const bytes = await pdfDoc.save({ useObjectStreams: true });
  throwIfPdfCancelled(signal);
  const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
  const baseName = file.name.replace(/\.pdf$/i, '');

  return {
    id: `${file.name}-${Date.now()}-${Math.random()}`,
    originalName: file.name,
    outputName: `${baseName}_forged.pdf`,
    originalSize: file.size,
    outputSize: blob.size,
    blob,
    note: 'คงข้อความเดิมและล้าง Metadata แล้ว',
  };
}

type PdfJsModule = typeof import('pdfjs-dist');

interface PdfWorkerSetup {
  hasStaticFiles: boolean;
  base: string;
}

let pdfWorkerSetup: Promise<PdfWorkerSetup> | null = null;

/**
 * Gets the pdf.js worker ready. Returns:
 *  - hasStaticFiles: true  when the versioned files in /public/pdfjs exist (fast: a real
 *          Web Worker, plus font and character-map data), or false when they are missing.
 *          The fallback uses the worker code bundled inside the app: no extra files needed,
 *          but it runs on the main thread, so a very large PDF may freeze the page briefly.
 *  - base: the manifest-resolved PDF.js asset base used for worker + data URLs.
 */
function preparePdfWorker(pdfjsLib: PdfJsModule): Promise<PdfWorkerSetup> {
  if (!pdfWorkerSetup) {
    pdfWorkerSetup = (async () => {
      const { pdfjsBase } = await getAssetManifest();
      const workerUrl = `${pdfjsBase}/pdf.worker.min.mjs`;
      pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

      try {
        const res = await fetch(workerUrl, { method: 'HEAD', cache: 'no-store' });
        if (res.ok && /javascript/i.test(res.headers.get('content-type') ?? '')) {
          return { hasStaticFiles: true, base: pdfjsBase };
        }
      } catch {
        // network problem: use the bundled worker below
      }

      // @ts-expect-error -- the worker bundle has no type declarations
      const workerModule = await import('pdfjs-dist/build/pdf.worker.min.mjs');
      // pdf.js looks for this global and then skips downloading a worker file
      (globalThis as unknown as { pdfjsWorker?: unknown }).pdfjsWorker = workerModule;
      return { hasStaticFiles: false, base: pdfjsBase };
    })();
    // If even the fallback failed, allow a fresh try next time
    pdfWorkerSetup.catch(() => {
      pdfWorkerSetup = null;
    });
  }
  return pdfWorkerSetup;
}

async function compressPdfByRasterizing(
  file: File,
  qualityPercent: number,
  scale: number,
  onStepProgress?: (ratio: number) => void,
  signal?: AbortSignal
): Promise<ForgedLootItem> {
  const throwIfCancelled = () => {
    if (signal?.aborted) throw new PdfCancelledError();
  };
  throwIfCancelled();

  // โหลด pdfjs-dist เฉพาะฝั่ง Client
  const pdfjsLib = await import('pdfjs-dist');
  throwIfCancelled();
  const { hasStaticFiles, base: pdfjsBase } = await preparePdfWorker(pdfjsLib);
  throwIfCancelled();

  const arrayBuffer = await file.arrayBuffer();
  throwIfCancelled();
  const loadingTask = pdfjsLib.getDocument({
    data: arrayBuffer,
    // Data files for fonts, CJK/Thai character maps and JPEG2000/JBIG2 images.
    // They live under the manifest's versioned /pdfjs/<hash> directory when available.
    ...(hasStaticFiles
      ? {
          cMapUrl: `${pdfjsBase}/cmaps/`,
          cMapPacked: true,
          standardFontDataUrl: `${pdfjsBase}/standard_fonts/`,
          wasmUrl: `${pdfjsBase}/wasm/`,
          iccUrl: `${pdfjsBase}/iccs/`,
        }
      : {}),
  });
  // Destroying the loading task aborts pending page work (including getPage/render).
  const abortLoading = () => {
    void loadingTask.destroy().catch(() => {});
  };
  if (signal?.aborted) {
    await loadingTask.destroy().catch(() => {});
    throw new PdfCancelledError();
  }
  signal?.addEventListener('abort', abortLoading, { once: true });
  try {
    const srcPdf = await loadingTask.promise;
    throwIfCancelled();
    const outPdf = await PDFDocument.create();

    const totalPages = srcPdf.numPages;
    const jpegQuality = Math.max(0.1, Math.min(1, qualityPercent / 100));

    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      throwIfCancelled();
      const page = await srcPdf.getPage(pageNum);
      throwIfCancelled();
      const viewport = page.getViewport({ scale });
      const canvasWidth = Math.max(1, Math.floor(viewport.width));
      const canvasHeight = Math.max(1, Math.floor(viewport.height));
      if (canvasWidth * canvasHeight > MAX_CANVAS_PIXELS) {
        throw new PdfRasterizeError(
          `หน้า ${pageNum}/${totalPages} มีขนาด ${canvasWidth}×${canvasHeight}px (${(canvasWidth * canvasHeight).toLocaleString('en-US')} พิกเซล) เกินขีดจำกัด ${MAX_CANVAS_PIXELS_LABEL} ลองลดความละเอียดการเรนเดอร์ลง หรือใช้โหมด "คงข้อความ & ล้าง Metadata"`
        );
      }

      const canvas = document.createElement('canvas');
      canvas.width = canvasWidth;
      canvas.height = canvasHeight;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        canvas.width = 0;
        canvas.height = 0;
        throw new PdfRasterizeError('เบราว์เซอร์ไม่รองรับ Canvas สำหรับเรนเดอร์ PDF');
      }

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      let jpgBlob: Blob | null = null;
      try {
        const renderTask = page.render({
          canvas,
          canvasContext: ctx,
          viewport,
        });
        const abortRender = () => renderTask.cancel();
        signal?.addEventListener('abort', abortRender, { once: true });
        try {
          await renderTask.promise;
        } catch (err) {
          if (signal?.aborted) throw new PdfCancelledError();
          throw err;
        } finally {
          signal?.removeEventListener('abort', abortRender);
        }
        throwIfCancelled();
        jpgBlob = await new Promise<Blob | null>((resolve) => {
          canvas.toBlob(resolve, 'image/jpeg', jpegQuality);
        });
        throwIfCancelled();
      } finally {
        // Release the canvas backing store before rendering the next page.
        canvas.width = 0;
        canvas.height = 0;
      }
      if (!jpgBlob) {
        throw new PdfRasterizeError(`แปลงหน้า ${pageNum}/${totalPages} เป็นภาพ JPEG ไม่สำเร็จ`);
      }

      const jpgBytes = new Uint8Array(await jpgBlob.arrayBuffer());
      const embeddedJpg = await outPdf.embedJpg(jpgBytes);
      const origViewport = page.getViewport({ scale: 1 });
      const outPage = outPdf.addPage([origViewport.width, origViewport.height]);

      outPage.drawImage(embeddedJpg, {
        x: 0,
        y: 0,
        width: origViewport.width,
        height: origViewport.height,
      });

      onStepProgress?.(pageNum / totalPages);
      throwIfCancelled();
    }

    const pdfBytes = await outPdf.save({ useObjectStreams: true });
    throwIfCancelled();
    const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
    const baseName = file.name.replace(/\.pdf$/i, '');

    return {
      id: `${file.name}-${Date.now()}-${Math.random()}`,
      originalName: file.name,
      outputName: `${baseName}_compressed.pdf`,
      originalSize: file.size,
      outputSize: blob.size,
      blob,
    };
  } finally {
    signal?.removeEventListener('abort', abortLoading);
    await loadingTask.destroy().catch(() => {});
  }
}

/**
 * A PDF made of page pictures can end up bigger than the original (for example,
 * a text-only document). In that case we try the light mode, and if that does not
 * help either we keep the original file, so the result is never worse than the input.
 * Structure mode does not call this: the user explicitly asked to strip metadata, so
 * its output is kept even when it is not smaller.
 */
async function keepSmallest(
  file: File,
  forged: ForgedLootItem,
  signal?: AbortSignal
): Promise<ForgedLootItem> {
  if (forged.outputSize < file.size) return forged;

  throwIfPdfCancelled(signal);
  try {
    const light = await compressPdfStructureOnly(file, signal);
    throwIfPdfCancelled(signal);
    if (light.outputSize < file.size) {
      return { ...light, note: 'ไฟล์ข้อความย่อเป็นภาพแล้วไม่เล็กลง จึงใช้โหมดคงข้อความแทน' };
    }
  } catch (err) {
    if (err instanceof PdfCancelledError || signal?.aborted) throw new PdfCancelledError();
    // fall through to the original file
  }

  throwIfPdfCancelled(signal);
  return {
    ...forged,
    outputName: file.name,
    outputSize: file.size,
    blob: file,
    note: 'ไฟล์นี้เล็กที่สุดแล้ว จึงคงไฟล์เดิมไว้ให้ (ไม่ได้ล้าง Metadata)',
  };
}

export function PdfCompressWorkspace() {
  const [files, setFiles] = useState<File[]>([]);
  const [mode, setMode] = useState<PdfCompressMode>('rasterize');
  const [quality, setQuality] = useState<number>(70);
  const [scale, setScale] = useState<number>(1.25);
  const [isCrafting, setIsCrafting] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [lootItems, setLootItems] = useState<ForgedLootItem[]>([]);
  const [failedNames, setFailedNames] = useState<string[]>([]);
  const [encryptedNames, setEncryptedNames] = useState<string[]>([]);
  const [engineFailed, setEngineFailed] = useState<boolean>(false);
  const [inputErrors, setInputErrors] = useState<string[]>([]);
  const unmountedRef = useUnmountRef();
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const { playClick, playHammer, playLevelUp } = useSound();

  const handleFilesSelected = (incoming: File[]) => {
    const pdfs = incoming.filter(isPdfFile);
    const skipped = incoming.length - pdfs.length;
    const { accepted, messages } = partitionByInputLimit(pdfs, 'pdf');
    const limited = partitionByBatchLimit(accepted, files.length, 'pdf');
    setInputErrors([
      ...(skipped > 0 ? [`ข้าม ${skipped} ไฟล์ที่ไม่ใช่ PDF`] : []),
      ...messages,
      ...(limited.message ? [limited.message] : []),
    ]);
    setFiles((prev) => [...prev, ...limited.accepted]);
    setLootItems([]);
    setFailedNames([]);
    setEncryptedNames([]);
    setEngineFailed(false);
  };

  const handleStartCrafting = async () => {
    if (files.length === 0 || isCrafting) return;

    const controller = new AbortController();
    abortRef.current = controller;
    const aborted = () => unmountedRef.current || controller.signal.aborted;

    playHammer();
    setIsCrafting(true);
    setProgress(5);
    setLootItems([]);
    setFailedNames([]);
    setEncryptedNames([]);
    setEngineFailed(false);
    setInputErrors([]);

    const results: ForgedLootItem[] = [];
    const failed: string[] = [];
    const encrypted: string[] = [];
    let engineProblem = false;
    let cancelled = false;

    for (let i = 0; i < files.length; i++) {
      if (aborted()) {
        cancelled = true;
        break;
      }
      const file = files[i];
      try {
        const forged =
          mode === 'structure'
            ? await compressPdfStructureOnly(file, controller.signal)
            : await compressPdfByRasterizing(
                file,
                quality,
                scale,
                (fileRatio) => {
                  if (aborted()) return;
                  const overall = ((i + fileRatio) / files.length) * 100;
                  setProgress(Math.round(overall));
                },
                controller.signal
              );
        if (aborted()) {
          cancelled = true;
          break;
        }

        const best =
          mode === 'structure'
            ? forged
            : await keepSmallest(file, forged, controller.signal);
        if (aborted()) {
          cancelled = true;
          break;
        }
        results.push(best);
        playHammer();
      } catch (err) {
        if (unmountedRef.current) return;
        if (aborted()) {
          cancelled = true;
          break;
        }
        console.error(err);
        if (err instanceof Error && /worker|dynamically imported module/i.test(err.message)) {
          engineProblem = true;
        }
        if (isEncryptedPdfError(err)) {
          encrypted.push(file.name);
        } else if (err instanceof PdfRasterizeError) {
          failed.push(`${file.name}: ${err.message}`);
        } else {
          failed.push(file.name);
        }
      }
      if (aborted()) {
        cancelled = true;
        break;
      }
      setProgress(Math.round(((i + 1) / files.length) * 100));
    }

    if (abortRef.current === controller) abortRef.current = null;
    if (unmountedRef.current) return;
    if (cancelled) {
      setFailedNames([]);
      setEncryptedNames([]);
      setEngineFailed(false);
      setLootItems([]);
      setInputErrors(['ยกเลิกงานแล้ว']);
    } else {
      setFailedNames(failed);
      setEncryptedNames(encrypted);
      setEngineFailed(engineProblem);
      setLootItems(results);
      if (results.length > 0) playLevelUp();
    }
    setIsCrafting(false);
  };

  const handleCancel = () => {
    abortRef.current?.abort();
  };

  return (
    <div className="space-y-6">
      <ToolHeader toolId="pdf-compress" />

      <PixelDropzone
        accept={PDF_ACCEPT}
        acceptLabel={`PDF (สูงสุด ${MAX_PDF_LABEL}/ไฟล์ • ${maxBatchFilesLabel('pdf')})`}
        files={files}
        disabled={isCrafting}
        onFilesSelected={handleFilesSelected}
        onRemoveFile={(idx) => {
          setFiles((prev) => prev.filter((_, i) => i !== idx));
          setLootItems([]);
          setFailedNames([]);
          setEncryptedNames([]);
          setEngineFailed(false);
          setInputErrors([]);
        }}
        onClearAll={() => {
          setFiles([]);
          setLootItems([]);
          setFailedNames([]);
          setEncryptedNames([]);
          setEngineFailed(false);
          setInputErrors([]);
        }}
        accentColor="#7ee4e3"
      />

      <ToolNotice tone="info">
        โหมดบีบอัดภาพจะเรนเดอร์แต่ละหน้าเป็น JPEG ผ่าน Canvas ไม่เกิน {MAX_CANVAS_PIXELS_LABEL}/หน้า
        • อัปโหลดได้สูงสุด {maxBatchFilesLabel('pdf')} และไม่เกิน {MAX_PDF_LABEL}/ไฟล์
      </ToolNotice>

      {inputErrors.map((msg, i) => (
        <ToolNotice key={i}>{msg}</ToolNotice>
      ))}

      {engineFailed && (
        <ToolNotice>
          โหลดตัวประมวลผล PDF (pdf.js worker) ไม่สำเร็จ ไม่ใช่ปัญหาจากไฟล์ของคุณ
          ลองรัน <code>npm install</code> (หรือ <code>npm run postinstall</code>) เพื่อคัดลอกไฟล์ แล้วรีสตาร์ตเซิร์ฟเวอร์ (<code>npm run dev</code>) จากนั้นรีเฟรชหน้านี้
        </ToolNotice>
      )}

      {encryptedNames.length > 0 && !engineFailed && (
        <ToolNotice>
          {ENCRYPTED_PDF_MESSAGE} ({encryptedNames.join(', ')})
        </ToolNotice>
      )}

      {failedNames.length > 0 && !engineFailed && (
        <ToolNotice>
          ย่อไฟล์เหล่านี้ไม่สำเร็จ (ไฟล์อาจเสียหาย เกินขีดจำกัด หรือใช้โครงสร้างที่ไม่รองรับ):{' '}
          {failedNames.join(', ')}
        </ToolNotice>
      )}

      <div className="rpg-window p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between border-b-2 border-[#36384a] pb-3">
          <h2 className="font-pixel text-xs text-[#ffd780]">⚒️ PDF FORGE SETTINGS</h2>
          <span className="text-xs text-[#a7b1c1]">เลือกโหมดการย่อขนาด PDF</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-[#1d1f29] p-4 border-2 border-[#36384a]">
            <label htmlFor="pdf-mode" className="block text-xs sm:text-sm font-bold text-white mb-2">
              โหมดการบีบอัด
            </label>
            <select
              id="pdf-mode"
              value={mode}
              disabled={isCrafting}
              onChange={(e) => {
                playClick();
                setMode(e.target.value as PdfCompressMode);
              }}
              className="w-full bg-[#272937] text-white text-sm px-3 py-2.5 border-2 border-[#36384a] focus:border-[#ffd780] focus:outline-none"
            >
              <option value="rasterize">บีบอัดภาพในแต่ละหน้า (ลดขนาดได้มาก)</option>
              <option value="structure">คงข้อความ & ล้าง Metadata (ไม่แปลงเป็นภาพ)</option>
            </select>
          </div>

          <div className="bg-[#1d1f29] p-4 border-2 border-[#36384a]">
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="pdf-quality" className="text-xs sm:text-sm font-bold text-white">
                คุณภาพหน้า (Quality)
              </label>
              <span className="font-pixel text-xs text-[#ffd780]">{quality}%</span>
            </div>
            <input
              id="pdf-quality"
              type="range"
              min={20}
              max={95}
              step={5}
              disabled={mode === 'structure' || isCrafting}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="w-full pixel-slider disabled:opacity-40"
            />
          </div>

          <div className="bg-[#1d1f29] p-4 border-2 border-[#36384a]">
            <label htmlFor="pdf-scale" className="block text-xs sm:text-sm font-bold text-white mb-2">
              ความละเอียดการเรนเดอร์
            </label>
            <select
              id="pdf-scale"
              disabled={mode === 'structure' || isCrafting}
              value={scale}
              onChange={(e) => {
                playClick();
                setScale(Number(e.target.value));
              }}
              className="w-full bg-[#272937] text-white text-sm px-3 py-2.5 border-2 border-[#36384a] focus:border-[#ffd780] focus:outline-none disabled:opacity-40"
            >
              <option value={1}>ประหยัดสูงสุด (1.0x)</option>
              <option value={1.25}>สมดุล (1.25x — แนะนำ)</option>
              <option value={1.5}>คมชัดสูง (1.5x)</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          disabled={files.length === 0 || isCrafting}
          onClick={handleStartCrafting}
          className="pixel-btn-gold w-full py-4 px-6 text-sm sm:text-base font-bold flex items-center justify-center gap-3"
        >
          <span>🔥 เริ่มตีเหล็ก PDF</span>
          <span className="font-pixel text-xs">(COMPRESS PDF)</span>
        </button>
      </div>

      {isCrafting && <PixelProgressBar progress={progress} onCancel={handleCancel} />}

      {!isCrafting && <ForgeResults items={lootItems} zipName="pixelforgeth_compressed_pdfs.zip" />}
    </div>
  );
}