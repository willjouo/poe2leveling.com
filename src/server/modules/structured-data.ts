import { config } from './config';
import { siteInfo } from './site';

const SITE_NAME = 'PoE 2 Leveling';
const SITE_TITLE = 'Path of Exile 2 Campaign Guide';

/** escape < */
function toScript(data: object): string {
  const json = JSON.stringify(data, null, 2).replace(/</g, '\\u003c');
  return `<script type="application/ld+json">\n${json}\n</script>`;
}

function website() {
  return {
    '@type': 'WebSite',
    '@id': `${config.siteUrl}/#website`,
    name: SITE_NAME,
    alternateName: SITE_TITLE,
    url: `${config.siteUrl}/`,
    inLanguage: 'en',
  };
}

const GAME = { '@type': 'VideoGame', name: 'Path of Exile 2' };

export function homeJsonLd(description: string): string {
  return toScript({
    '@context': 'https://schema.org',
    '@graph': [
      { ...website(), description },
      {
        '@type': 'WebPage',
        '@id': `${config.siteUrl}/#webpage`,
        url: `${config.siteUrl}/`,
        name: SITE_TITLE,
        description,
        isPartOf: { '@id': `${config.siteUrl}/#website` },
        about: GAME,
        dateModified: siteInfo().lastUpdate,
        inLanguage: 'en',
      },
    ],
  });
}

export function guideJsonLd(guide: { id: string; name: string }, description: string): string {
  const url = `${config.siteUrl}/${guide.id}`;
  return toScript({
    '@context': 'https://schema.org',
    '@graph': [
      website(),
      {
        '@type': 'Article',
        '@id': `${url}#article`,
        headline: `${guide.name} walkthrough - ${SITE_TITLE}`,
        description,
        url,
        mainEntityOfPage: url,
        isPartOf: { '@id': `${config.siteUrl}/#website` },
        about: GAME,
        author: { '@type': 'Organization', name: SITE_NAME, url: `${config.siteUrl}/` },
        publisher: { '@type': 'Organization', name: SITE_NAME, url: `${config.siteUrl}/` },
        image: `${config.siteUrl}/assets/card.jpg`,
        dateModified: siteInfo().lastUpdate,
        inLanguage: 'en',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: SITE_TITLE, item: `${config.siteUrl}/` },
          { '@type': 'ListItem', position: 2, name: guide.name, item: url },
        ],
      },
    ],
  });
}
