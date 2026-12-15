import type { Metadata } from 'next';
import { ImageResizeWorkspace } from '@/components/tools/ImageResizeWorkspace';

export const metadata: Metadata = {
  title: 'ปรับขนาดรูปภาพและล้างข้อมูล EXIF ออนไลน์ 100% Client-Side',
  description: 'ย่อหรือขยายรูปภาพตามต้องการ พร้อมล้างพิกัด GPS และข้อมูลกล้องออกจากไฟล์ในเบราว์เซอร์ของคุณ',
};

export default function ResizeImagePage() {
  return <ImageResizeWorkspace />;
}
