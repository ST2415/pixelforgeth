import type { Metadata } from 'next';
import Link from 'next/link';
import { Press_Start_2P, IBM_Plex_Sans_Thai, Prompt } from 'next/font/google';
import './globals.css';
import { SoundProvider } from '@/components/context/SoundContext';
import { RpgHeader } from '@/components/layout/RpgHeader';
import { SkillSidebar } from '@/components/layout/SkillSidebar';
import { GameProvider } from '@/components/context/GameContext';
import { GameOverlays } from '@/components/game/GameOverlays';
import { PixelAmbient } from '@/components/game/PixelAmbient';
import { SITE_URL } from '@/lib/siteUrl';
import { SITE_COPYRIGHT_YEAR } from '@/lib/legal';

const pressStart2P = Press_Start_2P({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-pixel',
});

const ibmPlexSansThai = IBM_Plex_Sans_Thai({
  weight: ['400', '500', '600', '700'],
  subsets: ['thai', 'latin'],
  variable: '--font-thai',
});

const prompt = Prompt({
  weight: ['400', '600', '700'],
  subsets: ['thai', 'latin'],
  variable: '--font-prompt',
});

const siteTitle = 'PIXELFORGETH — โรงตีเหล็กจัดการไฟล์พิกเซล 100% Client-Side';
const siteDescription =
  'เว็บเครื่องมือย่อขนาดรูปภาพ แปลงไฟล์ รวม/แยก/บีบอัด PDF และตัดต่อวิดีโอในธีมเกม RPG พิกเซล 16-bit ประมวลผลในเบราว์เซอร์ ไม่ส่งเนื้อหาไฟล์ขึ้นเซิร์ฟเวอร์';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: siteTitle,
    template: '%s | PIXELFORGETH (pixelforgeth.com)',
  },
  description: siteDescription,
  applicationName: 'PIXELFORGETH',
  keywords: [
    'PIXELFORGETH',
    'ย่อขนาดรูปภาพ',
    'แปลงไฟล์รูปภาพ',
    'รวม PDF',
    'แยก PDF',
    'บีบอัด PDF',
    'ตัดต่อวิดีโอ',
    'client-side',
    'ไม่ส่งไฟล์ขึ้นเซิร์ฟเวอร์',
  ],
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml', sizes: 'any' }],
  },
  openGraph: {
    type: 'website',
    locale: 'th_TH',
    siteName: 'PIXELFORGETH',
    title: siteTitle,
    description: siteDescription,
  },
  twitter: {
    card: 'summary_large_image',
    title: siteTitle,
    description: siteDescription,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="th"
      className={`${pressStart2P.variable} ${ibmPlexSansThai.variable} ${prompt.variable}`}
    >
      <body className="min-h-screen flex flex-col selection:bg-[#ffd780] selection:text-[#1d1f29]">
        <a href="#main" className="pf-skip-link">
          ข้ามไปยังเนื้อหาหลัก
        </a>
        <SoundProvider>
          <GameProvider>
            <PixelAmbient />
            <RpgHeader />
            <div className="relative z-[1] flex-1 flex flex-col lg:flex-row max-w-[1440px] w-full mx-auto">
              <SkillSidebar />
              <main id="main" tabIndex={-1} className="flex-1 p-4 sm:p-6 lg:p-8 min-w-0">
                {children}
              </main>
            </div>
            <footer className="bg-[#222431] border-t-4 border-[#36384a] mt-12 relative z-[1]">
              <div className="h-1.5 w-full grid grid-cols-4">
                <div className="bg-[#ffd780]" />
                <div className="bg-[#42a5f5]" />
                <div className="bg-[#7ee4e3]" />
                <div className="bg-[#99ff88]" />
              </div>
              <div className="max-w-[1440px] mx-auto py-4 px-6 flex flex-col gap-3 text-xs sm:text-sm text-[#a7b1c1]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-pixel text-[10px] text-[#ffd780]">PIXELFORGETH.COM</span>
                    <span>© {SITE_COPYRIGHT_YEAR} — 16-Bit Client-Side File Forge</span>
                  </div>
                  <nav aria-label="นโยบายและกฎหมาย" className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <Link href="/privacy" className="hover:text-white hover:underline">
                      ความเป็นส่วนตัว
                    </Link>
                    <Link href="/terms" className="hover:text-white hover:underline">
                      ข้อกำหนดการใช้งาน
                    </Link>
                    <Link href="/licenses" className="hover:text-white hover:underline">
                      สัญญาอนุญาตซอฟต์แวร์
                    </Link>
                    <Link href="/legal" className="hover:text-white hover:underline">
                      ลิขสิทธิ์และกฎหมาย
                    </Link>
                  </nav>
                </div>
                <div className="flex items-center gap-2 text-[#99ff88]">
                  <span>🛡️ ไฟล์ทั้งหมดประมวลผลในเบราว์เซอร์ของคุณ ไม่มีการส่งเนื้อหาไฟล์ขึ้นเซิร์ฟเวอร์</span>
                </div>
              </div>
            </footer>
            <GameOverlays />
          </GameProvider>
        </SoundProvider>
      </body>
    </html>
  );
}