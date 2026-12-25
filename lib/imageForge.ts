import { MAX_CANVAS_PIXELS, MAX_CANVAS_PIXELS_LABEL, MAX_IMAGE_SIDE } from '@/lib/inputLimits';

export type OutputMime = 'image/jpeg' | 'image/png' | 'image/webp';

export const MIME_EXT: Record<OutputMime, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export const MIME_LABEL: Record<OutputMime, string> = {
  'image/jpeg': 'JPG',
  'image/png': 'PNG',
  'image/webp': 'WebP',
};

export class ForgeImageError extends Error {}

export function baseName(fileName: string): string {
  return fileName.replace(/\.[^/.]+$/, '');
}

export function fileExt(fileName: string): string {
  const match = fileName.toLowerCase().match(/\.([a-z0-9]+)$/);
  return match ? match[1] : '';
}

const GENERIC_BINARY_MIMES = new Set(['', 'application/octet-stream', 'binary/octet-stream']);
const IMAGE_FILE_EXT_RE = /\.(jpe?g|png|webp|gif|bmp|avif|svg|tiff?|heic|heif)$/i;

/** The image format we can write, if the input is a known JPG/PNG/WebP; otherwise null. */
export function knownImageMime(file: Pick<File, 'type' | 'name'>): OutputMime | null {
  const type = file.type.trim().toLowerCase();
  if (type === 'image/jpeg' || type === 'image/jpg' || type === 'image/pjpeg') return 'image/jpeg';
  if (type === 'image/png' || type === 'image/x-png') return 'image/png';
  if (type === 'image/webp') return 'image/webp';
  if (GENERIC_BINARY_MIMES.has(type)) {
    if (/\.jpe?g$/i.test(file.name)) return 'image/jpeg';
    if (/\.png$/i.test(file.name)) return 'image/png';
    if (/\.webp$/i.test(file.name)) return 'image/webp';
  }
  return null;
}

/** True for any browser image type, including files whose MIME type is missing or generic. */
export function isImageFile(file: Pick<File, 'type' | 'name'>): boolean {
  const type = file.type.trim().toLowerCase();
  if (type.startsWith('image/')) return true;
  return GENERIC_BINARY_MIMES.has(type) && IMAGE_FILE_EXT_RE.test(file.name);
}

/** True for the JPG/PNG/WebP inputs whose format Compress can keep unchanged. */
export function isSupportedImageFile(file: Pick<File, 'type' | 'name'>): boolean {
  return knownImageMime(file) !== null;
}

/** The output format that matches the input file. Unknown formats become PNG. */
export function sameFormatMime(file: Pick<File, 'type' | 'name'>): OutputMime {
  return knownImageMime(file) ?? 'image/png';
}

/** A short source-format label for notes, for example JPG, GIF or SVG. */
export function imageFormatLabel(file: Pick<File, 'type' | 'name'>): string {
  const known = knownImageMime(file);
  if (known) return MIME_LABEL[known];
  const type = file.type.trim().toLowerCase();
  if (type.startsWith('image/')) {
    const subtype = type.slice('image/'.length).split('+')[0];
    if (subtype) return subtype.toUpperCase();
  }
  const ext = fileExt(file.name);
  return ext ? ext.toUpperCase() : 'IMAGE';
}

/** Shared limit check for result dimensions used by Canvas output and the resize preview. */
export function imageDimensionsError(width: number, height: number): string | null {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width < 1 || height < 1) {
    return 'ขนาดผลลัพธ์ไม่ถูกต้อง กรุณาตรวจสอบค่าความกว้างและความสูง';
  }
  if (width > MAX_IMAGE_SIDE || height > MAX_IMAGE_SIDE) {
    return `ขนาดผลลัพธ์ ${width}×${height}px ใหญ่เกินไป (สูงสุด ${MAX_IMAGE_SIDE}px ต่อด้าน)`;
  }
  if (width * height > MAX_CANVAS_PIXELS) {
    return `ขนาดผลลัพธ์ ${width}×${height}px (${(width * height).toLocaleString('en-US')} พิกเซล) เกินขีดจำกัด ${MAX_CANVAS_PIXELS_LABEL} ลองลดขนาดภาพลงก่อน`;
  }
  return null;
}

export function loadImage(file: File): Promise<{ img: HTMLImageElement; release: () => void }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, release: () => URL.revokeObjectURL(url) });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new ForgeImageError(`เบราว์เซอร์เปิดไฟล์ "${file.name}" ไม่ได้ (อาจเป็นไฟล์เสียหรือฟอร์แมตที่ไม่รองรับ เช่น HEIC)`));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: OutputMime, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new ForgeImageError('สร้างไฟล์ภาพไม่สำเร็จ (ภาพอาจใหญ่เกินกว่าที่เบราว์เซอร์รองรับ)'));
          return;
        }
        // Some browsers (for example Safari) cannot write WebP and quietly return PNG.
        if (blob.type !== mime) {
          reject(
            new ForgeImageError(
              `เบราว์เซอร์นี้สร้างไฟล์ ${MIME_LABEL[mime]} ไม่ได้ กรุณาเลือกฟอร์แมตอื่น`
            )
          );
          return;
        }
        resolve(blob);
      },
      mime,
      quality
    );
  });
}

export interface ForgeImageResult {
  blob: Blob;
  width: number;
  height: number;
  sourceWidth: number;
  sourceHeight: number;
}

/**
 * Draws the image on a fresh canvas and saves it. Drawing on a new canvas
 * drops all metadata (EXIF, GPS, camera info), so the new file is clean.
 */
export async function forgeImage(
  file: File,
  options: {
    mime: OutputMime;
    quality: number; // 0 to 1, used for JPG and WebP
    resolveSize?: (sourceWidth: number, sourceHeight: number) => { width: number; height: number };
  }
): Promise<ForgeImageResult> {
  const { img, release } = await loadImage(file);

  try {
    const sourceWidth = img.naturalWidth || img.width;
    const sourceHeight = img.naturalHeight || img.height;
    const target = options.resolveSize
      ? options.resolveSize(sourceWidth, sourceHeight)
      : { width: sourceWidth, height: sourceHeight };

    if (!Number.isFinite(target.width) || !Number.isFinite(target.height)) {
      throw new ForgeImageError('ขนาดผลลัพธ์ไม่ถูกต้อง กรุณาตรวจสอบค่าความกว้างและความสูง');
    }
    const width = Math.max(1, Math.round(target.width));
    const height = Math.max(1, Math.round(target.height));

    const limitError = imageDimensionsError(width, height);
    if (limitError) throw new ForgeImageError(limitError);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    try {
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new ForgeImageError('เบราว์เซอร์ไม่รองรับ Canvas');

      // JPG has no transparency, so paint white first (otherwise it turns black).
      if (options.mime === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, width, height);

      const blob = await canvasToBlob(canvas, options.mime, options.quality);
      return { blob, width, height, sourceWidth, sourceHeight };
    } finally {
      // Free the canvas backing store right away instead of waiting for GC;
      // batches of large images can otherwise keep a lot of memory allocated.
      canvas.width = 0;
      canvas.height = 0;
    }
  } finally {
    release();
  }
}

/** Width and height of an image file, or null if the browser cannot open it. */
export async function readImageSize(file: File): Promise<{ width: number; height: number } | null> {
  try {
    const { img, release } = await loadImage(file);
    const size = { width: img.naturalWidth || img.width, height: img.naturalHeight || img.height };
    release();
    return size;
  } catch {
    return null;
  }
}
