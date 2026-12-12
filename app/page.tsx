import type { Metadata } from 'next';
import Link from 'next/link';
import { CATEGORY_META, TOOLS_LIST, ToolCategory } from '@/lib/toolsRegistry';
import { PixelAnvilIcon } from '@/components/ui/PixelAnvilIcon';

export const metadata: Metadata = {
  title: 'PIXELFORGETH — โรงตีเหล็กจัดการไฟล์สารพัดประโยชน์ (รูปภาพ, PDF, วิดีโอ)',
  description:
    'รวมเครื่องมือย่อขนาดรูปภาพ แปลงไฟล์ รวม PDF และตัดต่อวิดีโอในธีมเกม RPG พิกเซล 16-bit ทำงานบนเบราว์เซอร์ 100% ปลอดภัยและเป็นส่วนตัว',
};

export default function HomeLobbyPage() {
  const categories: ToolCategory[] = ['image', 'pdf', 'video'];
  const activeCount = TOOLS_LIST.filter((t) => t.status === 'ACTIVE').length;

  return (
    <div className="space-y-8">
      {/* แถบสถานะโรงตีเหล็กด้านบน (RPG Quest Status Ticker) */}
      <div className="rpg-panel px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <span className="inline-block w-2.5 h-2.5 bg-[#99ff88]" />
          <span className="font-pixel text-[9px] text-[#ffd780]">GUILD NOTICE:</span>
          <span className="text-[#a7b1c1]">
            เตาหลอมพร้อมใช้งาน <strong className="text-white">{activeCount} สถานี</strong> • ไม่มีค่าใช้จ่าย ไม่จำกัดจำนวนรอบ
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-pixel text-[8px] px-2 py-0.5 bg-[#1d1f29] border border-[#36384a] text-[#7ee4e3]">
            ZERO-UPLOAD ENGINE
          </span>
        </div>
      </div>

      {/* Hero Banner ล็อบบี้โรงตีเหล็ก */}
      <section className="rpg-window p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 overflow-hidden">
        {/* หมุดโลหะพิกเซล 4 มุม */}
        <span className="w-2 h-2 bg-[#4f526b] absolute top-2.5 left-2.5" />
        <span className="w-2 h-2 bg-[#4f526b] absolute top-2.5 right-2.5" />
        <span className="w-2 h-2 bg-[#4f526b] absolute bottom-2.5 left-2.5" />
        <span className="w-2 h-2 bg-[#4f526b] absolute bottom-2.5 right-2.5" />

        <div className="space-y-3.5 text-center md:text-left relative z-10">
          <div className="inline-flex items-center gap-2 font-pixel text-[10px] px-3 py-1.5 bg-[#1d1f29] border-2 border-[#ffd780] text-[#ffd780]">
            <span>⚔️</span>
            <span>WELCOME TO THE 16-BIT FILE FORGE</span>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white leading-snug">
            เปลี่ยนงานจัดการไฟล์ที่น่าเบื่อ ให้เป็นการ{' '}
            <span className="text-[#ffd780] underline decoration-4 decoration-[#36384a] underline-offset-4">
              ตีเหล็กอัปเกรดไอเทม
            </span>
          </h1>

          <p className="text-sm sm:text-base text-[#a7b1c1] max-w-2xl leading-relaxed">
            เลือกสายอาชีพเครื่องมือที่ต้องการ ไฟล์ทั้งหมดของคุณจะถูกหลอมและประมวลผลในเบราว์เซอร์ของคุณเอง{' '}
            <span className="text-[#99ff88] font-bold">100% Client-Side</span> ไม่มีการอัปโหลดขึ้นเซิร์ฟเวอร์
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center md:justify-start gap-3">
            <Link
              href="/image/compress"
              className="pixel-btn-gold inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-bold"
            >
              <span>🔥 เข้าสู่เตาหลอมย่อขนาดรูปภาพ</span>
            </Link>
            <Link
              href="/pdf/merge"
              className="pixel-btn-secondary inline-flex items-center gap-2 px-5 py-3.5 text-sm font-bold text-[#7ee4e3]"
            >
              <span>📜 รวมไฟล์ PDF</span>
            </Link>
          </div>
        </div>

        {/* แท่นทั่งตีเหล็กพร้อมประกายไฟลอย */}
        <div className="bg-[#1d1f29] p-6 border-4 border-[#36384a] shadow-[4px_4px_0px_#111218] shrink-0 flex flex-col items-center gap-3 relative">
          {/* ประกายไฟพิกเซล */}
          <span className="w-1.5 h-1.5 bg-[#ffd780] absolute top-4 left-5 animate-ember-1" />
          <span className="w-1.5 h-1.5 bg-[#99ff88] absolute top-6 right-5 animate-ember-2" />
          <span className="w-1.5 h-1.5 bg-[#7ee4e3] absolute top-3 right-9 animate-ember-3" />

          <div className="p-2 bg-[#222431] border-2 border-[#36384a]">
            <PixelAnvilIcon size={84} animated />
          </div>

          <div className="text-center space-y-1">
            <div className="font-pixel text-[9px] text-[#99ff88] flex items-center justify-center gap-1.5">
              <span className="inline-block w-2 h-2 bg-[#99ff88]" />
              <span>FORGE ONLINE</span>
            </div>
            <div className="font-pixel text-[8px] text-[#a7b1c1]">LV.16 BLACKSMITH</div>
          </div>
        </div>
      </section>

      {/* กระดานภารกิจแยกตาม 3 สายอาชีพ */}
      {categories.map((catKey) => {
        const meta = CATEGORY_META[catKey];
        const tools = TOOLS_LIST.filter((t) => t.category === catKey);

        return (
          <section key={catKey} className="space-y-4">
            {/* แถบหัวข้อหมวดหมู่แบบ RPG Ribbon */}
            <div
              className="rpg-ribbon px-4 py-3 flex flex-wrap items-center justify-between gap-2"
              style={{ borderLeftColor: meta.color }}
            >
              <h2 className="text-base sm:text-lg font-bold flex items-center gap-2.5" style={{ color: meta.color }}>
                <span className="text-xl">{meta.icon}</span>
                <span>{meta.nameTh}</span>
              </h2>
              <div className="flex items-center gap-2">
                <span className="font-pixel text-[9px] px-2 py-1 bg-[#1d1f29] border border-[#36384a] text-[#a7b1c1]">
                  {meta.nameEn}
                </span>
              </div>
            </div>

            {/* การ์ดเลือกเครื่องมือ */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {tools.map((tool) => {
                const isLive = tool.status === 'ACTIVE';

                return (
                  <Link
                    key={tool.id}
                    href={tool.href}
                    className="rpg-quest-card p-5 flex flex-col justify-between gap-4 group"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span
                          className="font-pixel text-[8px] px-2.5 py-1 text-[#1d1f29] border border-[#111218]"
                          style={{
                            backgroundColor: isLive ? '#99ff88' : meta.color,
                          }}
                        >
                          {isLive ? '★ ' : ''}
                          {tool.badgeText}
                        </span>
                        <span className="font-pixel text-[8px] px-2 py-0.5 bg-[#1d1f29] border border-[#36384a] text-[#a7b1c1]">
                          {tool.acceptTypes}
                        </span>
                      </div>

                      <h3 className="text-base sm:text-lg font-bold text-white group-hover:text-[#ffd780] transition-colors flex items-center gap-2">
                        <span>{tool.titleTh}</span>
                      </h3>
                      <p className="font-pixel text-[9px] text-[#a7b1c1] mt-1 mb-2.5">{tool.titleEn}</p>
                      <p className="text-xs sm:text-sm text-[#a7b1c1] leading-relaxed">
                        {tool.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t-2 border-[#36384a] flex items-center justify-between text-xs font-bold">
                      <span className="text-[#ffd780] group-hover:underline">
                        {isLive ? 'เข้าสู่เตาหลอม' : 'ตรวจสอบแท่นหลอม'}
                      </span>
                      <span className="font-pixel text-[10px] text-[#ffd780] group-hover:translate-x-1 transition-transform">
                        ▶
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}