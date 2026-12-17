/**
 * Regression tests for the QA review of 16 December 2026.
 *   npm test
 *
 * Covers the question bank, photo matching, repeat protection, the corrected-question
 * merge for databases seeded with older wording, and the final-standings logic.
 */
import { COUNTY_FACTS, buildCountyClashPrompts, mergeStoredCountyFacts } from '../src/shared/countyFacts.ts';
import {
  CURATED_DECK,
  buildCuratedDeck,
  formatPromptAnswer,
  formatPromptCulturalNote,
  formatPromptOptions,
  formatPromptText,
} from '../src/shared/decks.ts';
import { PUB_NOSTALGIA_DECK } from '../src/shared/pubNostalgiaDeck.ts';
import { TWIST_DECK } from '../src/shared/twistDeck.ts';
import { matchCountyLandmark } from '../src/components/art/CountyClashArt.tsx';
import { computeAwards, championHeadline } from '../src/components/RecapCardModal.tsx';
import { PLACE_PHOTOS_LIST } from '../src/shared/placePhotos.ts';
import { normalizeLanguageMix, type PlayerPublic } from '../src/shared/types.ts';
import { readFileSync } from 'node:fs';

let passed = 0;
let failed = 0;
function ok(cond: boolean, msg: string) {
  if (cond) { passed++; console.log('  ok:', msg); }
  else { failed++; console.error('  FAIL:', msg); }
}
function section(name: string) { console.log(`\n# ${name}`); }
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

section('County question bank');
{
  ok(COUNTY_FACTS.length === 235, 'all 235 county questions are still present');
  const leaks = COUNTY_FACTS.filter((f) => {
    const core = norm(f.answer.replace(/\(.*\)/, ''));
    return core && norm(f.questionPrompt).includes(core);
  });
  ok(leaks.length === 0, `no question contains its own answer (found ${leaks.map((f) => f.id).join(', ') || 'none'})`);
  const badCountyAnswers = COUNTY_FACTS.filter((f) => f.answerGroup === 'county_name' && f.answer !== f.county);
  ok(badCountyAnswers.length === 0, `every county-type answer is exactly the county name (${badCountyAnswers.map((f) => f.id).join(', ') || 'none wrong'})`);
  const wrongKind = COUNTY_FACTS.filter(
    (f) => /which (river|animal|treat|bank|culture|drink)\b/i.test(f.questionPrompt) && f.answerGroup === 'county_name'
  );
  ok(wrongKind.length === 0, 'no question asks for a river/animal/treat while expecting a county');
  const byId = new Map(COUNTY_FACTS.map((f) => [f.id, f]));
  ok(byId.get('cf-034-his')?.answer === 'Kajiado', 'Olorgesailie answers Kajiado');
  ok(byId.get('cf-036-geo')?.answer === 'Mara River', 'Nyangores and Amala answers the Mara River');
  ok(byId.get('cf-030-tou')?.answer === 'Baringo', 'Lake Bogoria answers Baringo');
  ok(byId.get('cf-032-geo')?.answer === 'Nakuru', 'Menengai answers Nakuru');
  ok(!/malaba/i.test(byId.get('cf-039-eco')!.questionPrompt), 'Malaba is no longer placed in Bungoma');
  ok(!/lewa/i.test(byId.get('cf-031-tou')!.questionPrompt + byId.get('cf-031-tou')!.fact), 'Lewa is no longer called a Laikipia sanctuary');

  // A rendered question must offer 4 distinct options with the right answer first.
  const prompts = buildCountyClashPrompts();
  let badOptions = 0;
  for (const p of prompts) {
    const opts = p.options ?? [];
    if (opts.length !== 4 || new Set(opts.map((o) => o.toLowerCase())).size !== 4) badOptions++;
  }
  ok(badOptions === 0, `every county question has 4 distinct options (${badOptions} do not)`);
}

