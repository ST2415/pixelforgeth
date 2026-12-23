'use client';

import { FFmpeg } from '@ffmpeg/ffmpeg';
import type { FFFSType } from '@ffmpeg/ffmpeg';
import { getAssetManifest } from '@/lib/assetManifest';
import { formatClock, formatDuration } from '@/lib/timeFormat';

export { formatDuration };

// The engine is copied to /public/ffmpeg/<hash> by scripts/copy-ffmpeg-core.mjs
// (run by npm install / npm run dev / npm run build through postinstall, predev, prebuild).
// The current hash comes from public/asset-manifest.json, with an unversioned fallback.
// Everything is served from this site, so nothing is fetched from a third-party CDN.

let instance: FFmpeg | null = null;
let pendingInstance: FFmpeg | null = null;
let loading: Promise<FFmpeg> | null = null;
let loadGeneration = 0;
let progressHandler: ((ratio: number) => void) | null = null;
let logLines: string[] = [];

export interface FfmpegStats {
  frame: number | null;
  fps: number | null;
  /** How much of the video FFmpeg has already processed, in seconds */
  processedSec: number;
  /** Length of the input in seconds, when FFmpeg knows it */
  durationSec: number | null;
  /** 1 = real time, 0.1 = ten times slower than playing the video */
  speed: number | null;
}

let jobDurationSec: number | null = null;
let latestStats: FfmpegStats | null = null;
let lastRatio = 0;

function toSeconds(h: string, m: string, s: string): number {
  return Number(h) * 3600 + Number(m) * 60 + Number(s);
}

/** Reads FFmpeg's own status lines (frame=... time=... speed=...) from its log. */
function readLogLine(message: string) {
  const dur = message.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
  if (dur && jobDurationSec === null) jobDurationSec = toSeconds(dur[1], dur[2], dur[3]);

  const t = message.match(/time=\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
  if (!t) return;

  const frame = message.match(/frame=\s*(\d+)/);
  const fps = message.match(/fps=\s*([\d.]+)/);
  const speed = message.match(/speed=\s*([\d.]+)x/);
  latestStats = {
    frame: frame ? Number(frame[1]) : null,
    fps: fps ? Number(fps[1]) : null,
    processedSec: toSeconds(t[1], t[2], t[3]),
    durationSec: jobDurationSec,
    speed: speed ? Number(speed[1]) : null,
  };

  // Some videos give no progress events (unknown length). The log still tells us the time.
  if (progressHandler) {
    if (jobDurationSec && jobDurationSec > 0) {
      lastRatio = Math.max(lastRatio, Math.min(1, latestStats.processedSec / jobDurationSec));
    }
    progressHandler(lastRatio);
  }
}

/**
 * Tell the loader who wants progress updates (0 to 1). Pass null to stop.
 * Returns a cleanup that stops updates only while this handler is still active,
 * so a finishing old job cannot clear a newer job's progress handler.
 */
export function setFfmpegProgressHandler(
  handler: ((ratio: number) => void) | null
): () => void {
  progressHandler = handler;
  return () => {
    if (progressHandler === handler) progressHandler = null;
  };
}

/** The last lines FFmpeg printed. Useful to explain an error to the user. */
export function getFfmpegLog(): string {
  return logLines.join('\n');
}

export function clearFfmpegLog() {
  logLines = [];
  jobDurationSec = null;
  latestStats = null;
  lastRatio = 0;
}

// The worker must be a real URL on this site. (A path like "/ffmpeg/worker.js" would be
// turned into a file:// address by the bundler, so we build the full address ourselves.)
function workerUrl(base: string): string {
  return new URL(`${base}/worker.js`, window.location.origin).href;
}

/** The engine could not start. `missing` lists files that were not found on the server. */
export class FfmpegEngineError extends Error {
  missing: string[];
  constructor(message: string, missing: string[] = []) {
    super(message);
    this.name = 'FfmpegEngineError';
    this.missing = missing;
  }
}

const ENGINE_LOAD_TIMEOUT_MS = 120_000;
// The worker is always loaded from this site, so these files must exist under the resolved asset base.
function workerFiles(base: string): string[] {
  return [`${base}/worker.js`, `${base}/const.js`, `${base}/errors.js`];
}

async function fileExists(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, { method: 'HEAD', cache: 'no-store' });
    const type = res.headers.get('content-type') ?? '';
    return res.ok && !/text\/html/i.test(type);
  } catch {
    return false;
  }
}

