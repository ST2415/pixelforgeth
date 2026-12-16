import React from 'react';
import { formatBytes } from '@/lib/formatBytes';
import { LARGE_VIDEO_BYTES } from '@/lib/ffmpegLoader';
import { ToolNotice } from '@/components/ui/ToolNotice';

/** Shown when a chosen video is big, so nobody is surprised by the waiting time. */
export function LargeVideoNotice({ files }: { files: File[] }) {
  const biggest = files.reduce((max, f) => Math.max(max, f.size), 0);
  if (biggest < LARGE_VIDEO_BYTES) return null;

  return (
    <ToolNotice tone="info">
      ไฟล์ใหญ่ ({formatBytes(biggest)}): ระบบอ่านไฟล์จากดิสก์ทีละส่วนจึงไม่กิน RAM แต่การประมวลผลในเบราว์เซอร์ช้ากว่าโปรแกรมบนเครื่อง
      หลายเท่า อาจใช้เวลาเป็นชั่วโมง กรุณาเปิดแท็บนี้ทิ้งไว้และอย่าให้เครื่องเข้าโหมดสลีป
      หากต้องการเร็วที่สุด ให้ใช้ &quot;ตัดวิดีโอแบบเร็ว&quot; หรือสกัดเสียง MP3 เพราะไม่ต้องเข้ารหัสภาพใหม่
    </ToolNotice>
  );
}
