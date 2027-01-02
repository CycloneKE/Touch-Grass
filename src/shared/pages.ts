import { BRAND_DESCRIPTION, BRAND_NAME, BRAND_TAGLINE } from './brand.ts';

/**
 * What each page is called in search results and in the browser tab.
 *
 * Only the pages listed here are offered to search engines. Everything else (rooms, duels,
 * question sheets, the admin page) is private or short-lived, and is marked "noindex".
 */
export interface PublicPage {
  path: string;
  /** Short name, for links and headings. */
  name: string;
  /** Written the way somebody would search. The game's name is added after it. */
  title: string;
  description: string;
}

export const HOME_PAGE: PublicPage = {
  path: '/',
  name: 'Home',
  title: BRAND_TAGLINE,
  description: BRAND_DESCRIPTION,
};

export const ABOUT_PATH = '/about';

export const PUBLIC_PAGES: PublicPage[] = [
  HOME_PAGE,
  {
    path: ABOUT_PATH,
    name: 'How it works',
    title: 'How to play the Kenyan quiz game with friends and family',
    description: `How ${BRAND_NAME} works: how many people can play, what you need, the categories, the languages, and how to play with or without a TV.`,
  },
  {
    path: '/host',
    name: 'Host a game',
    title: 'Host a Kenyan trivia night at home, at work or in a pub',
    description: 'Start a quiz on a TV, on everyone\'s own phones, or on one phone you pass around. Friends join with a 4-letter code. No app to install.',
  },
  {
    path: '/daily',
    name: 'Daily quiz',
    title: 'Daily Kenya quiz: ten hard questions every day',
    description: 'Ten hard questions about Kenya every day: slang, music, counties and old TV. Play alone, keep your streak and share your score.',
  },
  {
    path: '/duel',
    name: 'Quiz duel',
    title: 'Quiz duel: Kenyan trivia against a friend or anyone online',
    description: 'Answer the same questions at the same time on two phones. Call a friend with a short code, or be matched with somebody online. Duel hour is every night at 9 PM.',
  },
  {
    path: '/reference',
    name: 'Guess the reference',
    title: 'Guess the cartoon or the Kenyan advert',
    description: 'Old cartoons and Kenyan adverts, each from one clue and one photo. Ten questions to play alone.',
  },
  {
    path: '/brackets',
    name: 'Pub bracket',
    title: 'Pub quiz knockout for 4 to 16 teams',
    description: 'Run a pub quiz as a knockout cup for 4 to 16 teams, with the questions and the bracket on one big screen.',
  },
  {
    path: '/groups',
    name: 'Group boards',
    title: 'Quiz leaderboard for chamas, offices and groups of friends',
    description: 'Start a group, play a Ranked night of 12 questions together, and see how your group compares with others this month. No account needed.',
  },
  {
    path: '/local',
    name: 'Pass one phone',
    title: 'Pass-the-phone party quiz for one phone',
    description: 'A Kenyan party quiz for a group with only one phone. Take turns, answer and pass it on.',
  },
  {
    path: '/privacy',
    name: 'Privacy Policy',
    title: 'Privacy Policy',
    description: `What ${BRAND_NAME} saves about players, and for how long.`,
  },
  {
    path: '/terms',
    name: 'Terms of Use',
    title: 'Terms of Use',
    description: `The rules for using ${BRAND_NAME}.`,
  },
  {
    path: '/credits',
    name: 'Photo Credits',
    title: 'Photo Credits',
    description: `The photographers behind the pictures in ${BRAND_NAME}, and the licences.`,
  },
];

/** The listed page at an address, or null for a private or unknown one. */
export function publicPageAt(url: URL): PublicPage | null {
  if (url.searchParams.has('join')) return null;
  let path = url.pathname.replace(/\/+$/, '') || '/';
  if (url.searchParams.get('daily') === '1') path = '/daily';
  // The old address of the same page.
  if (path === '/tile-reveal') path = '/reference';
  return PUBLIC_PAGES.find((p) => p.path === path) ?? null;
}

export function pageTitle(page: PublicPage | null): string {
  if (!page || page === HOME_PAGE) return `${BRAND_NAME} · ${BRAND_TAGLINE}`;
  return `${page.title} · ${BRAND_NAME}`;
}
