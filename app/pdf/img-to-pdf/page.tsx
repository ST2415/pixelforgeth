import type { Metadata } from 'next';
import { ImagesToPdfWorkspace } from '@/components/tools/ImagesToPdfWorkspace';

export const metadata: Metadata = {
  title: 'แปลงรูปภาพเป็น PDF ออนไลน์ รวมหลายรูปเป็นเล่มเดียว 100% Client-Side',
  description:
    'รวมรูปภาพ JPG, PNG, WebP หลายไฟล์เป็นเอกสาร PDF เล่มเดียวในเบราว์เซอร์ พร้อมล้าง EXIF, พิกัด GPS และ Metadata ก่อนฝังลง PDF',
};

export default function ImagesToPdfPage() {
  return <ImagesToPdfWorkspace />;
}
