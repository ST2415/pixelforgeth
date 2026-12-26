# Third-Party Notices

PixelForgeth is built with open-source software and web fonts. The notices below summarize
the third-party components distributed with or bundled into the application. Full license
texts for the components shipped as static files are also copied next to those files
(`public/ffmpeg/<hash>/`, `public/pdfjs/<hash>/`) and kept at stable paths in `public/legal/` and `legal/`.

## Runtime engines and libraries

| Component | Version | License | Notes |
|---|---|---|---|
| [`@ffmpeg/core`](https://www.npmjs.com/package/@ffmpeg/core) | 0.13.0 | **GPL-2.0-or-later** | WebAssembly FFmpeg core (`ffmpeg-core.js`, `ffmpeg-core.wasm`), copied to `public/ffmpeg/<hash>/` by `scripts/copy-ffmpeg-core.mjs`. License text: `legal/FFmpeg-COPYING.GPLv2.txt` (served at `/legal/FFmpeg-GPL-2.0.txt`). Source offer: `legal/FFmpeg-SOURCE-OFFER.txt` (served at `/legal/FFmpeg-SOURCE-OFFER.txt`). |
| [`@ffmpeg/ffmpeg`](https://www.npmjs.com/package/@ffmpeg/ffmpeg) | 0.13.0 | MIT | Worker files (`worker.js`, `const.js`, `errors.js`, `utils.js`) copied to `public/ffmpeg/<hash>/`. |
| [`mediabunny`](https://www.npmjs.com/package/mediabunny) | 1.66.8 | MPL-2.0 | Bundled into the client for fast WebCodecs transcoding. |
| [`pdfjs-dist`](https://www.npmjs.com/package/pdfjs-dist) | 6.5.438 | Apache-2.0 | PDF rendering in the PDF compress tool. License text copied to `public/pdfjs/<hash>/LICENSE.txt` and `/legal/PDFJS-LICENSE.txt`. |
| [`pdf-lib`](https://www.npmjs.com/package/pdf-lib) | 1.17.1 | MIT | PDF creation, merging, splitting and compression. |
| [`jszip`](https://www.npmjs.com/package/jszip) | 3.10.2 | MIT OR GPL-3.0-or-later | ZIP packaging of results (used under the MIT option). |

## Framework and build tooling

| Component | License |
|---|---|
| [Next.js](https://nextjs.org/) | MIT |
| [React](https://react.dev/) / React DOM | MIT |
| [Tailwind CSS](https://tailwindcss.com/) | MIT |
| [PostCSS](https://postcss.org/) / Autoprefixer | MIT |
| [TypeScript](https://www.typescriptlang.org/) | Apache-2.0 |

## Fonts

Self-hosted at build time via `next/font/google`:

| Font | License | License text |
|---|---|---|
| Press Start 2P | SIL Open Font License 1.1 | `legal/fonts/PressStart2P-OFL.txt` |
| IBM Plex Sans Thai | SIL Open Font License 1.1 | `legal/fonts/IBMPlexSansThai-OFL.txt` |
| Prompt | SIL Open Font License 1.1 | `legal/fonts/Prompt-OFL.txt` |

## GPL note

Because `@ffmpeg/core` is distributed under GPL-2.0-or-later, its license text and a source
offer are shipped alongside the engine files. If you redistribute or modify this project,
review your obligations under the GPL and the other licenses listed above.
