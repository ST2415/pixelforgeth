import type { Metadata } from 'next';
import { ReadyToForgePlaceholder } from '@/components/ui/ReadyToForgePlaceholder';

export const metadata: Metadata = {
  title: 'ปรับขนาดรูปภาพ (Resize Image) และลบข้อมูล EXIF ออนไลน์',
  description: 'ย่อขยายความกว้างและความสูงของรูปภาพ พร้อมลบข้อมูลพิกัด GPS และข้อมูลกล้องออก 100%',
};

export default function ResizeImagePage() {
  return (
    <ReadyToForgePlaceholder
      titleTh="ปรับขนาดรูปภาพ & ล้าง EXIF"
      titleEn="RESIZE & STRIP EXIF"
      description="กำหนดขนาดความกว้าง-ความสูงตามต้องการ พร้อมล้างข้อมูลสถานที่ GPS ออกจากไฟล์ภาพ"
      category="image"
      accept="image/jpeg,image/png,image/webp"
      acceptLabel="JPG, PNG, WebP"
    />
  );
}