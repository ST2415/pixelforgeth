'use client';

import React, { useState, useEffect, useRef, useSyncExternalStore } from 'react';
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
import { maxBatchFilesLabel, partitionByBatchLimit } from '@/lib/limits';
import { VIDEO_ACCEPT, isVideoFile } from '@/lib/fileTypes';
import { TURBO_MAX_INPUT_BYTES, isTurboSupported, startTurboTranscode } from '@/lib/turboTranscode';
import type { TurboJob } from '@/lib/turboTranscode';
import { explainFfmpegFailure } from '@/lib/ffmpegErrors';
import {
  FfmpegEngineError,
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

// WebCodecs availability does not change during a visit, so no subscription is needed.
const subscribeTurboSupport = () => () => {};
const getTurboSupportSnapshot = () => isTurboSupported();
const getServerTurboSupportSnapshot = () => false;

export function VideoCompressWorkspace() {
  const [files, setFiles] = useState<File[]>([]);
  const [crf, setCrf] = useState<number>(28); // 18 (ชัดมาก) - 36 (ไฟล์เล็กมาก)
  const [maxWidth, setMaxWidth] = useState<number>(1280);
  const [encodeSpeed, setEncodeSpeed] = useState<string>('veryfast');
  const [isCrafting, setIsCrafting] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [statusText, setStatusText] = useState<string>('');
  const [detailText, setDetailText] = useState<string>('');
  const cancelledRef = useRef(false);
  const processingRef = useRef(false);
  const stopProgressRef = useRef<(() => void) | null>(null);
  const turboJobRef = useRef<TurboJob | null>(null);
  const [mode, setMode] = useState<'auto' | 'compat'>('auto');
  const turboOk = useSyncExternalStore(
    subscribeTurboSupport,
    getTurboSupportSnapshot,
    getServerTurboSupportSnapshot
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lootItems, setLootItems] = useState<ForgedLootItem[]>([]);

  const { playClick, playHammer, playLevelUp } = useSound();

  useEffect(() => {
    return () => {
      lootItems.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
    };
  }, [lootItems]);

  // Navigation/unmount must stop an active encoding job instead of leaving it running in the background.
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
    const { accepted: validVideos, messages } = partitionByInputLimit(videos, 'video');
    const limited = partitionByBatchLimit(validVideos, files.length, 'video');
    const notices = [
      ...(skipped > 0 ? [`ข้าม ${skipped} ไฟล์ที่ไม่ใช่วิดีโอ`] : []),
      ...messages,
      ...(limited.message ? [limited.message] : []),
    ];
    setErrorMsg(notices.length > 0 ? notices.join(' ') : null);
    setFiles((prev) => [...prev, ...limited.accepted]);
    setLootItems([]);
    // Turbo needs no download; prepare FFmpeg when this browser cannot use Turbo
    // or when the user explicitly selected compatibility mode.
    if (limited.accepted.length > 0 && (mode === 'compat' || !isTurboSupported())) warmUpFfmpeg();
  };

  const handleStartCrafting = async () => {
    if (files.length === 0 || isCrafting) return;

    setErrorMsg(null);
    playHammer();
    setIsCrafting(true);
    setProgress(2);
    setDetailText('');
    setLootItems([]);
    cancelledRef.current = false;
    processingRef.current = true;
    const startedAt = performance.now();
    let mounted: Awaited<ReturnType<typeof mountInputFile>> | null = null;
    const results: ForgedLootItem[] = [];
    const failed: string[] = [];
    let storedResults = false;

    try {
      const turboAllowed = mode === 'auto' && isTurboSupported();
      let ffmpeg: Awaited<ReturnType<typeof getFfmpeg>> | null = null;

      for (let i = 0; i < files.length; i++) {
        if (cancelledRef.current) throw new Error('Cancelled');
        const file = files[i];
        const baseName = file.name.replace(/\.[^/.]+$/, '');
        let outputNameInternal: string | null = null;

        try {
          let blob: Blob | null = null;
          let extension = 'mp4';
          let method = '';

          // ---- 1) Turbo: the browser's own encoder (often hardware), many times faster ----
          // Large inputs skip Turbo because its output is buffered in memory.
          if (turboAllowed && file.size <= TURBO_MAX_INPUT_BYTES) {
            setStatusText(`⚡ Turbo (${i + 1}/${files.length}): ${file.name}`);
            try {
              const job = startTurboTranscode(file, {
                maxWidth,
                crf,
                onProgress: (ratio, processedSec, speed) => {
                  const overall = (i + ratio) / files.length;
                  setProgress(Math.max(2, Math.round(overall * 100)));
                  setDetailText(
                    [
                      etaText(startedAt, overall),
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
              blob = res.blob;
              extension = res.extension;
              method = `⚡ Turbo ${res.codecLabel} • เร็ว ${(res.durationSec / Math.max(0.1, res.elapsedSec)).toFixed(1)}× ของความยาววิดีโอ`;
              playHammer();
            } catch (err) {
              if (cancelledRef.current) throw err;
              console.warn('[turbo] switching to FFmpeg:', err);
              setStatusText('Turbo ใช้กับไฟล์นี้ไม่ได้ กำลังสลับไปโหมดเข้ากันได้ (FFmpeg ช้ากว่า)...');
            } finally {
              turboJobRef.current = null;
            }
          }

          // ---- 2) FFmpeg (works everywhere, much slower) ----
          if (!blob) {
            if (!ffmpeg) ffmpeg = await getFfmpeg(setStatusText);
            setStatusText(`กำลังหลอมวิดีโอด้วย FFmpeg (${i + 1}/${files.length}): ${file.name}`);

            outputNameInternal = `output_${i}.mp4`;

            stopProgressRef.current?.();
            stopProgressRef.current = setFfmpegProgressHandler((ratio) => {
              const overall = (i + ratio) / files.length;
              setProgress(Math.max(2, Math.round(overall * 100)));
              setDetailText(etaText(startedAt, overall));
            });
            clearFfmpegLog();

            // Read the file from disk piece by piece (no full copy in memory)
            mounted = await mountInputFile(ffmpeg, file, String(i));

            const args = [
              '-i',
              mounted.path,
              '-c:v',
              'libx264',
              '-pix_fmt',
              'yuv420p',
              '-crf',
              String(crf),
              '-preset',
              encodeSpeed,
              '-vf',
              maxWidth > 0
                ? `scale='trunc(min(${maxWidth},iw)/2)*2':-2`
                : `scale='trunc(iw/2)*2':'trunc(ih/2)*2'`,
            ];

            args.push('-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', outputNameInternal);

            const exitCode = await ffmpeg.exec(args);
            if (exitCode !== 0) throw new Error(`ffmpeg exit code ${exitCode}`);
            if (cancelledRef.current) throw new Error('Cancelled');
            playHammer();

            const data = await ffmpeg.readFile(outputNameInternal);
            const uint8 = data instanceof Uint8Array ? data : new TextEncoder().encode(data);
            blob = new Blob([new Uint8Array(uint8)], { type: 'video/mp4' });
            method = 'FFmpeg (โหมดเข้ากันได้)';
          }

          if (cancelledRef.current) throw new Error('Cancelled');

          if (blob.size === 0) throw new Error('empty output');

          if (blob.size >= file.size) {
            // Already well compressed: hand back the original so we never make it bigger.
            results.push({
              id: `${file.name}-${Date.now()}-${i}`,
              originalName: file.name,
              outputName: file.name,
              originalSize: file.size,
              outputSize: file.size,
              blob: file,
              previewUrl: URL.createObjectURL(file),
              note: 'วิดีโอนี้บีบอัดมาดีอยู่แล้ว จึงคงไฟล์เดิมไว้ให้',
            });
          } else {
            results.push({
              id: `${file.name}-${Date.now()}-${i}`,
              originalName: file.name,
              outputName: `${baseName}_compressed.${extension}`,
              originalSize: file.size,
              outputSize: blob.size,
              blob,
              previewUrl: URL.createObjectURL(blob),
              note: method,
            });
          }
        } catch (err) {
          if (cancelledRef.current || err instanceof FfmpegEngineError) throw err;
          console.error(err);
          failed.push(
            `${file.name}: ${explainFfmpegFailure(getFfmpegLog(), err, {
              missingStream: 'วิดีโอนี้ไม่มีแทร็กภาพสำหรับเข้ารหัสเป็น MP4',
              emptyOutput:
                'วิดีโอนี้ไม่มีข้อมูลให้เข้ารหัส ไฟล์อาจเสียหายหรือยาวไม่พอสำหรับการบีบอัด',
              fallback: 'ย่อวิดีโอนี้ไม่สำเร็จ ลองใช้ไฟล์ที่เล็กลงหรือรีเฟรชหน้าแล้วลองใหม่อีกครั้ง',
            })}`
          );
          // the engine may be in a bad state after an error, start fresh next time
          stopProgressRef.current?.();
          stopProgressRef.current = null;
          await mounted?.release();
          mounted = null;
          if (ffmpeg && outputNameInternal) {
            await ffmpeg.deleteFile(outputNameInternal).catch(() => {});
          }
          outputNameInternal = null;
          ffmpeg = null;
          resetFfmpeg();
        } finally {
          await mounted?.release();
          mounted = null;
          if (ffmpeg && outputNameInternal) {
            await ffmpeg.deleteFile(outputNameInternal).catch(() => {});
          }
        }
      }

      if (cancelledRef.current) throw new Error('Cancelled');
      setLootItems(results);
      storedResults = true;
      setProgress(100);
      if (failed.length > 0) setErrorMsg(failed.join('\n'));
      if (results.length > 0) playLevelUp();
    } catch (err) {
      const wasCancelled = cancelledRef.current || isTerminatedError(err);
      // Pressing Cancel is normal, not an error, so we do not log it.
      if (!wasCancelled) console.error(err);
      if (!storedResults) {
        results.forEach((item) => {
          if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
        });
      }
      if (!wasCancelled) resetFfmpeg();
      if (wasCancelled) {
        setErrorMsg('ยกเลิกงานแล้ว');
      } else {
        setErrorMsg(
          explainFfmpegFailure(getFfmpegLog(), err, {
            fallback:
              'ย่อวิดีโอไม่สำเร็จ ไฟล์อาจเสียหายหรือใช้โคเดกที่ไม่รองรับ ลองรีเฟรชหน้าแล้วลองใหม่อีกครั้ง',
          })
        );
      }
    } finally {
      stopProgressRef.current?.();
      stopProgressRef.current = null;
      processingRef.current = false;
      setIsCrafting(false);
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
        toolId="video-compress"
        badge="FFMPEG.WASM • LOCAL"
        badgeColor="#ffd780"
      />

      <PixelDropzone
        accept={VIDEO_ACCEPT}
        acceptLabel={`MP4, WebM, MOV (สูงสุด ${MAX_VIDEO_LABEL}/ไฟล์ • ${maxBatchFilesLabel('video')})`}
        files={files}
        disabled={isCrafting}
        onFilesSelected={handleFilesSelected}
        onRemoveFile={(idx) => {
          setFiles((prev) => prev.filter((_, i) => i !== idx));
          setLootItems([]);
          setErrorMsg(null);
        }}
        onClearAll={() => {
          setFiles([]);
          setLootItems([]);
          setErrorMsg(null);
        }}
        accentColor="#99ff88"
      />

      {errorMsg && (
        <ToolNotice>
          <span className="whitespace-pre-line">{errorMsg}</span>
        </ToolNotice>
      )}

      <div className="rpg-window p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between border-b-2 border-[#36384a] pb-3">
          <h2 className="font-pixel text-xs text-[#ffd780]">⚒️ VIDEO FORGE SETTINGS</h2>
          <span className="text-xs text-[#a7b1c1]">ปรับระดับการบีบอัดและความละเอียด</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-[#1d1f29] p-4 border-2 border-[#36384a]">
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="video-crf" className="text-xs sm:text-sm font-bold text-white">
                ระดับการบีบอัด (CRF)
              </label>
              <span className="font-pixel text-xs text-[#ffd780]">CRF {crf}</span>
            </div>
            <input
              id="video-crf"
              type="range"
              min={20}
              max={36}
              step={1}
              disabled={isCrafting}
              value={crf}
              onChange={(e) => setCrf(Number(e.target.value))}
              className="w-full pixel-slider"
            />
            <div className="flex justify-between text-[10px] text-[#a7b1c1] mt-1.5">
              <span>20 (คมชัดสูง)</span>
              <span>28 (สมดุล)</span>
              <span>36 (ไฟล์เล็กสุด)</span>
            </div>
          </div>

          <div className="bg-[#1d1f29] p-4 border-2 border-[#36384a]">
            <label htmlFor="video-width" className="block text-xs sm:text-sm font-bold text-white mb-2">
              ความกว้างสูงสุด (Max Width)
            </label>
            <select
              id="video-width"
              value={maxWidth}
              disabled={isCrafting}
              onChange={(e) => {
                playClick();
                setMaxWidth(Number(e.target.value));
              }}
              className="w-full bg-[#272937] text-white text-sm px-3 py-2.5 border-2 border-[#36384a] focus:border-[#ffd780] focus:outline-hidden"
            >
              <option value={0}>ขนาดต้นฉบับ (Original)</option>
              <option value={1920}>Full HD (1920px)</option>
              <option value={1280}>HD (1280px — แนะนำ)</option>
              <option value={854}>SD 480p (854px)</option>
            </select>
          </div>

          <div className="bg-[#1d1f29] p-4 border-2 border-[#36384a] md:col-span-2">
            <label htmlFor="video-mode" className="block text-xs sm:text-sm font-bold text-white mb-2">
              โหมดการทำงาน
            </label>
            <select
              id="video-mode"
              value={mode}
              disabled={isCrafting}
              onChange={(e) => {
                playClick();
                const next = e.target.value as 'auto' | 'compat';
                setMode(next);
                if (next === 'compat') warmUpFfmpeg();
              }}
              className="w-full bg-[#272937] text-white text-sm px-3 py-2.5 border-2 border-[#36384a] focus:border-[#ffd780] focus:outline-hidden"
            >
              <option value="auto">⚡ อัตโนมัติ (แนะนำ) — ใช้ตัวเข้ารหัสของเบราว์เซอร์/การ์ดจอ เร็วกว่าหลายเท่า</option>
              <option value="compat">เข้ากันได้ — ใช้ FFmpeg (ช้ากว่ามาก แต่ใช้ได้ทุกเบราว์เซอร์)</option>
            </select>
            <p className={`text-[11px] mt-2 ${turboOk ? 'text-[#99ff88]' : 'text-[#ffd780]'}`}>
              {turboOk
                ? '✅ เบราว์เซอร์นี้รองรับโหมด Turbo (ไฟล์ใหญ่เกิน 512MB จะใช้ FFmpeg แทน) ถ้าไฟล์ไหนใช้ไม่ได้ ระบบจะสลับไป FFmpeg ให้เอง'
                : '⚠️ เบราว์เซอร์นี้ไม่รองรับโหมด Turbo (ต้องใช้ Chrome, Edge, Safari 16.4+ หรือ Firefox 130+) จะใช้ FFmpeg แทน'}
            </p>
          </div>

          <div className="bg-[#1d1f29] p-4 border-2 border-[#36384a] md:col-span-2">
            <label htmlFor="video-speed" className="block text-xs sm:text-sm font-bold text-white mb-2">
              ความเร็วในการเข้ารหัส (ใช้เฉพาะโหมด FFmpeg)
            </label>
            <select
              id="video-speed"
              value={encodeSpeed}
              disabled={isCrafting}
              onChange={(e) => {
                playClick();
                setEncodeSpeed(e.target.value);
              }}
              className="w-full bg-[#272937] text-white text-sm px-3 py-2.5 border-2 border-[#36384a] focus:border-[#ffd780] focus:outline-hidden"
            >
              <option value="ultrafast">เร็วที่สุด (ไฟล์ใหญ่ขึ้นราว 20-40%)</option>
              <option value="veryfast">เร็ว (แนะนำ)</option>
              <option value="fast">สมดุล (ช้ากว่า ไฟล์เล็กลงเล็กน้อย)</option>
            </select>
            <p className="text-[11px] text-[#a7b1c1] mt-2">
              การเข้ารหัสวิดีโอในเบราว์เซอร์ช้ากว่าโปรแกรมบนเครื่องหลายสิบเท่า วิดีโอ 1080p อาจใช้เวลานานกว่าความยาวคลิปมาก
              ลดความกว้างสูงสุดและเลือก &quot;เร็วที่สุด&quot; ช่วยให้เสร็จเร็วขึ้นหลายเท่า
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={files.length === 0 || isCrafting}
          onClick={handleStartCrafting}
          className="pixel-btn-gold w-full py-4 px-6 text-sm sm:text-base font-bold flex items-center justify-center gap-3"
        >
          <span>🔥 เริ่มตีเหล็กวิดีโอ</span>
          <span className="font-pixel text-xs">(COMPRESS VIDEO)</span>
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

      {!isCrafting && <ForgeResults items={lootItems} zipName="pixelforgeth_compressed_videos.zip" />}
    </div>
  );
}