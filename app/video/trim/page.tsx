'use client';

import React, { useState, useEffect, useRef } from 'react';
import { PixelDropzone } from '@/components/ui/PixelDropzone';
import { PixelProgressBar } from '@/components/ui/PixelProgressBar';
import { ForgedLootItem } from '@/components/ui/LootCard';
import { ForgeResults } from '@/components/ui/ForgeResults';
import { useSound } from '@/components/context/SoundContext';
import { LargeVideoNotice } from '@/components/ui/LargeVideoNotice';
import { formatBytes } from '@/lib/formatBytes';
import {
  MAX_VIDEO_BYTES,
  MAX_VIDEO_LABEL,
  clearFfmpegLog,
  etaText,
  explainEngineError,
  explainMemoryError,
  getFfmpeg,
  getFfmpegLog,
  isTerminatedError,
  mountInputFile,
  resetFfmpeg,
  setFfmpegProgressHandler,
} from '@/lib/ffmpegLoader';

// Containers that can be cut without re-encoding, and their MIME types
const SAFE_COPY_EXT: Record<string, string> = {
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
  mkv: 'video/x-matroska',
};

export default function TrimVideoPage() {
  const [files, setFiles] = useState<File[]>([]);
  const [startSec, setStartSec] = useState<number>(0);
  const [endSec, setEndSec] = useState<number>(10);
  const [fastMode, setFastMode] = useState<boolean>(false);
  const [isCrafting, setIsCrafting] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [statusText, setStatusText] = useState<string>('');
  const [detailText, setDetailText] = useState<string>('');
  const cancelledRef = useRef(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lootItem, setLootItem] = useState<ForgedLootItem | null>(null);

  const { playHammer, playLevelUp } = useSound();

  useEffect(() => {
    return () => {
      if (lootItem?.previewUrl) {
        URL.revokeObjectURL(lootItem.previewUrl);
      }
    };
  }, [lootItem]);

  const handleFilesSelected = (incoming: File[]) => {
    setErrorMsg(null);
    const validVideos = incoming.filter((f) => {
      if (!f.type.startsWith('video/') && !/\.(mp4|mov|mkv|webm|avi|m4v)$/i.test(f.name)) return false;
      if (f.size > MAX_VIDEO_BYTES) {
        setErrorMsg(`ไฟล์ "${f.name}" (${formatBytes(f.size)}) ใหญ่เกิน ${MAX_VIDEO_LABEL} ที่รองรับ`);
        return false;
      }
      return true;
    });
    setFiles(validVideos.slice(0, 1)); // ตัดทีละ 1 ไฟล์
    setLootItem(null);
  };

  const handleTrimVideo = async () => {
    const file = files[0];
    if (!file || isCrafting) return;

    if (endSec <= startSec) {
      setErrorMsg('วินาทีสิ้นสุดต้องมากกว่าวินาทีเริ่มต้นครับ');
      return;
    }

    setErrorMsg(null);
    playHammer();
    setIsCrafting(true);
    setProgress(5);
    setDetailText('');
    setLootItem(null);
    cancelledRef.current = false;
    const startedAt = performance.now();
    let mounted: Awaited<ReturnType<typeof mountInputFile>> | null = null;

    try {
      const ffmpeg = await getFfmpeg(setStatusText);
      setFfmpegProgressHandler((ratio) => {
        setProgress(Math.max(5, Math.round(ratio * 100)));
        setDetailText(etaText(startedAt, ratio));
      });
      clearFfmpegLog();

      setStatusText('กำลังตัดช่วงเวลาวิดีโอ...');
      const extMatch = file.name.match(/\.[^/.]+$/);
      const inputExt = extMatch ? extMatch[0] : '.mp4';

      // Fast mode keeps the original video data, so it also keeps the original container.
      const sourceExt = inputExt.replace('.', '').toLowerCase();
      const outExt = fastMode && SAFE_COPY_EXT[sourceExt] ? sourceExt : 'mp4';
      const outMime = SAFE_COPY_EXT[outExt] ?? 'video/mp4';
      const outputName = `trim_out.${outExt}`;

      // Read the file from disk piece by piece (no full copy in memory)
      mounted = await mountInputFile(ffmpeg, file, '0');

      const timeArgs = ['-ss', String(startSec), '-to', String(endSec), '-i', mounted.path];
      const codecArgs = fastMode
        ? ['-c', 'copy', '-avoid_negative_ts', 'make_zero']
        : ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-c:a', 'aac', '-movflags', '+faststart'];

      const exitCode = await ffmpeg.exec([...timeArgs, ...codecArgs, outputName]);

      setFfmpegProgressHandler(null);
      playHammer();
      const data = await ffmpeg.readFile(outputName);
      const uint8 = data instanceof Uint8Array ? data : new TextEncoder().encode(data);
      if (exitCode !== 0 || uint8.length < 1024) {
        throw new Error('empty-output');
      }
      const blob = new Blob([new Uint8Array(uint8)], { type: outMime });
      const previewUrl = URL.createObjectURL(blob);
      const baseName = file.name.replace(/\.[^/.]+$/, '');

      await mounted.release();
      mounted = null;
      await ffmpeg.deleteFile(outputName).catch(() => {});

      setProgress(100);
      setTimeout(() => {
        setLootItem({
          id: `trim-${Date.now()}`,
          originalName: file.name,
          outputName: `${baseName}_${startSec}s-${endSec}s.${outExt}`,
          note: fastMode
            ? 'ตัดแบบเร็ว (ไม่เข้ารหัสใหม่) จุดเริ่มอาจเลื่อนไปที่คีย์เฟรมใกล้เคียง'
            : 'ตัดแบบแม่นยำ (เข้ารหัสใหม่เป็น MP4)',
          originalSize: file.size,
          outputSize: blob.size,
          blob,
          previewUrl,
        });
        setIsCrafting(false);
        playLevelUp();
      }, 200);
    } catch (err) {
      console.error(err);
      const memoryMessage = explainMemoryError(getFfmpegLog(), err);
      const engineMessage = explainEngineError(err);
      setFfmpegProgressHandler(null);
      resetFfmpeg();
      if (cancelledRef.current || isTerminatedError(err)) {
        setErrorMsg('ยกเลิกงานแล้ว');
      } else {
        setErrorMsg(
          engineMessage ??
            memoryMessage ??
            'ตัดวิดีโอไม่สำเร็จ ตรวจสอบว่าช่วงเวลาที่เลือกอยู่ในความยาววิดีโอ หรือลองรีเฟรชหน้าแล้วลองใหม่'
        );
      }
      setIsCrafting(false);
    } finally {
      await mounted?.release();
    }
  };

  const handleCancel = () => {
    cancelledRef.current = true;
    resetFfmpeg(); // stops the running job
  };

  return (
    <div className="space-y-6">
      <div className="rpg-panel p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="font-pixel text-[10px] px-2.5 py-1 bg-[#99ff88] text-[#1d1f29]">
            VIDEO ARENA
          </span>
          <span className="font-pixel text-[10px] px-2.5 py-1 bg-[#ffd780] text-[#1d1f29]">
            FFMPEG.WASM • LOCAL
          </span>
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-white mt-2">
          🎬 ตัดช่วงวิดีโอ (Trim Video)
        </h1>
        <p className="text-sm text-[#a7b1c1] mt-1">
          กำหนดวินาทีเริ่มต้นและสิ้นสุดเพื่อตัดเฉพาะช่วงเวลาที่ต้องการในเบราว์เซอร์ 100%
        </p>
      </div>

      <PixelDropzone
        accept="video/*"
        acceptLabel={`MP4, WebM, MOV (สูงสุด ${MAX_VIDEO_LABEL})`}
        multiple={false}
        files={files}
        onFilesSelected={handleFilesSelected}
        onRemoveFile={() => setFiles([])}
        onClearAll={() => {
          setFiles([]);
          setLootItem(null);
          setErrorMsg(null);
        }}
        accentColor="#99ff88"
      />

      {errorMsg && (
        <div className="rpg-panel p-4 border-[#ffd780] text-xs sm:text-sm text-[#ffd780]">
          ⚠️ {errorMsg}
        </div>
      )}

      <div className="rpg-window p-5 sm:p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-[#1d1f29] p-4 border-2 border-[#36384a]">
            <label htmlFor="start-sec" className="block text-xs sm:text-sm font-bold text-white mb-2">
              วินาทีเริ่มต้น (Start Time - วินาที)
            </label>
            <input
              id="start-sec"
              type="number"
              min={0}
              step={0.5}
              value={startSec}
              onChange={(e) => setStartSec(Math.max(0, Number(e.target.value)))}
              className="w-full bg-[#272937] text-white text-sm px-3 py-2.5 border-2 border-[#36384a] focus:border-[#ffd780] focus:outline-none"
            />
          </div>

          <div className="bg-[#1d1f29] p-4 border-2 border-[#36384a]">
            <label htmlFor="end-sec" className="block text-xs sm:text-sm font-bold text-white mb-2">
              วินาทีสิ้นสุด (End Time - วินาที)
            </label>
            <input
              id="end-sec"
              type="number"
              min={0.5}
              step={0.5}
              value={endSec}
              onChange={(e) => setEndSec(Math.max(0, Number(e.target.value)))}
              className="w-full bg-[#272937] text-white text-sm px-3 py-2.5 border-2 border-[#36384a] focus:border-[#ffd780] focus:outline-none"
            />
          </div>
        </div>

        <div className="bg-[#1d1f29] p-4 border-2 border-[#36384a] space-y-2">
          <label className="flex items-start gap-3 text-xs sm:text-sm text-white cursor-pointer">
            <input
              type="checkbox"
              checked={fastMode}
              onChange={(e) => setFastMode(e.target.checked)}
              className="w-4 h-4 mt-0.5 accent-[#ffd780]"
            />
            <span>
              <strong>ตัดแบบเร็ว (ไม่เข้ารหัสใหม่)</strong>
              <span className="block text-[11px] text-[#a7b1c1] mt-1">
                เร็วกว่ามากและภาพไม่เสียคุณภาพ เหมาะกับไฟล์ใหญ่ แต่จุดเริ่มต้นอาจเลื่อนไปที่คีย์เฟรมใกล้เคียง ปิดไว้เพื่อตัดแม่นยำระดับเฟรม
              </span>
            </span>
          </label>
        </div>

        <button
          type="button"
          disabled={files.length === 0 || isCrafting}
          onClick={handleTrimVideo}
          className="pixel-btn-gold w-full py-4 px-6 text-sm sm:text-base font-bold flex items-center justify-center gap-3"
        >
          <span>🔥 หั่นช่วงวิดีโอ</span>
          <span className="font-pixel text-xs">(TRIM VIDEO)</span>
        </button>
      </div>

      <LargeVideoNotice files={files} />

      {isCrafting && (
        <PixelProgressBar
          progress={progress}
          statusText={statusText}
          detailText={detailText}
          onCancel={handleCancel}
        />
      )}

      {lootItem && !isCrafting && <ForgeResults items={[lootItem]} />}
    </div>
  );
}