import { BRAND_TAGLINE } from '../shared/brand.ts';
import { decodeDuelPayload, duelResultHeadline } from '../lib/duelChallenge.ts';
import { containsProfanity } from './moderation.ts';

/**
 * The title, line of text and picture that WhatsApp and other apps show for a shared link.
 * They read the page without running it, so the server has to write these into the HTML.
 * The pictures are in public/share, made from docs/share-images.html.
 */
interface LinkPreview {
  title: string;
  description: string;
  image: 'daily' | 'duel' | 'reference' | 'home';
}

function previewFor(url: URL): LinkPreview {
  const path = url.pathname.replace(/\/+$/, '') || '/';

  if (path === '/daily' || url.searchParams.get('daily') === '1') {
    return {
      title: 'Six questions about Kenya. How many can you get?',
      description: 'Slang, music, counties and old TV. New questions every day.',
      image: 'daily',
    };
  }
  if (path === '/duel') {
    const decoded = decodeDuelPayload(url.searchParams.get('d'));
    // Anyone can put any name in a link, so a rude one gets the general preview.
    const rude = [decoded?.creatorName, decoded?.opponent?.name].some((n) => n && containsProfanity(n));
    const duel = rude ? null : decoded;
    if (duel?.opponent) {
      // The headline names the winner first, so the higher score goes first too.
      const scores = [duel.creatorScore, duel.opponent.score].sort((a, b) => b - a);
      return {
        title: `${duelResultHeadline(duel, 'english')}, ${scores.join(' to ')}`,
        description: 'See the result and play a rematch on new questions.',
        image: 'duel',
      };
    }
    return {
      title: duel
        ? `${duel.creatorName} scored ${duel.creatorScore}. Can you beat it?`
        : 'Challenge a friend to six questions',
      description: 'Same six questions about Kenya. No app to install.',
      image: 'duel',
    };
  }
  if (path === '/reference' || path === '/tile-reveal') {
    return {
      title: 'Can you name the cartoon or the advert?',
      description: 'One clue and one photo for each. Ten questions.',
      image: 'reference',
    };
  }
  if (/^\/(?:play|join)\//.test(path) || url.searchParams.has('join')) {
    return {
      title: 'Join the game',
      description: 'Open the link and play on your phone. No app to install.',
      image: 'home',
    };
  }
  return {
    title: BRAND_TAGLINE,
    description: 'Slang, music, counties and old TV. Play alone or with friends.',
    image: 'home',
  };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Replaces everything between the link-preview markers in index.html. */
export function withLinkPreview(html: string, origin: string, requestUrl: string): string {
  let url: URL;
  try {
    url = new URL(requestUrl, origin);
  } catch {
    url = new URL(origin);
  }
  const { title, description, image } = previewFor(url);
  const tags = [
    ['og:title', title],
    ['og:description', description],
    ['og:type', 'website'],
    ['og:url', `${origin}${url.pathname}`],
    ['og:image', `${origin}/share/${image}.jpg`],
    ['og:image:width', '1200'],
    ['og:image:height', '630'],
  ].map(([property, content]) => `<meta property="${property}" content="${escapeHtml(content)}" />`);
  tags.push('<meta name="twitter:card" content="summary_large_image" />');
  return html.replace(
    /<!-- link-preview -->[\s\S]*<!-- \/link-preview -->/,
    // A function, so that "$" in a player's name is not read as a replacement pattern.
    () => tags.join('\n    ')
  );
}
