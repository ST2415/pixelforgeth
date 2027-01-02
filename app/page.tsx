import type { Metadata } from 'next';
import { CATEGORY_META, TOOLS_LIST, ToolCategory } from '@/lib/toolsRegistry';
import { ForgeHero } from '@/components/game/ForgeHero';
import { QuestLog } from '@/components/game/QuestLog';
import { QuestCard } from '@/components/game/QuestCard';

export const metadata: Metadata = {
  title: 'PIXELFORGETH — โรงตีเหล็กจัดการไฟล์สารพัดประโยชน์ (รูปภาพ, PDF, วิดีโอ)',
  description:
    'รวมเครื่องมือย่อขนาดรูปภาพ แปลงไฟล์ รวม PDF และตัดต่อวิดีโอในธีมเกม RPG พิกเซล 16-bit ทำงานบนเบราว์เซอร์ของคุณ ไม่ส่งเนื้อหาไฟล์ขึ้นเซิร์ฟเวอร์',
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

      <ForgeHero />

      <QuestLog />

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

            {/* Tool cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {tools.map((tool, index) => (
                <QuestCard key={tool.id} tool={tool} color={meta.color} index={index} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}