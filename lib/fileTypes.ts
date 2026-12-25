/** File-picker filters shared by the PDF and video workspaces. */
export const PDF_ACCEPT = 'application/pdf,.pdf';
export const VIDEO_ACCEPT = 'video/*,.mp4,.webm,.mov,.mkv,.avi,.m4v';

const VIDEO_FILE_EXT_RE = /\.(mp4|webm|mov|mkv|avi|m4v)$/i;

/** True for PDFs, including files whose browser MIME type is missing or generic. */
export function isPdfFile(file: Pick<File, 'type' | 'name'>): boolean {
  const type = file.type.trim().toLowerCase();
  return type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
}

/** True for videos, including files whose browser MIME type is missing or generic. */
export function isVideoFile(file: Pick<File, 'type' | 'name'>): boolean {
  const type = file.type.trim().toLowerCase();
  return type.startsWith('video/') || VIDEO_FILE_EXT_RE.test(file.name);
}