/** Downloads a file and turns it into a blob: address. Fails clearly when the file is missing. */
async function downloadAsBlobUrl(url: string, mime: string): Promise<string> {
  const res = await fetch(url);
  const type = res.headers.get('content-type') ?? '';
  if (!res.ok || /text\/html/i.test(type)) {
    throw new Error(`Cannot download ${url} (HTTP ${res.status})`);
  }
  return URL.createObjectURL(new Blob([await res.arrayBuffer()], { type: mime }));
}

async function loadEngine(ffmpeg: FFmpeg, onStatus?: (text: string) => void) {
  const { ffmpegBase } = await getAssetManifest();

  // Without the worker files the browser waits forever and shows no error,
  // so we check them first and say clearly what is missing.
  const checks = await Promise.all(
    workerFiles(ffmpegBase).map(async (f) => ((await fileExists(f)) ? null : f))
  );
  const missingWorker = checks.filter((f): f is string => f !== null);
  if (missingWorker.length > 0) {
    throw new FfmpegEngineError('FFmpeg worker files are missing', missingWorker);
  }

  let coreURL: string | null = null;
  let wasmURL: string | null = null;
  try {
    onStatus?.('กำลังปลุกเอนจิน FFmpeg ในเบราว์เซอร์...');
    coreURL = await downloadAsBlobUrl(`${ffmpegBase}/ffmpeg-core.js`, 'text/javascript');
    wasmURL = await downloadAsBlobUrl(`${ffmpegBase}/ffmpeg-core.wasm`, 'application/wasm');

    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        ffmpeg.terminate();
        reject(new FfmpegEngineError('FFmpeg engine took too long to start'));
      }, ENGINE_LOAD_TIMEOUT_MS);
    });
    try {
      await Promise.race([
        ffmpeg.load({ classWorkerURL: workerUrl(ffmpegBase), coreURL, wasmURL }),
        timeout,
      ]);
    } finally {
      clearTimeout(timer);
    }
    return;
  } catch (err) {
    console.warn('[ffmpeg] could not load the engine', err);
    if (err instanceof FfmpegEngineError) throw err;
  } finally {
    if (coreURL) URL.revokeObjectURL(coreURL);
    if (wasmURL) URL.revokeObjectURL(wasmURL);
  }

  throw new FfmpegEngineError('FFmpeg engine files are missing', [
    `${ffmpegBase}/ffmpeg-core.js`,
    `${ffmpegBase}/ffmpeg-core.wasm`,
  ]);
}

/** A clear Thai message when the engine could not start, otherwise null. */
export function explainEngineError(err: unknown): string | null {
  if (!(err instanceof FfmpegEngineError)) return null;
  if (err.missing.length > 0) {
    return `ไม่พบไฟล์เอนจินวิดีโอบนเซิร์ฟเวอร์: ${err.missing.join(', ')} — รัน npm install (หรือ npm run postinstall) เพื่อคัดลอกไฟล์ แล้วรีสตาร์ต dev server จากนั้นรีเฟรชหน้านี้`;
  }
  return 'เอนจิน FFmpeg เริ่มทำงานไม่สำเร็จภายใน 2 นาที ตรวจสอบว่ามีไฟล์ใต้ public/ffmpeg/<hash> และ public/asset-manifest.json ครบ แล้วรีเฟรชหน้าและลองใหม่';
}

