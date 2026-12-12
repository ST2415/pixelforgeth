import type { Metadata } from 'next';
import { ReadyToForgePlaceholder } from '@/components/ui/ReadyToForgePlaceholder';

export const metadata: Metadata = {
  title: 'แปลงนามสกุลรูปภาพ (Convert Image) JPG, PNG, WebP ออนไลน์',
  description: 'แปลงไฟล์รูปภาพข้ามไปมาระหว่าง JPG, PNG และ WebP บนเบราว์เซอร์ 100% ปลอดภัย รวดเร็ว',
};

export default function ConvertImagePage() {
  return (
    <ReadyToForgePlaceholder
      titleTh="แปลงนามสกุลรูปภาพ"
      titleEn="CONVERT IMAGE"
      description="หลอมเปลี่ยนนามสกุลไฟล์ภาพข้ามไปมาระหว่าง JPG, PNG และ WebP ได้ทันทีในเบราว์เซอร์"
      category="image"
      accept="image/jpeg,image/png,image/webp"
      acceptLabel="JPG, PNG, WebP"
    />
  );
}