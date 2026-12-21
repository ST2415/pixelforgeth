'use client';

import { useEffect } from 'react';
import Link from 'next/link';

/** Catches errors thrown while rendering a page, without taking down the app shell. */
export default function ErrorPage({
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
    <div className="mx-auto max-w-2xl py-8">
      <div className="rpg-window space-y-5 p-6 text-center sm:p-8">
        <span className="inline-block bg-[#ffd780] px-2.5 py-1 font-pixel text-[10px] text-[#1d1f29]">
          FORGE JAMMED
        </span>
        <h1 className="text-xl font-bold text-white sm:text-2xl">⚠️ เตาหลอมขัดข้อง</h1>
        <p className="text-sm leading-7 text-[#a7b1c1]">
          เกิดข้อผิดพลาดไม่คาดคิดในหน้านี้ ไฟล์ของคุณยังคงอยู่ในอุปกรณ์และไม่ถูกส่งออกไปที่ใด
          คุณสามารถลองหลอมใหม่อีกครั้ง หรือกลับไปเริ่มที่ล็อบบี้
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
            🔥 ลองหลอมใหม่อีกครั้ง
          </button>
          <Link href="/" className="pixel-btn-secondary px-4 py-3 text-xs font-bold sm:text-sm">
            🏰 กลับล็อบบี้
          </Link>
        </div>
      </div>
    </div>
  );
}
