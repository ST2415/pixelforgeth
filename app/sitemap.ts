import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/siteUrl';
import { LEGAL_REVISION_ISO } from '@/lib/legal';
import { TOOLS_LIST } from '@/lib/toolsRegistry';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const legalLastModified = new Date(LEGAL_REVISION_ISO);

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: siteUrl('/'),
      lastModified,
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: siteUrl('/privacy'),
      lastModified: legalLastModified,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: siteUrl('/licenses'),
      lastModified: legalLastModified,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: siteUrl('/terms'),
      lastModified: legalLastModified,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: siteUrl('/legal'),
      lastModified: legalLastModified,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
  ];

  const toolRoutes: MetadataRoute.Sitemap = TOOLS_LIST.map((tool) => ({
    url: siteUrl(tool.href),
    lastModified,
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  return [...staticRoutes, ...toolRoutes];
}
