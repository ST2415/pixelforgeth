import { describe, expect, it } from 'vitest';
import {
  FfmpegEngineError,
  explainFfmpegFailure,
  explainMemoryError,
} from '@/lib/ffmpegErrors';

describe('explainFfmpegFailure', () => {
  it('explains a missing FFmpeg engine without exposing internal paths or setup commands', () => {
    const err = new FfmpegEngineError('missing', ['/ffmpeg/hash/ffmpeg-core.wasm']);
    const message = explainFfmpegFailure('', err);

    expect(message).toContain('เอนจินวิดีโอไม่พร้อมใช้งาน');
    expect(message).not.toContain('/ffmpeg/hash/ffmpeg-core.wasm');
    expect(message).not.toContain('npm install');
    expect(message).not.toContain('public/');
    expect(message).not.toContain('asset-manifest');
  });

  it('detects browser out-of-memory errors', () => {
    const message = explainFfmpegFailure('', new RangeError('Array buffer allocation failed'));

    expect(message).toContain('หน่วยความจำ');
    expect(explainMemoryError('out of memory', new Error('OOM'))).toBeTruthy();
  });

  it('classifies common FFmpeg command errors', () => {
    expect(explainFfmpegFailure('moov atom not found')).toContain('อ่านไฟล์วิดีโอนี้ไม่ได้');
    expect(
      explainFfmpegFailure('Output file #0 does not contain any stream', undefined, {
        missingStream: 'ไม่มีแทร็กเสียง',
      })
    ).toBe('ไม่มีแทร็กเสียง');
    expect(explainFfmpegFailure('Output file is empty, nothing was encoded')).toContain(
      'ไม่มีข้อมูลให้ประมวลผล'
    );
    expect(explainFfmpegFailure('width not divisible by 2')).toContain('เลขคี่');
  });

  it('reads failure details from the thrown error as well as the log', () => {
    expect(explainFfmpegFailure('', new Error('FFmpeg produced empty output'))).toContain(
      'ไม่มีข้อมูลให้ประมวลผล'
    );
    expect(explainFfmpegFailure('', new Error('empty-output'))).toContain(
      'ไม่มีข้อมูลให้ประมวลผล'
    );
  });

  it('reports engine startup failures separately from missing files', () => {
    const message = explainFfmpegFailure('', new FfmpegEngineError('FFmpeg engine could not start'));

    expect(message).toContain('เริ่มทำงานไม่สำเร็จ');
    expect(message).not.toContain('npm install');
  });

  it('uses the provided fallback when nothing matches', () => {
    expect(explainFfmpegFailure('something unusual', undefined, { fallback: 'ลองใหม่' })).toBe(
      'ลองใหม่'
    );
    expect(explainFfmpegFailure('something unusual')).toContain('ประมวลผลวิดีโอไม่สำเร็จ');
  });
});
