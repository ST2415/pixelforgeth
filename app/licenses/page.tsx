import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, LegalSection } from '@/components/layout/LegalPage';

export const metadata: Metadata = {
  title: 'สัญญาอนุญาตซอฟต์แวร์บุคคลที่สาม (Third-Party Licenses)',
  description:
    'รายการซอฟต์แวร์ เอนจิน และฟอนต์บุคคลที่สามที่ PIXELFORGETH ใช้งาน พร้อมลิงก์ข้อความสัญญาอนุญาตและข้อเสนอซอร์สโค้ด FFmpeg',
};

export default function LicensesPage() {
  return (
    <LegalPage
      eyebrow="THIRD-PARTY LICENSES"
      title="📦 สัญญาอนุญาตซอฟต์แวร์บุคคลที่สาม"
      intro="PIXELFORGETH ทำงานได้เพราะซอฟต์แวร์โอเพนซอร์สและฟอนต์จากชุมชน หน้านี้สรุปรายการหลักที่ใช้งานพร้อมช่องทางอ่านข้อความสัญญาอนุญาตฉบับเต็ม"
    >
      <LegalSection title="เอนจินและไลบรารีที่ทำงานในเบราว์เซอร์">
        <ul className="space-y-2">
          <li>
            <strong>@ffmpeg/core 0.12.10</strong> — GPL-2.0-or-later — เอนจิน FFmpeg
            WebAssembly สำหรับประมวลผลวิดีโอ ดู{' '}
            <a href="/legal/FFmpeg-GPL-2.0.txt">ข้อความสัญญาอนุญาต GPL-2.0</a> และ{' '}
            <a href="/legal/FFmpeg-SOURCE-OFFER.txt">ข้อเสนอซอร์สโค้ดต้นฉบับ</a>
          </li>
          <li>
            <strong>@ffmpeg/ffmpeg 0.12.15</strong> — MIT — ตัวโหลดและ worker ของ FFmpeg
          </li>
          <li>
            <strong>mediabunny 1.66.8</strong> — MPL-2.0 — การแปลงวิดีโอแบบเร็วด้วย WebCodecs
          </li>
          <li>
            <strong>pdfjs-dist 6.5.438</strong> — Apache-2.0 — การเรนเดอร์หน้า PDF ในเครื่องมือย่อขนาด
            PDF ดู{' '}
            <a href="/legal/PDFJS-LICENSE.txt">ข้อความสัญญาอนุญาต Apache-2.0</a>
          </li>
          <li>
            <strong>pdf-lib 1.17.1</strong> — MIT — สร้าง รวม แยก และบีบอัดไฟล์ PDF
          </li>
          <li>
            <strong>jszip 3.10.2</strong> — MIT หรือ GPL-3.0-or-later — แพ็กไฟล์ผลลัพธ์เป็น ZIP
            (โปรเจกต์นี้เลือกใช้ภายใต้ตัวเลือก MIT)
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="เฟรมเวิร์กและเครื่องมือพัฒนา">
        <ul className="space-y-1">
          <li>
            <strong>Next.js, React, React DOM, Tailwind CSS, PostCSS, Autoprefixer</strong> — MIT
          </li>
          <li>
            <strong>TypeScript</strong> — Apache-2.0
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="ฟอนต์">
        <p>
          ฟอนต์ทั้งหมดถูกโฮสต์เองผ่าน <code className="text-[#ffd780]">next/font/google</code>{' '}
          หลังขั้นตอน build และเผยแพร่ภายใต้ SIL Open Font License 1.1:
        </p>
        <ul className="space-y-1">
          <li>
            Press Start 2P —{' '}
            <a href="/legal/fonts/PressStart2P-OFL.txt">ข้อความสัญญาอนุญาต</a>
          </li>
          <li>
            IBM Plex Sans Thai —{' '}
            <a href="/legal/fonts/IBMPlexSansThai-OFL.txt">ข้อความสัญญาอนุญาต</a>
          </li>
          <li>
            Prompt — <a href="/legal/fonts/Prompt-OFL.txt">ข้อความสัญญาอนุญาต</a>
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="ข้อเสนอซอร์สโค้ด FFmpeg (GPL)">
        <p>
          เนื่องจาก <strong>@ffmpeg/core 0.12.10</strong> เผยแพร่ภายใต้ GPL-2.0-or-later
          ไฟล์เอนจินที่ให้บริการจึงมีข้อความสัญญาอนุญาตและข้อเสนอซอร์สโค้ดแนบไปพร้อมกัน
          ซอร์สโค้ดต้นฉบับของเอนจินหาได้จาก{' '}
          <a href="https://github.com/ffmpegwasm/ffmpeg.wasm" rel="noreferrer">
            โครงการ ffmpeg.wasm
          </a>{' '}
          และแพ็กเกจ{' '}
          <a
            href="https://www.npmjs.com/package/@ffmpeg/core/v/0.12.10"
            rel="noreferrer"
          >
            @ffmpeg/core 0.12.10
          </a>
          . รายละเอียดข้อเสนอเป็นลายลักษณ์อักษรอยู่ใน{' '}
          <a href="/legal/FFmpeg-SOURCE-OFFER.txt">เอกสารข้อเสนอซอร์สโค้ด</a>
        </p>
        <p>
          หากคุณนำเว็บไซต์นี้ไปเผยแพร่หรือดัดแปลงต่อ โปรดตรวจสอบหน้าที่และข้อผูกพันตามสัญญาอนุญาต
          GPL และสัญญาอนุญาตอื่น ๆ ที่เกี่ยวข้อง
        </p>
      </LegalSection>

      <LegalSection title="เอกสารฉบับเต็ม">
        <ul className="space-y-1">
          <li>
            <a href="/legal/THIRD_PARTY_NOTICES.txt">Third-Party Notices ฉบับเต็ม (Markdown)</a>
          </li>
          <li>
            <Link href="/legal">หน้าลิขสิทธิ์และเอกสารกฎหมายทั้งหมด</Link>
          </li>
          <li>
            <Link href="/privacy">นโยบายความเป็นส่วนตัว</Link>
          </li>
          <li>
            <a href="/legal/LICENSE.txt">สัญญาอนุญาต MIT ของโค้ดส่วนหน้าเว็บไซต์</a>
          </li>
        </ul>
      </LegalSection>
    </LegalPage>
  );
}
