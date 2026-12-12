'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CATEGORY_META, TOOLS_LIST, ToolCategory } from '@/lib/toolsRegistry';
import { useSound } from '@/components/context/SoundContext';

export function SkillSidebar() {
  const pathname = usePathname();
  const { playHover, playClick } = useSound();
  const [hoveredHref, setHoveredHref] = useState<string | null>(null);

  const categories: ToolCategory[] = ['image', 'pdf', 'video'];

  return (
    <aside className="w-full lg:w-72 shrink-0 bg-[#222431] border-b-4 lg:border-b-0 lg:border-r-4 border-[#36384a]">
      <nav aria-label="Skill Tree Navigation" className="p-4 space-y-4">
        {/* ปุ่มกลับล็อบบี้หลัก */}
        <Link
          href="/"
          onMouseEnter={() => {
            setHoveredHref('/');
            playHover();
          }}
          onMouseLeave={() => setHoveredHref(null)}
          onClick={playClick}
          className={`flex items-center justify-between gap-3 px-3.5 py-3 border-2 transition-colors ${
            pathname === '/'
              ? 'bg-[#272937] border-[#ffd780] text-[#ffd780]'
              : 'bg-[#1d1f29] border-[#36384a] text-white hover:border-[#ffd780]'
          }`}
        >
          <span className="flex items-center gap-2.5 font-bold text-sm min-w-0">
            <span
              className={`font-pixel text-[10px] text-[#ffd780] shrink-0 ${
                pathname === '/' || hoveredHref === '/' ? 'animate-pixel-cursor opacity-100' : 'opacity-0'
              }`}
            >
              ▶
            </span>
            <span className="truncate">🏰 ล็อบบี้โรงตีเหล็ก</span>
          </span>
          <span className="font-pixel text-[8px] px-1.5 py-0.5 bg-[#222431] border border-[#36384a] text-[#a7b1c1] shrink-0">
            HOME
          </span>
        </Link>

        {/* 3 สายอาชีพ */}
        <div className="flex lg:flex-col gap-3.5 overflow-x-auto pb-2 lg:pb-0">
          {categories.map((catKey) => {
            const meta = CATEGORY_META[catKey];
            const catTools = TOOLS_LIST.filter((t) => t.category === catKey);

            return (
              <div
                key={catKey}
                className="min-w-[260px] lg:min-w-0 bg-[#1d1f29] border-2 border-[#36384a] p-3 space-y-2.5"
              >
                <div
                  className="flex items-center justify-between gap-2 pb-2 border-b-2 border-[#36384a]"
                  style={{ borderBottomColor: `${meta.color}55` }}
                >
                  <span className="text-xs font-bold flex items-center gap-2" style={{ color: meta.color }}>
                    <span>{meta.icon}</span>
                    <span>{meta.nameTh}</span>
                  </span>
                </div>

                <ul className="space-y-1.5">
                  {catTools.map((tool) => {
                    const isActive = pathname === tool.href;
                    const isHovered = hoveredHref === tool.href;

                    return (
                      <li key={tool.id}>
                        <Link
                          href={tool.href}
                          onMouseEnter={() => {
                            setHoveredHref(tool.href);
                            playHover();
                          }}
                          onMouseLeave={() => setHoveredHref(null)}
                          onClick={playClick}
                          className={`flex items-center justify-between gap-2 px-2.5 py-2 text-xs sm:text-sm border-2 transition-colors ${
                            isActive
                              ? 'bg-[#272937] border-[#ffd780] text-[#ffd780] font-bold'
                              : 'border-transparent text-[#a7b1c1] hover:text-white hover:bg-[#272937]'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span
                              className={`font-pixel text-[9px] text-[#ffd780] shrink-0 ${
                                isActive || isHovered ? 'animate-pixel-cursor opacity-100' : 'opacity-0'
                              }`}
                            >
                              ▶
                            </span>
                            <span className="truncate">{tool.titleTh}</span>
                          </span>

                          {tool.status === 'ACTIVE' ? (
                            <span className="font-pixel text-[7px] px-1.5 py-0.5 bg-[#99ff88] text-[#1d1f29] shrink-0">
                              LIVE
                            </span>
                          ) : (
                            <span className="font-pixel text-[7px] px-1.5 py-0.5 bg-[#272937] border border-[#36384a] text-[#a7b1c1] shrink-0">
                              SOON
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </nav>
    </aside>
  );
}