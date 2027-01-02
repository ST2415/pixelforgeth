'use client';

import React, { useState, useEffect, useRef } from 'react';
import { PixelDropzone } from '@/components/ui/PixelDropzone';
import { PixelProgressBar } from '@/components/ui/PixelProgressBar';
import { ForgedLootItem } from '@/components/ui/LootCard';
import { ForgeResults } from '@/components/ui/ForgeResults';
import { ToolHeader } from '@/components/ui/ToolHeader';
import { ToolNotice } from '@/components/ui/ToolNotice';
import { useSound } from '@/components/context/SoundContext';
import { LargeVideoNotice } from '@/components/ui/LargeVideoNotice';
import { formatClock } from '@/lib/timeFormat';
import { MAX_VIDEO_LABEL, partitionByInputLimit } from '@/lib/inputLimits';
import { singleFileNotice } from '@/lib/limits';
import { VIDEO_ACCEPT, isVideoFile } from '@/lib/fileTypes';
import { TURBO_MAX_INPUT_BYTES, isTurboSupported, startTurboTranscode } from '@/lib/turboTranscode';
import type { TurboJob } from '@/lib/turboTranscode';
import { explainFfmpegFailure } from '@/lib/ffmpegErrors';
import {
  clearFfmpegLog,
  etaText,
  getFfmpeg,
  getFfmpegLog,
  isTerminatedError,
  mountInputFile,
  resetFfmpeg,
  setFfmpegProgressHandler,
  warmUpFfmpeg,
} from '@/lib/ffmpegLoader';

// Containers that can be cut without re-encoding, and their MIME types
const SAFE_COPY_EXT: Record<string, string> = {
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
  mkv: 'video/x-matroska',
};

