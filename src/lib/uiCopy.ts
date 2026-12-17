import { normalizeLanguageMix, type LanguageMix } from '../shared/types';

export interface UiCopy {
  lang: LanguageMix;
  reconnecting: string;
  syncing: string;
  ptsUnit: string;
  secondsSuffix: string;
  youInTitle: string;
  waitingForHost: string;
  playersInRoom: (count: number) => string;
  audienceBanner: string;
  spiceToggleTitle: string;
  spiceOptedIn: string;
  spiceTapToOptIn: string;
  submitRiddleBtn: string;
  tegaKicker: string;
  tegaHeadline: string;
  tegaDesc: string;
  tegaReady: string;
  tegaButton: string;
  bluffKicker: string;
  bluffSubmittedTitle: string;
  bluffWaiting: string;
  bluffPlaceholder: string;
  bluffSendBtn: string;
  bluffYourOwnBadge: string;
  aiGeneratedTag: string;
  phaseBLabel: string;
  lockedTitle: string;
  lockedChosePrefix: string;
  lockedLookUp: string;
  closestGuessLabel: string;
  closestGuessPlaceholder: string;
  closestGuessError: string;
  closestGuessSubmit: string;
  skipPromptZeroPenalty: string;
  skippedLabel: string;
  roundUpdateFallback: string;
  niceOneFallback: string;
  noPointsFallback: string;
  rankLabel: string;
  streakLabel: string;
  theAnswerLabel: string;
  youChoseRevealLabel: string;
  liveStandingsTitle: string;
  youAreRank: (rank: number) => string;
  thisRoundPts: (pts: number) => string;
  nextRoundScreenHint: string;
  finalStandingWon: string;
  finalStandingLabel: string;
  rankHash: (rank: number) => string;
  saveRecapBtn: string;
  // Pass & Play specific UI chrome
  passAndPlaySubtitle: string;
  singleDeviceLabel: string;
  tegaDescLocal: string;
  tegaOpenLocalBtn: string;
  bluffWritePhaseKicker: string;
  bluffVotePhaseKicker: string;
  passScreenKicker: string;
  playersTurn: (name: string) => string;
  bluffWriteLookAway: (name: string) => string;
  standardLookAway: (name: string) => string;
  showPromptBtn: (name: string) => string;
  writeFakeMeaningTag: string;
  spotTruthTag: string;
  vibeCheckTag: string;
  doubleFinalTag: string;
  saveBluffPassBtn: string;
  coupleMatchWin: string;
  coupleMatchMiss: string;
  answerCulturalNoteLabel: string;
  nobodyVoted: string;
  mostLikelySingle: (name: string) => string;
  mostLikelyTie: (names: string) => string;
  voteWord: (count: number) => string;
  trueMeaningLabel: string;
  bluffByLabel: (name: string) => string;
  reportQuestionBtn: string;
  reportedDoneBtn: string;
  seeFinalRecapBtn: string;
  nextRoundBtn: string;
  passPlayComplete: string;
  downloadRecapBtn: string;
  playAgainBtn: string;
  bluffTooCloseError: string;
  bluffDuplicateError: string;
  fallbackIcebreakerOptions: [string, string];
}

