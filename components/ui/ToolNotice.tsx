import React from 'react';

interface ToolNoticeProps {
  tone?: 'warn' | 'info';
  children: React.ReactNode;
}

export function ToolNotice({ tone = 'warn', children }: ToolNoticeProps) {
  const isWarn = tone === 'warn';
  return (
    <div
      role={isWarn ? 'alert' : 'status'}
      className={`rpg-panel p-4 text-xs sm:text-sm ${
        isWarn ? 'border-[#ffd780] text-[#ffd780]' : 'border-[#7ee4e3] text-[#7ee4e3]'
      }`}
    >
      {isWarn ? '⚠️ ' : '🛡️ '}
      {children}
    </div>
  );
}
