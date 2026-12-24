import type { Metadata } from 'next';
import { VideoTrimWorkspace } from '@/components/tools/VideoTrimWorkspace';

export const metadata: Metadata = {
  title: 'ตัดช่วงวิดีโอออนไลน์ (Trim Video) 100% Client-Side',
  description:
    'ตัดเลือกเฉพาะช่วงเวลาที่ต้องการจากวิดีโอในเบราว์เซอร์ รองรับการตัดแบบเร็วและแบบแม่นยำโดยไม่ส่งไฟล์ขึ้นเซิร์ฟเวอร์',
};

export default function TrimVideoPage() {
  return <VideoTrimWorkspace />;
}
