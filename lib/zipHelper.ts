import JSZip from 'jszip';

export interface ZippableItem {
  filename: string;
  blob: Blob;
}

export async function downloadAsZip(items: ZippableItem[], zipFilename = 'pixelforgeth_loot.zip') {
  const zip = new JSZip();
  const usedNames = new Set<string>();

  items.forEach((item) => {
    let finalName = item.filename;
    let counter = 1;
    while (usedNames.has(finalName)) {
      const dotIndex = item.filename.lastIndexOf('.');
      if (dotIndex !== -1) {
        finalName = `${item.filename.slice(0, dotIndex)}_${counter}${item.filename.slice(dotIndex)}`;
      } else {
        finalName = `${item.filename}_${counter}`;
      }
      counter++;
    }
    usedNames.add(finalName);
    zip.file(finalName, item.blob);
  });

  const content = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(content);
  const link = document.createElement('a');
  link.href = url;
  link.download = zipFilename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}