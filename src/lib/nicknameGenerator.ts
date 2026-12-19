export const MAX_NICKNAME_LENGTH = 18;

/**
 * Names offered by the "Random name" button on the phone.
 *
 * A hand-picked list, not words glued together at random: random pairings of
 * Sheng words produced names no Sheng speaker would say, and mixed noun classes
 * ("Kikosi ya ..." instead of "Kikosi cha ..."). These are everyday Kenyan
 * things and plain English, so they read naturally to anyone. Each fits the
 * 18-character limit on the TV.
 */
const NICKNAMES: readonly string[] = [
  // Food everyone knows
  'Team Chapati',
  'Mandazi Crew',
  'Githeri Gang',
  'Ugali Squad',
  'Nyama Choma Crew',
  'Chai Break',
  'Kachumbari',
  'Smokie Pasua',
  'Mutura Gang',
  'Samosa Squad',
  // Getting around
  'Last Matatu Home',
  'Window Seat',
  'Traffic Jam',
  'Thika Road',
  'Ngong Road',
  'Mombasa Road',
  // School days
  'Back Bench',
  'Class Monitors',
  'Late Comers',
  'Early Birds',
  'Prefects',
  'Games Captains',
  // Phone life
  'Group Chat',
  'Seen at 2am',
  'No Network',
  'Low Battery',
  'Data Bundles',
  'Power Cut',
  // Family and friends
  'Team Mama',
  'Team Shosho',
  'The Cousins',
  'Neighbours',
  'Day Ones',
  'Weekend Plans',
  // Plain fun
  'Home Team',
  'Underdogs',
  'Dark Horses',
  'The Favourites',
  'Quiet Ones',
  'Know-It-Alls',
  'Lucky Guessers',
  'Wild Cards',
  'Overthinkers',
  'Noisemakers',
  'Hustlers',
];

export const ALL_EAST_AFRICAN_NICKNAMES: readonly string[] = Array.from(
  new Set(NICKNAMES.map((n) => n.trim()).filter((n) => n.length > 0 && n.length <= MAX_NICKNAME_LENGTH))
);

/** Picks a random name from the list, avoiding any in `exclude` (such as the one shown now). */
export function generateEastAfricanNickname(options?: {
  exclude?: string[];
  random?: () => number;
}): string {
  const excludeSet = new Set(
    (options?.exclude ?? []).map((n) => n.trim().toLowerCase()).filter(Boolean)
  );
  const candidates = ALL_EAST_AFRICAN_NICKNAMES.filter(
    (name) => !excludeSet.has(name.toLowerCase())
  );
  const pool = candidates.length > 0 ? candidates : ALL_EAST_AFRICAN_NICKNAMES;
  const rng = options?.random ?? Math.random;
  const idx = Math.min(pool.length - 1, Math.max(0, Math.floor(rng() * pool.length)));
  return pool[idx];
}
