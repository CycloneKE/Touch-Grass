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
  getShengDictionaryWords,
  getPromptEasiness,
  isEverydaySlang,
} from '../src/shared/decks.ts';
import { FORMAT_META, formatLabel, tierLabel } from '../src/shared/types.ts';
import { getPackPrompts } from '../src/shared/curatedPacks.ts';
import { MUSIC_CATALOG, mergeStoredSongs, songToPromptItem } from '../src/shared/musicCatalog.ts';
import { PUB_NOSTALGIA_DECK } from '../src/shared/pubNostalgiaDeck.ts';
import { REFERENCE_DECK, REFERENCE_PHOTOS } from '../src/shared/referenceDeck.ts';
import { SPORTS_CLASSICS_DECK } from '../src/shared/sportsDeck.ts';
import { TWIST_DECK } from '../src/shared/twistDeck.ts';
import {
  buildDuelQuestions,
  createFreshDuelSeed,
  decodeDuelPayload,
  duelResultHeadline,
  encodeDuelPayload,
} from '../src/lib/duelChallenge.ts';
import { withLinkPreview } from '../src/server/linkPreview.ts';
import { matchCountyLandmark } from '../src/components/art/CountyClashArt.tsx';
import { computeAwards, championHeadline } from '../src/components/RecapCardModal.tsx';
import {
  applyCompletedDailyAttempt,
  buildDailyChallenge,
  buildDailyEmojiGrid,
  buildDailyWhatsAppHref,
  formatDailyShareText,
  getChallengeNumber,
  getEffectiveStreak,
  getLocalizedDailyQuestion,
} from '../src/lib/dailyChallenge.ts';
import {
  buildWhatsAppChatHref,
  buildWinnerQuotes,
  formatWhatsAppSummaryText,
} from '../src/lib/whatsappShare.ts';
import {
  buildFriendCode,
  filterLeaderboardEntries,
  sortLeaderboardEntries,
  type DailyLeaderboardEntry,
} from '../src/shared/leaderboard.ts';
import { PLACE_PHOTOS_LIST } from '../src/shared/placePhotos.ts';
import { normalizeLanguageMix, type PlayerPublic } from '../src/shared/types.ts';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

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
  const longCounty = COUNTY_FACTS.filter((f) => f.questionPrompt.replace(/^County Clash:\s*/i, '').length > 90);
  ok(longCounty.length === 0, `county questions are short, 90 characters or less (${longCounty.map((f) => f.id).join(', ') || 'none too long'})`);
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
  const missingWebp = PLACE_PHOTOS_LIST.filter(
    (p) =>
      p.webpSrcSet !== `/photos/${p.id}-800.webp 800w, /photos/${p.id}-1600.webp 1600w` ||
      ![800, 1600].every((w) => {
        try {
          return readFileSync(`public/photos/${p.id}-${w}.webp`).subarray(8, 12).toString() === 'WEBP';
        } catch {
          return false;
        }
      })
  );
  ok(missingWebp.length === 0, `every photo has phone-size and TV-size WebP copies (${missingWebp.map((p) => p.id).join(', ') || 'none missing'})`);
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

  const shengCards = CURATED_DECK.filter((item) => item.format === 'sheng_bluff');
  ok(
    shengCards.length >= 25 &&
      shengCards.some((c) => c.reviewerNote?.includes('lughayangu.com')) &&
      shengCards.some((c) => c.reviewerNote?.includes('sheng.co.ke')),
    `sheng deck has ${shengCards.length} cards, with sources kept in reviewer notes`
  );
  const dictionaryName = /lugha yangu|go sheng|kamusi|dictionary|according to/i;
  const shownFields = shengCards.flatMap((c) => [
    c.prompt, c.englishPrompt, c.swahiliPrompt, c.culturalNote, c.swahiliCulturalNote, c.credit,
  ]);
  const citing = shownFields.filter((t) => t && dictionaryName.test(t));
  ok(citing.length === 0, `no slang question or explanation names a dictionary (${citing.length} do)`);
}

