'use client';

// Turbo mode: transcode video with the browser's own encoder (WebCodecs).
// It can use the graphics card or a hardware video chip, so it is many times faster
// than the FFmpeg WebAssembly engine, which runs on a single CPU thread.
// If the browser cannot do the job, the caller falls back to FFmpeg.

// The library is loaded only when a job starts, so it does not slow down the page itself.
import type { Conversion, Quality } from 'mediabunny';

type MediaBunny = typeof import('mediabunny');

/** Turbo cannot handle this file or this browser. The caller should use FFmpeg instead. */
export class TurboUnsupportedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TurboUnsupportedError';
  }
}

export interface TurboOptions {
  /** Longest allowed width in pixels. 0 keeps the original size. */
  maxWidth: number;
  /** Same scale as x264 CRF (18 = very sharp, 36 = very small). Turned into a quality level. */
  crf: number;
  /** Optional: keep only this part of the video (seconds). */
  trim?: { start: number; end: number };
  /** ratio 0..1, seconds of video processed so far, and speed (1 = real time). */
  onProgress?: (ratio: number, processedSec: number, speed: number) => void;
}

export interface TurboResult {
  blob: Blob;
  extension: 'mp4' | 'webm';
  codecLabel: string;
  width: number;
  height: number;
  /** Length of the video that was processed, in seconds */
  durationSec: number;
  /** Wall-clock seconds the job took */
  elapsedSec: number;
}

export interface TurboJob {
  promise: Promise<TurboResult>;
  cancel: () => void;
}

/**
 * Turbo keeps the encoded output in memory until the job finishes, so very large
 * inputs are sent to FFmpeg instead. FFmpeg still keeps its output in memory, but
 * gives a clear memory error instead of risking an OOM crash on multi-GB inputs.
 */
export const TURBO_MAX_INPUT_BYTES = 512 * 1024 * 1024; // 512 MB

/** True when the browser has the WebCodecs video encoder and decoder. */
export function isTurboSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof VideoEncoder !== 'undefined' &&
    typeof VideoDecoder !== 'undefined'
  );
}

function qualityFromCrf(mb: MediaBunny, crf: number): Quality {
  if (crf <= 20) return mb.QUALITY_VERY_HIGH;
  if (crf <= 24) return mb.QUALITY_HIGH;
  if (crf <= 28) return mb.QUALITY_MEDIUM;
  if (crf <= 32) return mb.QUALITY_LOW;
  return mb.QUALITY_VERY_LOW;
}

const even = (n: number) => Math.max(2, Math.floor(n / 2) * 2);

export function startTurboTranscode(file: File, options: TurboOptions): TurboJob {
  let cancelled = false;
  let conversion: Conversion | null = null;

  const throwIfCancelled = () => {
    if (cancelled) throw new Error('Turbo cancelled');
  };

  const run = async (): Promise<TurboResult> => {
    if (!isTurboSupported()) throw new TurboUnsupportedError('WebCodecs is not available');

    const startedAt = performance.now();
    const mb = await import('mediabunny');
    const {
      ALL_FORMATS,
      BlobSource,
      BufferTarget,
      Conversion: ConversionClass,
      Input,
      Mp4OutputFormat,
      Output,
      WebMOutputFormat,
      getFirstEncodableVideoCodec,
    } = mb;
    throwIfCancelled();
    // BlobSource reads the file piece by piece, so multi-GB files never fill the memory.
    const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });

    const videoTrack = await input.getPrimaryVideoTrack();
    throwIfCancelled();
    if (!videoTrack) throw new TurboUnsupportedError('No video track found');
    if (!(await videoTrack.canDecode())) {
      throw new TurboUnsupportedError('This browser cannot decode the video format');
    }
    throwIfCancelled();

    // Target size: never larger than the source, and both sides must be even numbers.
    const srcW = videoTrack.displayWidth;
    const srcH = videoTrack.displayHeight;
    const scale = options.maxWidth > 0 && srcW > options.maxWidth ? options.maxWidth / srcW : 1;
    const width = even(srcW * scale);
    const height = even(srcH * scale);

    const quality = qualityFromCrf(mb, options.crf);

    // H.264 in MP4 plays everywhere. If the browser cannot encode it, use VP9 or AV1 in WebM.
    const codec = await getFirstEncodableVideoCodec(['avc', 'vp9', 'av1'], { width, height, quality });
    throwIfCancelled();
    if (!codec) throw new TurboUnsupportedError('This browser cannot encode video');
    const useMp4 = codec === 'avc';

    // Long 60 fps videos cost twice the work of 30 fps. Phones and cameras rarely need more.
    let frameRate: number | undefined;
    try {
      const stats = await videoTrack.computePacketStats(100);
      if (stats.averagePacketRate > 31) frameRate = 30;
    } catch {
      // unknown frame rate: keep the original
    }
    throwIfCancelled();

    const trim = options.trim;
    const durationSec = trim ? trim.end - trim.start : await input.computeDuration();
    throwIfCancelled();

    const output = new Output({
      format: useMp4 ? new Mp4OutputFormat({ fastStart: 'in-memory' }) : new WebMOutputFormat(),
      target: new BufferTarget(),
    });

    conversion = await ConversionClass.init({
      input,
      output,
      trim,
      video: { width, height, fit: 'fill', codec, quality, frameRate, forceTranscode: true },
    });
    if (cancelled) {
      await conversion.cancel().catch(() => {});
      throw new Error('Turbo cancelled');
    }

    if (!conversion.isValid) {
      const reason = conversion.discardedTracks.map((t) => t.reason).join(', ');
      throw new TurboUnsupportedError(`Cannot convert this file (${reason || 'unknown reason'})`);
    }

    const convStart = performance.now();
    conversion.onProgress = (ratio, processedSec) => {
      if (cancelled) return;
      const elapsed = (performance.now() - convStart) / 1000;
      options.onProgress?.(ratio, processedSec, elapsed > 0 ? processedSec / elapsed : 0);
    };

    throwIfCancelled();
    await conversion.execute();
    throwIfCancelled();

    const buffer = (output.target as InstanceType<MediaBunny['BufferTarget']>).buffer;
    if (!buffer) throw new Error('Turbo produced no output');

    return {
      blob: new Blob([buffer], { type: useMp4 ? 'video/mp4' : 'video/webm' }),
      extension: useMp4 ? 'mp4' : 'webm',
      codecLabel: { avc: 'H.264', vp9: 'VP9', av1: 'AV1' }[codec as 'avc' | 'vp9' | 'av1'] ?? codec,
      width,
      height,
      durationSec,
      elapsedSec: (performance.now() - startedAt) / 1000,
    };
  };

  return {
    promise: run(),
    cancel: () => {
      cancelled = true;
      void conversion?.cancel().catch(() => {});
    },
  };
}
