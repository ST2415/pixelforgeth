/** User-facing explanations for FFmpeg engine, memory and command failures. */

/** The engine could not start. `missing` lists files that were not found on the server. */
export class FfmpegEngineError extends Error {
  missing: string[];
  constructor(message: string, missing: string[] = []) {
    super(message);
    this.name = 'FfmpegEngineError';
    this.missing = missing;
  }
}

/** A clear Thai message when the engine could not start, otherwise null. */
export function explainEngineError(err: unknown): string | null {
  if (!(err instanceof FfmpegEngineError)) return null;
  if (err.missing.length > 0) {
    return `ไม่พบไฟล์เอนจินวิดีโอบนเซิร์ฟเวอร์: ${err.missing.join(', ')} — รัน npm install (หรือ npm run postinstall) เพื่อคัดลอกไฟล์ แล้วรีสตาร์ต dev server จากนั้นรีเฟรชหน้านี้`;
  }
  return 'เอนจิน FFmpeg เริ่มทำงานไม่สำเร็จ (อาจดาวน์โหลดไฟล์ไม่ครบ เบราว์เซอร์ไม่รองรับ WebAssembly หรือใช้เวลานานเกิน 2 นาที) ตรวจสอบการเชื่อมต่อและไฟล์ใต้ public/ffmpeg/<hash> กับ public/asset-manifest.json แล้วรีเฟรชหน้าและลองใหม่';
}

/** Reads an unknown thrown value as text for error classification. */
function errorText(err: unknown): string {
  if (err instanceof Error) return `${err.name} ${err.message}`;
  if (typeof err === 'string') return err;
  return '';
}

/** A clear Thai message when FFmpeg ran out of browser memory, otherwise null. */
export function explainMemoryError(log: string, err?: unknown): string | null {
  const text = `${log}\n${errorText(err)}`;
  if (
    /out of memory|cannot enlarge memory|memory access out of bounds|RangeError|Array buffer allocation failed|OOM/i.test(
      text
    )
  ) {
    return 'หน่วยความจำของเบราว์เซอร์ไม่พอสำหรับไฟล์ผลลัพธ์ (เอนจินเก็บไฟล์ผลลัพธ์ไว้ใน RAM ได้ราว 1.5-2GB ส่วนไฟล์ต้นฉบับใหญ่แค่ไหนก็ได้) ลองตัดให้สั้นลง ลดความกว้างวิดีโอ หรือเพิ่มค่า CRF แล้วลองใหม่';
  }
  return null;
}

export interface FfmpegFailureMessages {
  /** Message used when no known failure pattern matched. */
  fallback?: string;
  /** Message for an unreadable or unsupported input file. */
  corrupt?: string;
  /** Message for a file with no audio/video stream needed by the tool. */
  missingStream?: string;
  /** Message for a successful command that produced no usable output. */
  emptyOutput?: string;
}

const EMPTY_OUTPUT_PATTERN =
  /output file is empty|nothing was written into output file|nothing was encoded|empty[- ]output/i;
const MISSING_STREAM_PATTERN =
  /does not contain any stream|matches no streams|could not find codec parameters.*stream/i;
const ODD_DIMENSIONS_PATTERN = /(?:width|height) not divisible by 2/i;
const CORRUPT_INPUT_PATTERN =
  /invalid data found|moov atom not found|could not find codec|unknown decoder|format .* detected only with low score|error opening input/i;

/**
 * Turns an FFmpeg failure into one Thai message that is useful to the user.
 * Checks the engine and memory explainers first, then common FFmpeg command errors.
 */
export function explainFfmpegFailure(
  log: string,
  err?: unknown,
  messages: FfmpegFailureMessages = {}
): string {
  const engineMessage = explainEngineError(err);
  if (engineMessage) return engineMessage;

  const memoryMessage = explainMemoryError(log, err);
  if (memoryMessage) return memoryMessage;

  // FFmpeg's log usually has the reason, but errors raised by our own code (for example
  // "empty output") only carry it in the Error message.
  const details = `${log}\n${errorText(err)}`;

  if (EMPTY_OUTPUT_PATTERN.test(details)) {
    return (
      messages.emptyOutput ??
      'ไม่มีข้อมูลให้ประมวลผล ช่วงเวลาที่เลือกอาจอยู่นอกความยาววิดีโอหรือไฟล์เสียหาย'
    );
  }
  if (MISSING_STREAM_PATTERN.test(details)) {
    return messages.missingStream ?? 'ไฟล์นี้ไม่มีแทร็กเสียงหรือภาพที่เครื่องมือนี้ต้องใช้';
  }
  if (ODD_DIMENSIONS_PATTERN.test(details)) {
    return 'ขนาดวิดีโอกว้างหรือสูงเป็นเลขคี่ จึงเข้ารหัส H.264 ไม่ได้ ลองใช้โหมดที่เข้ารหัสใหม่แล้วลองอีกครั้ง';
  }
  if (CORRUPT_INPUT_PATTERN.test(details)) {
    return (
      messages.corrupt ??
      'อ่านไฟล์วิดีโอนี้ไม่ได้ ไฟล์อาจเสียหายหรือใช้โคเดกที่ไม่รองรับ'
    );
  }
  return (
    messages.fallback ??
    'ประมวลผลวิดีโอไม่สำเร็จ ลองใช้ไฟล์ที่เล็กลงหรือรีเฟรชหน้าแล้วลองใหม่อีกครั้ง'
  );
}
