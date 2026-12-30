import { HOW_TO_START, QUESTIONS_AND_ANSWERS, WHAT_IT_IS } from '../shared/aboutGame.ts';
import { BRAND_DESCRIPTION, BRAND_NAME, BRAND_TAGLINE } from '../shared/brand.ts';
import { ABOUT_PATH, HOME_PAGE, PUBLIC_PAGES, type PublicPage } from '../shared/pages.ts';

/** What search engines and AI assistants are told about the site. Addresses follow the site's own. */

export function pageAddress(origin: string, page: PublicPage): string {
  return `${origin}${page.path}`;
}

/**
 * Everything may be read. Private pages say "noindex" themselves, and a page has to be
 * readable for that to be seen, so they are not blocked here.
 */
export function robotsTxt(origin: string): string {
  return `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`;
}

export function sitemapXml(origin: string): string {
  const urls = PUBLIC_PAGES.map((p) => `  <url><loc>${pageAddress(origin, p)}</loc></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

/** A plain-text summary that some AI tools look for (llmstxt.org). Google says it does not use it. */
export function llmsTxt(origin: string): string {
  return [
    `# ${BRAND_NAME}`,
    `> ${BRAND_DESCRIPTION}`,
    WHAT_IT_IS,
    '## How to start a game',
    HOW_TO_START.map((step, i) => `${i + 1}. ${step}`).join('\n'),
    '## Common questions',
    ...QUESTIONS_AND_ANSWERS.map(({ q, a }) => `### ${q}\n\n${a}`),
    '## Pages',
    PUBLIC_PAGES.map((p) => `- [${p.name}](${pageAddress(origin, p)}): ${p.description}`).join('\n'),
  ].join('\n\n') + '\n';
}

/** Facts in the format search engines read, on the home page and "How it works". Others get none. */
export function structuredData(origin: string, page: PublicPage): string {
  if (page !== HOME_PAGE && page.path !== ABOUT_PATH) return '';
  const home = pageAddress(origin, HOME_PAGE);
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', '@id': `${home}#website`, name: BRAND_NAME, alternateName: `${BRAND_NAME}: ${BRAND_TAGLINE}`, url: home },
      {
        '@type': ['VideoGame', 'WebApplication'],
        '@id': `${home}#game`,
        name: BRAND_NAME,
        description: BRAND_DESCRIPTION,
        url: home,
        image: `${origin}/share/home.jpg`,
        genre: ['Quiz', 'Trivia', 'Party game'],
        applicationCategory: 'GameApplication',
        operatingSystem: 'Any',
        gamePlatform: 'Web browser',
        playMode: ['SinglePlayer', 'MultiPlayer'],
        inLanguage: ['en', 'sw'],
        isAccessibleForFree: true,
        audience: { '@type': 'Audience', geographicArea: { '@type': 'Country', name: 'Kenya' } },
      },
    ],
  };
  // "<" is written as a code, so that no text can close the script tag early.
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}
