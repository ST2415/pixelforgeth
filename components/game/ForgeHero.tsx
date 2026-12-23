'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { PixelAnvilIcon } from '@/components/ui/PixelAnvilIcon';
import { useSound } from '@/components/context/SoundContext';
import { useGame } from '@/components/context/GameContext';
import { usePrefersReducedMotion } from '@/components/game/usePrefersReducedMotion';

const LINES = [
  'ยินดีต้อนรับสู่โรงตีเหล็ก! โยนไฟล์ของเจ้าเข้ามา เดี๋ยวข้าหลอมให้เล็กลงเอง',
  'ไฟล์ทุกชิ้นถูกตีในเบราว์เซอร์ของเจ้าเอง ไม่มีอะไรถูกส่งขึ้นเซิร์ฟเวอร์เลย',
  'ตีไฟล์สำเร็จเพื่อรับ XP แล้วเลื่อนขั้นเป็นช่างตีเหล็กระดับสูง! ลองกดทั่งดูสิ',
];

const SPARK_COLORS = ['#ffd780', '#ff8a4c', '#7ee4e3', '#99ff88'];

interface Spark {
  id: number;
  dx: number;
  dy: number;
  color: string;
}

function PixelSmith({ talking }: { talking: boolean }) {
  return (
    <div className={`pf-smith ${talking ? 'is-talking' : ''}`} aria-hidden="true">
      <svg width="56" height="56" viewBox="0 0 12 12" shapeRendering="crispEdges" fill="none">
        <rect x="3" y="0" width="6" height="2" fill="#8b4a2b" />
        <rect x="2" y="2" width="8" height="1" fill="#ff8a4c" />
        <rect x="3" y="3" width="6" height="3" fill="#f2c9a0" />
        <rect x="4" y="4" width="1" height="1" fill="#1d1f29" />
        <rect x="7" y="4" width="1" height="1" fill="#1d1f29" />
        <rect x="3" y="6" width="6" height="2" fill="#a7b1c1" />
        <rect x="5" y="7" width="2" height="1" fill="#8b95a5" />
        <rect x="2" y="8" width="8" height="4" fill="#4b5563" />
        <rect x="5" y="9" width="2" height="1" fill="#ffd780" />
        <rect x="1" y="8" width="1" height="3" fill="#f2c9a0" />
        <rect x="10" y="8" width="1" height="3" fill="#f2c9a0" />
      </svg>
    </div>
  );
}

