'use client';

import React, { useState, useEffect, useRef, useSyncExternalStore } from 'react';
import { PixelDropzone } from '@/components/ui/PixelDropzone';
import { PixelProgressBar } from '@/components/ui/PixelProgressBar';
import { ForgedLootItem } from '@/components/ui/LootCard';
import { ForgeResults } from '@/components/ui/ForgeResults';
import { useSound } from '@/components/context/SoundContext';
import { LargeVideoNotice } from '@/components/ui/LargeVideoNotice';
import { formatBytes } from '@/lib/formatBytes';
import { formatClock } from '@/lib/timeFormat';
import { isTurboSupported, startTurboTranscode } from '@/lib/turboTranscode';
import type { TurboJob } from '@/lib/turboTranscode';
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
    setFiles((prev) => [...prev, ...validVideos]);
    // Turbo needs no download. If this browser cannot use it, prepare FFmpeg in the background.
    if (validVideos.length > 0 && !isTurboSupported()) warmUpFfmpeg();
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
    const startedAt = performance.now();
    let mounted: Awaited<ReturnType<typeof mountInputFile>> | null = null;

    try {
      const results: ForgedLootItem[] = [];
      const useTurbo = mode === 'auto' && isTurboSupported();
      let ffmpeg: Awaited<ReturnType<typeof getFfmpeg>> | null = null;

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const baseName = file.name.replace(/\.[^/.]+$/, '');
        let blob: Blob | null = null;
        let extension = 'mp4';
        let method = '';

        // ---- 1) Turbo: the browser's own encoder (often hardware), many times faster ----
        if (useTurbo) {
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

          const outputNameInternal = `output_${i}.mp4`;

          setFfmpegProgressHandler((ratio) => {
            const overall = (i + ratio) / files.length;
            setProgress(Math.max(2, Math.round(overall * 100)));
            setDetailText(etaText(startedAt, overall));
          });
          clearFfmpegLog();

          // Read the file from disk piece by piece (no full copy in memory)
          mounted = await mountInputFile(ffmpeg, file, String(i));

          const args = ['-i', mounted.path, '-c:v', 'libx264', '-crf', String(crf), '-preset', encodeSpeed];

          if (maxWidth > 0) {
            // ย่อความกว้างตามสัดส่วนและให้หารด้วย 2 ลงตัวตามข้อกำหนด H.264
            args.push('-vf', `scale='min(${maxWidth},iw)':-2`);
          }

          args.push('-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', outputNameInternal);

          const exitCode = await ffmpeg.exec(args);
          if (exitCode !== 0) throw new Error(`ffmpeg exit code ${exitCode}`);
          playHammer();

          const data = await ffmpeg.readFile(outputNameInternal);
          const uint8 = data instanceof Uint8Array ? data : new TextEncoder().encode(data);
          blob = new Blob([new Uint8Array(uint8)], { type: 'video/mp4' });
          method = 'FFmpeg (โหมดเข้ากันได้)';

          await mounted.release();
          mounted = null;
          await ffmpeg.deleteFile(outputNameInternal).catch(() => {});
        }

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
      }

      setLootItems(results);
      setProgress(100);
      playLevelUp();
    } catch (err) {
      // Pressing Cancel is normal, not an error, so we do not log it.
      if (!cancelledRef.current && !isTerminatedError(err)) console.error(err);
      const memoryMessage = explainMemoryError(getFfmpegLog(), err);
      const engineMessage = explainEngineError(err);
      resetFfmpeg();
      if (cancelledRef.current || isTerminatedError(err)) {
        setErrorMsg('ยกเลิกงานแล้ว');
      } else {
        setErrorMsg(
          engineMessage ?? memoryMessage ?? 'ย่อวิดีโอไม่สำเร็จ ไฟล์อาจเสียหายหรือใช้โคเดกที่ไม่รองรับ ลองรีเฟรชหน้าแล้วลองใหม่อีกครั้ง'
        );
      }
    } finally {
      await mounted?.release();
      setFfmpegProgressHandler(null);
      setIsCrafting(false);
    }
  };

  const handleCancel = () => {
    cancelledRef.current = true;
    turboJobRef.current?.cancel();
    resetFfmpeg(); // stops a running FFmpeg job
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
          🎬 ย่อขนาดวิดีโอ (Compress Video)
        </h1>
        <p className="text-sm text-[#a7b1c1] mt-1">
          บีบอัดไฟล์วิดีโอเป็น MP4 (H.264/AAC) บนเบราว์เซอร์โดยไม่ส่งขึ้นเซิร์ฟเวอร์ (รองรับไฟล์ใหญ่สูงสุด {MAX_VIDEO_LABEL} ต่อไฟล์)
        </p>
      </div>

      <PixelDropzone
        accept="video/*"
        acceptLabel={`MP4, WebM, MOV (สูงสุด ${MAX_VIDEO_LABEL})`}
        files={files}
        onFilesSelected={handleFilesSelected}
        onRemoveFile={(idx) => setFiles((prev) => prev.filter((_, i) => i !== idx))}
        onClearAll={() => {
          setFiles([]);
          setLootItems([]);
          setErrorMsg(null);
        }}
        accentColor="#99ff88"
      />

      {errorMsg && (
        <div className="rpg-panel p-4 border-[#ffd780] text-xs sm:text-sm text-[#ffd780]">
          ⚠️ {errorMsg}
        </div>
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
              onChange={(e) => {
                playClick();
                setMaxWidth(Number(e.target.value));
              }}
              className="w-full bg-[#272937] text-white text-sm px-3 py-2.5 border-2 border-[#36384a] focus:border-[#ffd780] focus:outline-none"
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
              onChange={(e) => {
                playClick();
                const next = e.target.value as 'auto' | 'compat';
                setMode(next);
                if (next === 'compat') warmUpFfmpeg();
              }}
              className="w-full bg-[#272937] text-white text-sm px-3 py-2.5 border-2 border-[#36384a] focus:border-[#ffd780] focus:outline-none"
            >
              <option value="auto">⚡ อัตโนมัติ (แนะนำ) — ใช้ตัวเข้ารหัสของเบราว์เซอร์/การ์ดจอ เร็วกว่าหลายเท่า</option>
              <option value="compat">เข้ากันได้ — ใช้ FFmpeg (ช้ากว่ามาก แต่ใช้ได้ทุกเบราว์เซอร์)</option>
            </select>
            <p className={`text-[11px] mt-2 ${turboOk ? 'text-[#99ff88]' : 'text-[#ffd780]'}`}>
              {turboOk
                ? '✅ เบราว์เซอร์นี้รองรับโหมด Turbo ถ้าไฟล์ไหนใช้ไม่ได้ ระบบจะสลับไป FFmpeg ให้เอง'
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
              onChange={(e) => {
                playClick();
                setEncodeSpeed(e.target.value);
              }}
              className="w-full bg-[#272937] text-white text-sm px-3 py-2.5 border-2 border-[#36384a] focus:border-[#ffd780] focus:outline-none"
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