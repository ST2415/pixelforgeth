import type { Metadata } from 'next';
import { MergePdfWorkspace } from '@/components/tools/MergePdfWorkspace';

export const metadata: Metadata = {
  title: 'รวมไฟล์ PDF ออนไลน์ ผสานหลายไฟล์เป็นเล่มเดียว 100% Client-Side',
  description:
    'ผสานไฟล์ PDF ตั้งแต่ 2 ไฟล์ขึ้นไปตามลำดับที่เลือกให้เป็นเอกสารเล่มเดียวในเบราว์เซอร์ ไม่ส่งไฟล์ขึ้นเซิร์ฟเวอร์',
};

export default function MergePdfPage() {
  return <MergePdfWorkspace />;
}
