'use client';

import React, { useEffect, useRef, useState } from 'react';
import { PixelDropzone } from '@/components/ui/PixelDropzone';
import { PixelProgressBar } from '@/components/ui/PixelProgressBar';
import { ForgedLootItem } from '@/components/ui/LootCard';
import { ForgeResults } from '@/components/ui/ForgeResults';
import { ToolHeader } from '@/components/ui/ToolHeader';
import { ToolNotice } from '@/components/ui/ToolNotice';
import { useSound } from '@/components/context/SoundContext';
import { LargeVideoNotice } from '@/components/ui/LargeVideoNotice';
import { MAX_VIDEO_LABEL, partitionByInputLimit } from '@/lib/inputLimits';
import { maxBatchFilesLabel, partitionByBatchLimit } from '@/lib/limits';
import { VIDEO_ACCEPT, isVideoFile } from '@/lib/fileTypes';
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
import { baseName } from '@/lib/imageForge';

type ConvertTarget = 'mp3' | 'gif';

const MAX_GIF_SECONDS = 20;
const GIF_WIDTHS = [240, 320, 480, 640];
const GIF_FPS = [8, 10, 12, 15];
const MP3_BITRATES = [96, 128, 192, 256, 320];

export function VideoConvertWorkspace() {
  const [files, setFiles] = useState<File[]>([]);
  const [target, setTarget] = useState<ConvertTarget>('mp3');
  const [bitrate, setBitrate] = useState<number>(192);
  const [gifWidth, setGifWidth] = useState<number>(480);
  const [gifFps, setGifFps] = useState<number>(12);
  const [gifStart, setGifStart] = useState<number>(0);
  const [gifDuration, setGifDuration] = useState<number>(5);
  const [isCrafting, setIsCrafting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [detailText, setDetailText] = useState('');
  const cancelledRef = useRef(false);
  const processingRef = useRef(false);
  const stopProgressRef = useRef<(() => void) | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lootItems, setLootItems] = useState<ForgedLootItem[]>([]);
  const [resultTarget, setResultTarget] = useState<ConvertTarget>('mp3');

  const { playClick, playHammer, playLevelUp } = useSound();

  useEffect(() => {
    return () => {
      lootItems.forEach((item) => item.previewUrl && URL.revokeObjectURL(item.previewUrl));
    };
  }, [lootItems]);

  useEffect(() => {
    return () => {
      stopProgressRef.current?.();
      stopProgressRef.current = null;
      if (!processingRef.current) return;
      cancelledRef.current = true;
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
    // Start preparing the FFmpeg engine now, so it is ready when the user presses start.
    if (limited.accepted.length > 0) warmUpFfmpeg();
  };

  const handleStart = async () => {
    if (files.length === 0 || isCrafting) return;

    if (target === 'gif') {
      if (!Number.isFinite(gifStart) || gifStart < 0) {
        setErrorMsg('เวลาเริ่มต้นต้องเป็นตัวเลขตั้งแต่ 0 วินาทีขึ้นไป');
        return;
      }
      if (!Number.isFinite(gifDuration) || gifDuration < 1 || gifDuration > MAX_GIF_SECONDS) {
        setErrorMsg(`ความยาว GIF ต้องอยู่ระหว่าง 1 ถึง ${MAX_GIF_SECONDS} วินาที (GIF ยาวเกินไปไฟล์จะใหญ่มาก)`);
        return;
      }
    }

    setErrorMsg(null);
    playHammer();
    setIsCrafting(true);
    setProgress(2);
    setDetailText('');
    setLootItems([]);
    setResultTarget(target);
    cancelledRef.current = false;
    processingRef.current = true;
    const startedAt = performance.now();
    let mounted: Awaited<ReturnType<typeof mountInputFile>> | null = null;

    const results: ForgedLootItem[] = [];
    const failed: string[] = [];
    let storedResults = false;

    try {
      let ffmpeg = await getFfmpeg(setStatusText);

      for (let i = 0; i < files.length; i++) {
        if (cancelledRef.current) throw new Error('Cancelled');
        const file = files[i];
        setStatusText(`กำลังหลอม (${i + 1}/${files.length}): ${file.name}`);
        setProgress(Math.round((i / files.length) * 100));
        stopProgressRef.current?.();
        stopProgressRef.current = setFfmpegProgressHandler((ratio) => {
          const overall = (i + ratio) / files.length;
          setProgress(Math.round(overall * 100));
          setDetailText(etaText(startedAt, overall));
        });
        clearFfmpegLog();

        const outputInternal = `convert_out_${i}.${target}`;

        try {
          // Read the file from disk piece by piece (no full copy in memory)
          mounted = await mountInputFile(ffmpeg, file, String(i));
          const inputName = mounted.path;

          const args =
            target === 'mp3'
              ? ['-i', inputName, '-vn', '-c:a', 'libmp3lame', '-b:a', `${bitrate}k`, outputInternal]
              : [
                  '-ss', String(gifStart),
                  '-t', String(gifDuration),
                  '-i', inputName,
                  '-vf',
                  `fps=${gifFps},scale=${gifWidth}:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=128[p];[s1][p]paletteuse=dither=bayer:bayer_scale=5`,
                  '-loop', '0',
                  outputInternal,
                ];

          const code = await ffmpeg.exec(args);
          if (code !== 0) throw new Error(`ffmpeg exit code ${code}`);
          if (cancelledRef.current) throw new Error('Cancelled');

          const data = await ffmpeg.readFile(outputInternal);
          const bytes = data instanceof Uint8Array ? data : new TextEncoder().encode(data);
          if (bytes.length === 0) throw new Error('empty output');
          if (cancelledRef.current) throw new Error('Cancelled');

          const mime = target === 'mp3' ? 'audio/mpeg' : 'image/gif';
          const blob = new Blob([new Uint8Array(bytes)], { type: mime });

          results.push({
            id: `${file.name}-${Date.now()}-${i}`,
            originalName: file.name,
            outputName: `${baseName(file.name)}.${target}`,
            originalSize: file.size,
            outputSize: blob.size,
            blob,
            previewUrl: target === 'gif' ? URL.createObjectURL(blob) : undefined,
            note:
              target === 'mp3'
                ? `MP3 ${bitrate} kbps`
                : `GIF ${gifWidth}px • ${gifFps} fps • ${gifDuration} วินาที`,
          });
          playHammer();
        } catch (err) {
          if (cancelledRef.current || isTerminatedError(err)) throw err; // Cancel is not an error to log
          console.error(err);
          failed.push(
            `${file.name}: ${explainFfmpegFailure(getFfmpegLog(), err, {
              missingStream:
                target === 'mp3'
                  ? 'วิดีโอนี้ไม่มีแทร็กเสียง จึงสกัดเป็น MP3 ไม่ได้'
                  : 'วิดีโอนี้ไม่มีภาพเคลื่อนไหวที่ใช้สร้าง GIF ได้',
              emptyOutput:
                'ช่วงเวลาที่เลือกหรือไฟล์นี้ไม่มีข้อมูลให้แปลง ลองปรับเวลาเริ่ม/ความยาวหรือใช้ไฟล์อื่น',
              fallback: 'แปลงไฟล์ไม่สำเร็จ ลองใช้ไฟล์ที่เล็กลงหรือรีเฟรชหน้าแล้วลองใหม่',
            })}`
          );
          // the engine may be in a bad state after an error, start fresh next time
          stopProgressRef.current?.();
          stopProgressRef.current = null;
          resetFfmpeg();
          if (i < files.length - 1) {
            ffmpeg = await getFfmpeg(setStatusText);
          }
        } finally {
          await mounted?.release();
          mounted = null;
          await ffmpeg.deleteFile(outputInternal).catch(() => {});
        }
      }

      if (cancelledRef.current) throw new Error('Cancelled');
      setProgress(100);
      setLootItems(results);
      storedResults = true;
      if (results.length > 0) playLevelUp();
      if (failed.length > 0) setErrorMsg(failed.join('\n'));
    } catch (err) {
      const wasCancelled = cancelledRef.current || isTerminatedError(err);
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
              'โหลดเอนจิน FFmpeg ไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตแล้วรีเฟรชหน้าอีกครั้ง',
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
    resetFfmpeg(); // stops the running job
  };

  const numberInput =
    'w-full bg-[#272937] text-white text-sm px-3 py-2.5 border-2 border-[#36384a] focus:border-[#ffd780] focus:outline-hidden';
  const selectInput = numberInput;

  return (
    <div className="space-y-6">
      <ToolHeader
        toolId="video-convert"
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
          <h2 className="font-pixel text-xs text-[#ffd780]">⚒️ FORGE PARAMETERS</h2>
          <span className="text-xs text-[#a7b1c1]">เลือกสิ่งที่ต้องการสกัด</span>
        </div>

        <div className="bg-[#1d1f29] p-4 border-2 border-[#36384a] space-y-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="ฟอร์แมตผลลัพธ์">
            {(['mp3', 'gif'] as ConvertTarget[]).map((t) => (
              <button
                key={t}
                type="button"
                disabled={isCrafting}
                aria-pressed={target === t}
                onClick={() => {
                  playClick();
                  setTarget(t);
                }}
                className={`${target === t ? 'pixel-btn-gold' : 'pixel-btn-secondary'} px-4 py-2 text-xs sm:text-sm font-bold`}
              >
                {t === 'mp3' ? '🎵 เสียง MP3' : '🖼️ ภาพเคลื่อนไหว GIF'}
              </button>
            ))}
          </div>

          {target === 'mp3' && (
            <div>
              <label htmlFor="mp3-bitrate" className="block text-xs font-bold text-white mb-2">
                คุณภาพเสียง (Bitrate)
              </label>
              <select
                id="mp3-bitrate"
                value={bitrate}
                disabled={isCrafting}
                onChange={(e) => setBitrate(Number(e.target.value))}
                className={selectInput}
              >
                {MP3_BITRATES.map((b) => (
                  <option key={b} value={b}>
                    {b} kbps {b === 192 ? '(แนะนำ)' : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          {target === 'gif' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="gif-start" className="block text-xs font-bold text-white mb-2">
                  เริ่มที่วินาทีที่
                </label>
                <input
                  id="gif-start"
                  type="number"
                  min={0}
                  step={0.5}
                  disabled={isCrafting}
                  value={gifStart}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setGifStart(Number.isFinite(next) && next >= 0 ? next : 0);
                  }}
                  className={numberInput}
                />
              </div>
              <div>
                <label htmlFor="gif-duration" className="block text-xs font-bold text-white mb-2">
                  ความยาว (วินาที, สูงสุด {MAX_GIF_SECONDS})
                </label>
                <input
                  id="gif-duration"
                  type="number"
                  min={1}
                  max={MAX_GIF_SECONDS}
                  step={0.5}
                  disabled={isCrafting}
                  value={gifDuration}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setGifDuration(Number.isFinite(next) && next >= 0 ? next : 0);
                  }}
                  className={numberInput}
                />
              </div>
              <div>
                <label htmlFor="gif-width" className="block text-xs font-bold text-white mb-2">
                  ความกว้าง
                </label>
                <select
                  id="gif-width"
                  value={gifWidth}
                  disabled={isCrafting}
                  onChange={(e) => setGifWidth(Number(e.target.value))}
                  className={selectInput}
                >
                  {GIF_WIDTHS.map((w) => (
                    <option key={w} value={w}>
                      {w}px
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="gif-fps" className="block text-xs font-bold text-white mb-2">
                  ความลื่นไหล (เฟรมต่อวินาที)
                </label>
                <select
                  id="gif-fps"
                  value={gifFps}
                  disabled={isCrafting}
                  onChange={(e) => setGifFps(Number(e.target.value))}
                  className={selectInput}
                >
                  {GIF_FPS.map((f) => (
                    <option key={f} value={f}>
                      {f} fps
                    </option>
                  ))}
                </select>
              </div>
              <p className="sm:col-span-2 text-[11px] text-[#a7b1c1]">
                GIF เก็บสีได้จำกัดและไฟล์มักใหญ่กว่าวิดีโอต้นฉบับ ลดความกว้างหรือ fps หากต้องการไฟล์เล็กลง
              </p>
            </div>
          )}
        </div>

        <button
          type="button"
          disabled={files.length === 0 || isCrafting}
          onClick={handleStart}
          className="pixel-btn-gold w-full py-4 px-6 text-sm sm:text-base font-bold flex items-center justify-center gap-3"
        >
          <span>🔥 เริ่มหลอม {target === 'mp3' ? 'เสียง MP3' : 'ภาพ GIF'}</span>
          <span className="font-pixel text-xs">({target.toUpperCase()})</span>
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

      {!isCrafting && (
        <ForgeResults
          items={lootItems}
          zipName={`pixelforgeth_video_to_${resultTarget}.zip`}
          neutral={resultTarget === 'gif'}
        />
      )}
    </div>
  );
}