section('WhatsApp group chat sharing and winner quotes');
{
  const mkPlayer = (name: string, score: number, solved = 0, fooled = 0): PlayerPublic => ({
    id: name,
    name,
    avatarId: 'simba',
    score,
    streak: 0,
    connected: true,
    spiceOptIn: false,
    hasResponded: false,
    lastPointsDelta: 0,
    stats: {
      correctCount: 0,
      riddlesSolved: solved,
      bluffsFooled: fooled,
      skippedCount: 0,
      fastestAnswerMs: null,
    },
  });
  const players = [mkPlayer('Amina', 1400, 2, 0), mkPlayer('Otieno', 850, 0, 2), mkPlayer('Baraka', 400)];
  const enQuotes = buildWinnerQuotes({
    champions: [players[0]],
    runnerUp: players[1],
    mode: 'squad',
    languageMix: 'english',
    hasShengBoss: true,
    shengBossName: 'Otieno',
    hasRiddleMaster: true,
    riddleMasterName: 'Amina',
  });
  ok(enQuotes.length >= 4 && enQuotes.every((q) => !q.includes('{name}')), 'generates multiple personalized English winner quotes');

  const swQuotes = buildWinnerQuotes({
    champions: [players[0]],
    runnerUp: players[1],
    mode: 'squad',
    languageMix: 'swahili',
  });
  ok(swQuotes.length >= 2 && swQuotes.some((q) => /Amina/.test(q)), 'generates personalized Kiswahili winner quotes');

  const summary = formatWhatsAppSummaryText({
    roomCode: 'NBO4',
    mode: 'squad',
    players,
    quote: enQuotes[0],
    languageMix: 'english',
    shareUrl: 'https://touchgrass.example',
  });
  ok(
    summary.includes('*TOUCH GRASS') &&
      summary.includes('Amina') &&
      summary.includes(enQuotes[0]) &&
      summary.includes('1,400 pts') &&
      summary.includes('https://touchgrass.example'),
    'WhatsApp summary includes title, winner quote, formatted scores, and share URL'
  );

  const href = buildWhatsAppChatHref(summary);
  ok(href.startsWith('https://wa.me/?text=') && decodeURIComponent(href.split('?text=')[1]) === summary, 'builds valid wa.me group-chat share link');
}