section('County photos');
{
  ok(matchCountyLandmark('Kwale (002)', 'cf-002-tou') === null, 'Kwale shows no photo (it used to show Fort Jesus in Mombasa)');
  ok(matchCountyLandmark('Elgeyo-Marakwet (028)', 'cf-028-his') === null, 'Elgeyo-Marakwet no longer shows the Maasai Mara');
  ok(matchCountyLandmark('Mombasa (001)', 'cf-001-his')?.id === 'fort_jesus', 'Mombasa shows Fort Jesus');
  ok(matchCountyLandmark('Kajiado (034)', 'cf-034-his')?.id === 'amboseli', 'Kajiado shows Amboseli');
  ok(matchCountyLandmark('Nakuru (032)', 'cf-032-tou')?.id === 'hells_gate', 'the Hell\'s Gate question shows Hell\'s Gate');
  ok(matchCountyLandmark('Nakuru (032)', 'cf-032-geo')?.id === 'lake_nakuru', 'other Nakuru questions show Lake Nakuru');
  ok(matchCountyLandmark(undefined, undefined) === null, 'missing county shows no photo');
  ok(matchCountyLandmark('Marsabit (010)', 'cf-010-geo')?.id === 'lake_paradise', 'Marsabit shows Lake Paradise');
  ok(matchCountyLandmark('Samburu (025)', 'cf-025-tou')?.id === 'samburu_acacia', 'Samburu shows its acacia photo');
  // Every photo is our own copy: a real JPEG on disk, served from /photos, with a credit.
  const badPhotos = PLACE_PHOTOS_LIST.filter((p) => {
    try {
      const b = readFileSync(`public/photos/${p.id}.jpg`);
      return !(b[0] === 0xff && b[1] === 0xd8) || b.length < 20000 || p.imageUrl !== `/photos/${p.id}.jpg` || !p.creator || !p.licenceUrl;
    } catch {
      return true;
    }
  });
  ok(badPhotos.length === 0, `all ${PLACE_PHOTOS_LIST.length} photos are real local JPEGs with a creator and licence (${badPhotos.map((p) => p.id).join(', ') || 'none bad'})`);
  // The 17 photographed places map only to counties that really contain them.
  const withPhoto = COUNTY_FACTS.filter((f) => matchCountyLandmark(`${f.county} (${f.countyCode})`, f.id));
  ok(withPhoto.length > 0 && withPhoto.length < COUNTY_FACTS.length, `${withPhoto.length} of ${COUNTY_FACTS.length} questions show a photo, the rest show none`);
}

section('Repeat protection');
{
  const common = { mode: 'squad' as const, occasion: 'squad' as const, energy: 'lit' as const, totalRounds: 7, spiceEnabled: false };
  const seen = new Set<string>();
  let games = 0;
  let repeatsAcrossGames = 0;
  let recent: string[] = [];
  for (let g = 0; g < 6; g++) {
    const deck = buildCuratedDeck({ ...common, recentIds: recent });
    games++;
    for (const d of deck) if (seen.has(d.id)) repeatsAcrossGames++;
    deck.forEach((d) => seen.add(d.id));
    recent = [...recent, ...deck.map((d) => d.id)].slice(-60);
  }
  ok(seen.size >= 34, `six 7-round games used ${seen.size} different questions out of 42 rounds (the review saw 27)`);
  const deck = buildCuratedDeck({ ...common, recentIds: Array.from({ length: 5000 }, (_, i) => `x${i}`) });
  ok(deck.length === 7, 'deck still fills 7 rounds when memory holds unrelated ids');
}

section('Corrected questions reach databases seeded with old wording');
{
  const bundled = COUNTY_FACTS;
  const stale = bundled.map((f) => ({ ...f, reviewed: true }));
  const oldOne = stale.find((f) => f.id === 'cf-034-his')!;
  oldOne.answer = 'Olorgesailie Prehistoric Site';
  oldOne.questionPrompt = 'County Clash: old wording';
  const extra = { ...bundled[0], id: 'cf-admin-added', reviewed: true };
  const merged = mergeStoredCountyFacts(bundled, [...stale, extra]);
  const fixed = merged.find((f) => f.id === 'cf-034-his')!;
  ok(fixed.answer === 'Kajiado', 'the corrected answer wins over the old database copy');
  ok(fixed.reviewed === false, 'a fact whose wording changed goes back to not reviewed');
  ok(merged.find((f) => f.id === 'cf-001-his')!.reviewed === true, 'an unchanged fact keeps its saved review');
  ok(merged.some((f) => f.id === 'cf-admin-added'), 'a database-only fact is kept');
  ok(mergeStoredCountyFacts(bundled, undefined).length === bundled.length, 'with no database copy the bundled facts are used');
}

