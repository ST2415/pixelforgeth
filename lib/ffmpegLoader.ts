'use client';

import { FFmpeg } from '@ffmpeg/ffmpeg';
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
