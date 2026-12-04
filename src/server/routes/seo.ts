import { Router } from 'express';
import { config } from '../modules/config';
import { guideService } from '../modules/guides';
import { siteInfo } from '../modules/site';

const seoRouter = Router();

interface SitemapEntry {
  path: string;
  lastmod: string;
  changefreq: 'monthly' | 'yearly';
  priority: string;
}

/** Last change of the legal and privacy pages. Update when editing legal.html or privacy.html. */
const LEGAL_LAST_UPDATE = '2025-11-12';

function renderSitemap(): string {
  const { lastUpdate } = siteInfo();
  const entries: SitemapEntry[] = [
    { path: '/', lastmod: lastUpdate, changefreq: 'monthly', priority: '1.0' },
    ...guideService.getGuideIds().map((id): SitemapEntry => ({
      path: `/${id}`,
      lastmod: lastUpdate,
      changefreq: 'monthly',
      priority: '0.9',
    })),
    { path: '/legal', lastmod: LEGAL_LAST_UPDATE, changefreq: 'yearly', priority: '0.1' },
    { path: '/privacy', lastmod: LEGAL_LAST_UPDATE, changefreq: 'yearly', priority: '0.1' },
  ];
  const urls = entries.map(
    (e) => `  <url>
    <loc>${config.siteUrl}${e.path}</loc>
    <lastmod>${e.lastmod}</lastmod>
    <changefreq>${e.changefreq}</changefreq>
    <priority>${e.priority}</priority>
  </url>`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`;
}

seoRouter.get('/sitemap.xml', (_req, res) => {
  res.type('application/xml; charset=utf-8').send(renderSitemap());
});

seoRouter.get('/robots.txt', (_req, res) => {
  res.type('text/plain; charset=utf-8').send(`User-agent: *
Disallow:

Sitemap: ${config.siteUrl}/sitemap.xml
`);
});

export default seoRouter;
