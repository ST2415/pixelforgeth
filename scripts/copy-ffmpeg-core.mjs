// Copies the FFmpeg engine (JS + WASM), its small worker files and pdf.js worker/data
// into content-hashed folders under /public, plus a manifest the browser reads to find them.
// - The video/PDF tools then run from your own site (no third-party CDN needed).
// - The worker is served as a plain static file. If webpack bundled it, the
//   engine could not be loaded inside Next.js ("Cannot find module blob:...").
// - Unversioned copies are kept as a fallback for older cached pages or a missing manifest.
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';

const PUBLIC_FFMPEG = 'public/ffmpeg';
const PUBLIC_PDFJS = 'public/pdfjs';
const PUBLIC_LEGAL = 'public/legal';
const MANIFEST = 'public/asset-manifest.json';

const SRC = 'node_modules/@ffmpeg/core/dist/esm';
const CORE_FILES = ['ffmpeg-core.js', 'ffmpeg-core.wasm'];

const WORKER_SRC = 'node_modules/@ffmpeg/ffmpeg/dist/esm';
const WORKER_FILES = ['worker.js', 'const.js', 'errors.js', 'utils.js'];

// @ffmpeg/core does not ship a license file in its npm package, so we keep the
// texts in /legal and copy them next to the engine files we serve publicly.
const LICENSE_FILES = [
  ['legal/FFmpeg-COPYING.GPLv2.txt', 'LICENSE-GPL-2.0.txt'],
  ['legal/FFmpeg-SOURCE-OFFER.txt', 'SOURCE-OFFER.txt'],
];

function compareText(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function copyFile(from, to) {
  mkdirSync(dirname(to), { recursive: true });
  cpSync(from, to);
}

/** Lists every file under dir, with forward-slash relative paths for stable hashing. */
function listFiles(dir, prefix = '') {
  if (!existsSync(dir)) return [];
  const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    compareText(a.name, b.name)
  );
  const files = [];
  for (const entry of entries) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...listFiles(full, rel));
    else if (entry.isFile()) files.push({ rel, src: full });
  }
  return files;
}

function hashEntries(entries) {
  const hash = createHash('sha256');
  // Bytewise ordering keeps the hash identical on every OS/locale.
  for (const entry of [...entries].sort((a, b) => compareText(a.rel, b.rel))) {
    hash.update(entry.rel);
    hash.update('\0');
    hash.update(readFileSync(entry.src));
    hash.update('\0');
  }
  return hash.digest('hex');
}

function writeEntries(entries, destRoot) {
  for (const entry of entries) {
    copyFile(entry.src, join(destRoot, ...entry.rel.split('/')));
  }
}

// Legal pages link to these files, so ship the notices with the site as well.
rmSync(PUBLIC_LEGAL, { recursive: true, force: true });
mkdirSync(PUBLIC_LEGAL, { recursive: true });
for (const [from, to] of [
  ['LICENSE', 'LICENSE.txt'],
  ['SECURITY.md', 'SECURITY.txt'],
  ['THIRD_PARTY_NOTICES.md', 'THIRD_PARTY_NOTICES.txt'],
]) {
  if (existsSync(from)) cpSync(from, `${PUBLIC_LEGAL}/${to}`);
}
for (const [from, to] of [
  ['legal/FFmpeg-COPYING.GPLv2.txt', 'FFmpeg-GPL-2.0.txt'],
  ['legal/FFmpeg-SOURCE-OFFER.txt', 'FFmpeg-SOURCE-OFFER.txt'],
]) {
  if (existsSync(from)) cpSync(from, `${PUBLIC_LEGAL}/${to}`);
}
if (existsSync('legal/fonts')) {
  cpSync('legal/fonts', `${PUBLIC_LEGAL}/fonts`, { recursive: true });
}
console.log(`[copy-ffmpeg-core] copied legal notices -> ${PUBLIC_LEGAL}`);

const requiredFfmpegSources = [
  ...CORE_FILES.map((file) => `${SRC}/${file}`),
  ...WORKER_FILES.map((file) => `${WORKER_SRC}/${file}`),
];
const missingFfmpeg = requiredFfmpegSources.filter((file) => !existsSync(file));
if (missingFfmpeg.length > 0) {
  // Keep any previously generated assets and manifest rather than wiping them.
  console.warn(
    `[copy-ffmpeg-core] @ffmpeg packages are not installed yet (missing: ${missingFfmpeg.join(', ')}), skipping.`
  );
  process.exit(0);
}

const ffmpegEntries = [
  ...CORE_FILES.map((file) => ({ rel: file, src: `${SRC}/${file}` })),
  ...WORKER_FILES.map((file) => ({ rel: file, src: `${WORKER_SRC}/${file}` })),
  ...LICENSE_FILES.filter(([from]) => existsSync(from)).map(([from, to]) => ({
    rel: to,
    src: from,
  })),
];
const ffmpegHash = hashEntries(ffmpegEntries);
const ffmpegBase = `/ffmpeg/${ffmpegHash}`;

// Start clean so old hashes never pile up.
rmSync(PUBLIC_FFMPEG, { recursive: true, force: true });
rmSync(MANIFEST, { force: true });
writeEntries(ffmpegEntries, join(PUBLIC_FFMPEG, ffmpegHash));
writeEntries(ffmpegEntries, PUBLIC_FFMPEG);
console.log(`[copy-ffmpeg-core] copied engine + worker + licenses -> ${ffmpegBase}`);

// ---- pdf.js (PDF compress tool) ----
// Same idea: serve the worker and its data files as plain static files from /public/pdfjs.
// This avoids the bundler trick `new URL(..., import.meta.url)`, which fails in some
// Next.js setups with "__webpack_require__.U is not a constructor".
const PDFJS_SRC = 'node_modules/pdfjs-dist';
const PDFJS_WORKER = `${PDFJS_SRC}/build/pdf.worker.min.mjs`;

let pdfjsBase = '/pdfjs';
if (existsSync(PDFJS_WORKER)) {
  if (existsSync(`${PDFJS_SRC}/LICENSE`)) {
    cpSync(`${PDFJS_SRC}/LICENSE`, `${PUBLIC_LEGAL}/PDFJS-LICENSE.txt`);
  }

  const pdfjsEntries = [{ rel: 'pdf.worker.min.mjs', src: PDFJS_WORKER }];
  if (existsSync(`${PDFJS_SRC}/LICENSE`)) {
    pdfjsEntries.push({ rel: 'LICENSE.txt', src: `${PDFJS_SRC}/LICENSE` });
  }
  for (const dir of ['cmaps', 'standard_fonts', 'wasm', 'iccs']) {
    pdfjsEntries.push(...listFiles(`${PDFJS_SRC}/${dir}`, dir));
  }

  const pdfjsHash = hashEntries(pdfjsEntries);
  pdfjsBase = `/pdfjs/${pdfjsHash}`;
  rmSync(PUBLIC_PDFJS, { recursive: true, force: true });
  writeEntries(pdfjsEntries, join(PUBLIC_PDFJS, pdfjsHash));
  writeEntries(pdfjsEntries, PUBLIC_PDFJS);
  console.log(`[copy-ffmpeg-core] copied pdf.js worker + data -> ${pdfjsBase}`);
} else {
  // Keep the unversioned previous fallback (if any); the bundled worker still works.
  console.warn('[copy-ffmpeg-core] pdfjs-dist is not installed yet, skipping pdf.js assets.');
}

const manifest = { ffmpegBase, pdfjsBase };
writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`[copy-ffmpeg-core] wrote ${MANIFEST}`, manifest);