export function ForgeHero() {
  const { playHammer, playClick } = useSound();
  const { level } = useGame();

  // ---- NPC dialogue (typewriter) ----
  const [lineIdx, setLineIdx] = useState(0);
  const [shown, setShown] = useState(0);
  const reduced = usePrefersReducedMotion();
  const line = LINES[lineIdx];
  const displayLength = reduced ? line.length : shown;
  const done = displayLength >= line.length;

  useEffect(() => {
    if (reduced) return;
    let i = 0;
    const timer = window.setInterval(() => {
      i += 1;
      // max() keeps the text complete if the player skipped ahead
      setShown((s) => Math.min(line.length, Math.max(s, i)));
      if (i >= line.length) window.clearInterval(timer);
    }, 28);
    return () => window.clearInterval(timer);
  }, [line, reduced]);

  const advance = () => {
    playClick();
    if (!done) {
      setShown(line.length);
    } else {
      setShown(0);
      setLineIdx((i) => (i + 1) % LINES.length);
    }
  };

  // ---- Anvil (sparks + combo) ----
  const [sparks, setSparks] = useState<Spark[]>([]);
  const [combo, setCombo] = useState(0);
  const [hit, setHit] = useState(false);
  const sparkId = useRef(0);
  const comboTimer = useRef<number | null>(null);
  const timers = useRef<Set<number>>(new Set());

  useEffect(() => {
    const list = timers.current;
    return () => {
      list.forEach((t) => window.clearTimeout(t));
      list.clear();
      if (comboTimer.current) window.clearTimeout(comboTimer.current);
    };
  }, []);

  const strike = useCallback(() => {
    playHammer();
    setCombo((c) => c + 1);
    if (comboTimer.current) window.clearTimeout(comboTimer.current);
    comboTimer.current = window.setTimeout(() => setCombo(0), 1600);

    const later = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        timers.current.delete(id);
        fn();
      }, ms);
      timers.current.add(id);
    };

    setHit(true);
    later(() => setHit(false), 170);

    const fresh: Spark[] = Array.from({ length: 8 }, (_, i) => {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.4;
      const dist = 40 + Math.random() * 50;
      return {
        id: ++sparkId.current,
        dx: Math.round(Math.cos(angle) * dist),
        dy: Math.round(Math.sin(angle) * dist),
        color: SPARK_COLORS[i % SPARK_COLORS.length],
      };
    });
    setSparks((prev) => [...prev, ...fresh]);
    const ids = new Set(fresh.map((s) => s.id));
    later(() => setSparks((prev) => prev.filter((s) => !ids.has(s.id))), 600);
  }, [playHammer]);

  return (
    <section className="rpg-window p-5 sm:p-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] items-center overflow-hidden">
      <span className="w-2 h-2 bg-[#4f526b] absolute top-2.5 left-2.5" />
      <span className="w-2 h-2 bg-[#4f526b] absolute top-2.5 right-2.5" />
      <span className="w-2 h-2 bg-[#4f526b] absolute bottom-2.5 left-2.5" />
      <span className="w-2 h-2 bg-[#4f526b] absolute bottom-2.5 right-2.5" />

      <div className="space-y-4 relative z-10 min-w-0">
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

        {/* NPC dialogue box */}
        <button type="button" className="pf-dialog" onClick={advance}>
          <PixelSmith talking={!done} />
          <div className="flex-1 min-w-0">
            <span className="mb-2 block text-xs font-bold text-[#ffd780]">ช่างตีเหล็กเฒ่า</span>
            <span className="sr-only">{line}</span>
            <span className="pf-dialog-text block" aria-hidden="true">
              {line.slice(0, displayLength)}
              {!done && <span className="animate-pixel-cursor text-[#ffd780]">▌</span>}
            </span>
          </div>
          <span className="pf-dialog-next font-pixel text-[10px] text-[#ffd780]" aria-hidden="true">
            {done ? '▼' : ''}
          </span>
        </button>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            href="/image/compress"
            onClick={playClick}
            className="pixel-btn-gold inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-bold"
          >
            🔥 เข้าสู่เตาหลอมย่อขนาดรูปภาพ
          </Link>
          <Link
            href="/pdf/merge"
            onClick={playClick}
            className="pixel-btn-secondary inline-flex items-center gap-2 px-5 py-3.5 text-sm font-bold text-[#7ee4e3]"
          >
            📜 รวมไฟล์ PDF
          </Link>
        </div>
      </div>

      {/* Interactive anvil */}
      <div className="pf-anvil-box mx-auto">
        <button
          type="button"
          className={`pf-anvil-btn ${hit ? 'is-hit' : ''}`}
          onClick={strike}
          aria-label="ตีทั่งเล่น (มีเสียงและเอฟเฟกต์)"
        >
          {sparks.map((s) => (
            <span
              key={s.id}
              className="pf-spark"
              style={
                {
                  '--dx': `${s.dx}px`,
                  '--dy': `${s.dy}px`,
                  backgroundColor: s.color,
                } as React.CSSProperties
              }
            />
          ))}
          <div className="pf-anvil-art p-2 bg-[#222431] border-2 border-[#36384a]">
            <PixelAnvilIcon size={96} animated={combo === 0} />
          </div>
        </button>

        <div className="h-4 flex items-center">
          {combo >= 2 && (
            <span className={`font-pixel text-[9px] pf-combo ${combo >= 8 ? 'is-hot' : ''}`}>
              COMBO x{combo}
              {combo >= 8 ? '!' : ''}
            </span>
          )}
        </div>

        <div className="text-center space-y-1">
          <div className="font-pixel text-[9px] text-[#99ff88] flex items-center justify-center gap-1.5">
            <span className="inline-block w-2 h-2 bg-[#99ff88]" />
            <span>FORGE ONLINE</span>
          </div>
          <div className="font-pixel text-[8px] text-[#a7b1c1]">LV.{level.level}</div>
          <div className="text-[11px] text-[#a7b1c1]">{level.title}</div>
        </div>
      </div>
    </section>
  );
}
