import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/siteUrl';
import { TOOLS_LIST } from '@/lib/toolsRegistry';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: siteUrl('/'),
      lastModified,
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: siteUrl('/privacy'),
      lastModified,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: siteUrl('/licenses'),
      lastModified,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: siteUrl('/terms'),
      lastModified,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: siteUrl('/legal'),
      lastModified,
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
