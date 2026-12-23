# PIXELFORGETH

เว็บเครื่องมือจัดการไฟล์ในธีมเกม RPG พิกเซล 16-bit สำหรับย่อขนาดรูปภาพ แปลงไฟล์ รวม/แยก/บีบอัด PDF และตัดต่อวิดีโอ **ประมวลผลในเบราว์เซอร์ 100% ไม่มีการอัปโหลดไฟล์ขึ้นเซิร์ฟเวอร์**

- เว็บไซต์: [pixelforgeth.com](https://pixelforgeth.com)
- ซอร์สโค้ด: [github.com/ST2415/pixelforgeth](https://github.com/ST2415/pixelforgeth)
- สัญญาอนุญาต: [MIT](LICENSE)

## เครื่องมือที่มีในระบบ

| หมวด | เครื่องมือ | เส้นทาง |
|---|---|---|
| รูปภาพ | ย่อขนาดรูปภาพ (JPG / PNG / WebP) | `/image/compress` |
| รูปภาพ | แปลงนามสกุลรูปภาพ | `/image/convert` |
| รูปภาพ | ปรับขนาดและล้าง EXIF/GPS | `/image/resize` |
| PDF | รวมไฟล์ PDF | `/pdf/merge` |
| PDF | แยกหน้า PDF | `/pdf/split` |
| PDF | แปลงรูปภาพเป็น PDF | `/pdf/img-to-pdf` |
| PDF | ย่อขนาดไฟล์ PDF | `/pdf/compress` |
| วิดีโอ | ตัดช่วงวิดีโอ | `/video/trim` |
| วิดีโอ | วิดีโอเป็น MP3 / GIF | `/video/convert` |
| วิดีโอ | ย่อขนาดวิดีโอ | `/video/compress` |

หน้าข้อมูลและกฎหมาย:

- `/privacy` — นโยบายความเป็นส่วนตัว
- `/terms` — ข้อกำหนดการใช้งาน
- `/legal` — ลิขสิทธิ์ ซอฟต์แวร์บุคคลที่สาม และสัญญาอนุญาต

## ความเป็นส่วนตัวและความปลอดภัย

- ไฟล์ทุกไฟล์ถูกอ่านและประมวลผลในเบราว์เซอร์ผ่าน File/Blob, Canvas, WebAssembly, WebCodecs, `pdf-lib`, `pdfjs-dist` และ `@ffmpeg/ffmpeg`
- ไม่มี analytics, โฆษณา, คุกกี้ติดตาม หรือ CDN ภายนอก หน้าเว็บและเอนจินทั้งหมดโหลดจากโดเมนเดียวกัน
- รูปภาพทุกไฟล์ถูกวาดลง Canvas ใหม่เพื่อล้าง EXIF/GPS และ Metadata ก่อนบันทึกหรือฝังลง PDF
- PDF ที่ล็อกด้วยรหัสผ่านจะถูกปฏิเสธ ไม่สร้างไฟล์ผลลัพธ์ที่เสียหาย
- ตั้งค่า Security Headers และ Content Security Policy (CSP) ไว้ใน `next.config.mjs` โดยปิด `x-powered-by`
- เกมในหน้าเว็บเก็บความคืบหน้าไว้ใน `localStorage` ของอุปกรณ์เท่านั้น (`pixelforgeth:save:v1`)

รายละเอียดเพิ่มเติมดูที่ [SECURITY.md](SECURITY.md) และ [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)

## เทคโนโลยีที่ใช้

- [Next.js 16](https://nextjs.org/) (App Router, webpack build) + React 19 + TypeScript
- Tailwind CSS
- `@ffmpeg/core` / `@ffmpeg/ffmpeg` (WebAssembly) สำหรับงานวิดีโอ
- `mediabunny` (WebCodecs) สำหรับโหมด Turbo
- `pdf-lib` และ `pdfjs-dist` สำหรับงาน PDF
- `jszip` สำหรับแพ็กผลลัพธ์เป็น ZIP
- Vitest สำหรับ unit tests และ ESLint (flat config) สำหรับตรวจโค้ด

## สิ่งที่ต้องมี

- Node.js ตามที่กำหนดใน `package.json` (`^22.13.0 || ^24.0.0 || >=26.0.0`) — มี `.nvmrc` ระบุ `22` ไว้ให้แล้ว
- npm
- เบราว์เซอร์สมัยใหม่ที่รองรับ WebAssembly, Canvas และ Worker

## เริ่มต้นใช้งาน

```bash
npm ci
npm run dev
```

เปิด [http://localhost:3000](http://localhost:3000)

หมายเหตุ:

- `postinstall`, `predev` และ `prebuild` จะรัน `scripts/copy-ffmpeg-core.mjs` เพื่อคัดลอกเอนจิน FFmpeg, PDF.js worker/data และเอกสารสัญญาอนุญาตไปไว้ใต้ `public/ffmpeg/<hash>/`, `public/pdfjs/<hash>/` และ `public/legal` พร้อมเขียน `public/asset-manifest.json` บอก path ของแฮชปัจจุบัน (มีสำเนาสำรองที่ `public/ffmpeg` และ `public/pdfjs` สำหรับกรณี manifest โหลดไม่ได้)
- โฟลเดอร์และ manifest ที่สร้างขึ้นถูก ignore ใน git (`public/ffmpeg/`, `public/pdfjs/`, `public/legal/`, `public/asset-manifest.json`) จึงต้องรันคำสั่งข้างต้นก่อน build/start ทุกครั้ง (หรือรัน `npm run postinstall` เอง)
- หน้าเว็บอ่าน `asset-manifest.json` แบบ `no-store` ทุกครั้งที่โหลดหน้า (fallback เป็น `/ffmpeg` และ `/pdfjs` เมื่อไม่มี manifest) ไฟล์ใต้ `/ffmpeg/<hash>/*` และ `/pdfjs/<hash>/*` ถูกแคชแบบ `immutable` เนื่องจาก path เปลี่ยนตามเนื้อหาแฮช ส่วนสำเนาสำรองที่ไม่มีแฮชจะต้อง revalidate ทุกครั้ง

### Production build

```bash
npm run build
npm run start
```

## สคริปต์

| คำสั่ง | หน้าที่ |
|---|---|
| `npm run dev` | เริ่ม dev server (`next dev --webpack`) พร้อมคัดลอกเอนจิน |
| `npm run build` | สร้าง production build (`next build --webpack`) พร้อมคัดลอกเอนจิน |
| `npm run start` | เริ่ม production server (`next start`) |
| `npm run lint` | ตรวจ ESLint โดยไม่ยอมรับ warning (`--max-warnings=0`) |
| `npm run typecheck` | ตรวจ TypeScript (`tsc --noEmit`) |
| `npm run test` | รัน Vitest unit tests |
| `npm run postinstall` | คัดลอกเอนจินและเอกสารกฎหมายไปยัง `public/` |

## ขีดจำกัดของอินพุต

นโยบายขนาดไฟล์และจำนวนไฟล์กลางอยู่ใน [`lib/inputLimits.ts`](lib/inputLimits.ts) และ [`lib/limits.ts`](lib/limits.ts) โดยหน้าจอจะแสดงข้อความแจ้งเตือนเป็นภาษาไทยเมื่อไฟล์เกินกำหนดหรือมีจำนวนมากกว่าที่รองรับ

| ประเภท | ขนาดสูงสุดต่อไฟล์ | จำนวนสูงสุดต่อรอบ | หมายเหตุ |
|---|---|---|---|
| รูปภาพ | 50 MB | 50 ไฟล์ (resize / convert / compress / img-to-pdf) | ผลลัพธ์แต่ละด้านไม่เกิน 16,384 px และ Canvas ไม่เกิน 100,000,000 พิกเซล |
| PDF | 200 MB | 50 ไฟล์ (merge / compress) | ไฟล์ถูกโหลดเข้า memory ทั้งไฟล์และควรปลดล็อกก่อนประมวลผล; split ทำงานทีละ 1 ไฟล์ |
| วิดีโอ | 10 GB | 50 ไฟล์ (compress / convert) | อ่านจากดิสก์ทีละส่วน; ไฟล์เกิน 1 GB จะแสดงคำเตือนเรื่องเวลาประมวลผล; trim ทำงานทีละ 1 ไฟล์ |

ข้อจำกัดเพิ่มเติม:

- รูปภาพทุกชนิดผ่าน Canvas ใหม่ไม่เกิน 100 ล้านพิกเซลต่อภาพ และการเรนเดอร์ PDF เป็นภาพก็จำกัดไม่เกิน 100 ล้านพิกเซลต่อหน้าเช่นกัน (ลดความละเอียดการเรนเดอร์หากหน้าใหญ่เกิน)
- เครื่องมือที่รองรับหลายไฟล์จะข้ามไฟล์ส่วนเกินพร้อมแจ้งเตือนเมื่อถึง 50 ไฟล์ต่อรอบ ส่วนเครื่องมือไฟล์เดียวจะใช้ไฟล์แรกและแจ้งเตือนเมื่อเลือกหลายไฟล์
- งานวิดีโอแบบหลายไฟล์จะทำงานต่อเมื่อบางไฟล์ล้มเหลวและสรุปรายชื่อไฟล์ที่ล้มเหลวเมื่อจบ (ยกเว้นการยกเลิกหรือปัญหาเอนจิน FFmpeg ซึ่งจะหยุดทั้งงาน)
- GIF ที่สร้างจากวิดีโอต้องยาวไม่เกิน 20 วินาที
- วิดีโอแบบตัดต่อแบบแม่นยำอาจต้องใช้เวลาและหน่วยความจำมาก ขึ้นอยู่กับอุปกรณ์

## โครงสร้างโปรเจกต์

```text
app/                     หน้าเว็บ (App Router), metadata, error boundaries, legal pages
components/
  context/               GameContext (XP/level), SoundContext (8-bit SFX)
  game/                  Hero, HUD, overlays, count-up/reduced-motion hooks
  layout/                Header, sidebar, LegalPage shell
  tools/                 Workspaces ของแต่ละเครื่องมือ
  ui/                    Dropzone, progress bar, loot cards, notices ฯลฯ
lib/
  ffmpegLoader.ts        โหลด/จัดการ FFmpeg worker แบบ local
  imageForge.ts          Canvas pipeline กลาง (resize/convert/ล้าง EXIF)
  inputLimits.ts         นโยบายขนาดไฟล์และขีดจำกัด Canvas กลาง
  limits.ts              ขีดจำกัดจำนวนไฟล์ต่อรอบและตัวช่วยแบ่ง batch
  assetManifest.ts       อ่าน path แฮชของ FFmpeg/PDF.js จาก asset-manifest.json
  pdfRanges.ts           parse/format ช่วงหน้า PDF
  turboTranscode.ts      WebCodecs transcoding
  zipHelper.ts           สร้าง ZIP และดาวน์โหลด
  __tests__/             Vitest unit tests
scripts/copy-ffmpeg-core.mjs  คัดลอก/แฮชเอนจิน + worker + data + legal assets และเขียน manifest
legal/                   ข้อความสัญญาอนุญาต FFmpeg และฟอนต์
public/                  assets ที่ generate ตอน install/build (ไม่ track ใน git)
next.config.mjs          CSP, security headers, cache headers
.github/workflows/ci.yml CI: lint, typecheck, test, build, audit
```

## การทดสอบและ CI

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm audit --omit=dev --audit-level=high
```

Workflow ใน `.github/workflows/ci.yml` จะรันชุดคำสั่งเดียวกันบน Node ตาม `.nvmrc` ทุกครั้งที่มี push ไปที่ `main` หรือเปิด pull request

## การ deploy

- ควร host บนแพลตฟอร์มที่รัน Next.js server ได้ (เช่น Vercel หรือ Node server) เพื่อให้ `headers()` ใน `next.config.mjs` ทำงานและส่ง CSP/security headers ครบ
- หากใช้ static export (`output: 'export'`) headers ใน `next.config.mjs` จะไม่ถูกใช้ ต้องตั้งค่า headers ที่ CDN/hosting เอง
- ต้องให้ `prebuild` (หรือ `npm run postinstall`) ทำงานก่อน build เพื่อให้มีไฟล์ `/ffmpeg/<hash>`, `/pdfjs/<hash>`, `/legal` และ `/asset-manifest.json`

## ลิขสิทธิ์และสัญญาอนุญาต

- โค้ดของโปรเจกต์นี้เผยแพร่ภายใต้ [MIT License](LICENSE)
- `@ffmpeg/core` เผยแพร่ภายใต้ GPL-2.0-or-later โดยมีข้อความสัญญาอนุญาตและข้อเสนอซอร์สโค้ดแนบไปกับไฟล์เอนจินที่ให้บริการ และคัดลอกเอกสารที่มี stable path ไว้ที่ `/legal/FFmpeg-GPL-2.0.txt`, `/legal/FFmpeg-SOURCE-OFFER.txt`
- ซอฟต์แวร์บุคคลที่สามและฟอนต์อื่น ๆ ดูรายละเอียดได้ที่ [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) และหน้า `/legal`

## รายงานช่องโหว่

กรุณาอ่านวิธีรายงานอย่างปลอดภัยได้ที่ [SECURITY.md](SECURITY.md) และหลีกเลี่ยงการเปิด public issue สำหรับปัญหาด้านความปลอดภัย
