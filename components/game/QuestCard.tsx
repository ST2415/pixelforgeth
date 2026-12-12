'use client';

import React from 'react';
import Link from 'next/link';
import type { ToolItem } from '@/lib/toolsRegistry';
import { useSound } from '@/components/context/SoundContext';

interface QuestCardProps {
  tool: ToolItem;
  color: string;
  index: number;
}

export function QuestCard({ tool, color, index }: QuestCardProps) {
  const { playHover, playClick } = useSound();
  const isLive = tool.status === 'ACTIVE';

  return (
    <Link
      href={tool.href}
      onMouseEnter={playHover}
      onClick={playClick}
      style={{ '--i': index, '--cat': color } as React.CSSProperties}
      className={`rpg-quest-card pf-pop group ${isLive ? 'is-live' : 'is-ready'}`}
    >
      {!isLive && <span className="pf-construction" aria-hidden="true" />}

      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <span
            className="font-pixel text-[8px] px-2.5 py-1 text-[#1d1f29] border border-[#111218]"
            style={{ backgroundColor: isLive ? '#99ff88' : color }}
          >
            {isLive ? '★ ' : ''}
            {tool.badgeText}
          </span>
          <span className="font-pixel text-[8px] px-2 py-0.5 bg-[#1d1f29] border border-[#36384a] text-[#a7b1c1]">
            {tool.acceptTypes}
          </span>
        </div>

        <h3 className="text-base sm:text-lg font-bold text-white group-hover:text-[#ffd780] transition-colors">
          {tool.titleTh}
        </h3>
        <p className="font-pixel text-[9px] text-[#a7b1c1] mt-1 mb-2.5">{tool.titleEn}</p>
        <p className="text-xs sm:text-sm text-[#a7b1c1] leading-relaxed">{tool.description}</p>
      </div>

      <div className="pt-3 border-t-2 border-[#36384a] flex items-center justify-between text-xs font-bold">
        <span className="text-[#ffd780]">{isLive ? 'เข้าสู่เตาหลอม' : 'ตรวจสอบแท่นหลอม'}</span>
        <span className="font-pixel text-[10px] text-[#ffd780] group-hover:translate-x-1 transition-transform">
          ▶
        </span>
      </div>
    </Link>
  );
}