section('Daily solo Sheng & Trivia challenge + easiness ratings');
{
  const words = getShengDictionaryWords();
  ok(words.length >= 45, `Sheng Kamusi includes ${words.length} rated words (target >= 45)`);
  const scoreSet = new Set(words.map((w) => w.easiness.score));
  ok(
    [1, 2, 3, 4, 5].every((s) => scoreSet.has(s as 1 | 2 | 3 | 4 | 5)),
    'Sheng words span all 5 easiness levels (1/5 Hardcore to 5/5 Very Easy)'
  );
  ok(
    words.every((w) => w.word.length > 0 && w.meaningEn.length > 0 && w.meaningSw.length > 0),
    'every Sheng dictionary word has clean English and Kiswahili meanings'
  );

  const dayA1 = buildDailyChallenge('2026-12-17');
  const dayA2 = buildDailyChallenge('2026-12-17');
  const dayB = buildDailyChallenge('2026-12-18');
  ok(
    dayA1.length === 6 &&
      dayA1.filter((q) => q.kind === 'sheng').length === 1 &&
      dayA1.filter((q) => q.sourcePrompt.format === 'county_clash').length === 1,
    'daily challenge deals six questions, with one slang word and one county'
  );

  const lastDay = new Map<string, number>();
  let shortestGap = Infinity;
  let missingKiswahili = 0;
  for (let day = 0; day < 365; day++) {
    const key = new Date(Date.UTC(2026, 11, 1 + day)).toISOString().slice(0, 10);
    const questions = buildDailyChallenge(key);
    if (new Set(questions.map((q) => q.id)).size !== 6) shortestGap = 0;
    for (const q of questions) {
      if (!q.sourcePrompt.swahiliPrompt) missingKiswahili++;
      shortestGap = Math.min(shortestGap, day - (lastDay.get(q.id) ?? -Infinity));
      lastDay.set(q.id, day);
    }
  }
  ok(shortestGap >= 60, `no daily question comes back within 60 days (soonest: ${shortestGap})`);
  ok(missingKiswahili === 0, 'every daily question has Kiswahili wording');
  ok(
    dayA1.map((q) => `${q.id}:${q.correctDisplayIndex}`).join(',') ===
      dayA2.map((q) => `${q.id}:${q.correctDisplayIndex}`).join(','),
    'daily challenge is deterministic for a given calendar date'
  );
  ok(
    dayA1.map((q) => q.id).join(',') !== dayB.map((q) => q.id).join(','),
    'different dates deal fresh daily question sets'
  );
  ok(
    dayA1.every((q) => {
      const en = getLocalizedDailyQuestion(q, 'english');
      const sw = getLocalizedDailyQuestion(q, 'swahili');
      return en.options.length >= 2 && sw.options.length === en.options.length;
    }),
    'every daily question supports aligned English and Kiswahili options'
  );

  // Streak tracking across consecutive and skipped days
  const mkAttempt = (dateKey: string, correct: number) => ({
    dateKey,
    challengeNumber: getChallengeNumber(dateKey),
    completedAt: Date.now(),
    score: correct * 150,
    correctCount: correct,
    totalQuestions: 6,
    shengCorrect: Math.min(3, correct),
    shengTotal: 3,
    triviaCorrect: Math.max(0, correct - 3),
    triviaTotal: 3,
    answers: dayA1.map((q, idx) => ({
      questionId: q.id,
      kind: q.kind,
      wordTag: q.wordTag,
      easinessScore: q.easiness.score,
      selectedIndex: idx < correct ? q.correctDisplayIndex : (q.correctDisplayIndex + 1) % 2,
      correctIndex: q.correctDisplayIndex,
      isCorrect: idx < correct,
      pointsEarned: idx < correct ? q.pointsWorth : 0,
    })),
  });

  let store = {
    currentStreak: 0,
    bestStreak: 0,
    totalDaysPlayed: 0,
    totalCorrect: 0,
    lastCompletedDate: null as string | null,
    history: {},
  };
  store = applyCompletedDailyAttempt(store, mkAttempt('2026-12-15', 5));
  store = applyCompletedDailyAttempt(store, mkAttempt('2026-12-16', 6));
  ok(store.currentStreak === 2 && store.bestStreak === 2, 'consecutive days increment daily streak');
  // Duplicate completion on same date is ignored
  store = applyCompletedDailyAttempt(store, mkAttempt('2026-12-16', 6));
  ok(store.currentStreak === 2 && store.totalDaysPlayed === 2, 'replaying same date does not double-count streak');
  // Missing 2026-12-17 means effective streak on 2026-12-18 drops to 0 while bestStreak stays 2
  ok(getEffectiveStreak(store, '2026-12-18') === 0, 'missing a day expires current effective streak');
  store = applyCompletedDailyAttempt(store, mkAttempt('2026-12-18', 4));
  ok(store.currentStreak === 1 && store.bestStreak === 2, 'completing after a gap restarts streak at 1 while preserving bestStreak');

  const sampleAttempt = mkAttempt('2026-12-17', 5);
  const grid = buildDailyEmojiGrid(sampleAttempt.answers);
  ok(grid.length > 0 && grid.includes('🟩') && grid.includes('🟨') && grid.includes('🟥'), 'builds Wordle-style emoji grid for Sheng, Trivia, and misses');

  const dailyMsg = formatDailyShareText({
    attempt: sampleAttempt,
    streak: 4,
    bestStreak: 7,
    languageMix: 'english',
    shareUrl: 'https://touchgrass.example/?daily=1',
  });
  ok(
    dailyMsg.includes('DAILY CHALLENGE #') &&
      dailyMsg.includes(grid) &&
      dailyMsg.includes('Streak: 4 days') &&
      buildDailyWhatsAppHref(dailyMsg).startsWith('https://wa.me/?text='),
    'formats shareable Daily Challenge emoji-grid text and WhatsApp link'
  );
}

