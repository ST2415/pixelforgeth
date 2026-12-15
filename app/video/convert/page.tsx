import type { Metadata } from 'next';
import { VideoConvertWorkspace } from '@/components/tools/VideoConvertWorkspace';

export const metadata: Metadata = {
  title: 'แปลงวิดีโอเป็น MP3 และ GIF ออนไลน์ 100% Client-Side',
  description: 'แยกไฟล์เสียง MP3 ออกจากวิดีโอ หรือแปลงคลิปสั้นเป็นภาพเคลื่อนไหว GIF ในเบราว์เซอร์',
};

export default function ConvertVideoPage() {
  return <VideoConvertWorkspace />;
}
