/**
 * Reads page ranges like "1-3, 5, 8-10" into lists of page numbers (1-based).
 * Returns an error message in Thai when the text is not valid.
 */
export interface ParsedRanges {
  ranges: number[][]; // empty when there is an error
  error: string | null;
}

export function parsePageRanges(text: string, pageCount: number): ParsedRanges {
  const tokens = text
    .split(/[,\s]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  if (tokens.length === 0) {
    return { ranges: [], error: 'กรุณาระบุหน้าที่ต้องการ เช่น 1-3, 5, 8-10' };
  }

  const ranges: number[][] = [];

  for (const token of tokens) {
    const match = token.match(/^(\d+)(?:-(\d+))?$/);
    if (!match) {
      return { ranges: [], error: `อ่านค่า "${token}" ไม่ได้ ใช้รูปแบบ 1-3 หรือ 5 และคั่นด้วยจุลภาค` };
    }

    const from = Number(match[1]);
    const to = match[2] ? Number(match[2]) : from;

    if (from < 1 || to < 1 || from > pageCount || to > pageCount) {
      return { ranges: [], error: `หน้า "${token}" อยู่นอกช่วง 1-${pageCount} (เอกสารมี ${pageCount} หน้า)` };
    }
    if (from > to) {
      return { ranges: [], error: `ช่วง "${token}" เรียงผิด หน้าเริ่มต้องน้อยกว่าหน้าสุดท้าย` };
    }

    const pages: number[] = [];
    for (let p = from; p <= to; p++) pages.push(p);
    ranges.push(pages);
  }

  return { ranges, error: null };
}

/** Compresses sorted pages into runs: [1, 2, 3, 7, 8] -> "1-3, 7-8". */
export function rangeLabel(pages: number[]): string {
  if (pages.length === 0) return '';

  const sorted = Array.from(new Set(pages)).sort((a, b) => a - b);
  const parts: string[] = [];
  let start = sorted[0];
  let end = sorted[0];

  const flush = () => {
    parts.push(start === end ? String(start) : `${start}-${end}`);
  };

  for (let i = 1; i < sorted.length; i++) {
    const page = sorted[i];
    if (page === end + 1) {
      end = page;
    } else {
      flush();
      start = page;
      end = page;
    }
  }
  flush();

  return parts.join(', ');
}