/** One shared FFmpeg for the whole site. The engine downloads only once. */
export function getFfmpeg(onStatus?: (text: string) => void): Promise<FFmpeg> {
  if (instance?.loaded) return Promise.resolve(instance);
  if (loading) return loading;

  const generation = loadGeneration;
  const request = (async () => {
    const ffmpeg = new FFmpeg();
    pendingInstance = ffmpeg;

    ffmpeg.on('progress', ({ progress }) => {
      if (!progressHandler || !Number.isFinite(progress)) return;
      lastRatio = Math.max(lastRatio, Math.max(0, Math.min(1, progress)));
      progressHandler(lastRatio);
    });
    ffmpeg.on('log', ({ message }) => {
      logLines.push(message);
      if (logLines.length > 40) logLines.shift();
      readLogLine(message);
    });

    try {
      await loadEngine(ffmpeg, onStatus);
    } catch (err) {
      try {
        ffmpeg.terminate();
      } catch {
        // already stopped
      }
      if (generation !== loadGeneration) throw new Error('FFmpeg engine load cancelled');
      throw err;
    } finally {
      if (pendingInstance === ffmpeg) pendingInstance = null;
    }

    // resetFfmpeg() may have been called while the engine was loading (Cancel/unmount).
    if (generation !== loadGeneration) {
      try {
        ffmpeg.terminate();
      } catch {
        // already stopped
      }
      throw new Error('FFmpeg engine load cancelled');
    }

    instance = ffmpeg;
    return ffmpeg;
  })();

  loading = request;
  // If loading fails, allow a new try next time (but never clear a newer request).
  request.catch(() => {
    if (loading === request) loading = null;
  });

  return request;
}

/** Use after a failed command: the next call to getFfmpeg starts a clean engine. */
export function resetFfmpeg() {
  loadGeneration += 1;
  try {
    pendingInstance?.terminate();
  } catch {
    // already stopped
  }
  pendingInstance = null;

  try {
    instance?.terminate();
  } catch {
    // already stopped
  }
  instance = null;
  loading = null;
}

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

/** True when the error only means the user pressed Cancel (FFmpeg.terminate or a canceled conversion). */
export function isTerminatedError(err: unknown): boolean {
  return err instanceof Error && /terminate|cancel/i.test(`${err.name} ${err.message}`);
}



/** One line that shows FFmpeg is really working, e.g. "เฟรม 1,234 · 2.1 fps · ถึง 0:41 จาก 12:30 · 0.07×". */
export function statsText(): string {
  const st = latestStats;
  if (!st) return '';
  const parts: string[] = [];
  if (st.frame !== null) parts.push(`เฟรม ${st.frame.toLocaleString('en-US')}`);
  if (st.fps !== null) parts.push(`${st.fps} fps`);
  parts.push(
    st.durationSec
      ? `ประมวลผลถึง ${formatClock(st.processedSec)} จาก ${formatClock(st.durationSec)}`
      : `ประมวลผลถึง ${formatClock(st.processedSec)}`
  );
  if (st.speed !== null) parts.push(`ความเร็ว ${st.speed}×`);
  return parts.join(' · ');
}

/** "เหลือประมาณ ..." plus the live status line. */
export function etaText(startedAtMs: number, ratio: number): string {
  const st = latestStats;
  let eta = '';
  if (st && st.durationSec && st.speed && st.speed > 0 && ratio < 1) {
    // FFmpeg's own speed is the most exact guide
    eta = `เหลือประมาณ ${formatDuration((st.durationSec - st.processedSec) / st.speed)}`;
  } else if (ratio >= 0.02 && ratio < 1) {
    const elapsed = (performance.now() - startedAtMs) / 1000;
    eta = `เหลือประมาณ ${formatDuration((elapsed * (1 - ratio)) / ratio)}`;
  }
  const live = statsText();
  return [eta, live].filter(Boolean).join(' • ');
}

/** Starts downloading and preparing the engine in the background, so it is ready when needed. */
export function warmUpFfmpeg() {
  getFfmpeg().catch(() => {
    // The real job will show the error if this still fails later.
  });
}
