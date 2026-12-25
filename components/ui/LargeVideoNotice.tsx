import React from 'react';
import { formatBytes } from '@/lib/formatBytes';
import { LARGE_VIDEO_BYTES } from '@/lib/inputLimits';
import { ToolNotice } from '@/components/ui/ToolNotice';

/** Shown when a chosen video is big, so nobody is surprised by the waiting time. */
export function LargeVideoNotice({ files }: { files: File[] }) {
  const biggest = files.reduce((max, f) => Math.max(max, f.size), 0);
  if (biggest < LARGE_VIDEO_BYTES) return null;

  return (
    <ToolNotice tone="info">
      ไฟล์ใหญ่ ({formatBytes(biggest)}): ระบบอ่านไฟล์ต้นฉบับจากดิสก์ทีละส่วน แต่ไฟล์ผลลัพธ์ต้องเก็บไว้ในหน่วยความจำของเบราว์เซอร์
      การประมวลผลจึงช้ากว่าโปรแกรมบนเครื่องหลายเท่า อาจใช้เวลาเป็นชั่วโมง กรุณาเปิดแท็บนี้ทิ้งไว้และอย่าให้เครื่องเข้าโหมดสลีป
      ไฟล์ที่ใหญ่เกิน 512MB จะข้ามโหมด Turbo และใช้ FFmpeg โดยอัตโนมัติ; หากต้องการเร็วที่สุด ให้ใช้ &quot;ตัดวิดีโอแบบเร็ว&quot; หรือสกัดเสียง MP3 เพราะไม่ต้องเข้ารหัสภาพใหม่
    </ToolNotice>
  );
}