section('Approachable KNBS 2025 & Wikipedia Kenya trivia cards');
{
  const keCards = CURATED_DECK.filter((c) => /^ke-\d+$/.test(c.id));
  ok(keCards.length === 18, `all 18 new Kenya trivia cards (ke-1..ke-18) exist (found ${keCards.length})`);
  ok(
    keCards.every((c) => typeof c.easinessScore === 'number' && c.easinessScore >= 3),
    'all KNBS 2025 & Wikipedia Kenya facts stay approachable (easiness >= 3)'
  );
  ok(
    keCards.filter((c) => c.credit === 'KNBS Kenya Facts & Figures 2025').length === 9 &&
      keCards.filter((c) => c.credit === 'Wikipedia · Kenya').length === 9,
    'splits cleanly between 9 KNBS Kenya Facts & Figures 2025 and 9 Wikipedia · Kenya cards'
  );
}

section('Global Daily Streak Leaderboard (Kenya & Diaspora)');
{
  const codeA1 = buildFriendCode('dl_user_nairobi');
  const codeA2 = buildFriendCode('dl_user_nairobi');
  const codeB = buildFriendCode('dl_user_london');
  ok(
    /^TG-[A-Z0-9]{4}$/.test(codeA1) && codeA1 === codeA2 && codeA1 !== codeB,
    'buildFriendCode generates deterministic TG-XXXX codes'
  );

  const todayKey = '2026-12-17';
  const sampleEntries: DailyLeaderboardEntry[] = [
    {
      id: 'dl_nbo',
      displayName: 'Wanjiku',
      avatarId: 'simba',
      regionGroup: 'kenya',
      regionLabel: 'Nairobi',
      friendCode: 'TG-NBO1',
      currentStreak: 5,
      bestStreak: 9,
      totalDaysPlayed: 12,
      lastCompletedDate: '2026-12-17',
      lastScore: 680,
      lastCorrectCount: 5,
      lastTotalQuestions: 6,
      updatedAt: 1000,
    },
    {
      id: 'dl_ldn',
      displayName: 'OtienoUK',
      avatarId: 'tai',
      regionGroup: 'diaspora',
      regionLabel: 'London · UK',
      friendCode: 'TG-LDN2',
      currentStreak: 8,
      bestStreak: 8,
      totalDaysPlayed: 10,
      lastCompletedDate: '2026-12-17',
      lastScore: 540,
      lastCorrectCount: 4,
      lastTotalQuestions: 6,
      updatedAt: 2000,
    },
    {
      id: 'dl_dallas',
      displayName: 'KamauTX',
      avatarId: 'nyati',
      regionGroup: 'diaspora',
      regionLabel: 'Dallas · Texas · USA',
      friendCode: 'TG-TX03',
      currentStreak: 3,
      bestStreak: 14,
      totalDaysPlayed: 20,
      lastCompletedDate: '2026-12-16',
      lastScore: 900,
      lastCorrectCount: 6,
      lastTotalQuestions: 6,
      updatedAt: 1500,
    },
  ];

  const byStreak = sortLeaderboardEntries(sampleEntries, 'streak', todayKey);
  ok(
    byStreak.map((e) => e.id).join(',') === 'dl_ldn,dl_nbo,dl_dallas',
    'sorts global board by active current streak descending'
  );

  const byTodayScore = sortLeaderboardEntries(sampleEntries, 'today_score', todayKey);
  ok(
    byTodayScore.map((e) => e.id).join(',') === 'dl_nbo,dl_ldn,dl_dallas',
    'prioritizes today completions over older high scores when ranking by today_score'
  );

  const byBest = sortLeaderboardEntries(sampleEntries, 'best_streak', todayKey);
  ok(
    byBest[0].id === 'dl_dallas',
    'ranks best_streak accurately across Kenya & diaspora'
  );

  const kenyaOnly = filterLeaderboardEntries(sampleEntries, { scope: 'kenya' });
  const diasporaOnly = filterLeaderboardEntries(sampleEntries, { scope: 'diaspora' });
  const friendsOnly = filterLeaderboardEntries(sampleEntries, {
    scope: 'friends',
    pinnedFriendCodes: ['TG-TX03'],
    ownEntryId: 'dl_nbo',
  });
  ok(
    kenyaOnly.length === 1 &&
      kenyaOnly[0].id === 'dl_nbo' &&
      diasporaOnly.length === 2 &&
      friendsOnly.map((e) => e.id).sort().join(',') === 'dl_dallas,dl_nbo',
    'filters accurately by Kenya, Diaspora, and Friends (own entry + pinned friend codes)'
  );
}

