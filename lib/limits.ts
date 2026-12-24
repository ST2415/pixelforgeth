import type { InputKind } from '@/lib/inputLimits';

/** Maximum number of files accepted in one run. Single-file tools enforce 1 in their handlers. */
export const MAX_BATCH_FILES: Record<InputKind, number> = {
  image: 50,
  pdf: 50,
  video: 50,
};

/** Splitting one PDF into thousands of blobs at once can exhaust browser memory. */
export const MAX_PDF_SPLIT_OUTPUT_FILES = 200;

export function maxBatchFilesLabel(kind: InputKind): string {
  return `${MAX_BATCH_FILES[kind]} ไฟล์/รอบ`;
}

export interface BatchPartition<T> {
  accepted: T[];
  rejected: T[];
  message: string | null;
}

/** Caps incoming files so the total queued for one run never exceeds the kind's limit. */
export function partitionByBatchLimit<T>(
  incoming: T[],
  existingCount: number,
  kind: InputKind
): BatchPartition<T> {
  const limit = MAX_BATCH_FILES[kind];
  const safeExisting = Math.max(0, existingCount);
  const room = Math.max(0, limit - safeExisting);

  if (incoming.length <= room) {
    return { accepted: incoming, rejected: [], message: null };
  }

  const accepted = incoming.slice(0, room);
  const rejected = incoming.slice(room);
  return {
    accepted,
    rejected,
    message: `รองรับสูงสุด ${limit} ไฟล์ต่อรอบ (มีอยู่แล้ว ${safeExisting} ไฟล์) — ข้ามไฟล์ส่วนเกิน ${rejected.length} ไฟล์`,
  };
}

/** Visible notice for single-file tools when more than one file is dropped or chosen. */
export function singleFileNotice(): string {
  return 'เครื่องมือนี้รองรับครั้งละ 1 ไฟล์ — ใช้ไฟล์แรกที่เลือก';
}
