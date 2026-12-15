import type { Metadata } from 'next';
import { ImageConvertWorkspace } from '@/components/tools/ImageConvertWorkspace';

export const metadata: Metadata = {
  title: 'แปลงนามสกุลรูปภาพ JPG PNG WebP ออนไลน์ 100% Client-Side',
  description: 'แปลงไฟล์รูปภาพระหว่าง JPG, PNG และ WebP ทีละหลายไฟล์ในเบราว์เซอร์ ไม่ส่งไฟล์ขึ้นเซิร์ฟเวอร์',
};

export default function ConvertImagePage() {
  return <ImageConvertWorkspace />;
}
