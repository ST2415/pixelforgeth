import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, LegalSection } from '@/components/layout/LegalPage';
import { SITE_COPYRIGHT_YEAR } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'ลิขสิทธิ์และสัญญาอนุญาต (Legal & Licenses)',
  description:
    'ข้อมูลลิขสิทธิ์ สัญญาอนุญาตซอฟต์แวร์บุคคลที่สาม และเอกสารกฎหมายของ PIXELFORGETH',
};

export default function LegalPageRoute() {
  return (
    <LegalPage
      eyebrow="LEGAL & LICENSES"
      title="⚖️ ลิขสิทธิ์และสัญญาอนุญาต"
      intro="PixelForgeth ใช้ซอฟต์แวร์โอเพนซอร์สและฟอนต์ต่าง ๆ หน้านี้รวบรวมสัญญาอนุญาตและเอกสารสำคัญที่เกี่ยวข้อง"
    >
      <LegalSection title="เอกสารนโยบายและข้อกำหนด">
        <ul className="space-y-1">
          <li>
            <Link href="/privacy">นโยบายความเป็นส่วนตัว (Privacy Policy)</Link>
          </li>
          <li>
            <Link href="/licenses">สัญญาอนุญาตซอฟต์แวร์บุคคลที่สาม (Third-Party Licenses)</Link>
          </li>
          <li>
            <Link href="/terms">ข้อกำหนดการใช้งาน (Terms of Use)</Link>
          </li>
          <li>
            <a href="/legal/SECURITY.txt">นโยบายความปลอดภัย (Security Policy)</a>
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="ลิขสิทธิ์ของเว็บไซต์">
        <p>
          โค้ดส่วนหน้าเว็บไซต์ PixelForgeth เผยแพร่ภายใต้สัญญาอนุญาต{' '}
          <a href="/legal/LICENSE.txt">MIT License</a> (Copyright © {SITE_COPYRIGHT_YEAR} ST2415)
          ไฟล์ต้นฉบับและประวัติการพัฒนาเผยแพร่ที่{' '}
          <a href="https://github.com/ST2415/pixelforgeth" rel="noreferrer">
            github.com/ST2415/pixelforgeth
          </a>
        </p>
      </LegalSection>

      <LegalSection title="ซอฟต์แวร์บุคคลที่สาม">
        <p>รายการหลักที่ใช้งานหรือรวมอยู่ในเว็บไซต์:</p>
        <ul className="space-y-1">
          <li>
            <strong>@ffmpeg/core 0.13.0</strong> — GPL-2.0-or-later (เอนจิน FFmpeg WebAssembly
            สำหรับประมวลผลวิดีโอ) ดู{' '}
            <a href="/legal/FFmpeg-GPL-2.0.txt">ข้อความสัญญาอนุญาต GPL-2.0</a> และ{' '}
            <a href="/legal/FFmpeg-SOURCE-OFFER.txt">ข้อเสนอซอร์สโค้ดต้นฉบับ</a>
          </li>
          <li>
            <strong>@ffmpeg/ffmpeg 0.13.0</strong> — MIT (ตัวโหลดและ worker ของ FFmpeg)
          </li>
          <li>
            <strong>mediabunny 1.66.8</strong> — MPL-2.0 (การแปลงวิดีโอด้วย WebCodecs)
          </li>
          <li>
            <strong>pdfjs-dist 6.5.438</strong> — Apache-2.0 (การเรนเดอร์ PDF) ดู{' '}
            <a href="/legal/PDFJS-LICENSE.txt">ข้อความสัญญาอนุญาต Apache-2.0</a>
          </li>
          <li>
            <strong>pdf-lib 1.17.1</strong> — MIT (สร้าง รวม แยก และบีบอัด PDF)
          </li>
          <li>
            <strong>jszip 3.10.2</strong> — MIT หรือ GPL-3.0-or-later (ใช้ภายใต้ตัวเลือก MIT)
            สำหรับการแพ็กไฟล์ ZIP
          </li>
          <li>
            <strong>Next.js, React, React DOM, Tailwind CSS, PostCSS, TypeScript</strong> — MIT
            หรือ Apache-2.0 ตามแต่ละโครงการ
          </li>
        </ul>
        <p>
          รายการฉบับเต็มรวมถึงเวอร์ชันและหมายเหตุอยู่ใน{' '}
          <a href="/legal/THIRD_PARTY_NOTICES.txt">THIRD_PARTY_NOTICES.md</a> และหน้า{' '}
          <Link href="/licenses">สัญญาอนุญาตซอฟต์แวร์บุคคลที่สาม</Link>
        </p>
      </LegalSection>

      <LegalSection title="ฟอนต์">
        <p>ฟอนต์ทั้งหมดถูกโฮสต์เองผ่าน next/font และเผยแพร่ภายใต้ SIL Open Font License 1.1:</p>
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

      <LegalSection title="หมายเหตุเรื่อง GPL">
        <p>
          เนื่องจาก @ffmpeg/core เผยแพร่ภายใต้ GPL-2.0-or-later ไฟล์เอนจินที่ให้บริการจึงมีข้อความสัญญาอนุญาต
          และข้อเสนอซอร์สโค้ดต้นฉบับแนบไปพร้อมกัน หากคุณนำเว็บไซต์นี้ไปเผยแพร่หรือดัดแปลงต่อ
          โปรดตรวจสอบหน้าที่และข้อผูกพันตามสัญญาอนุญาต GPL และสัญญาอนุญาตอื่น ๆ ที่เกี่ยวข้อง
        </p>
        <p>
          ดูข้อมูลเพิ่มเติมได้ที่{' '}
          <a href="/legal/THIRD_PARTY_NOTICES.txt">Third-Party Notices</a>
        </p>
      </LegalSection>
    </LegalPage>
  );
}
