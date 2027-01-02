/**
 * Which questions the daily quiz may ask. It takes every question rated hard (4 or 5 of 5) in the
 * decks, apart from LEFT_OUT. The decks hold few rated 5, so VERY_HARD names the hardest of them.
 * Both lists are a judgement made by reading the questions, and count only in the daily quiz.
 */
const ids = (list: string) => new Set(list.trim().split(/\s+/));

export const VERY_HARD: ReadonlySet<string> = ids(`
  kt-2 kt-3 kx-2 kx-13 kx-14 kx-15 kx-16 kx-18 kx-24
  sh-5 sh-6 sh-14 sh-21 sh-22 sh-23 sh-49 sh-50
  pn-2 pn-10 pn-15 pn-21 pn-30 pn-33 pn-34 pn-39 pn-41
  hq-trap-1 hq-trap-4 hq-sch-4 hq-sch-5 hq-road-5 hq-pub-5
  mh-3 mh-6 mh-9 mh-11 mh-13 mh-23 mh-25 mh-32 mh-33 mh-36 mh-40 mh-42 mh-45 mh-47 mh-52 mh-59
  tk-9 tk-13 tk-14 tk-16 tk-19 tk-27 tk-33 tk-34
  bf-3 bf-4 bf-5 bf-6 bf-19 bf-22
  ro-8 ro-9 ro-10 ro-12 ro-14 ro-20 ro-23 ro-25 ro-29 ro-30 ro-36 ro-38 ro-53 ro-54
  ma-ke-9 ma-ke-10 ma-ea-2 ma-ea-7 ma-ea-10 ma-af-1
  dc-3 cx-6 cx-11 cx-19 cx-20 cx-21 cx-23
  ev-r12 ev-r14 ev-r16 ev-f10 ev-f13 ev-s5 ev-s13 ev-p4
  fb-af-1 fb-cl-2 mv-af-4 mv-af-10 mv-se-2 mv-fi-9
  pc-mu-3 pc-st-2 pc-st-5 pc-st-9 on-sa-7 on-pa-7 on-ga-3 on-ga-9
  jam-bo-5 jam-cr-1 jam-kr-4 jam-kr-10 jam-kr-14
  cf-008-tou cf-013-geo cf-014-tou cf-015-his cf-015-tou cf-026-his cf-035-tou
  cf-036-his cf-039-his cf-040-his cf-045-geo cf-046-his cf-046-tou
`);

/** Rated hard, but too easy for this quiz, a coin toss, open to argument, or asked twice (mh-29). */
export const LEFT_OUT: ReadonlySet<string> = ids(`
  tw-myth-8 tw-myth-10 tw-myth-16 tw-myth-17
  kc-7 mm-5 tw-trap-16 hq-food-2 hq-food-4 pc-mu-7 mh-29
  cf-008-cul cf-013-cul cf-013-eco cf-024-cul
`);

/** Questions about the same thing, where one could give another away. Never two on one day. */
export const KEEP_APART: readonly (readonly string[])[] = [
  ['mh-3', 'mh-25', 'bf-5', 'jam-bo-2', 'jam-bo-1', 'mh-22'],
  ['mh-11', 'bf-6', 'jam-kr-11', 'mh-25'],
  ['mh-59', 'hq-sch-1'],
  ['hq-pub-1', 'bf-4'],
  ['hq-road-2', 'bf-3'],
  ['dc-17', 'cf-029-his'],
  ['mh-32', 'jam-kr-14'],
  ['mh-33', 'jam-kr-14'],
  ['mh-5', 'jam-bo-3'],
  ['mh-23', 'mh-49', 'mh-47'],
  ['cx-17', 'cf-007-tou'],
  ['hq-pub-3', 'hq-pub-4'],
  ['hq-trap-1', 'hq-trap-2', 'hq-pub-3', 'tw-trap-15'],
  ['hq-road-4', 'bf-2', 'ev-r12'],
  ['cf-045-geo', 'cf-046-his', 'cf-036-his', 'cf-046-geo'],
  ['cf-024-geo', 'cf-026-his'],
  ['ro-38', 'cf-031-cul'],
  ['cf-002-his', 'cf-021-his'],
  ['cf-039-his', 'cf-044-his'],
  ['cf-041-his', 'cf-021-his'],
  ['hq-sch-7', 'hq-sch-8'],
  ['mh-57', 'hq-pub-5'],
  ['jam-cr-2', 'jam-cr-3'],
  ['pn-23', 'pn-34'],
  ['ev-r10', 'ev-r16'],
  ['cf-038-his', 'cf-038-geo', 'cf-038-tou', 'cf-038-cul'],
  ['cf-013-geo', 'cf-013-his', 'cf-013-tou'],
];
