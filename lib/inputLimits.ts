import { formatBytes } from '@/lib/formatBytes';

export type InputKind = 'image' | 'pdf' | 'video';

/** Inputs accepted by the shared image pipeline (also the browser canvas limit). */
export const MAX_IMAGE_BYTES = 50 * 1024 * 1024; // 50 MB
export const MAX_IMAGE_LABEL = '50MB';
export const MAX_IMAGE_SIDE = 16384;
/** Canvas allocations above this many pixels risk filling mobile memory and crashing the tab. */
export const MAX_CANVAS_PIXELS = 100_000_000;
export const MAX_CANVAS_PIXELS_LABEL = '100 ล้านพิกเซล';

/** PDFs are loaded into memory as a whole by pdf-lib / pdf.js. */
export const MAX_PDF_BYTES = 200 * 1024 * 1024; // 200 MB
export const MAX_PDF_LABEL = '200MB';

/** Videos are read from disk in chunks, so they can be much larger. */
export const MAX_VIDEO_BYTES = 10 * 1024 * 1024 * 1024; // 10 GB
export const MAX_VIDEO_LABEL = '10GB';
/** From this size on we warn the user that the job will take a long time. */
export const LARGE_VIDEO_BYTES = 1024 * 1024 * 1024; // 1 GB

const LIMITS: Record<InputKind, { bytes: number; label: string }> = {
  image: { bytes: MAX_IMAGE_BYTES, label: MAX_IMAGE_LABEL },
  pdf: { bytes: MAX_PDF_BYTES, label: MAX_PDF_LABEL },
  video: { bytes: MAX_VIDEO_BYTES, label: MAX_VIDEO_LABEL },
};

export type FileSizeInfo = { name: string; size: number };

/** The size policy for each kind of input, used by the UI and the README. */
export function getInputLimit(kind: InputKind): { bytes: number; label: string } {
  return LIMITS[kind];
}

export function exceedsInputLimit(file: Pick<FileSizeInfo, 'size'>, kind: InputKind): boolean {
  return file.size > LIMITS[kind].bytes;
}

export function inputTooLargeMessage(
  file: Pick<FileSizeInfo, 'name' | 'size'>,
  kind: InputKind
): string {
  return `ไฟล์ "${file.name}" (${formatBytes(file.size)}) ใหญ่เกิน ${LIMITS[kind].label} ที่รองรับ`;
}

/** Splits selected files into accepted ones and one Thai error message per rejected file. */
export function partitionByInputLimit<T extends FileSizeInfo>(
  files: T[],
  kind: InputKind
): { accepted: T[]; rejected: T[]; messages: string[] } {
  const accepted: T[] = [];
  const rejected: T[] = [];

  for (const file of files) {
    if (exceedsInputLimit(file, kind)) rejected.push(file);
    else accepted.push(file);
  }

  return {
    accepted,
    rejected,
    messages: rejected.map((file) => inputTooLargeMessage(file, kind)),
  };
}
