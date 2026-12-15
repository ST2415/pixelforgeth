import type { Metadata } from 'next';
import { CompressWorkspace } from '@/components/tools/CompressWorkspace';

export const metadata: Metadata = {
  title: 'ย่อขนาดรูปภาพออนไลน์ (Compress Image) ฟรี 100% Client-Side',
  description:
    'ลดขนาดไฟล์รูปภาพ JPG, PNG, WebP ในเบราว์เซอร์โดยไม่ส่งไฟล์ขึ้นเซิร์ฟเวอร์ ปรับคุณภาพและดาวน์โหลดรวมเป็น ZIP ได้ทันที',
};

export default function CompressImagePage() {
  return <CompressWorkspace />;
}
