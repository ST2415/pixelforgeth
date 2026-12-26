import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('copy-ffmpeg-core worker assets', () => {
  it('copies every relative module imported by the @ffmpeg/ffmpeg worker', () => {
    const script = readFileSync(resolve('scripts/copy-ffmpeg-core.mjs'), 'utf8');
    const listMatch = script.match(/const WORKER_FILES = \[([^\]]*)\]/);
    if (!listMatch) throw new Error('WORKER_FILES list not found');

    const copied = [...listMatch[1].matchAll(/'([^']+)'/g)].map((match) => match[1]);
    const workerDir = resolve('node_modules/@ffmpeg/ffmpeg/dist/esm');
    const worker = readFileSync(resolve(workerDir, 'worker.js'), 'utf8');
    const imports = [...worker.matchAll(/\bfrom\s+['"]\.\/([^'"]+)['"]/g)].map(
      (match) => match[1]
    );

    expect(imports.length).toBeGreaterThan(0);
    for (const file of imports) {
      expect(copied).toContain(file);
      expect(existsSync(resolve(workerDir, file))).toBe(true);
    }
  });
});
