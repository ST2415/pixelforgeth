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

// @ffmpeg/core does not ship a license file in its npm package, so we keep the
// texts in /legal and copy them next to the engine files we serve publicly.
const LICENSE_FILES = [
  ['legal/FFmpeg-COPYING.GPLv2.txt', 'LICENSE-GPL-2.0.txt'],
  ['legal/FFmpeg-SOURCE-OFFER.txt', 'SOURCE-OFFER.txt'],
];

// Legal pages link to these files, so ship the notices with the site as well.
const PUBLIC_LEGAL = 'public/legal';
mkdirSync(PUBLIC_LEGAL, { recursive: true });
for (const [from, to] of [
  ['LICENSE', 'LICENSE.txt'],
  ['SECURITY.md', 'SECURITY.txt'],
  ['THIRD_PARTY_NOTICES.md', 'THIRD_PARTY_NOTICES.txt'],
]) {
  if (existsSync(from)) cpSync(from, `${PUBLIC_LEGAL}/${to}`);
}
if (existsSync('legal/fonts')) {
  cpSync('legal/fonts', `${PUBLIC_LEGAL}/fonts`, { recursive: true });
}
console.log(`[copy-ffmpeg-core] copied legal notices -> ${PUBLIC_LEGAL}`);

if (!existsSync(SRC) || !existsSync(WORKER_SRC)) {
  console.warn('[copy-ffmpeg-core] @ffmpeg packages are not installed yet, skipping.');
  process.exit(0);
}

mkdirSync(DEST, { recursive: true });
for (const file of CORE_FILES) cpSync(`${SRC}/${file}`, `${DEST}/${file}`);
for (const file of WORKER_FILES) cpSync(`${WORKER_SRC}/${file}`, `${DEST}/${file}`);
for (const [from, to] of LICENSE_FILES) {
  if (existsSync(from)) cpSync(from, `${DEST}/${to}`);
}
console.log(`[copy-ffmpeg-core] copied engine + worker + licenses -> ${DEST}`);

// ---- pdf.js (PDF compress tool) ----
// Same idea: serve the worker and its data files as plain static files from /public/pdfjs.
// This avoids the bundler trick `new URL(..., import.meta.url)`, which fails in some
// Next.js setups with "__webpack_require__.U is not a constructor".
const PDFJS_SRC = 'node_modules/pdfjs-dist';
const PDFJS_DEST = 'public/pdfjs';

if (existsSync(PDFJS_SRC)) {
  mkdirSync(PDFJS_DEST, { recursive: true });
  cpSync(`${PDFJS_SRC}/build/pdf.worker.min.mjs`, `${PDFJS_DEST}/pdf.worker.min.mjs`);
  if (existsSync(`${PDFJS_SRC}/LICENSE`)) {
    cpSync(`${PDFJS_SRC}/LICENSE`, `${PDFJS_DEST}/LICENSE.txt`);
  }
  for (const dir of ['cmaps', 'standard_fonts', 'wasm', 'iccs']) {
    if (existsSync(`${PDFJS_SRC}/${dir}`)) {
      cpSync(`${PDFJS_SRC}/${dir}`, `${PDFJS_DEST}/${dir}`, { recursive: true });
    }
  }
  console.log(`[copy-ffmpeg-core] copied pdf.js worker + data -> ${PDFJS_DEST}`);
} else {
  console.warn('[copy-ffmpeg-core] pdfjs-dist is not installed yet, skipping.');
}
