/** Frees blob preview URLs when results are replaced or the user leaves the page. */
export function revokePreviewUrls(items: { previewUrl?: string }[]) {
  items.forEach((item) => {
    if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
  });
}
