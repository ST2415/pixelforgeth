import { describe, expect, it } from 'vitest';
import { TOOLS_LIST, getToolById } from '@/lib/toolsRegistry';

describe('tools registry lookups', () => {
  it('finds every tool by its id', () => {
    const tool = getToolById('pdf-merge');
    expect(tool?.href).toBe('/pdf/merge');
    expect(tool?.titleTh).toBe('รวมไฟล์ PDF');

    for (const item of TOOLS_LIST) {
      expect(getToolById(item.id)).toEqual(item);
    }
  });

  it('returns undefined for unknown ids', () => {
    expect(getToolById('no-such-tool')).toBeUndefined();
  });

  it('keeps ids and routes unique', () => {
    const ids = new Set(TOOLS_LIST.map((item) => item.id));
    const hrefs = new Set(TOOLS_LIST.map((item) => item.href));
    expect(ids.size).toBe(TOOLS_LIST.length);
    expect(hrefs.size).toBe(TOOLS_LIST.length);
  });
});
