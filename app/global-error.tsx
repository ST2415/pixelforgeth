'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import './globals.css';

/** Last-resort boundary when the root layout itself fails to render. */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="th">
      <body className="flex min-h-screen items-center justify-center p-4">
        <div className="rpg-window w-full max-w-xl space-y-5 p-6 text-center sm:p-8">
          <span className="inline-block bg-[#ffd780] px-2.5 py-1 font-pixel text-[10px] text-[#1d1f29]">
            FORGE OFFLINE
          </span>
          <h1 className="text-xl font-bold text-white sm:text-2xl">⚠️ ระบบขัดข้อง</h1>
          <p className="text-sm leading-7 text-[#a7b1c1]">
            ไม่สามารถโหลดหน้าเว็บได้ในขณะนี้ ไฟล์ของคุณยังคงอยู่ในอุปกรณ์และไม่ถูกส่งออกไปที่ใด
            ลองโหลดใหม่อีกครั้ง หรือกลับไปที่หน้าแรก
          </p>
          {error.digest && (
            <p className="font-mono text-[11px] text-[#7ee4e3]">
              รหัสอ้างอิง: {error.digest}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={reset}
              className="pixel-btn-gold px-4 py-3 text-xs font-bold sm:text-sm"
            >
              🔄 ลองโหลดใหม่อีกครั้ง
            </button>
            <Link href="/" className="pixel-btn-secondary px-4 py-3 text-xs font-bold sm:text-sm">
              🏰 กลับหน้าแรก
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
