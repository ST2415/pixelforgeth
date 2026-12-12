'use client';

import React, { useState, useRef, useEffect } from 'react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile } from '@ffmpeg/util';
import { PixelDropzone } from '@/components/ui/PixelDropzone';
import { PixelProgressBar } from '@/components/ui/PixelProgressBar';
import { LootCard, ForgedLootItem } from '@/components/ui/LootCard';
import { downloadAsZip } from '@/lib/zipHelper';
import { useSound } from '@/components/context/SoundContext';

const MAX_VIDEO_BYTES = 250 * 1024 * 1024; // แนะนำไม่เกิน 250MB ป้องกัน RAM เบราว์เซอร์เต็ม

export function VideoCompressWorkspace() {
  const [files, setFiles] = useState<File[]>([]);
  const [crf, setCrf] = useState<number>(28); // 18 (ชัดมาก) - 36 (ไฟล์เล็กมาก)
  const [maxWidth, setMaxWidth] = useState<number>(1280);
  const [isCrafting, setIsCrafting] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [statusText, setStatusText] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lootItems, setLootItems] = useState<ForgedLootItem[]>([]);

  const ffmpegRef = useRef<FFmpeg | null>(null);
  const { playClick, playHammer, playLevelUp } = useSound();

  useEffect(() => {
    return () => {
      lootItems.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
    };
  }, [lootItems]);

  const ensureFfmpegLoaded = async (): Promise<FFmpeg> => {
    if (!ffmpegRef.current) {
      ffmpegRef.current = new FFmpeg();
    }
    const ffmpeg = ffmpegRef.current;

    ffmpeg.on('progress', ({ progress: p }) => {
      const clampedRatio = Math.max(0, Math.min(1, p));
      setProgress(Math.round(clampedRatio * 100));
    });

    if (!ffmpeg.loaded) {
      setStatusText('กำลังปลุกเอนจิน FFmpeg ในเบราว์เซอร์...');
      await ffmpeg.load();
    }
    return ffmpeg;
  };

  const handleFilesSelected = (incoming: File[]) => {
    setErrorMsg(null);
    const validVideos = incoming.filter((f) => {
      if (!f.type.startsWith('video/')) return false;
      if (f.size > MAX_VIDEO_BYTES) {
        setErrorMsg(`ไฟล์ "${f.name}" มีขนาดเกิน 250MB อาจทำให้เบราว์เซอร์ค้าง`);
        return false;
      }
      return true;
    });
    setFiles((prev) => [...prev, ...validVideos]);
  };

  const handleStartCrafting = async () => {
    if (files.length === 0 || isCrafting) return;

    setErrorMsg(null);
    playHammer();
    setIsCrafting(true);
    setProgress(2);
    setLootItems([]);

    try {
      const ffmpeg = await ensureFfmpegLoaded();
      const results: ForgedLootItem[] = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setStatusText(`กำลังหลอมวิดีโอ (${i + 1}/${files.length}): ${file.name}`);

        const extMatch = file.name.match(/\.[^/.]+$/);
        const inputExt = extMatch ? extMatch[0] : '.mp4';
        const inputName = `input_${i}${inputExt}`;
        const outputNameInternal = `output_${i}.mp4`;

        await ffmpeg.writeFile(inputName, await fetchFile(file));

        const args = ['-i', inputName, '-c:v', 'libx264', '-crf', String(crf), '-preset', 'fast'];

        if (maxWidth > 0) {
          // ย่อความกว้างตามสัดส่วนและให้หารด้วย 2 ลงตัวตามข้อกำหนด H.264
          args.push('-vf', `scale='min(${maxWidth},iw)':-2`);
        }

        args.push('-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', outputNameInternal);

        await ffmpeg.exec(args);
        playHammer();

        const data = await ffmpeg.readFile(outputNameInternal);
        const uint8 = data instanceof Uint8Array ? data : new TextEncoder().encode(data);
        const blob = new Blob([new Uint8Array(uint8)], { type: 'video/mp4' });
        const previewUrl = URL.createObjectURL(blob);
        const baseName = file.name.replace(/\.[^/.]+$/, '');

        results.push({
          id: `${file.name}-${Date.now()}-${i}`,
          originalName: file.name,
          outputName: `${baseName}_compressed.mp4`,
          originalSize: file.size,
          outputSize: blob.size,
          blob,
          previewUrl,
        });

        await ffmpeg.deleteFile(inputName).catch(() => {});
        await ffmpeg.deleteFile(outputNameInternal).catch(() => {});
      }

      setLootItems(results);
      setProgress(100);
      playLevelUp();
    } catch (err) {
      console.error(err);
      setErrorMsg(
        'ไม่สามารถประมวลผลวิดีโอได้ กรุณาตรวจสอบว่าเบราว์เซอร์รองรับ SharedArrayBuffer และเปิด COOP/COEP headers ใน next.config.mjs แล้ว'
      );
    } finally {
      setIsCrafting(false);
    }
  };

  const handleDownloadAllZip = async () => {
    if (lootItems.length === 0) return;
    playClick();
    await downloadAsZip(
      lootItems.map((item) => ({
        filename: item.outputName,
        blob: item.blob,
      })),
      'pixelforgeth_compressed_videos.zip'
    );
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
          บีบอัดไฟล์วิดีโอเป็น MP4 (H.264/AAC) บนเบราว์เซอร์โดยไม่ส่งขึ้นเซิร์ฟเวอร์ (แนะนำขนาดไม่เกิน 250MB ต่อไฟล์)
        </p>
      </div>

      <PixelDropzone
        accept="video/*"
        acceptLabel="MP4, WebM, MOV (Max 250MB)"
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

      {isCrafting && <PixelProgressBar progress={progress} statusText={statusText} />}

      {lootItems.length > 0 && !isCrafting && (
        <section className="space-y-4">
          <div className="rpg-panel p-4 flex flex-wrap items-center justify-between gap-3 border-[#99ff88]">
            <div>
              <h2 className="font-pixel text-xs text-[#99ff88]">
                LEVEL UP! VIDEO FORGED ({lootItems.length} ITEMS)
              </h2>
              <p className="text-xs text-[#a7b1c1]">
                บีบอัดวิดีโอเสร็จสิ้น พร้อมดาวน์โหลดทีละไฟล์หรือรวม ZIP
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadAllZip}
              className="pixel-btn-gold px-4 py-2.5 text-xs sm:text-sm font-bold"
            >
              📦 เก็บยกกล่อง (ZIP)
            </button>
          </div>

          <div className="space-y-3">
            {lootItems.map((item) => (
              <LootCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}