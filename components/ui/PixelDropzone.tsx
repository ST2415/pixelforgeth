'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { PixelAnvilIcon } from './PixelAnvilIcon';
import { formatBytes } from '@/lib/formatBytes';
import { useSound } from '@/components/context/SoundContext';

interface PixelDropzoneProps {
  accept: string;
  acceptLabel: string;
  /**
   * Limits the file picker to one file. Dropped files are still passed through so
   * single-file tools can filter by type and report the files they ignored.
   */
  multiple?: boolean;
  disabled?: boolean;
  files: File[];
  onFilesSelected: (newFiles: File[]) => void;
  onRemoveFile?: (index: number) => void;
  onClearAll?: () => void;
  accentColor?: string;
}

export function PixelDropzone({
  accept,
  acceptLabel,
  multiple = true,
  disabled = false,
  files,
  onFilesSelected,
  onRemoveFile,
  onClearAll,
  accentColor = '#ffd780',
}: PixelDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const hitTimerRef = useRef<number | null>(null);
  const helpId = useId();
  const supportedId = useId();
  const [isDragging, setIsDragging] = useState(false);
  const [isHit, setIsHit] = useState(false);
  const { playClick, playHammer } = useSound();

  useEffect(() => {
    return () => {
      if (hitTimerRef.current !== null) window.clearTimeout(hitTimerRef.current);
    };
  }, []);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (disabled) {
      setIsDragging(false);
      return;
    }
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    if (disabled) return;
    setIsDragging(false);
  };

  const triggerHit = () => {
    setIsHit(true);
    if (hitTimerRef.current !== null) window.clearTimeout(hitTimerRef.current);
    hitTimerRef.current = window.setTimeout(() => {
      setIsHit(false);
      hitTimerRef.current = null;
    }, 320);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const dropped = Array.from(e.dataTransfer.files);
    if (dropped.length > 0) {
      playHammer();
      triggerHit();
      onFilesSelected(dropped);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled) {
      e.target.value = '';
      return;
    }
    if (e.target.files && e.target.files.length > 0) {
      playHammer();
      triggerHit();
      onFilesSelected(Array.from(e.target.files));
      e.target.value = '';
    }
  };

  const showDragging = isDragging && !disabled;

  return (
    <div className="space-y-4">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        aria-label={`เลือกไฟล์ (${acceptLabel})`}
        aria-describedby={`${helpId} ${supportedId}`}
        onClick={() => {
          if (disabled) return;
          playClick();
          inputRef.current?.click();
        }}
        onKeyDown={(e) => {
          if (disabled) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            playClick();
            inputRef.current?.click();
          }
        }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        style={{ '--accent': accentColor } as React.CSSProperties}
        className={`rpg-window pf-dropzone p-6 sm:p-10 text-center select-none ${
          disabled ? 'is-disabled opacity-50 cursor-not-allowed' : 'cursor-pointer'
        } ${showDragging ? 'is-dragging' : ''} ${isHit ? 'is-hit' : ''}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          aria-label={`เลือกไฟล์ (${acceptLabel})`}
          tabIndex={-1}
          onChange={handleInputChange}
          className="hidden"
        />

        <div className="flex justify-center mb-4">
          <div className="p-3 bg-[#1d1f29] border-2 border-[#36384a]">
            <PixelAnvilIcon size={showDragging ? 72 : 56} animated />
          </div>
        </div>

        <h2 className="text-lg sm:text-xl font-bold text-white mb-2">
          {showDragging ? '⚒️ ปล่อยเลย! เตาหลอมพร้อมแล้ว' : '🔥 โยนวัตถุดิบ (ไฟล์) ลงในเตาหลอม'}
        </h2>
        <p id={helpId} className="text-xs sm:text-sm text-[#a7b1c1] mb-4">
          ลากไฟล์มาวางในกล่องนี้ หรือ <span className="text-[#ffd780] underline">คลิกเพื่อเปิดกระเป๋าเลือกไฟล์</span>
        </p>

        <div
          id={supportedId}
          className="inline-flex flex-wrap items-center justify-center gap-2 bg-[#1d1f29] px-3 py-1.5 border-2 border-[#36384a]"
        >
          <span className="font-pixel text-[9px] text-[#7ee4e3]">SUPPORTED: {acceptLabel}</span>
          <span className="text-[#36384a]">|</span>
          <span className="text-xs text-[#99ff88]">🔒 ประมวลผลในเบราว์เซอร์ 100%</span>
        </div>
      </div>

      {/* รายการวัตถุดิบที่ใส่เข้าเตาหลอมแล้ว */}
      {files.length > 0 && (
        <div className="rpg-panel p-4">
          <div className="flex items-center justify-between mb-3 pb-2 border-b-2 border-[#36384a]">
            <span className="font-pixel text-[10px] text-[#ffd780]">
              RAW MATERIALS ({files.length} ITEMS)
            </span>
            {onClearAll && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => {
                  if (disabled) return;
                  playClick();
                  onClearAll();
                }}
                className="text-xs text-[#a7b1c1] hover:text-white underline disabled:opacity-40 disabled:cursor-not-allowed"
              >
                ล้างวัตถุดิบทั้งหมด
              </button>
            )}
          </div>

          <ul className="space-y-2 max-h-52 overflow-y-auto pr-1">
            {files.map((file, idx) => (
              <li
                key={`${file.name}-${idx}`}
                className="pf-item-in flex items-center justify-between gap-3 bg-[#1d1f29] px-3 py-2 border-2 border-[#36384a] text-xs sm:text-sm"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[#ffd780] shrink-0">🧱</span>
                  <span className="truncate text-white font-medium">{file.name}</span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-pixel text-[9px] text-[#a7b1c1]">
                    {formatBytes(file.size)}
                  </span>
                  {onRemoveFile && (
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        if (disabled) return;
                        playClick();
                        onRemoveFile(idx);
                      }}
                      className="px-2 py-0.5 bg-[#272937] border border-[#36384a] text-[#a7b1c1] hover:text-white hover:border-[#ffd780] disabled:opacity-40 disabled:cursor-not-allowed text-xs"
                      aria-label={`ลบไฟล์ ${file.name}`}
                    >
                      ✕
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
