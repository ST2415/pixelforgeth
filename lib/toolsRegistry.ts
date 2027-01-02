export type ToolCategory = 'image' | 'pdf' | 'video';

export interface ToolItem {
  id: string;
  href: string;
  titleTh: string;
  titleEn: string;
  description: string;
  category: ToolCategory;
  status: 'ACTIVE' | 'READY';
  acceptTypes: string;
  badgeText: string;
}

export const CATEGORY_META: Record<
  ToolCategory,
  {
    nameTh: string;
    nameEn: string;
    color: string;
    icon: string;
  }
> = {
  image: {
    nameTh: 'สายช่างภาพ (Image Forge)',
    nameEn: 'IMAGE FORGE',
    color: '#42a5f5',
    icon: '🖼️',
  },
  pdf: {
    nameTh: 'สายนักปราชญ์ (PDF Tome)',
    nameEn: 'PDF TOME',
    color: '#7ee4e3',
    icon: '📜',
  },
  video: {
    nameTh: 'สายนักตัดต่อ (Video Arena)',
    nameEn: 'VIDEO ARENA',
    color: '#99ff88',
    icon: '🎬',
  },
};

export const TOOLS_LIST: ToolItem[] = [
  {
    id: 'image-compress',
    href: '/image/compress',
    titleTh: 'ย่อขนาดรูปภาพ',
    titleEn: 'COMPRESS IMAGE',
    description: 'บีบอัดไฟล์ JPG, PNG, WebP ด้วย Canvas พร้อมเลือกคุณภาพและความกว้างสูงสุดก่อนบันทึก',
    category: 'image',
    status: 'ACTIVE',
    acceptTypes: 'JPG, PNG, WebP',
    badgeText: 'READY',
  },
  {
    id: 'image-convert',
    href: '/image/convert',
    titleTh: 'แปลงนามสกุลรูป',
    titleEn: 'CONVERT IMAGE',
    description: 'หลอมเปลี่ยนนามสกุลไฟล์ภาพข้ามไปมาระหว่าง JPG, PNG และ WebP ทันที',
    category: 'image',
    status: 'ACTIVE',
    acceptTypes: 'JPG, PNG, WebP',
    badgeText: 'READY',
  },
  {
    id: 'image-resize',
    href: '/image/resize',
    titleTh: 'ปรับขนาดรูปภาพ',
    titleEn: 'RESIZE & STRIP EXIF',
    description: 'ปรับความกว้าง-ความสูงตามต้องการ พร้อมล้างข้อมูลพิกัด GPS ออกจากภาพ',
    category: 'image',
    status: 'ACTIVE',
    acceptTypes: 'JPG, PNG, WebP',
    badgeText: 'READY',
  },
  {
    id: 'pdf-merge',
    href: '/pdf/merge',
    titleTh: 'รวมไฟล์ PDF',
    titleEn: 'MERGE PDF',
    description: 'ผสานคัมภีร์ PDF หลายฉบับเข้าเป็นเล่มเดียวกันอย่างรวดเร็ว',
    category: 'pdf',
    status: 'ACTIVE',
    acceptTypes: 'PDF',
    badgeText: 'READY',
  },
  {
    id: 'pdf-split',
    href: '/pdf/split',
    titleTh: 'แยกหน้า PDF',
    titleEn: 'SPLIT PDF',
    description: 'ดึงเฉพาะหน้าที่ต้องการออกจากเอกสาร PDF ต้นฉบับออกมาเป็นไฟล์ใหม่',
    category: 'pdf',
    status: 'ACTIVE',
    acceptTypes: 'PDF',
    badgeText: 'READY',
  },
  {
    id: 'pdf-img-to-pdf',
    href: '/pdf/img-to-pdf',
    titleTh: 'รูปภาพเป็น PDF',
    titleEn: 'IMAGES TO PDF',
    description: 'รวบรวมรูปภาพหลายใบเข้าเล่มเป็นเอกสาร PDF ไฟล์เดียว พร้อมล้าง EXIF/GPS และ Metadata',
    category: 'pdf',
    status: 'ACTIVE',
    acceptTypes: 'JPG, PNG, WebP',
    badgeText: 'READY',
  },
  {
    id: 'video-trim',
    href: '/video/trim',
    titleTh: 'ตัดช่วงวิดีโอ',
    titleEn: 'TRIM VIDEO',
    description: 'ตัดเลือกเฉพาะช่วงเวลาที่ต้องการของวิดีโอในเบราว์เซอร์',
    category: 'video',
    status: 'ACTIVE',
    acceptTypes: 'MP4, WebM, MOV',
    badgeText: 'READY',
  },
  {
    id: 'video-convert',
    href: '/video/convert',
    titleTh: 'วิดีโอเป็น MP3/GIF',
    titleEn: 'VIDEO TO MP3 / GIF',
    description: 'สกัดเฉพาะไฟล์เสียง MP3 หรือหลอมคลิปสั้นเป็นภาพเคลื่อนไหว GIF',
    category: 'video',
    status: 'ACTIVE',
    acceptTypes: 'MP4, WebM',
    badgeText: 'READY',
  },
  {
    id: 'pdf-compress',
    href: '/pdf/compress',
    titleTh: 'ย่อขนาดไฟล์ PDF',
    titleEn: 'COMPRESS PDF',
    description: 'ลดขนาดไฟล์ PDF ในเบราว์เซอร์ เหมาะสำหรับไฟล์เอกสารที่มีรูปภาพหรือหน้าสแกน',
    category: 'pdf',
    status: 'ACTIVE',
    acceptTypes: 'PDF',
    badgeText: 'READY',
  },
  {
    id: 'video-compress',
    href: '/video/compress',
    titleTh: 'ย่อขนาดวิดีโอ',
    titleEn: 'COMPRESS VIDEO',
    description: 'บีบอัดไฟล์วิดีโอให้เล็กลงเป็น MP4 บนเบราว์เซอร์ด้วย FFmpeg แบบไม่ส่งไฟล์ขึ้นเซิร์ฟเวอร์',
    category: 'video',
    status: 'ACTIVE',
    acceptTypes: 'MP4, WebM, MOV',
    badgeText: 'READY',
  },
];

/** Looks up a tool by its stable registry id. */
export function getToolById(id: string): ToolItem | undefined {
  return TOOLS_LIST.find((tool) => tool.id === id);
}