// ---------------------------------------------------------------------------
// 11. Pub Nostalgia visual character clues & childhood cartoon trivia
// ---------------------------------------------------------------------------
section('Pub Nostalgia visual character clues & childhood cartoon trivia');
{
  ok(
    PUB_NOSTALGIA_DECK.length >= 45,
    `expanded PUB_NOSTALGIA_DECK has at least 45 items (got ${PUB_NOSTALGIA_DECK.length})`
  );

  // These cards once came with a drawing. They must now make sense as words alone.
  const leansOnPicture = PUB_NOSTALGIA_DECK.filter(
    (p) => p.pictureId || /\btiles?\b|\bvigae\b|shown here|look at this/i.test(`${p.prompt} ${p.swahiliPrompt ?? ''}`)
  );
  ok(
    leansOnPicture.length === 0,
    `no throwback question refers to a picture (${leansOnPicture.map((p) => p.id).join(', ') || 'none'})`
  );

  for (const item of PUB_NOSTALGIA_DECK) {
    const opts = item.options ?? [];
    const swOpts = item.swahiliOptions ?? [];
    ok(
      opts.length === 4 && new Set(opts.map((o) => o.trim().toLowerCase())).size === 4,
      `pub_nostalgia item ${item.id} has 4 unique English options`
    );
    ok(
      swOpts.length === 4 && new Set(swOpts.map((o) => o.trim().toLowerCase())).size === 4,
      `pub_nostalgia item ${item.id} has 4 unique Kiswahili options`
    );
    ok(
      Boolean(item.swahiliPrompt && item.swahiliAnswer && item.swahiliCulturalNote),
      `pub_nostalgia item ${item.id} has complete Kiswahili translation fields`
    );
  }
}

