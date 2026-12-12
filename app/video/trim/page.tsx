'use client';

import React, { useState, useRef, useEffect } from 'react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile } from '@ffmpeg/util';
import { PixelDropzone } from '@/components/ui/PixelDropzone';
import { PixelProgressBar } from '@/components/ui/PixelProgressBar';
import { LootCard, ForgedLootItem } from '@/components/ui/LootCard';
import { useSound } from '@/components/context/SoundContext';

export default function TrimVideoPage() {
  const [files, setFiles] = useState<File[]>([]);
  const [startSec, setStartSec] = useState<number>(0);
  const [endSec, setEndSec] = useState<number>(10);
  const [isCrafting, setIsCrafting] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [statusText, setStatusText] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lootItem, setLootItem] = useState<ForgedLootItem | null>(null);

  const ffmpegRef = useRef<FFmpeg | null>(null);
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
    const validVideos = incoming.filter((f) => f.type.startsWith('video/'));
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
    setLootItem(null);

    try {
      if (!ffmpegRef.current) {
        ffmpegRef.current = new FFmpeg();
      }
      const ffmpeg = ffmpegRef.current;

      ffmpeg.on('progress', ({ progress: p }) => {
        setProgress(Math.max(5, Math.min(100, Math.round(p * 100))));
      });

      if (!ffmpeg.loaded) {
        setStatusText('กำลังปลุกเอนจิน FFmpeg ในเบราว์เซอร์...');
        await ffmpeg.load();
      }

      setStatusText('กำลังตัดช่วงเวลาวิดีโอ...');
      const extMatch = file.name.match(/\.[^/.]+$/);
      const inputExt = extMatch ? extMatch[0] : '.mp4';
      const inputName = `trim_in${inputExt}`;
      const outputName = 'trim_out.mp4';

      await ffmpeg.writeFile(inputName, await fetchFile(file));

      await ffmpeg.exec([
        '-ss',
        String(startSec),
        '-to',
        String(endSec),
        '-i',
        inputName,
        '-c:v',
        'libx264',
        '-preset',
        'fast',
        '-c:a',
        'aac',
        '-movflags',
        '+faststart',
        outputName,
      ]);

      playHammer();
      const data = await ffmpeg.readFile(outputName);
      const uint8 = data instanceof Uint8Array ? data : new TextEncoder().encode(data);
      const blob = new Blob([new Uint8Array(uint8)], { type: 'video/mp4' });
      const previewUrl = URL.createObjectURL(blob);
      const baseName = file.name.replace(/\.[^/.]+$/, '');

      await ffmpeg.deleteFile(inputName).catch(() => {});
      await ffmpeg.deleteFile(outputName).catch(() => {});

      setProgress(100);
      setTimeout(() => {
        setLootItem({
          id: `trim-${Date.now()}`,
          originalName: file.name,
          outputName: `${baseName}_${startSec}s-${endSec}s.mp4`,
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
      setErrorMsg(
        'ตัดวิดีโอไม่สำเร็จ กรุณาตรวจสอบว่าเปิด COOP/COEP headers ใน next.config.mjs และใช้เบราว์เซอร์ที่รองรับ SharedArrayBuffer'
      );
      setIsCrafting(false);
    }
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
        acceptLabel="MP4, WebM, MOV"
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
              onChange={(e) => setEndSec(Math.max(0.5, Number(e.target.value)))}
              className="w-full bg-[#272937] text-white text-sm px-3 py-2.5 border-2 border-[#36384a] focus:border-[#ffd780] focus:outline-none"
            />
          </div>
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

      {isCrafting && <PixelProgressBar progress={progress} statusText={statusText} />}

      {lootItem && !isCrafting && <LootCard item={lootItem} />}
    </div>
  );
}