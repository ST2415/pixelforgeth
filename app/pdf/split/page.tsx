import type { Metadata } from 'next';
import { ReadyToForgePlaceholder } from '@/components/ui/ReadyToForgePlaceholder';

export const metadata: Metadata = {
  title: 'แยกหน้า PDF (Split PDF) ดึงเฉพาะหน้าที่ต้องการออนไลน์',
  description: 'เลือกแยกเฉพาะหน้าเอกสาร PDF ที่ต้องการออกมาเป็นไฟล์ใหม่บนเบราว์เซอร์ 100%',
};

export default function SplitPdfPage() {
  return (
    <ReadyToForgePlaceholder
      titleTh="แยกหน้า PDF"
      titleEn="SPLIT PDF"
      description="เลือกดึงเฉพาะหน้าเอกสารที่ต้องการออกจากไฟล์ PDF ต้นฉบับออกมาเป็นไฟล์ใหม่"
      category="pdf"
      accept="application/pdf"
      acceptLabel="PDF"
    />
  );
}