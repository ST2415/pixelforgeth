# PIXELFORGETH

เว็บเครื่องมือจัดการไฟล์ในธีมเกม RPG พิกเซล 16-bit สำหรับย่อขนาดรูปภาพ แปลงไฟล์ รวม/แยก/บีบอัด PDF และตัดต่อวิดีโอ **ประมวลผลในเบราว์เซอร์ 100% ไม่มีการอัปโหลดไฟล์ขึ้นเซิร์ฟเวอร์**

- เว็บไซต์: [pixelforgeth.com](https://pixelforgeth.com)
- ซอร์สโค้ด: [github.com/ST2415/pixelforgeth](https://github.com/ST2415/pixelforgeth)
- สัญญาอนุญาต: [MIT](LICENSE)

## ภาพรวมและสถาปัตยกรรม

PIXELFORGETH เป็นเว็บแอปพลิเคชันแบบ **client-only / static-first** ไม่มี backend ไม่มี API route สำหรับอัปโหลดไฟล์ และไม่มีฐานข้อมูล หน้าเว็บทุกหน้าถูก generate ด้วย Next.js App Router (React 19) และ hydrate เป็น client components เฉพาะส่วนที่ต้องโต้ตอบ

- **การประมวลผลไฟล์:** ไฟล์ของผู้ใช้ถูกอ่านและประมวลผลในแท็บเบราว์เซอร์เท่านั้น ผ่าน File/Blob, Canvas, WebAssembly, Worker และ WebCodecs โดยไม่มีการส่งเนื้อหาไฟล์ออกจากอุปกรณ์
- **เอนจินในเครื่อง:** `scripts/copy-ffmpeg-core.mjs` (ทำงานใน `postinstall`, `predev`, `prebuild`) คัดลอก FFmpeg WebAssembly, worker ของ `@ffmpeg/ffmpeg`, PDF.js worker/data และเอกสารสัญญาอนุญาตไปไว้ใต้ `public/ffmpeg/<hash>/`, `public/pdfjs/<hash>/`, `public/legal/` พร้อมเขียน `public/asset-manifest.json` ให้หน้าเว็บหา path แฮชปัจจุบันได้
- **แคชและความปลอดภัย:** ไฟล์ใต้ path ที่มีแฮชถูกแคชแบบ `immutable` ส่วน manifest ถูกอ่านแบบ `no-store` และมีสำเนาสำรองที่ `/ffmpeg` กับ `/pdfjs`; CSP และ security headers กำหนดไว้ใน `next.config.mjs`
- **ไม่พึ่งพาบุคคลที่สามตอนใช้งาน:** ไม่มี analytics, โฆษณา, คุกกี้ติดตาม หรือ CDN ภายนอก; ฟอนต์ถูกโหลดผ่าน `next/font/google` ตอน build แล้วเสิร์ฟจากโดเมนเดียวกัน
- **ข้อมูลฝั่ง client:** ความคืบหน้าเกมและการตั้งค่าเสียงเก็บใน `localStorage` ของอุปกรณ์เท่านั้น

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
- `/licenses` — สัญญาอนุญาตซอฟต์แวร์บุคคลที่สาม
- `/terms` — ข้อกำหนดการใช้งาน
- `/legal` — ลิขสิทธิ์ ซอฟต์แวร์บุคคลที่สาม และสัญญาอนุญาต

## ความเป็นส่วนตัวและความปลอดภัย (Privacy Model)

- ไฟล์ทุกไฟล์ถูกอ่านและประมวลผลในเบราว์เซอร์ผ่าน File/Blob, Canvas, WebAssembly, WebCodecs, `pdf-lib`, `pdfjs-dist` และ `@ffmpeg/ffmpeg`
- ไม่มี analytics, โฆษณา, คุกกี้ติดตาม หรือ CDN ภายนอก หน้าเว็บและเอนจินทั้งหมดโหลดจากโดเมนเดียวกัน; ฟอนต์ถูกโหลดผ่าน `next/font/google` เฉพาะตอน build แล้ว self-host ให้บริการจากโดเมนเดียวกัน จึงไม่มีคำขอไปยัง Google ตอนใช้งาน
- รูปภาพทุกไฟล์ถูกวาดลง Canvas ใหม่เพื่อล้าง EXIF/GPS และ Metadata ก่อนบันทึกหรือฝังลง PDF
- PDF ผลลัพธ์ทุกเครื่องมือ (บีบอัด/รวม/แยกหน้า/แปลงรูปเป็น PDF) จะล้าง Info metadata ทั้งหมด รวม `CreationDate`/`ModDate`, ลบ XMP `/Metadata` streams, ไฟล์แนบ/Embedded files (`/Names /EmbeddedFiles`, `/AF`, FileAttachment annotations), กวาด object ที่ไม่ถูกอ้างอิง และสร้าง trailer `/ID` ใหม่ แล้วกำหนด `Producer`/`Creator` เป็น `PIXELFORGETH`
- PDF ที่ล็อกด้วยรหัสผ่านจะถูกปฏิเสธ ไม่สร้างไฟล์ผลลัพธ์ที่เสียหาย
- ตั้งค่า Security Headers และ Content Security Policy (CSP) ไว้ใน `next.config.mjs` โดยปิด `x-powered-by`
- เกมในหน้าเว็บเก็บความคืบหน้าไว้ใน `localStorage` ของอุปกรณ์เท่านั้น (`pixelforgeth:save:v1`) และเก็บการตั้งค่าเสียง SFX ไว้ที่ `pixelforgeth:sfx:v1`
- ไม่มี cookies, บัญชีผู้ใช้ หรือการเก็บเนื้อหาไฟล์; ผู้ให้บริการโฮสติ้งอาจบันทึก access log ตามปกติ (เช่น IP และ URL ที่ร้องขอ) ตามที่อธิบายไว้ใน `/privacy`

รายละเอียดเพิ่มเติมดูที่ [SECURITY.md](SECURITY.md), [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) และหน้า `/privacy`

## เทคโนโลยีที่ใช้

- [Next.js 16](https://nextjs.org/) (App Router, webpack build) + React 19 + TypeScript 7 รันคู่กับ TypeScript 6 API สำหรับ ESLint (`@typescript/native` + `@typescript/typescript6`) ตาม official side-by-side setup
- Tailwind CSS 4 ผ่าน `@tailwindcss/postcss` (ตั้งค่าใน `postcss.config.mjs` และโหลด `tailwind.config.ts` ด้วย `@config` ใน `app/globals.css`; ค่า line-height ของ `text-*` ถูกตรึงใน `@theme` และ base rules อยู่ใน `@layer base` เพื่อรักษา layout เดิม)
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
- `next/font/google` ดาวน์โหลดฟอนต์ (Press Start 2P, IBM Plex Sans Thai, Prompt) ในขั้นตอน build/dev compile ครั้งแรก จึงต้องมีอินเทอร์เน็ตสำหรับ build หรือมีแฟ้มฟอนต์ใน cache ของ Next อยู่แล้ว หลัง build ฟอนต์จะถูกเสิร์ฟจากโดเมนของเราเองและไม่มีการร้องขอไปยัง Google ตอนใช้งาน
- หากติดตั้งด้วย `npm ci --ignore-scripts` จะข้าม `postinstall` ให้รัน `npm run postinstall` ก่อน `npm run dev` หรือ `npm run build`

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

## ตัวแปรสภาพแวดล้อม (Environment Variables)

ไม่จำเป็นต้องตั้งค่าตัวแปรใด ๆ เพื่อใช้งานเว็บไซต์ ดูตัวอย่างได้ที่ [`.env.example`](.env.example)

| ตัวแปร | ค่าเริ่มต้น | หน้าที่ |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://pixelforgeth.com` | origin แบบ absolute (`http`/`https`) สำหรับ `metadataBase`, Open Graph, `/sitemap.xml` และ `/robots.txt` ใช้ตอน build (path/query ส่วนเกินจะถูกละไว้ ใช้เฉพาะ origin); ถ้าไม่ตั้งหรือค่าไม่ถูกต้องจะ fallback เป็น `https://pixelforgeth.com` |

## การรองรับเบราว์เซอร์ (Browser Support)

- **รูปภาพ:** ใช้ Canvas, Blob และ `createImageBitmap`/Image ของเบราว์เซอร์สมัยใหม่ (Chrome, Edge, Firefox, Safari รุ่นล่าสุด) ต้องมีหน่วยความจำพอสำหรับ Canvas ตามขีดจำกัดด้านล่าง
- **PDF:** ใช้ `pdf-lib` และ `pdfjs-dist` บน WebAssembly + Worker ต้องเปิดใช้งาน JavaScript และ WebAssembly
- **วิดีโอ:** ใช้ `@ffmpeg/ffmpeg` ซึ่งเป็น FFmpeg WebAssembly ทำงานได้บนเบราว์เซอร์ที่รองรับ WebAssembly/Worker แต่จะช้ากว่าเพราะประมวลผลบน CPU
- **โหมด Turbo (WebCodecs):** เครื่องมือวิดีโอบางส่วนจะลองใช้ WebCodecs (`VideoEncoder`/`VideoDecoder` ผ่าน `mediabunny`) ก่อนเพื่อความเร็วสูงสุด หากเบราว์เซอร์หรือไฟล์รองรับไม่ได้ ระบบจะ fallback ไปใช้ FFmpeg WebAssembly โดยอัตโนมัติ (เช่น Safari/Firefox บางรุ่นหรือมือถือ) ไฟล์ใหญ่เกิน 512 MB จะข้าม Turbo เพราะผลลัพธ์ถูกเก็บในหน่วยความจำระหว่างเข้ารหัส
- **localStorage:** หากเบราว์เซอร์บล็อก (เช่น private mode) เกมและ SFX จะยังทำงานได้ในหน่วยความจำของแท็บแต่จะไม่บันทึกข้ามเซสชัน

## ขีดจำกัดของอินพุต

นโยบายขนาดไฟล์และจำนวนไฟล์กลางอยู่ใน [`lib/inputLimits.ts`](lib/inputLimits.ts) และ [`lib/limits.ts`](lib/limits.ts) โดยหน้าจอจะแสดงข้อความแจ้งเตือนเป็นภาษาไทยเมื่อไฟล์เกินกำหนดหรือมีจำนวนมากกว่าที่รองรับ

| ประเภท | ขนาดสูงสุดต่อไฟล์ | จำนวนสูงสุดต่อรอบ | หมายเหตุ |
|---|---|---|---|
| รูปภาพ | 50 MB | 50 ไฟล์ (resize / convert / compress / img-to-pdf) | ผลลัพธ์แต่ละด้านไม่เกิน 16,384 px และ Canvas ไม่เกิน 100,000,000 พิกเซล |
| PDF | 200 MB | 50 ไฟล์ (merge / compress) | ไฟล์ถูกโหลดเข้า memory ทั้งไฟล์และควรปลดล็อกก่อนประมวลผล; split ทำงานทีละ 1 ไฟล์ |
| วิดีโอ | 10 GB | 50 ไฟล์ (compress / convert) | อ่านจากดิสก์ทีละส่วน; ไฟล์เกิน 1 GB จะแสดงคำเตือนเรื่องเวลาประมวลผล; ไฟล์เกิน 512 MB จะข้ามโหมด Turbo ไปใช้ FFmpeg; trim ทำงานทีละ 1 ไฟล์ |

ข้อจำกัดเพิ่มเติม:

- รูปภาพทุกชนิดผ่าน Canvas ใหม่ไม่เกิน 100 ล้านพิกเซลต่อภาพ และการเรนเดอร์ PDF เป็นภาพก็จำกัดไม่เกิน 100 ล้านพิกเซลต่อหน้าเช่นกัน (ลดความละเอียดการเรนเดอร์หากหน้าใหญ่เกิน)
- เครื่องมือที่รองรับหลายไฟล์จะข้ามไฟล์ส่วนเกินพร้อมแจ้งเตือนเมื่อถึง 50 ไฟล์ต่อรอบ ส่วนเครื่องมือไฟล์เดียวจะใช้ไฟล์แรกและแจ้งเตือนเมื่อเลือกหลายไฟล์
- การแยกหน้า PDF ทำงานทีละ 1 ไฟล์ และจำกัดผลลัพธ์ไม่เกิน 200 ไฟล์ต่อรอบ (`MAX_PDF_SPLIT_OUTPUT_FILES`)
- การรวม PDF จะประมวลผลไฟล์ที่ถูกต้องต่อไปเมื่อพบไฟล์ที่เสียหายหรือถูกล็อกด้วยรหัสผ่าน แล้วสรุปรายชื่อไฟล์ที่ถูกข้าม (จะล้มเหลวทั้งงานก็ต่อเมื่อไม่มีไฟล์ใดรวมได้)
- โหมด "คงข้อความ & ล้าง Metadata" ของการบีบอัด PDF จะคืนไฟล์ที่ล้าง Metadata แล้วเสมอแม้ขนาดอาจไม่เล็กลง ส่วนโหมดบีบอัดภาพจะลองโหมดโครงสร้างก่อน และหากไม่มีโหมดใดเล็กลงจะเลือกไฟล์ที่ล้าง Metadata แล้วที่เล็กที่สุด (ไม่คืนไฟล์ต้นฉบับ) พร้อมแจ้งว่าขนาดอาจใหญ่กว่าเดิมเล็กน้อย
- PDF ทุกผลลัพธ์ใช้ `sanitizePdfMetadata` จาก `lib/pdfMetadata.ts` เพื่อลบทุกช่องใน Info dictionary (รวมวันที่สร้าง/แก้ไขและช่องกำหนดเอง), ลบ XMP metadata streams และไฟล์แนบ/Embedded files ทั้งหมด, กวาด object ที่ไม่ถูกอ้างอิง, สร้าง trailer `/ID` ใหม่ แล้วประทับ `Producer`/`Creator` เป็น `PIXELFORGETH`
- การแปลงรูปเป็น PDF ใช้ขนาดพิกเซลเป็นขนาดหน้ากระดาษ (1px = 1pt) และย่อหน้ากระดาษลงตามสัดส่วนหากด้านใดเกิน 14,400 pt
- งานวิดีโอแบบหลายไฟล์จะทำงานต่อเมื่อบางไฟล์ล้มเหลวและสรุปรายชื่อไฟล์ที่ล้มเหลวเมื่อจบ (ยกเว้นการยกเลิกหรือปัญหาเอนจิน FFmpeg ซึ่งจะหยุดทั้งงาน)
- GIF ที่สร้างจากวิดีโอต้องยาวไม่เกิน 20 วินาที
- วิดีโอแบบตัดต่อแบบแม่นยำอาจต้องใช้เวลาและหน่วยความจำมาก ขึ้นอยู่กับอุปกรณ์
- งาน PDF (บีบอัด/รวม/แยกหน้า/แปลงรูปเป็น PDF) งานวิดีโอ (compress/convert/trim) และงานรูปภาพแบบหลายไฟล์ (compress/convert/resize) มีปุ่มยกเลิกระหว่างประมวลผล (หยุดหลังจบขั้นตอนย่อยปัจจุบัน) พร้อมคืนหน่วยความจำและ blob preview URL เมื่อยกเลิกหรือออกจากหน้า
- ค่าตัวเลขสำหรับขนาด/เวลา/ความละเอียดต้องเป็นค่าที่ถูกต้องและไม่เกินขีดจำกัดของ Canvas/เครื่องมือ; หน้าจอจะแจ้งเตือนเป็นภาษาไทยก่อนเริ่มประมวลผล

## โครงสร้างโปรเจกต์

```text
app/                     หน้าเว็บ (App Router), metadata, SEO routes, error boundaries, legal pages
  icon.svg               favicon/ไอคอน pixel anvil
  manifest.ts            Web App Manifest (/manifest.webmanifest)
  robots.ts              /robots.txt
  sitemap.ts             /sitemap.xml (หน้าหลัก + ทุกเครื่องมือจาก TOOLS_LIST + หน้าข้อมูล)
  opengraph-image.tsx    รูปภาพ Open Graph/Twitter (สร้างตอน build)
  privacy/ licenses/ terms/ legal/  หน้าข้อมูลและกฎหมาย
components/
  context/               GameContext (XP/level), SoundContext (8-bit SFX)
  game/                  Hero, HUD, overlays, count-up/reduced-motion hooks
  layout/                Header, sidebar, LegalPage shell
  tools/                 Workspaces ของแต่ละเครื่องมือ + useUnmountRef
  ui/                    Dropzone, progress bar, loot cards, notices ฯลฯ
lib/
  siteUrl.ts             จัดการ NEXT_PUBLIC_SITE_URL และ absolute URL
  ffmpegLoader.ts        โหลด/จัดการ FFmpeg worker แบบ local
  imageForge.ts          Canvas pipeline กลาง (resize/convert/ล้าง EXIF)
  fileTypes.ts           ตัวตรวจชนิดไฟล์ PDF/วิดีโอและ accept filter กลาง
  inputLimits.ts         นโยบายขนาดไฟล์และขีดจำกัด Canvas กลาง
  limits.ts              ขีดจำกัดจำนวนไฟล์ต่อรอบ/ผลลัพธ์ split และตัวช่วยแบ่ง batch
  previewUrls.ts         คืนหน่วยความจำ blob preview URL
  assetManifest.ts       อ่าน path แฮชของ FFmpeg/PDF.js จาก asset-manifest.json
  pdfPageSize.ts         จำกัดขนาดหน้ากระดาษ PDF สูงสุด 14,400 pt
  pdfMetadata.ts         ล้าง Info/XMP metadata และไฟล์แนบของ PDF, กวาด object ที่ไม่ถูกอ้างอิง, สร้าง trailer /ID ใหม่ และประทับ Producer/Creator เป็น PIXELFORGETH
  pdfRanges.ts           parse/format ช่วงหน้า PDF
  turboTranscode.ts      WebCodecs transcoding
  zipHelper.ts           สร้าง ZIP และดาวน์โหลด
  __tests__/             Vitest unit tests
scripts/copy-ffmpeg-core.mjs  คัดลอก/แฮชเอนจิน + worker + data + legal assets และเขียน manifest
legal/                   ข้อความสัญญาอนุญาต FFmpeg และฟอนต์
public/                  assets ที่ generate ตอน install/build (ไม่ track ใน git)
.env.example             ตัวอย่างตัวแปรสภาพแวดล้อม (ไม่บังคับ)
next.config.mjs          CSP, security headers, cache headers
.github/workflows/ci.yml CI: lint, typecheck, test, build, audit
.github/dependabot.yml     weekly npm + GitHub Actions update checks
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

## การตรวจสอบหลังเปิดใช้งาน (Post-release monitoring)

หลัง deploy ขึ้น production แล้ว ให้ตรวจตามรอบต่อไปนี้ และบันทึกผลไว้ใน PR หรือ release notes:

1. **รายสัปดาห์ — Dependabot และ CI:** ตรวจ Dependabot alerts/PRs (`.github/dependabot.yml` ตั้งให้ตรวจ `npm` และ GitHub Actions ทุกวันจันทร์) รอ CI ผ่านทั้ง lint, typecheck, test, build และ `npm audit --omit=dev --audit-level=high` ก่อน merge; หากมีช่องโหว่ระดับ high/critical ให้อัปเดตและ deploy แก้ไขโดยเร็ว — Dependabot ตั้ง ignore major ของ `@ffmpeg/core`, `@ffmpeg/ffmpeg`, `pdfjs-dist` (ต้องอัปเกรดพร้อม smoke test ตามข้อ 3) ไว้แล้วจนกว่าจะมี PR migration เฉพาะ
2. **รายเดือน — ตรวจสอบ dependencies และความปลอดภัย:** รัน `npm audit --omit=dev --audit-level=high`, `npm outdated` และตรวจ GitHub Secret scanning / Dependabot alerts; ทบทวนว่าไม่มีคำขอภายนอก (analytics/CDN) หลุดเข้ามา และตรวจว่า `main` ยังถูก protect ด้วย required CI
3. **ทุกครั้งที่อัปเกรด `@ffmpeg/core`, `@ffmpeg/ffmpeg`, `pdfjs-dist` หรือ `mediabunny`:** ทำตามลำดับนี้ก่อน merge/deploy
   - `npm ci && npm run build` แล้วตรวจว่า `public/asset-manifest.json` มี hash ใหม่ และ `/legal/FFmpeg-GPL-2.0.txt`, `/legal/FFmpeg-SOURCE-OFFER.txt` ยังถูกคัดลอกครบ
   - ตรวจไฟล์ใต้ `/ffmpeg/<hash>/*` และ `/pdfjs/<hash>/*` ว่าโหลดได้ 200, เป็น `public, max-age=31536000, immutable`, และหน้าเว็บไม่สร้างคำขอไป `/ffmpeg` หรือ `/pdfjs` แบบไม่มี hash (ยกเว้นกรณี fallback) — หาก `@ffmpeg/ffmpeg` worker import ไฟล์ย่อยเพิ่ม ให้เพิ่มไฟล์นั้นใน `WORKER_FILES` ของ `scripts/copy-ffmpeg-core.mjs` (มี unit test `ffmpegWorkerAssets` ตรวจสอบรายการ import)
   - ทดสอบ smoke บน `npm run start` (หรือ preview URL): PDF compress, merge, split, img-to-pdf และ video compress, trim, convert กับไฟล์ตัวอย่างจริง รวมถึงกรณียกเลิกงาน PDF และตรวจ Console/CSP ว่าไม่มี violation
   - ตรวจสัญญาอนุญาตของ dependency ที่เปลี่ยน (`npm ls <package>`, `THIRD_PARTY_NOTICES.md`, `/licenses`, `/legal`) และอัปเดตเอกสารหากเวอร์ชันหรือข้อความสัญญาอนุญาตเปลี่ยน
4. **หลัง deploy ทุกครั้ง:** ตรวจ `/`, `/image/compress`, `/asset-manifest.json`, `/robots.txt`, `/sitemap.xml` และหน้า legal ว่าตอบ 200; ตรวจ headers `Content-Security-Policy`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Embedder-Policy: require-corp`, ไม่มี `X-Powered-By`, และไฟล์แฮชมี `Cache-Control: public, max-age=31536000, immutable`; ตรวจว่ามี Console error หรือ CSP violation หรือไม่

## การ deploy

- ควร host บนแพลตฟอร์มที่รัน Next.js server ได้ (เช่น Vercel หรือ Node server) เพื่อให้ `headers()` ใน `next.config.mjs` ทำงานและส่ง CSP/security headers ครบ
- ต้องให้ `prebuild` (หรือ `npm run postinstall`) ทำงานก่อน build เพื่อให้มีไฟล์ `/ffmpeg/<hash>`, `/pdfjs/<hash>`, `/legal` และ `/asset-manifest.json`; หากแพลตฟอร์มปิด lifecycle scripts ให้เพิ่มขั้นตอน `node scripts/copy-ffmpeg-core.mjs` ก่อน `next build` และรวมไฟล์ `public/` ที่ generate แล้วไว้ใน deployment output
- ตั้ง `NEXT_PUBLIC_SITE_URL` เป็นโดเมนจริงตอน build (ถ้าไม่ใช่ `https://pixelforgeth.com`) เพื่อให้ `metadataBase`, Open Graph URL, `sitemap.xml` และ `robots.txt` ชี้ไปโดเมนที่ถูกต้อง
- หากใช้ static export (`output: 'export'`) headers ใน `next.config.mjs` จะไม่ถูกใช้ ต้องตั้งค่า CSP/security headers และ cache headers ของ `/ffmpeg/<hash>/*`, `/pdfjs/<hash>/*`, `/asset-manifest.json` ที่ CDN/โฮสติ้งเอง
- รัน `npm run build` แล้ว `npm run start` สำหรับ Node server มาตรฐาน

## ลิขสิทธิ์และสัญญาอนุญาต

- โค้ดของโปรเจกต์นี้เผยแพร่ภายใต้ [MIT License](LICENSE)
- `@ffmpeg/core` เผยแพร่ภายใต้ GPL-2.0-or-later โดยมีข้อความสัญญาอนุญาตและข้อเสนอซอร์สโค้ดแนบไปกับไฟล์เอนจินที่ให้บริการ และคัดลอกเอกสารที่มี stable path ไว้ที่ `/legal/FFmpeg-GPL-2.0.txt`, `/legal/FFmpeg-SOURCE-OFFER.txt`
- ซอฟต์แวร์บุคคลที่สามและฟอนต์อื่น ๆ ดูรายละเอียดได้ที่ [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), หน้า `/licenses` และหน้า `/legal`
- โปรดตรวจสอบข้อผูกพันตาม GPL และสัญญาอนุญาตอื่น ๆ ก่อนนำเว็บไซต์ไปเผยแพร่หรือดัดแปลงต่อ

## การแก้ปัญหา (Troubleshooting)

### เอนจิน FFmpeg / PDF.js หายไป (missing engine assets)

อาการ: เครื่องมือวิดีโอหรือ PDF compress ขึ้นข้อผิดพลาดเรื่องโหลดเอนจิน, Network แสดง 404 ที่ `/asset-manifest.json`, `/ffmpeg/<hash>/...` หรือ `/pdfjs/<hash>/...`

สาเหตุ: โฟลเดอร์ `public/ffmpeg/`, `public/pdfjs/`, `public/legal/` และ `public/asset-manifest.json` ถูก ignore ใน git และสร้างโดย `scripts/copy-ffmpeg-core.mjs`; หาก `postinstall`/`prebuild` ไม่ได้รัน (เช่น `npm ci --ignore-scripts` หรือคัดลอกเฉพาะ source โดยไม่มี `node_modules`) ไฟล์เหล่านี้จะไม่มี

วิธีแก้:

1. รัน `npm ci` โดยไม่ข้าม scripts หรือรัน `npm run postinstall`
2. ตรวจว่ามี `node_modules/@ffmpeg/core/dist/esm/ffmpeg-core.wasm` และ `node_modules/pdfjs-dist/build/pdf.worker.min.mjs`
3. รัน `node scripts/copy-ffmpeg-core.mjs` แล้วตรวจว่า `public/asset-manifest.json` ถูกสร้างและชี้ไปโฟลเดอร์แฮชที่มีไฟล์จริง
4. ลบ `.next/` แล้วรัน `npm run build` ใหม่

### build ล้มเหลวที่ next/font/google

ต้องมีเครือข่ายเพื่อดาวน์โหลดฟอนต์ในขั้นตอน compile/build ครั้งแรก (หรือมี font cache ของ Next อยู่แล้ว) หาก build แบบ offline ให้รัน build ในสภาพแวดล้อมที่มีอินเทอร์เน็ตหรือเตรียม cache ฟอนต์ไว้ก่อน; หลัง build แล้วผู้ใช้ปลายทางไม่ต้องเชื่อมต่อ Google Fonts

## รายงานช่องโหว่

กรุณาอ่านวิธีรายงานอย่างปลอดภัยได้ที่ [SECURITY.md](SECURITY.md) และหลีกเลี่ยงการเปิด public issue สำหรับปัญหาด้านความปลอดภัย
