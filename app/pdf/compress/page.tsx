import type { Metadata } from 'next';
import { PdfCompressWorkspace } from '@/components/tools/PdfCompressWorkspace';

export const metadata: Metadata = {
  title: 'ย่อขนาดไฟล์ PDF ออนไลน์ (Compress PDF) ฟรี 100% Client-Side',
  description:
    'ลดขนาดไฟล์ PDF ในเบราว์เซอร์โดยไม่ส่งไฟล์ขึ้นเซิร์ฟเวอร์ ปรับระดับคุณภาพและดาวน์โหลดรวมเป็น ZIP ได้ทันที',
};

export default function CompressPdfPage() {
  return <PdfCompressWorkspace />;
}