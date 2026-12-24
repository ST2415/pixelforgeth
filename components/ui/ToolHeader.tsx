import React from 'react';
import { CATEGORY_META, getToolById } from '@/lib/toolsRegistry';

interface ToolHeaderProps {
  /** Stable id from lib/toolsRegistry.ts; category, title and description come from there. */
  toolId: string;
  /** Small badge on the right, for example "100% CLIENT-SIDE". */
  badge?: string;
  badgeColor?: string;
}

export function ToolHeader({
  toolId,
  badge = '100% CLIENT-SIDE',
  badgeColor = '#99ff88',
}: ToolHeaderProps) {
  const tool = getToolById(toolId);
  if (!tool) {
    throw new Error(`Unknown tool id: ${toolId}`);
  }

  const meta = CATEGORY_META[tool.category];

  return (
    <div className="rpg-panel p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <span
          className="font-pixel text-[10px] px-2.5 py-1 text-[#1d1f29]"
          style={{ backgroundColor: meta.color }}
        >
          {meta.nameEn}
        </span>
        <span
          className="font-pixel text-[10px] px-2.5 py-1 text-[#1d1f29]"
          style={{ backgroundColor: badgeColor }}
        >
          {badge}
        </span>
      </div>
      <h1 className="text-xl sm:text-2xl font-bold text-white mt-2">
        {meta.icon} {tool.titleTh}{' '}
        <span className="font-pixel text-xs text-[#a7b1c1] ml-1">({tool.titleEn})</span>
      </h1>
      <p className="text-sm text-[#a7b1c1] mt-1">{tool.description}</p>
    </div>
  );
}
