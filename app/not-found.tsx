import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'ไม่พบหน้านี้ (404)',
  description: 'ไม่พบหน้าที่คุณกำลังมองหาใน PixelForgeth',
};

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl py-8">
      <div className="rpg-window space-y-5 p-6 text-center sm:p-8">
        <span className="inline-block bg-[#7ee4e3] px-2.5 py-1 font-pixel text-[10px] text-[#1d1f29]">
          404 • LOST IN THE DUNGEON
        </span>
        <h1 className="text-xl font-bold text-white sm:text-2xl">🗺️ ไม่พบหน้านี้</h1>
        <p className="text-sm leading-7 text-[#a7b1c1]">
          เส้นทางที่คุณตามหาอาจถูกย้ายหรือไม่มีอยู่ในปราสาทแห่งนี้
          กลับไปที่ล็อบบี้เพื่อเลือกเครื่องมือหลอมไฟล์ใหม่
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link href="/" className="pixel-btn-gold px-4 py-3 text-xs font-bold sm:text-sm">
            🏰 กลับล็อบบี้
          </Link>
        </div>
      </div>
    </div>
  );
}