export function VideoTrimWorkspace() {
  const [files, setFiles] = useState<File[]>([]);
  const [startSec, setStartSec] = useState<number>(0);
  const [endSec, setEndSec] = useState<number>(10);
  const [fastMode, setFastMode] = useState<boolean>(false);
  const [isCrafting, setIsCrafting] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [statusText, setStatusText] = useState<string>('');
  const [detailText, setDetailText] = useState<string>('');
  const cancelledRef = useRef(false);
  const processingRef = useRef(false);
  const stopProgressRef = useRef<(() => void) | null>(null);
  const turboJobRef = useRef<TurboJob | null>(null);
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

  // Stop an active encode when navigating away from this page.
  useEffect(() => {
    return () => {
      stopProgressRef.current?.();
      stopProgressRef.current = null;
      if (!processingRef.current) return;
      cancelledRef.current = true;
      turboJobRef.current?.cancel();
      resetFfmpeg();
    };
  }, []);

  const handleFilesSelected = (incoming: File[]) => {
    const videos = incoming.filter(isVideoFile);
    const skipped = incoming.length - videos.length;
    const { accepted, messages } = partitionByInputLimit(videos, 'video');
    const notices = [
      ...(skipped > 0 ? [`ข้าม ${skipped} ไฟล์ที่ไม่ใช่วิดีโอ`] : []),
      ...messages,
      ...(videos.length > 1 ? [singleFileNotice()] : []),
    ];
    setErrorMsg(notices.length > 0 ? notices.join(' ') : null);
    setFiles(accepted.slice(0, 1)); // ตัดทีละ 1 ไฟล์
    // FFmpeg is needed for fast mode, or when Turbo is not available. Prepare it in the background.
    if (accepted.length > 0 && (fastMode || !isTurboSupported())) warmUpFfmpeg();
    setLootItem(null);
  };

  const handleTrimVideo = async () => {
    const file = files[0];
    if (!file || isCrafting) return;

    if (!Number.isFinite(startSec) || startSec < 0) {
      setErrorMsg('วินาทีเริ่มต้นต้องเป็นตัวเลขตั้งแต่ 0 วินาทีขึ้นไป');
      return;
    }
    if (!Number.isFinite(endSec) || endSec <= startSec) {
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
    processingRef.current = true;
    const startedAt = performance.now();
    let mounted: Awaited<ReturnType<typeof mountInputFile>> | null = null;

    const finish = (blob: Blob, outExt: string, note: string) => {
      const previewUrl = URL.createObjectURL(blob);
      const baseName = file.name.replace(/\.[^/.]+$/, '');
      setProgress(100);
      setLootItem({
        id: `trim-${Date.now()}`,
        originalName: file.name,
        outputName: `${baseName}_${startSec}s-${endSec}s.${outExt}`,
        note,
        originalSize: file.size,
        outputSize: blob.size,
        blob,
        previewUrl,
      });
      setIsCrafting(false);
      playLevelUp();
    };

    try {
      // Precise trimming must re-encode the video. The browser's own encoder (Turbo)
      // does that much faster than FFmpeg, so we try it first (large files use FFmpeg
      // because Turbo buffers the encoded result in memory).
      if (!fastMode && isTurboSupported() && file.size <= TURBO_MAX_INPUT_BYTES) {
        try {
          setStatusText('⚡ Turbo: กำลังตัดช่วงเวลาวิดีโอ...');
          const job = startTurboTranscode(file, {
            maxWidth: 0,
            crf: 23,
            trim: { start: startSec, end: endSec },
            onProgress: (ratio, processedSec, speed) => {
              setProgress(Math.max(5, Math.round(ratio * 100)));
              setDetailText(
                [
                  etaText(startedAt, ratio),
                  `ประมวลผลถึง ${formatClock(processedSec)} • ความเร็ว ${speed.toFixed(1)}×`,
                ]
                  .filter(Boolean)
                  .join(' • ')
              );
            },
          });
          turboJobRef.current = job;
          const res = await job.promise;
          if (cancelledRef.current) throw new Error('Cancelled');
          playHammer();
          finish(
            res.blob,
            res.extension,
            `⚡ ตัดแบบแม่นยำด้วย Turbo (${res.codecLabel}) • เร็ว ${(res.durationSec / Math.max(0.1, res.elapsedSec)).toFixed(1)}× ของความยาวคลิป`
          );
          return;
        } catch (err) {
          if (cancelledRef.current) throw err;
          console.warn('[turbo] switching to FFmpeg:', err);
          setStatusText('Turbo ใช้กับไฟล์นี้ไม่ได้ กำลังสลับไปใช้ FFmpeg (ช้ากว่า)...');
        } finally {
          turboJobRef.current = null;
        }
      }

      const ffmpeg = await getFfmpeg(setStatusText);
      stopProgressRef.current?.();
      stopProgressRef.current = setFfmpegProgressHandler((ratio) => {
        setProgress(Math.max(5, Math.round(ratio * 100)));
        setDetailText(etaText(startedAt, ratio));
      });
      clearFfmpegLog();

      setStatusText('กำลังตัดช่วงเวลาวิดีโอ...');
      const extMatch = file.name.match(/\.[^/.]+$/);
      const inputExt = extMatch ? extMatch[0] : '.mp4';

      // Fast mode keeps the original video data, so only containers we know can be copied
      // straight into an output file are allowed; other formats are re-encoded as MP4.
      const sourceExt = inputExt.replace('.', '').toLowerCase();
      const canStreamCopy = fastMode && Boolean(SAFE_COPY_EXT[sourceExt]);
      const outExt = canStreamCopy ? sourceExt : 'mp4';
      const outMime = SAFE_COPY_EXT[outExt] ?? 'video/mp4';
      const outputName = `trim_out.${outExt}`;

      // Read the file from disk piece by piece (no full copy in memory)
      mounted = await mountInputFile(ffmpeg, file, '0');

      const timeArgs = ['-ss', String(startSec), '-to', String(endSec), '-i', mounted.path];
      const codecArgs = canStreamCopy
        ? ['-c', 'copy', '-avoid_negative_ts', 'make_zero']
        : [
            '-c:v',
            'libx264',
            '-preset',
            'veryfast',
            '-crf',
            '23',
            '-pix_fmt',
            'yuv420p',
            '-vf',
            `scale='trunc(iw/2)*2':'trunc(ih/2)*2'`,
            '-c:a',
            'aac',
            '-movflags',
            '+faststart',
          ];

      const exitCode = await ffmpeg.exec([...timeArgs, ...codecArgs, outputName]);

      stopProgressRef.current?.();
      stopProgressRef.current = null;
      if (cancelledRef.current) throw new Error('Cancelled');
      if (exitCode !== 0) throw new Error(`ffmpeg exit code ${exitCode}`);
      playHammer();
      const data = await ffmpeg.readFile(outputName);
      const uint8 = data instanceof Uint8Array ? data : new TextEncoder().encode(data);
      if (uint8.length < 1024) {
        throw new Error('empty-output');
      }
      if (cancelledRef.current) throw new Error('Cancelled');
      const blob = new Blob([new Uint8Array(uint8)], { type: outMime });

      await mounted.release();
      mounted = null;
      await ffmpeg.deleteFile(outputName).catch(() => {});

      if (cancelledRef.current) throw new Error('Cancelled');
      finish(
        blob,
        outExt,
        canStreamCopy
          ? 'ตัดแบบเร็ว (ไม่เข้ารหัสใหม่) จุดเริ่มอาจเลื่อนไปที่คีย์เฟรมใกล้เคียง'
          : fastMode
            ? 'ไฟล์ต้นฉบับไม่รองรับการตัดแบบเร็ว จึงเข้ารหัสใหม่เป็น MP4 ด้วย FFmpeg'
            : 'ตัดแบบแม่นยำ (เข้ารหัสใหม่เป็น MP4 ด้วย FFmpeg)'
      );
    } catch (err) {
      const wasCancelled = cancelledRef.current || isTerminatedError(err);
      // Pressing Cancel is normal, not an error, so we do not log it.
      if (!wasCancelled) console.error(err);
      stopProgressRef.current?.();
      stopProgressRef.current = null;
      if (!wasCancelled) resetFfmpeg();
      if (wasCancelled) {
        setErrorMsg('ยกเลิกงานแล้ว');
      } else {
        setErrorMsg(
          explainFfmpegFailure(getFfmpegLog(), err, {
            missingStream:
              'วิดีโอนี้ไม่มีแทร็กภาพที่ตัดได้ หรือช่วงเวลาที่เลือกอยู่นอกความยาววิดีโอ',
            emptyOutput:
              'ช่วงเวลาที่เลือกไม่มีข้อมูลให้ตัด ลองปรับวินาทีเริ่มต้น/สิ้นสุดให้อยู่ในความยาววิดีโอ',
            fallback:
              'ตัดวิดีโอไม่สำเร็จ ตรวจสอบว่าช่วงเวลาที่เลือกอยู่ในความยาววิดีโอ หรือลองรีเฟรชหน้าแล้วลองใหม่',
          })
        );
      }
      setIsCrafting(false);
    } finally {
      stopProgressRef.current?.();
      stopProgressRef.current = null;
      processingRef.current = false;
      await mounted?.release();
    }
  };

  const handleCancel = () => {
    cancelledRef.current = true;
    stopProgressRef.current?.();
    stopProgressRef.current = null;
    turboJobRef.current?.cancel();
    resetFfmpeg(); // stops a running FFmpeg job
  };

  return (
    <div className="space-y-6">
      <ToolHeader
        toolId="video-trim"
        badge="FFMPEG.WASM • LOCAL"
        badgeColor="#ffd780"
      />

      <PixelDropzone
        accept={VIDEO_ACCEPT}
        acceptLabel={`MP4, WebM, MOV (สูงสุด ${MAX_VIDEO_LABEL}/ไฟล์ • ทีละ 1 ไฟล์)`}
        multiple={false}
        files={files}
        disabled={isCrafting}
        onFilesSelected={handleFilesSelected}
        onRemoveFile={() => {
          setFiles([]);
          setLootItem(null);
          setErrorMsg(null);
        }}
        onClearAll={() => {
          setFiles([]);
          setLootItem(null);
          setErrorMsg(null);
        }}
        accentColor="#99ff88"
      />

      {errorMsg && <ToolNotice>{errorMsg}</ToolNotice>}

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
              disabled={isCrafting}
              value={startSec}
              onChange={(e) => {
                const next = Number(e.target.value);
                setStartSec(Number.isFinite(next) && next >= 0 ? next : 0);
              }}
              className="w-full bg-[#272937] text-white text-sm px-3 py-2.5 border-2 border-[#36384a] focus:border-[#ffd780] focus:outline-hidden"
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
              disabled={isCrafting}
              value={endSec}
              onChange={(e) => {
                const next = Number(e.target.value);
                setEndSec(Number.isFinite(next) && next >= 0 ? next : 0);
              }}
              className="w-full bg-[#272937] text-white text-sm px-3 py-2.5 border-2 border-[#36384a] focus:border-[#ffd780] focus:outline-hidden"
            />
          </div>
        </div>

        <div className="bg-[#1d1f29] p-4 border-2 border-[#36384a] space-y-2">
          <label className="flex items-start gap-3 text-xs sm:text-sm text-white cursor-pointer">
            <input
              type="checkbox"
              checked={fastMode}
              disabled={isCrafting}
              onChange={(e) => {
                const next = e.target.checked;
                setFastMode(next);
                if (next && files.length > 0) warmUpFfmpeg();
              }}
              className="w-4 h-4 mt-0.5 accent-[#ffd780]"
            />
            <span>
              <strong>ตัดแบบเร็ว (ไม่เข้ารหัสใหม่)</strong>
              <span className="block text-[11px] text-[#a7b1c1] mt-1">
                เร็วกว่ามากและไม่เข้ารหัสภาพใหม่ เหมาะกับไฟล์ใหญ่ แต่จุดเริ่มต้นอาจเลื่อนไปที่คีย์เฟรมใกล้เคียง ปิดไว้เพื่อตัดแม่นยำระดับเฟรม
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