// ---------------------------------------------------------------------------
// 12. Guess the Reference: a clue and a photo hint
// ---------------------------------------------------------------------------
section('Guess the Reference: a clue and a photo hint');
{
  ok(REFERENCE_DECK.length >= 60, `at least 60 questions, five games of 12 with no repeat (got ${REFERENCE_DECK.length})`);
  ok(new Set(REFERENCE_DECK.map((p) => p.answer)).size === REFERENCE_DECK.length, 'no two questions share an answer');
  ok(
    new Set(REFERENCE_DECK.map((p) => p.pictureId)).size === Object.keys(REFERENCE_PHOTOS).length,
    'every photo belongs to exactly one question'
  );

  for (const item of REFERENCE_DECK) {
    const photo = REFERENCE_PHOTOS[item.pictureId ?? ''];
    // The clue has to point at the photo, or the round would work just as well without it.
    ok(/\b(this|these)\b/i.test(item.prompt), `${item.id} needs its photo to make sense`);
    const shownText = `${item.prompt} ${item.swahiliPrompt} ${photo.alt} ${photo.swahiliAlt}`.toLowerCase();
    ok(!shownText.includes(item.answer.toLowerCase()), `${item.id} does not name its answer`);
    const files = [photo.imageUrl, ...photo.webpSrcSet.split(',').map((part) => part.trim().split(' ')[0])];
    ok(
      files.every((f) => existsSync(path.join(process.cwd(), 'public', f.replace(/^\//, '')))),
      `${item.id} has both sizes of its photo on disk`
    );
    ok(
      Boolean(photo.title && photo.creator) && photo.sourceUrl.startsWith('https://www.flickr.com/photos/'),
      `${item.id} credits its photographer`
    );
    for (const opts of [item.options ?? [], item.swahiliOptions ?? []]) {
      ok(new Set(opts.map((o) => o.toLowerCase())).size === 4, `${item.id} has 4 different answers`);
    }
  }

  const pubGame = buildCuratedDeck({
    mode: 'big_room',
    occasion: 'pub',
    energy: 'lit',
    totalRounds: 7,
    spiceEnabled: false,
  });
  ok(
    pubGame.some((p) => p.format === 'guess_reference' && Boolean(p.pictureId)),
    'a pub game always includes a photo clue'
  );
}

// ---------------------------------------------------------------------------
// 13. Kenyan Sports Classics deck
// ---------------------------------------------------------------------------
section('Kenyan Sports Classics deck');
{
  ok(
    SPORTS_CLASSICS_DECK.length === 14,
    `SPORTS_CLASSICS_DECK contains 14 cards (got ${SPORTS_CLASSICS_DECK.length})`
  );
  const sportsIds = new Set(SPORTS_CLASSICS_DECK.map((c) => c.id));
  ok(sportsIds.size === SPORTS_CLASSICS_DECK.length, 'all sports classics card IDs are unique');

  const badSports = SPORTS_CLASSICS_DECK.filter((item) => {
    const enOpts = item.options ?? [];
    const swOpts = item.swahiliOptions ?? [];
    return (
      !item.swahiliPrompt ||
      !item.swahiliAnswer ||
      !item.culturalNote ||
      !item.swahiliCulturalNote ||
      enOpts.length !== 4 ||
      swOpts.length !== 4 ||
      new Set(enOpts.map((o) => o.trim().toLowerCase())).size !== 4 ||
      new Set(swOpts.map((o) => o.trim().toLowerCase())).size !== 4
    );
  });
  ok(
    badSports.length === 0,
    `every sports classics card has full EN/SW parity and 4 unique options (${badSports.map((c) => c.id).join(', ') || 'none bad'})`
  );
}

// ---------------------------------------------------------------------------
// 14. Async Friend Duels (encode/decode + deterministic questions)
// ---------------------------------------------------------------------------
section('Async Friend Duels');
{
  const seed = 'nbo-duel-seed-42';
  const qsA = buildDuelQuestions(seed, 'mixed');
  const qsB = buildDuelQuestions(seed, 'mixed');
  ok(
    qsA.length === 6 &&
      qsA.map((q) => `${q.prompt.id}:${q.correctDisplayIndex}`).join(',') ===
        qsB.map((q) => `${q.prompt.id}:${q.correctDisplayIndex}`).join(','),
    'buildDuelQuestions returns 6 deterministic questions for identical seeds'
  );

  const payload = {
    v: 1 as const,
    seed,
    deckId: 'sports' as const,
    creatorName: 'Wanjiku · NBO 🔥',
    creatorAvatar: 'simba',
    creatorScore: 720,
    answers: [1, 1, 0, 1, 1, 1] as number[],
  };
  const encoded = encodeDuelPayload(payload);
  const decoded = decodeDuelPayload(encoded);
  ok(
    Boolean(decoded) &&
      decoded?.seed === payload.seed &&
      decoded?.deckId === payload.deckId &&
      decoded?.creatorName === payload.creatorName &&
      decoded?.creatorScore === payload.creatorScore &&
      decoded?.answers.join(',') === payload.answers.join(','),
    'encodeDuelPayload / decodeDuelPayload round-trips UTF-8 payloads cleanly'
  );
  const result = decodeDuelPayload(
    encodeDuelPayload({
      ...payload,
      opponent: { name: 'Otieno', avatar: 'chui', score: payload.creatorScore + 10, answers: [1, 1, 1, 0, 1, 1] },
    })
  );
  ok(
    result?.opponent?.name === 'Otieno' &&
      duelResultHeadline(result, 'english') === `Otieno beat ${payload.creatorName}`,
    'a result link carries both players and names the winner'
  );
  ok(
    withLinkPreview('<!-- link-preview --><!-- /link-preview -->', 'https://game.example', `/duel?d=${encodeDuelPayload(result!)}`)
      .includes(`Otieno beat ${payload.creatorName}, ${payload.creatorScore + 10} to ${payload.creatorScore}`),
    'a result preview puts the winning score first'
  );

  const played = buildDuelQuestions(seed, 'mixed').map((q) => q.prompt.id);
  const rematch = buildDuelQuestions(createFreshDuelSeed('mixed', played), 'mixed');
  ok(!rematch.some((q) => played.includes(q.prompt.id)), 'a rematch asks new questions');

  const shell = '<head><!-- link-preview -->old<!-- /link-preview --></head>';
  const preview = withLinkPreview(
    shell,
    'https://game.example',
    `/duel?d=${encodeDuelPayload({ ...payload, creatorName: '"><b>$&' })}`
  );
  ok(
    preview.includes('&quot;&gt;&lt;b&gt;$&amp; scored') &&
      !preview.includes('<b>') &&
      preview.includes('https://game.example/share/duel.jpg'),
    'a shared duel link names the player safely and has a picture'
  );
  ok(
    ['/', '/daily', '/reference', '/play/ABCD', '//'].every((path) => {
      const html = withLinkPreview(shell, 'https://game.example', path);
      const image = html.match(/share\/(\w+\.jpg)/)?.[1];
      return image && existsSync(new URL(`../public/share/${image}`, import.meta.url));
    }),
    'every page has a share picture that exists'
  );

  ok(decodeDuelPayload('not-valid-base64!!!') === null, 'decodeDuelPayload safely rejects malformed input');
}

{
  console.log('\n# Plain wording players actually use');
  const slangCards = CURATED_DECK.filter((c) => c.format === 'sheng_bluff');
  const asked = slangCards.map((c) => formatPromptText(c, 'english'));
  ok(
    asked.every((q) => /^What does “[^”]+” mean\?$/.test(q)),
    'every slang card is asked plainly: What does "word" mean?'
  );
  ok(
    asked.every((q) => !/Kamusi|Lugha Yangu|native|deep|authentic/i.test(q)),
    'no slang question mentions a dictionary or says "native", "deep" or "authentic"'
  );
  ok(
    slangCards.every((c) => /^“[^”]+” maana yake ni nini\?$/.test(formatPromptText(c, 'swahili'))),
    'in Kiswahili the slang question is: "word" maana yake ni nini?'
  );

  const rare = slangCards.filter((c) => getPromptEasiness(c).score < 3);
  ok(rare.length > 0 && rare.every((c) => !isEverydaySlang(c)), `${rare.length} rare dictionary words are kept out of party games`);
  let dealtRare = false;
  for (let i = 0; i < 40 && !dealtRare; i++) {
    const deck = buildCuratedDeck({
      mode: 'squad', occasion: 'squad', energy: 'lit', totalRounds: 10, spiceEnabled: false,
    });
    dealtRare = deck.some((c) => c.format === 'sheng_bluff' && !isEverydaySlang(c));
  }
  ok(!dealtRare, 'forty dealt games never include a rare slang word');

  const county = buildCountyClashPrompts();
  ok(county.every((c) => !/^County Clash:/i.test(c.prompt)), 'county questions no longer start with "County Clash:"');
  ok(county.every((c) => !/County \d{3}|· \d{3}\)/.test(c.answer)), 'county answers do not show register numbers like "County 005"');

  const songs = MUSIC_CATALOG.map(songToPromptItem);
  ok(songs.every((c) => !/^Name the Jam:/i.test(c.prompt)), 'song clues no longer start with "Name the Jam:"');

  const oldNames = /Sheng|Kitendawili|Methali|Mama Mboga|Matatu Madness|Uhakika|Thubutu|Vibe Check|Jam|Clash|Nostalgia|Revenge/;
  ok(
    Object.values(FORMAT_META).every((m) => !oldNames.test(m.label)),
    'round names are plain English (no Sheng or Swahili names in English mode)'
  );
  ok(formatLabel('una_uhakika', 'english') === 'Are You Sure?', 'Una Uhakika is called "Are You Sure?" in English');
  ok(formatLabel('kitendawili', 'swahili') === 'Vitendawili', 'Kiswahili mode keeps Kiswahili round names');
  ok(tierLabel('rahisi') === 'Easy' && tierLabel('ngumu', 'swahili') === 'Ngumu', 'difficulty reads Easy/Medium/Hard in English');
}

section('Songs from the whole of Kenya');
{
  const kenyan = MUSIC_CATALOG.filter((s) => s.regionGroup === 'kenya');
  const regional = kenyan.filter((s) => s.theme === 'Kenya by Region');
  const spots = ['Coast', 'Taita', 'Mount Kenya', 'Ukambani', 'Rift Valley', 'The north', 'Meru', 'Kisii'];
  ok(spots.every((r) => regional.some((s) => s.clue.includes(`${r}:`) || s.clue.includes(`${r} by`))), 'every under-played region has a song');
  const byId = new Map(MUSIC_CATALOG.map((s) => [s.id, s]));
  const pubPack = getPackPrompts('pub_night');
  const dealt = (theme?: 'all' | 'kenya', pack?: typeof pubPack) =>
    Array.from({ length: 60 }, () =>
      buildCuratedDeck({ mode: 'squad', occasion: 'pub', energy: 'lit', totalRounds: 12, spiceEnabled: false, musicTheme: theme, packItems: pack })
    ).flat().map((c) => byId.get(c.id)).filter((s) => s !== undefined);
  ok(dealt().every((s) => s.regionGroup === 'kenya'), 'games deal only Kenyan songs unless the host asks for the world');
  ok(dealt('kenya', pubPack).every((s) => s.regionGroup === 'kenya'), 'the music setting also applies inside a themed pack');
  ok(dealt('all').some((s) => s.regionGroup !== 'kenya'), 'the "Kenya and the world" setting still deals songs from elsewhere');
}

section('Songs saved in the live database');
{
  const old = MUSIC_CATALOG.slice(0, 3).map((s) => ({ ...s, clue: `old ${s.id}` }));
  old[1].reviewed = true;
  old[2].editedInAdmin = true;
  const merged = mergeStoredSongs(MUSIC_CATALOG, [...old, { ...old[0], id: 'jam-admin-added' }]);
  ok(merged[0].clue === MUSIC_CATALOG[0].clue, 'a corrected song replaces the old database copy');
  ok(merged[1].clue === old[1].clue && merged[2].clue === old[2].clue, 'songs a person reviewed or rewrote are kept');
  ok(merged.some((s) => s.id === 'jam-kr-1'), 'new songs reach the live game');
  ok(merged.some((s) => s.id === 'jam-admin-added'), 'a database-only song is kept');
}

console.log(`\nCONTENT QUALITY: ${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
console.log('ALL GREEN');
