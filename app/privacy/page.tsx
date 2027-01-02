import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, LegalSection } from '@/components/layout/LegalPage';
import {
  LEGAL_ADDRESS_PLACEHOLDER,
  LEGAL_CONTACTS,
  LEGAL_CONTROLLER_PLACEHOLDER,
} from '@/lib/legal';

export const metadata: Metadata = {
  title: 'นโยบายความเป็นส่วนตัว (Privacy Policy)',
  description:
    'PIXELFORGETH ประมวลผลไฟล์ทั้งหมดในเบราว์เซอร์ ไม่อัปโหลดไฟล์ ไม่มี analytics และไม่ส่งข้อมูลออกนอกเครื่อง',
};

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="PRIVACY POLICY"
      title="🛡️ นโยบายความเป็นส่วนตัว"
      intro="PixelForgeth ถูกออกแบบมาให้ทำงานในเบราว์เซอร์ของคุณทั้งหมด หน้าเว็บนี้อธิบายว่าอะไรเกิดขึ้นกับไฟล์และข้อมูลของคุณบ้าง"
    >
      <LegalSection title="1. ไฟล์ของคุณไม่ถูกอัปโหลด">
        <p>
          เมื่อคุณเลือกหรือลากไฟล์เข้ามาในเครื่องมือ ไฟล์จะถูกอ่านและประมวลผลภายในเบราว์เซอร์ของคุณเท่านั้น
          ผ่าน API มาตรฐานของเบราว์เซอร์ เช่น File, Blob, Canvas, WebAssembly และ WebCodecs
          ไฟล์ต้นฉบับและไฟล์ผลลัพธ์<strong>ไม่ถูกส่งไปยังเซิร์ฟเวอร์ของเรา</strong>
          และไม่ถูกส่งไปยังบุคคลที่สาม
        </p>
        <p>
          เมื่อคุณดาวน์โหลดผลลัพธ์ ไฟล์จะถูกสร้างและบันทึกจากเบราว์เซอร์ของคุณโดยตรง
          ข้อมูลในหน่วยความจำของแท็บจะถูกปล่อยเมื่อคุณปิดแท็บหรือรีเฟรชหน้า
        </p>
      </LegalSection>

      <LegalSection title="2. ข้อมูลที่เก็บไว้ในเบราว์เซอร์">
        <p>
          เกมในหน้าเว็บใช้ <code className="text-[#ffd780]">localStorage</code> ของเบราว์เซอร์เก็บ
          ความคืบหน้าของผู้เล่น (เลเวล ค่าประสบการณ์ จำนวนไฟล์ที่หลอม และปริมาณข้อมูลที่ประหยัดได้)
          ไว้ในอุปกรณ์ของคุณเท่านั้น เพื่อให้กลับมาเล่นต่อได้ในครั้งถัดไป รวมถึงบันทึกการตั้งค่าเสียง
          SFX (เปิด/ปิด) ของผู้เล่น
        </p>
        <p>
          คีย์ที่ใช้เก็บคือ <code className="text-[#ffd780]">pixelforgeth:save:v1</code> สำหรับความคืบหน้าเกม
          และ <code className="text-[#ffd780]">pixelforgeth:sfx:v1</code> สำหรับการตั้งค่าเสียง
          ข้อมูลเหล่านี้ไม่ได้ระบุตัวตนและไม่ถูกส่งออกจากอุปกรณ์ คุณสามารถลบได้ทุกเมื่อโดยการล้างข้อมูลเว็บไซต์
          (Site data) ของเบราว์เซอร์สำหรับเว็บนี้
        </p>
        <p>
          เราไม่ใช้คุกกี้เพื่อการติดตาม ไม่มีบัญชีผู้ใช้ ไม่มีระบบวิเคราะห์การเข้าชม (analytics)
          ไม่มีโฆษณา และไม่มี tracking pixel
        </p>
      </LegalSection>

      <LegalSection title="3. การเชื่อมต่อเครือข่าย">
        <p>
          หน้าเว็บนี้โหลดไฟล์ที่จำเป็นจากโดเมนเดียวกันเท่านั้น รวมถึงฟอนต์ที่โฮสต์เอง
          ไลบรารีของหน้าเว็บ และเอนจินประมวลผล (FFmpeg WebAssembly และ PDF.js)
          เราไม่เรียกใช้ CDN ภายนอก ฟอนต์จากบุคคลที่สาม หรือบริการวิเคราะห์ข้อมูลใด ๆ
          ในขณะทำงาน
        </p>
        <p>
          การประมวลผลไฟล์ไม่ทำให้เกิดการอัปโหลดหรือคำขอเครือข่ายที่มีเนื้อหาไฟล์ของคุณ
          อย่างไรก็ตาม ผู้ให้บริการโฮสติ้งเว็บไซต์อาจบันทึกข้อมูลการเข้าถึงหน้าเว็บตามปกติ
          (เช่น ที่อยู่ IP, ชนิดเบราว์เซอร์, URL ของหน้าและไฟล์ที่โหลด) เพื่อความปลอดภัยและการทำงานของระบบ
        </p>
      </LegalSection>

      <LegalSection title="4. ข้อมูลที่เราไม่เก็บ">
        <p>
          เราไม่ขอชื่อ อีเมล ข้อมูลบัญชี ข้อมูลการชำระเงิน หรือข้อมูลส่วนบุคคลอื่นใด
          และไม่เก็บเนื้อหาของไฟล์ที่คุณเลือกประมวลผล
        </p>
      </LegalSection>

      <LegalSection title="5. ผู้ควบคุมข้อมูลส่วนบุคคลและช่องทางติดต่อ">
        <p>
          ผู้ควบคุมข้อมูลส่วนบุคคล (Data Controller):{' '}
          <strong>{LEGAL_CONTROLLER_PLACEHOLDER}</strong>
          <br />
          ที่อยู่ติดต่อ: <strong>{LEGAL_ADDRESS_PLACEHOLDER}</strong>
        </p>
        <ul className="space-y-1">
          <li>
            คำขอใช้สิทธิหรือสอบถามเรื่องข้อมูลส่วนบุคคล:{' '}
            <a href={`mailto:${LEGAL_CONTACTS.privacy}`}>{LEGAL_CONTACTS.privacy}</a>
          </li>
          <li>
            ความช่วยเหลือด้านการใช้งาน:{' '}
            <a href={`mailto:${LEGAL_CONTACTS.support}`}>{LEGAL_CONTACTS.support}</a>
          </li>
          <li>
            แจ้งการใช้งานในทางที่ผิด (Abuse):{' '}
            <a href={`mailto:${LEGAL_CONTACTS.abuse}`}>{LEGAL_CONTACTS.abuse}</a>
          </li>
        </ul>
        <p>
          ข้อมูลผู้ควบคุมและช่องทางอีเมลด้านบนเป็นโครงร่างสำหรับการเปิดบริการ (placeholder)
          จะต้องได้รับการยืนยันก่อนประกาศใช้จริง
        </p>
      </LegalSection>

      <LegalSection title="6. การเปลี่ยนแปลงนโยบาย">
        <p>
          หากนโยบายนี้มีการเปลี่ยนแปลง เราจะปรับปรุงหน้านี้และวันที่อัปเดตล่าสุดด้านบน
          หากมีคำถามเกี่ยวกับความเป็นส่วนตัวหรือพบปัญหาด้านความปลอดภัย
          สามารถติดต่อได้ที่{' '}
          <a href={`mailto:${LEGAL_CONTACTS.privacy}`}>{LEGAL_CONTACTS.privacy}</a>{' '}
          หรือ{' '}
          <a href={`mailto:${LEGAL_CONTACTS.abuse}`}>{LEGAL_CONTACTS.abuse}</a>{' '}
          และดูวิธีรายงานช่องโหว่ได้ที่{' '}
          <Link href="/legal">หน้าลิขสิทธิ์และกฎหมาย</Link> และดู{' '}
          <Link href="/licenses">สัญญาอนุญาตซอฟต์แวร์บุคคลที่สาม</Link>
        </p>
      </LegalSection>
    </LegalPage>
  );
}
