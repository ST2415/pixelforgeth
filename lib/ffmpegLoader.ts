'use client';

import { FFmpeg } from '@ffmpeg/ffmpeg';
import type { FFFSType } from '@ffmpeg/ffmpeg';
import { toBlobURL } from '@ffmpeg/util';

// The engine is copied to /public/ffmpeg by scripts/copy-ffmpeg-core.mjs.
// If the engine copy is missing, we fall back to a CDN (the worker must still be local).
const ENGINE_SOURCES = [
  '/ffmpeg',
  'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm',
];

let instance: FFmpeg | null = null;
let loading: Promise<FFmpeg> | null = null;
let progressHandler: ((ratio: number) => void) | null = null;
let logLines: string[] = [];

/** Tell the loader who wants progress updates (0 to 1). Pass null to stop. */
export function setFfmpegProgressHandler(handler: ((ratio: number) => void) | null) {
  progressHandler = handler;
}

/** The last lines FFmpeg printed. Useful to explain an error to the user. */
export function getFfmpegLog(): string {
  return logLines.join('\n');
}

export function clearFfmpegLog() {
  logLines = [];
}

// The worker must be a real URL on this site. (A path like "/ffmpeg/worker.js" would be
// turned into a file:// address by the bundler, so we build the full address ourselves.)
function workerUrl(): string {
  return new URL('/ffmpeg/worker.js', window.location.origin).href;
}

async function loadEngine(ffmpeg: FFmpeg, onStatus?: (text: string) => void) {
  let lastError: unknown = null;

  for (const base of ENGINE_SOURCES) {
    try {
      onStatus?.('กำลังปลุกเอนจิน FFmpeg ในเบราว์เซอร์...');
      const coreURL = await toBlobURL(`${base}/ffmpeg-core.js`, 'text/javascript');
      const wasmURL = await toBlobURL(`${base}/ffmpeg-core.wasm`, 'application/wasm');
      await ffmpeg.load({ classWorkerURL: workerUrl(), coreURL, wasmURL });
      return;
    } catch (err) {
      console.warn(`[ffmpeg] could not load the engine from ${base}`, err);
      lastError = err;
    }
  }
  throw lastError ?? new Error('Cannot load FFmpeg engine');
}

/** One shared FFmpeg for the whole site. The engine downloads only once. */
export function getFfmpeg(onStatus?: (text: string) => void): Promise<FFmpeg> {
  if (instance?.loaded) return Promise.resolve(instance);
  if (loading) return loading;

  loading = (async () => {
    const ffmpeg = new FFmpeg();

    ffmpeg.on('progress', ({ progress }) => {
      if (!progressHandler || !Number.isFinite(progress)) return;
      progressHandler(Math.max(0, Math.min(1, progress)));
    });
    ffmpeg.on('log', ({ message }) => {
      logLines.push(message);
      if (logLines.length > 40) logLines.shift();
    });

    await loadEngine(ffmpeg, onStatus);
    instance = ffmpeg;
    return ffmpeg;
  })();

  // If loading fails, allow a new try next time.
  loading.catch(() => {
    loading = null;
  });

  return loading;
}

/** Use after a failed command: the next call to getFfmpeg starts a clean engine. */
export function resetFfmpeg() {
  try {
    instance?.terminate();
  } catch {
    // already stopped
  }
  instance = null;
  loading = null;
}

/** Biggest video we accept. The file is read from disk piece by piece, not loaded into RAM. */
export const MAX_VIDEO_BYTES = 10 * 1024 * 1024 * 1024; // 10 GB
export const MAX_VIDEO_LABEL = '10GB';
/** From this size on we warn the user that the job will take a long time. */
export const LARGE_VIDEO_BYTES = 1024 * 1024 * 1024; // 1 GB

export interface MountedInput {
  /** Path to give to FFmpeg with -i */
  path: string;
  /** Detach the file when the job is finished. Safe to call more than once. */
  release: () => Promise<void>;
}

/**
 * Lets FFmpeg read the user's file directly from disk (WORKERFS) instead of copying
 * the whole file into memory first. This is what makes multi-GB inputs possible.
 */
export async function mountInputFile(
  ffmpeg: FFmpeg,
  file: File,
  slot: string
): Promise<MountedInput> {
  const dir = `/in_${slot}`;
  const extMatch = file.name.match(/\.[a-zA-Z0-9]{1,5}$/);
  const safeName = `input${extMatch ? extMatch[0].toLowerCase() : '.mp4'}`;
  // A plain ASCII name avoids trouble with Thai or special characters in file names.
  // new File([file]) only points to the same data, so nothing is copied.
  const renamed = new File([file], safeName, { type: file.type });

  await ffmpeg.createDir(dir);
  // 'WORKERFS' is the enum value; the enum itself is not exported at runtime by the package.
  await ffmpeg.mount('WORKERFS' as FFFSType, { files: [renamed] }, dir);

  let released = false;
  return {
    path: `${dir}/${safeName}`,
    release: async () => {
      if (released) return;
      released = true;
      await ffmpeg.unmount(dir).catch(() => {});
      await ffmpeg.deleteDir(dir).catch(() => {});
    },
  };
}

/** A clear Thai message when FFmpeg ran out of browser memory, otherwise null. */
export function explainMemoryError(log: string, err?: unknown): string | null {
  const text = `${log}\n${err instanceof Error ? `${err.name} ${err.message}` : ''}`;
  if (/out of memory|cannot enlarge memory|memory access out of bounds|RangeError|Array buffer allocation failed|OOM/i.test(text)) {
    return 'หน่วยความจำของเบราว์เซอร์ไม่พอสำหรับไฟล์ผลลัพธ์ (เอนจินเก็บไฟล์ผลลัพธ์ไว้ใน RAM ได้ราว 1.5-2GB ส่วนไฟล์ต้นฉบับใหญ่แค่ไหนก็ได้) ลองตัดให้สั้นลง ลดความกว้างวิดีโอ หรือเพิ่มค่า CRF แล้วลองใหม่';
  }
  return null;
}

/** True when the error comes from the user pressing Cancel (FFmpeg.terminate). */
export function isTerminatedError(err: unknown): boolean {
  return err instanceof Error && /terminate/i.test(err.message);
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h} ชม. ${m} นาที`;
  if (m > 0) return `${m} นาที ${s % 60} วินาที`;
  return `${s} วินาที`;
}

/** "เหลือประมาณ ..." from how long the job has run and how far it got (0 to 1). */
export function etaText(startedAtMs: number, ratio: number): string {
  if (ratio < 0.02 || ratio >= 1) return '';
  const elapsed = (performance.now() - startedAtMs) / 1000;
  return `เหลือประมาณ ${formatDuration((elapsed * (1 - ratio)) / ratio)}`;
}
