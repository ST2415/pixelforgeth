import type { Metadata } from 'next';
import { VideoCompressWorkspace } from '@/components/tools/VideoCompressWorkspace';

export const metadata: Metadata = {
  title: 'ย่อขนาดวิดีโอออนไลน์ (Compress Video) MP4 บนเบราว์เซอร์ 100%',
  description:
    'ลดขนาดไฟล์วิดีโอในเบราว์เซอร์ด้วย FFmpeg แบบ 100% Client-Side ไม่ส่งไฟล์ขึ้นเซิร์ฟเวอร์ ปรับความละเอียดและระดับการบีบอัดได้ทันที',
};

export default function CompressVideoPage() {
  return <VideoCompressWorkspace />;
}