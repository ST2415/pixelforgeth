import type { Metadata } from 'next';
import { PdfSplitWorkspace } from '@/components/tools/PdfSplitWorkspace';

export const metadata: Metadata = {
  title: 'แยกหน้า PDF ออนไลน์ ดึงเฉพาะหน้าที่ต้องการ 100% Client-Side',
  description: 'แยกทุกหน้า ดึงเฉพาะหน้า หรือแบ่งเอกสาร PDF เป็นเล่มย่อยในเบราว์เซอร์ ไม่ส่งไฟล์ขึ้นเซิร์ฟเวอร์',
};

export default function SplitPdfPage() {
  return <PdfSplitWorkspace />;
}
