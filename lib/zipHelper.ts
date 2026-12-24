import JSZip from 'jszip';

export interface ZippableItem {
  filename: string;
  blob: Blob;
}

const DOWNLOAD_REVOKE_DELAY_MS = 10_000;

/**
 * Makes archive entry names unique. Comparison is case-insensitive because Windows
 * and macOS extractors commonly treat `Photo.jpg` and `photo.jpg` as the same file.
 */
export function makeUniqueZipNames(names: string[]): string[] {
  const used = new Set<string>();
  return names.map((name) => {
    let finalName = name;
    let counter = 1;
    while (used.has(finalName.toLowerCase())) {
      const dotIndex = name.lastIndexOf('.');
      if (dotIndex > 0) {
        finalName = `${name.slice(0, dotIndex)}_${counter}${name.slice(dotIndex)}`;
      } else {
        finalName = `${name}_${counter}`;
      }
      counter++;
    }
    used.add(finalName.toLowerCase());
    return finalName;
  });
}

export async function downloadAsZip(items: ZippableItem[], zipFilename = 'pixelforgeth_loot.zip') {
  const zip = new JSZip();
  const names = makeUniqueZipNames(items.map((item) => item.filename));

  items.forEach((item, index) => {
    zip.file(names[index], item.blob);
  });

  const content = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(content);
  const link = document.createElement('a');
  link.href = url;
  link.download = zipFilename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), DOWNLOAD_REVOKE_DELAY_MS);
}
