/** @type {import('next').NextConfig} */
const isDev = process.env.NODE_ENV === 'development';

// Everything is served from this origin (no CDN, no analytics):
// - Next's static pages hydrate with inline bootstrap scripts, so script-src needs 'unsafe-inline'.
// - FFmpeg / PDF.js instantiate WebAssembly, so script-src needs 'wasm-unsafe-eval'.
// - @ffmpeg/ffmpeg loads its core JS/WASM from blob: URLs created in the page, and the
//   worker fetches that WASM blob, so connect-src also needs blob:.
// - Dev mode (HMR + source maps) additionally needs 'unsafe-eval' and WebSockets.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "media-src 'self' blob:",
  "font-src 'self' data:",
  `connect-src 'self' blob:${isDev ? ' ws: wss:' : ''}`,
  "worker-src 'self' blob:",
  "child-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
  { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Embedder-Policy', value: 'require-corp' },
];

const nextConfig = {
  poweredByHeader: false,
  // `next dev` exposes a Network URL for phones on the same Wi-Fi. Allow common
  // private LAN origins so HMR and dev assets work there instead of failing/reloading.
  allowedDevOrigins: [
    '10.*.*.*',
    '192.168.*.*',
    ...Array.from({ length: 16 }, (_, i) => `172.${16 + i}.*.*`),
    '*.local',
  ],
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
      // The engine files (about 32 MB for FFmpeg) never change between releases,
      // so the browser can keep them for a week instead of downloading them every visit.
      {
        source: '/ffmpeg/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=2592000' },
        ],
      },
      {
        source: '/pdfjs/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=2592000' },
        ],
      },
    ];
  },
};

export default nextConfig;
