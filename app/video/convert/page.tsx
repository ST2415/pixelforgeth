import type { Metadata } from 'next';
import { ReadyToForgePlaceholder } from '@/components/ui/ReadyToForgePlaceholder';

export const metadata: Metadata = {
  title: 'แปลงวิดีโอเป็น MP3 และ GIF ออนไลน์ 100% Client-Side',
  description: 'แยกไฟล์เสียง MP3 ออกจากวิดีโอ หรือแปลงคลิปสั้นเป็นภาพเคลื่อนไหว GIF ในเบราว์เซอร์',
};

export default function ConvertVideoPage() {
  return (
    <ReadyToForgePlaceholder
      titleTh="วิดีโอเป็น MP3 / GIF"
      titleEn="VIDEO TO MP3 / GIF"
      description="สกัดเฉพาะไฟล์เสียง MP3 หรือหลอมคลิปวิดีโอสั้นให้เป็นภาพเคลื่อนไหว GIF"
      category="video"
      accept="video/mp4,video/webm"
      acceptLabel="MP4, WebM"
    />
  );
}