export interface AssetManifest {
  ffmpegBase: string;
  pdfjsBase: string;
}

export const DEFAULT_ASSET_MANIFEST: AssetManifest = {
  ffmpegBase: '/ffmpeg',
  pdfjsBase: '/pdfjs',
};

// Same-origin absolute path made of plain segments only (no queries, backslashes or traversal).
const SAFE_ASSET_PATH = /^\/(?:[A-Za-z0-9._~-]+\/)*[A-Za-z0-9._~-]+$/;

/** Keep manifest-provided bases as same-origin absolute paths; anything else falls back. */
export function sanitizeAssetBase(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim().replace(/\/+$/, '');
  if (!SAFE_ASSET_PATH.test(trimmed)) return fallback;
  if (trimmed.split('/').some((segment) => segment === '.' || segment === '..')) return fallback;
  return trimmed;
}

export async function loadAssetManifest(): Promise<AssetManifest> {
  try {
    const res = await fetch('/asset-manifest.json', { cache: 'no-store' });
    if (!res.ok) return { ...DEFAULT_ASSET_MANIFEST };
    const data = await res.json();
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return { ...DEFAULT_ASSET_MANIFEST };
    }
    return {
      ffmpegBase: sanitizeAssetBase(data.ffmpegBase, DEFAULT_ASSET_MANIFEST.ffmpegBase),
      pdfjsBase: sanitizeAssetBase(data.pdfjsBase, DEFAULT_ASSET_MANIFEST.pdfjsBase),
    };
  } catch {
    return { ...DEFAULT_ASSET_MANIFEST };
  }
}

let manifestPromise: Promise<AssetManifest> | null = null;

/** Resolves the generated versioned asset bases once per page load (bypassing HTTP cache). */
export function getAssetManifest(): Promise<AssetManifest> {
  if (!manifestPromise) manifestPromise = loadAssetManifest();
  return manifestPromise;
}
