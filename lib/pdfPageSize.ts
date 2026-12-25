/** PDF pages are commonly limited to 200 inches (14,400 points) on each side. */
export const PDF_MAX_PAGE_SIDE = 14400;

/**
 * Maps an image's pixel dimensions to PDF page points (1px = 1pt), scaling
 * oversized pages down uniformly so viewers and printers accept them.
 */
export function fitImagePageSize(
  width: number,
  height: number
): { width: number; height: number; scaled: boolean } {
  const w = Math.max(1, width);
  const h = Math.max(1, height);
  const scale = Math.min(1, PDF_MAX_PAGE_SIDE / w, PDF_MAX_PAGE_SIDE / h);
  if (scale >= 1) return { width: w, height: h, scaled: false };
  return { width: w * scale, height: h * scale, scaled: true };
}
