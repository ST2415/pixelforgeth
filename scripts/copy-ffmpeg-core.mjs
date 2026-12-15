// Copies the FFmpeg engine (JS + WASM) and its small worker files into /public/ffmpeg.
// - The video tools then run from your own site (no third-party CDN needed).
// - The worker is served as a plain static file. If webpack bundled it, the
//   engine could not be loaded inside Next.js ("Cannot find module blob:...").
import { cpSync, existsSync, mkdirSync } from 'node:fs';

const SRC = 'node_modules/@ffmpeg/core/dist/esm';
const DEST = 'public/ffmpeg';
const CORE_FILES = ['ffmpeg-core.js', 'ffmpeg-core.wasm'];

const WORKER_SRC = 'node_modules/@ffmpeg/ffmpeg/dist/esm';
const WORKER_FILES = ['worker.js', 'const.js', 'errors.js'];

if (!existsSync(SRC) || !existsSync(WORKER_SRC)) {
  console.warn('[copy-ffmpeg-core] @ffmpeg packages are not installed yet, skipping.');
  process.exit(0);
}

mkdirSync(DEST, { recursive: true });
for (const file of CORE_FILES) cpSync(`${SRC}/${file}`, `${DEST}/${file}`);
for (const file of WORKER_FILES) cpSync(`${WORKER_SRC}/${file}`, `${DEST}/${file}`);
console.log(`[copy-ffmpeg-core] copied engine + worker -> ${DEST}`);
