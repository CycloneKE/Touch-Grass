/**
 * Keeping questions from coming back too soon.
 *
 * Every device remembers the questions it has shown (src/lib/recentPrompts.ts). When a game
 * starts, the lists of the shared screen and of every phone in the room are put together, so a
 * question that anyone present has seen lately is left for later.
 */

/** Questions from different rounds that ask the same thing, or where one gives the other away. */
export const SAME_QUESTION: readonly (readonly [string, string])[] = [
  ['mh-24', 'pc-ke-7'], // Blankets & Wine
  ['mh-12', 'pc-ke-5'], // the "Sol" in Sauti Sol
  ['mh-1', 'jam-kl-1'], // Malaika
  ['mh-20', 'jam-kr-15'], // Nchi ya Kitu Kidogo
  ['mh-26', 'jam-kr-2'], // Charonyi ni Wasi
  ['mh-27', 'jam-kr-9'], // Taunet Nelel
  ['mh-29', 'jam-kr-5'], // Nyambura
  ['mh-32', 'jam-kr-8'], // Fundamentals
  ['mh-54', 'jam-gp-2'], // Kuna Dawa
  ['pc-mu-1', 'jam-af-6'], // Calm Down
  ['pc-mu-2', 'jam-am-5'], // Water
  ['pc-mu-3', 'jam-af-5'], // Last Last
  ['pc-mu-8', 'jam-gl-7'], // Waka Waka
  ['ev-p5', 'fb-cl-14'], // Divock Origi's father
  ['sp-3', 'tw-trap-10'], // Kipchoge's 1:59:40
  ['pn-49', 'ref-p18'], // M-Pesa
  ['pn-50', 'ref-p17'], // Blue Band
  ['pn-57', 'ref-p16'], // Nakumatt
  ['pn-58', 'ref-p29'], // Coca-Cola
  ['pn-59', 'ref-p19'], // Brookside
  ['pn-31', 'ref-p13'], // Timmy Turner
  ['pn-23', 'ref-p02'], // The Krusty Krab
  ['ma-ke-5', 'ref-p33'], // Java House
  ['pn-1', 'pn-11'], // Omo Pick a Box
  ['pn-16', 'pn-52'], // The Omnitrix
  ['ke-10', 'tw-trap-9'], // Harambee
  ['ke-2', 'cf-032-eco'], // geothermal power
  ['ke-14', 'cf-027-cul'], // mursik
  ['tw-trap-3', 'cf-004-geo'], // the Tana
  ['ro-28', 'cf-041-his'], // Got Ramogi
  ['hq-trap-7', 'mv-af-2'], // where Lupita was born
  ['tk-3', 'tk-22'], // riders and parcels
];

const PARTNER = new Map(SAME_QUESTION.flatMap(([a, b]) => [[a, b], [b, a]] as [string, string][]));

/** The question that asks the same as this one, if there is one. */
export function sameQuestion(id: string): string | undefined {
  return PARTNER.get(id);
}

/** Adds the partner of every question, just before it, so both count as shown at that time. */
export function withSameQuestions(ids: Iterable<string>): string[] {
  const list = [...ids];
  const listed = new Set(list);
  return list.flatMap((id) => {
    const partner = PARTNER.get(id);
    return partner && !listed.has(partner) ? [partner, id] : [id];
  });
}

/** Most ids kept for one room. More than there are questions; stops a faulty phone filling memory. */
const ROOM_LIMIT = 4000;

/**
 * Notes one device's list, oldest first. The map holds how many questions ago each was seen, by
 * whoever saw it last. It holds no names: only that somebody in the room has seen it.
 */
export function noteSeen(seen: Map<string, number>, ids: readonly string[]): void {
  ids.forEach((id, i) => {
    const ago = ids.length - i;
    const before = seen.get(id);
    if (before === undefined ? seen.size < ROOM_LIMIT : ago < before) seen.set(id, ago);
  });
}

/** The shared screen's list and the phones' together, oldest first. */
export function mergeSeen(screenIds: readonly string[], phones: ReadonlyMap<string, number>): string[] {
  const all = new Map(phones);
  noteSeen(all, screenIds);
  return [...all].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}

/** Picks questions in random order: never seen first, then those seen longest ago. */
export function pickFresh<T extends { id: string }>(
  pool: readonly T[],
  count: number,
  recentIds: readonly string[],
  random: () => number = Math.random
): T[] {
  const at = new Map(withSameQuestions(recentIds).map((id, i) => [id, i]));
  return pool
    .map((item) => ({ item, order: at.has(item.id) ? 1 + at.get(item.id)! : random() }))
    .sort((a, b) => a.order - b.order)
    .slice(0, count)
    .map((x) => x.item);
}