const ENGLISH_COPY: UiCopy = {
  lang: 'english',
  reconnecting: 'Reconnecting...',
  syncing: 'Syncing room state...',
  ptsUnit: 'pts',
  secondsSuffix: 's',
  youInTitle: 'You are in!',
  waitingForHost: 'Waiting for the host to start. Eyes on the shared screen.',
  playersInRoom: (count) => `${count} player${count === 1 ? '' : 's'} in the room`,
  audienceBanner: 'Audience Mode active: you can vote and answer along with the Big Room crowd!',
  spiceToggleTitle: 'Couples Spice Dial',
  spiceOptedIn: 'Opted In',
  spiceTapToOptIn: 'Tap to Opt In',
  submitRiddleBtn: 'Submit a Community Riddle',
  tegaKicker: 'Kitendawili Call & Response',
  tegaHeadline: '“Kitendawili!”',
  tegaDesc: 'Shout “Tega!” in the room and tap below to unlock the riddle.',
  tegaReady: 'TEGA! Ready ✓',
  tegaButton: 'TEGA!',
  bluffKicker: 'Sheng Dictionary Bluff',
  bluffSubmittedTitle: 'Bluff submitted!',
  bluffWaiting: 'Waiting for the rest of the room...',
  bluffPlaceholder: 'Write a fake but believable meaning (max 80 chars)...',
  bluffSendBtn: 'Send Fake Meaning',
  bluffYourOwnBadge: 'Your bluff',
  aiGeneratedTag: 'AI generated',
  phaseBLabel: 'Phase B: Spot the Truth',
  lockedTitle: 'Answer locked in!',
  lockedChosePrefix: 'You chose',
  lockedLookUp: 'Look up at the shared screen for the reveal.',
  closestGuessLabel: 'Closest guess wins. Near misses still earn points.',
  closestGuessPlaceholder: 'Your guess',
  closestGuessError: 'Type a number only, for example 1,250 or 47.6',
  closestGuessSubmit: 'Lock in my guess',
  skipPromptZeroPenalty: 'Skip This Prompt (Zero Penalty)',
  skippedLabel: 'Skipped',
  roundUpdateFallback: 'Round Update',
  niceOneFallback: 'Nice one!',
  noPointsFallback: 'No points this time',
  rankLabel: 'Rank',
  streakLabel: 'Streak',
  theAnswerLabel: 'The answer',
  youChoseRevealLabel: 'You chose:',
  liveStandingsTitle: 'Live Standings',
  youAreRank: (rank) => `You are #${rank}`,
  thisRoundPts: (pts) => `+${pts} this round`,
  nextRoundScreenHint: 'The next round starts on the shared screen.',
  finalStandingWon: 'You won! Mshindi!',
  finalStandingLabel: 'Final Standing',
  rankHash: (rank) => `Rank #${rank}`,
  saveRecapBtn: 'Share Score & Quote to WhatsApp',
  passAndPlaySubtitle: 'Pass & Play',
  singleDeviceLabel: 'Single device',
  tegaDescLocal: 'Everyone in the room shouts “Tega!”—then tap below to reveal the riddle.',
  tegaOpenLocalBtn: 'TEGA! Open Riddle',
  bluffWritePhaseKicker: 'Sheng Dictionary · Phase A: Write Your Bluff',
  bluffVotePhaseKicker: 'Sheng Dictionary · Phase B: Spot the Real Meaning',
  passScreenKicker: 'Pass the Screen',
  playersTurn: (name) => `${name}’s Turn`,
  bluffWriteLookAway: (name) => `Other players look away while ${name} types a fake Sheng meaning.`,
  standardLookAway: (name) => `Other players look away while ${name} locks in their pick.`,
  showPromptBtn: (name) => `I’m ${name} — Show Prompt`,
  writeFakeMeaningTag: 'Write Fake Meaning',
  spotTruthTag: 'Spot Truth',
  vibeCheckTag: 'Vibe Check',
  doubleFinalTag: '2× Final',
  saveBluffPassBtn: 'Save Bluff & Pass',
  coupleMatchWin: 'Couple Sync Match!',
  coupleMatchMiss: 'Different Picks — Talk It Out!',
  answerCulturalNoteLabel: 'Answer & Cultural Note',
  nobodyVoted: 'Nobody got a vote',
  mostLikelySingle: (name) => `Most likely: ${name}`,
  mostLikelyTie: (names) => `A tie: ${names}`,
  voteWord: (count) => (count === 1 ? 'vote' : 'votes'),
  trueMeaningLabel: 'True Meaning',
  bluffByLabel: (name) => `Bluff by ${name}`,
  reportQuestionBtn: 'Report this question',
  reportedDoneBtn: 'Reported ✓',
  seeFinalRecapBtn: 'See Final Recap',
  nextRoundBtn: 'Next Round',
  passPlayComplete: 'Pass & Play Complete',
  downloadRecapBtn: 'Share Score & Quote to WhatsApp',
  playAgainBtn: 'Play Again',
  bluffTooCloseError: 'That is too close to the real meaning. Write a different bluff.',
  bluffDuplicateError: 'Another player already wrote that bluff. Write a different one.',
  fallbackIcebreakerOptions: ['Completed (+150 pts)', 'Skip (Zero Penalty)'],
};

