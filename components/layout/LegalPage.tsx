import React from 'react';
import { LEGAL_REVISION_DATE } from '@/lib/legal';

interface LegalPageProps {
  eyebrow: string;
  title: string;
  intro: string;
  updated?: string;
  children: React.ReactNode;
}

/** Shared layout for the public privacy, terms and licensing pages. */
export function LegalPage({
  eyebrow,
  title,
  intro,
  updated = LEGAL_REVISION_DATE,
  children,
}: LegalPageProps) {
  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <header className="rpg-panel p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="bg-[#7ee4e3] px-2.5 py-1 font-pixel text-[10px] text-[#1d1f29]">
            {eyebrow}
          </span>
          <span className="bg-[#99ff88] px-2.5 py-1 font-pixel text-[10px] text-[#1d1f29]">
            100% CLIENT-SIDE
          </span>
        </div>
        <h1 className="mt-2 text-xl font-bold text-white sm:text-2xl">{title}</h1>
        <p className="mt-1 text-sm leading-7 text-[#a7b1c1]">{intro}</p>
        <p className="mt-2 text-[11px] text-[#a7b1c1]">อัปเดตล่าสุด: {updated}</p>
      </header>

      <div className="rpg-window space-y-6 p-5 text-xs leading-7 text-[#c9d1de] sm:p-7 sm:text-sm">
        {children}
      </div>
    </article>
  );
}

export function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2 border-b-2 border-[#36384a] pb-5 last:border-b-0 last:pb-0">
      <h2 className="text-sm font-bold text-[#ffd780] sm:text-base">{title}</h2>
      <div className="space-y-2 [&_a]:text-[#7ee4e3] [&_a]:underline [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-white">
        {children}
      </div>
    </section>
  );
}
