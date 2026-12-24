export const DEFAULT_SITE_URL = 'https://pixelforgeth.com';

/** Normalizes NEXT_PUBLIC_SITE_URL to a trailing-slash-free http(s) origin (+ optional base path). */
function normalizeSiteUrl(raw: string | undefined): string {
  const candidate = raw?.trim();
  if (!candidate) return DEFAULT_SITE_URL;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return DEFAULT_SITE_URL;
    return `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

/** Public base URL used for metadataBase, Open Graph, sitemap and robots. */
export const SITE_URL = normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);

/** Builds an absolute URL for a site-relative path. */
export function siteUrl(path = '/'): string {
  if (/^https?:\/\//i.test(path)) return path;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${normalizedPath}`;
}
