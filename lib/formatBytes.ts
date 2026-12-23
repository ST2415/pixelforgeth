export function formatBytes(bytes: number, decimals = 2): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const unitIndex = Math.floor(Math.log(bytes) / Math.log(k));
  const i = Math.min(sizes.length - 1, Math.max(0, unitIndex));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

export function calculateSavedPercent(originalSize: number, newSize: number): number {
  if (
    !Number.isFinite(originalSize) ||
    !Number.isFinite(newSize) ||
    originalSize <= 0
  ) {
    return 0;
  }
  return Math.round(((originalSize - newSize) / originalSize) * 100);
}