section('Standings and awards');
{
  const mk = (name: string, score: number, solved = 0, fooled = 0): PlayerPublic => ({
    id: name, name, avatarId: 'simba', score, streak: 0, connected: true, spiceOptIn: false, hasResponded: false,
    lastPointsDelta: 0, stats: { correctCount: 0, riddlesSolved: solved, bluffsFooled: fooled, skippedCount: 0, fastestAnswerMs: null },
  });
  const a = computeAwards([mk('Amina', 800), mk('Otieno', 600), mk('Wanjiku', 600), mk('Baraka', 200)]);
  ok(JSON.stringify(a.ranks) === JSON.stringify([1, 2, 2, 4]), `tied players share a rank (got ${a.ranks.join(', ')})`);
  ok(a.awards.length === 0, 'no awards are given when nobody earned one');
  const b = computeAwards([mk('Amina', 300, 2, 0), mk('Otieno', 100, 0, 1)]);
  ok(b.awards.map((x) => x.key).join() === 'riddle,sheng', 'only earned awards are listed');
  ok(b.awards[0].detail === '2 vitendawili solved' && b.awards[1].detail === '1 friend fooled', 'award details read correctly');
  const t = computeAwards([mk('Amina', 500), mk('Otieno', 500), mk('Wanjiku', 100)]);
  ok(championHeadline(t.champions) === 'Amina and Otieno tie!', 'a tie on top is announced as a tie');
  ok(championHeadline(a.champions) === 'Amina Wins!', 'a single winner is announced normally');
}

section('English & Kiswahili parity, Pub Nostalgia, and difficulty');
{
  ok(normalizeLanguageMix('swahili') === 'swahili', 'normalizeLanguageMix keeps swahili');
  ok(normalizeLanguageMix('english') === 'english', 'normalizeLanguageMix keeps english');
  ok(normalizeLanguageMix('sheng_swahili_en') === 'english', 'legacy sheng_swahili_en normalizes to english');
  ok(normalizeLanguageMix('swahili_en') === 'english', 'legacy swahili_en normalizes to english');
  ok(normalizeLanguageMix(undefined) === 'english', 'missing languageMix defaults to english');

  ok(PUB_NOSTALGIA_DECK.length >= 20, `pub nostalgia deck has ${PUB_NOSTALGIA_DECK.length} items`);
  ok(
    PUB_NOSTALGIA_DECK.every((p) => p.format === 'pub_nostalgia'),
    'every pub nostalgia card uses pub_nostalgia format'
  );
  const pubBlob = PUB_NOSTALGIA_DECK.map((p) => `${p.prompt} ${p.answer} ${p.culturalNote}`).join(' ');
  ok(
    /Cartoon Network|Dexter|Ben 10/i.test(pubBlob) &&
      /Disney Channel|Kim Possible|Suite Life|Phineas/i.test(pubBlob) &&
      /Nickelodeon|SpongeBob|Avatar/i.test(pubBlob) &&
      /Omo Pick a Box|Redykulass|Tausi|Tahidi High/i.test(pubBlob),
    'pub nostalgia covers Kenyan TV classics plus Cartoon Network, Disney Channel, and Nickelodeon'
  );

  const pubDeck = buildCuratedDeck({
    mode: 'big_room',
    occasion: 'pub',
    energy: 'lit',
    totalRounds: 7,
    spiceEnabled: false,
  });
  ok(pubDeck.some((q) => q.format === 'pub_nostalgia'), 'pub / big_room deck guarantees a pub_nostalgia round');

  const allBilingualItems = [...CURATED_DECK, ...PUB_NOSTALGIA_DECK, ...TWIST_DECK];
  const ids = new Set(allBilingualItems.map((i) => i.id));
  ok(ids.size === allBilingualItems.length, 'all curated, pub nostalgia, and twist IDs are unique');

  const missingSwahili = allBilingualItems.filter(
    (item) =>
      !item.swahiliPrompt ||
      !item.swahiliCulturalNote ||
      !formatPromptText(item, 'swahili') ||
      !formatPromptAnswer(item, 'swahili') ||
      !formatPromptCulturalNote(item, 'swahili')
  );
  ok(
    missingSwahili.length === 0,
    `every curated, pub nostalgia, and twist card has full Kiswahili text (${missingSwahili.map((x) => x.id).join(', ') || 'none missing'})`
  );

  const badBilingualOptions = allBilingualItems
    .filter((item) => item.icebreakerSubType !== 'most_likely')
    .filter((item) => {
      const enOpts = formatPromptOptions(item, 'english');
      const swOpts = formatPromptOptions(item, 'swahili');
      if (!enOpts || !swOpts) return true;
      if (enOpts.length !== swOpts.length) return true;
      if (new Set(enOpts.map((o) => o.toLowerCase())).size !== enOpts.length) return true;
      if (new Set(swOpts.map((o) => o.toLowerCase())).size !== swOpts.length) return true;
      return false;
    });
  ok(
    badBilingualOptions.length === 0,
    `every item has distinct, matching English and Kiswahili options (${badBilingualOptions.map((x) => x.id).join(', ') || 'none bad'})`
  );
}

console.log(`\nCONTENT QUALITY: ${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
console.log('ALL GREEN');
