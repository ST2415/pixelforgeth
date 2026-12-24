import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'PIXELFORGETH — 100% Client-Side File Forge',
    short_name: 'PIXELFORGETH',
    description:
      'เครื่องมือย่อขนาดรูปภาพ แปลงไฟล์ รวม/แยก/บีบอัด PDF และตัดต่อวิดีโอในเบราว์เซอร์ ธีม RPG พิกเซล 16-bit',
    lang: 'th',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#1d1f29',
    theme_color: '#1d1f29',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
  };
}