const SWAHILI_COPY: UiCopy = {
  lang: 'swahili',
  reconnecting: 'Inaunganisha tena...',
  syncing: 'Inasawazisha chumba...',
  ptsUnit: 'alama',
  secondsSuffix: 's',
  youInTitle: 'Umeingia!',
  waitingForHost: 'Subiri mwenyeji aanzishe mchezo. Tazama skrini kubwa.',
  playersInRoom: (count) => `Wachezaji ${count} chumbani`,
  audienceBanner: 'Hali ya Hadhira iko wazi: piga kura na ujibu pamoja na umati!',
  spiceToggleTitle: 'Kipimo cha Moto (18+)',
  spiceOptedIn: 'Umewasha',
  spiceTapToOptIn: 'Gusa Kuwasha',
  submitRiddleBtn: 'Tuma Kitendawili cha Jamii',
  tegaKicker: 'Wito wa Kitendawili',
  tegaHeadline: '“Kitendawili!”',
  tegaDesc: 'Piga kelele “Tega!” chumbani kisha gusa hapa chini kufungua.',
  tegaReady: 'TEGA! Tayari ✓',
  tegaButton: 'TEGA!',
  bluffKicker: 'Kamusi ya Sheng · Danganya Wenzako',
  bluffSubmittedTitle: 'Uongo umetumwa!',
  bluffWaiting: 'Tunasubiri wachezaji wengine...',
  bluffPlaceholder: 'Andika maana ya uongo inayoaminika (herufi 80 mwisho)...',
  bluffSendBtn: 'Tuma Maana ya Uongo',
  bluffYourOwnBadge: 'Uongo wako',
  aiGeneratedTag: 'Imeundwa na AI',
  phaseBLabel: 'Hatua B: Tafuta Ukweli',
  lockedTitle: 'Jibu limefungwa!',
  lockedChosePrefix: 'Umechagua',
  lockedLookUp: 'Tazama skrini kuu kuona jibu sahihi.',
  closestGuessLabel: 'Aliye karibu zaidi anashinda. Makisio ya karibu pia hupata alama.',
  closestGuessPlaceholder: 'Kisio chako',
  closestGuessError: 'Andika nambari pekee, kwa mfano 1,250 au 47.6',
  closestGuessSubmit: 'Funga kisio langu',
  skipPromptZeroPenalty: 'Ruka Swali Hili (Bila Adhabu)',
  skippedLabel: 'Umeruka',
  roundUpdateFallback: 'Matokeo ya Raundi',
  niceOneFallback: 'Hongera!',
  noPointsFallback: 'Hakuna alama raundi hii',
  rankLabel: 'Nafasi',
  streakLabel: 'Mfululizo',
  theAnswerLabel: 'Jibu sahihi',
  youChoseRevealLabel: 'Ulichagua:',
  liveStandingsTitle: 'Msimamo wa Alama',
  youAreRank: (rank) => `Uko nafasi ya #${rank}`,
  thisRoundPts: (pts) => `+${pts} raundi hii`,
  nextRoundScreenHint: 'Raundi inayofuata inaanza kwenye skrini kuu.',
  finalStandingWon: 'Umeshinda! Mshindi!',
  finalStandingLabel: 'Msimamo wa Mwisho',
  rankHash: (rank) => `Nafasi #${rank}`,
  saveRecapBtn: 'Shiriki Matokeo & Kauli WhatsApp',
  passAndPlaySubtitle: 'Pitisha Simu',
  singleDeviceLabel: 'Simu moja',
  tegaDescLocal: 'Kila mtu chumbani aseme “Tega!”—kisha gusa hapa chini kufungua kitendawili.',
  tegaOpenLocalBtn: 'TEGA! Fungua Kitendawili',
  bluffWritePhaseKicker: 'Kamusi ya Sheng · Hatua A: Andika Uongo',
  bluffVotePhaseKicker: 'Kamusi ya Sheng · Hatua B: Tafuta Ukweli',
  passScreenKicker: 'Pitisha Skrini',
  playersTurn: (name) => `Zamu ya ${name}`,
  bluffWriteLookAway: (name) => `Wengine wageuke pembeni wakati ${name} anaandika maana ya uongo.`,
  standardLookAway: (name) => `Wengine wageuke pembeni wakati ${name} anachagua jibu lake.`,
  showPromptBtn: (name) => `Mimi ni ${name} — Onyesha Swali`,
  writeFakeMeaningTag: 'Andika Uongo',
  spotTruthTag: 'Tafuta Ukweli',
  vibeCheckTag: 'Pima Hali',
  doubleFinalTag: '2× Fainali',
  saveBluffPassBtn: 'Hifadhi Uongo & Pitisha',
  coupleMatchWin: 'Mawazo Yamefanana!',
  coupleMatchMiss: 'Majibu Tofauti — Jadilini!',
  answerCulturalNoteLabel: 'Jibu & Maelezo ya Utamaduni',
  nobodyVoted: 'Hakuna aliyepata kura',
  mostLikelySingle: (name) => `Aliyechaguliwa zaidi: ${name}`,
  mostLikelyTie: (names) => `Sare: ${names}`,
  voteWord: (count) => (count === 1 ? 'kura' : 'kura'),
  trueMeaningLabel: 'Maana Halisi',
  bluffByLabel: (name) => `Uongo wa ${name}`,
  reportQuestionBtn: 'Ripoti swali hili',
  reportedDoneBtn: 'Imeripotiwa ✓',
  seeFinalRecapBtn: 'Tazama Muhtasari wa Mwisho',
  nextRoundBtn: 'Raundi Inayofuata',
  passPlayComplete: 'Mchezo Umekamilika',
  downloadRecapBtn: 'Shiriki Matokeo WhatsApp',
  playAgainBtn: 'Cheza Tena',
  bluffTooCloseError: 'Hiyo iko karibu sana na maana halisi. Andika uongo mwingine.',
  bluffDuplicateError: 'Mchezaji mwingine tayari ameandika uongo huo. Andika mwingine.',
  fallbackIcebreakerOptions: ['Nimekamilisha (+150 alama)', 'Ruka (Bila Adhabu)'],
};

export function getUiCopy(mix?: LanguageMix | string): UiCopy {
  return normalizeLanguageMix(mix) === 'swahili' ? SWAHILI_COPY : ENGLISH_COPY;
}
