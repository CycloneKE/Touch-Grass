import { normalizeLanguageMix, type LanguageMix } from '../shared/types';

export interface UiCopy {
  lang: LanguageMix;
  reconnecting: string;
  reconnectingSafe: string;
  reconnectingSaved: string;
  syncing: string;
  ptsUnit: string;
  secondsSuffix: string;
  youInTitle: string;
  waitingForHost: string;
  youRunTheGame: string;
  notYou: (name: string) => string;
  movedTitle: string;
  movedDesc: string;
  movedPlayHere: string;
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
  bluffAudienceTitle: string;
  bluffAudienceLine: string;
  pausedTitle: string;
  pausedYou: string;
  pausedOther: (name?: string) => string;
  reportLabel: string;
  reportedLabel: string;
  bluffPlaceholder: string;
  bluffSendBtn: string;
  bluffYourOwnBadge: string;
  aiGeneratedTag: string;
  phaseBLabel: string;
  sendingTitle: string;
  sendingOffline: string;
  answerMissed: string;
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
  theResultLabel: string;
  howToWinLabel: string;
  onTheSpotTitle: string;
  onTheSpotDesc: string;
  onTheSpotOther: (name: string) => string;
  passDareBtn: string;
  askRoomVerdict: (name: string) => string;
  onTheSpotPartner: (name: string) => string;
  coupleOwnStep: string;
  coupleGuessStep: (partner: string) => string;
  coupleChangeAnswer: string;
  coupleYourQuestion: string;
  couplePartnerQuestion: (partner: string) => string;
  couplePick: (mine: string, partner: string, guess: string) => string;
  coupleResultLabel: string;
  couplePrivateNote: string;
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
  answerCulturalNoteLabel: string;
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
}

const ENGLISH_COPY: UiCopy = {
  lang: 'english',
  reconnecting: 'Reconnecting...',
  reconnectingSafe: 'Reconnecting. Your answer is safe.',
  reconnectingSaved: 'Reconnecting. Your answer is saved.',
  syncing: 'Syncing room state...',
  ptsUnit: 'pts',
  secondsSuffix: 's',
  youInTitle: 'You are in!',
  waitingForHost: 'Waiting for the host to start. Eyes on the shared screen.',
  youRunTheGame: 'You run this game. Start it here when everyone is in.',
  notYou: (name) => `Not ${name}? Join as someone else`,
  movedTitle: 'You are playing on another page',
  movedDesc: 'This game was opened again somewhere else, and your points went with you.',
  movedPlayHere: 'Play here instead',
  playersInRoom: (count) => `${count} player${count === 1 ? '' : 's'} in the room`,
  audienceBanner: 'The room is full, so you are in the audience. You can still answer along.',
  spiceToggleTitle: 'Spicy questions (18+)',
  spiceOptedIn: 'On',
  spiceTapToOptIn: 'Off. Tap to turn on',
  submitRiddleBtn: 'Send us a riddle',
  tegaKicker: 'Riddle time',
  tegaHeadline: '“Kitendawili!”',
  tegaDesc: 'Everyone shouts “Tega!”, then tap the button to see the riddle.',
  tegaReady: 'TEGA! Ready ✓',
  tegaButton: 'TEGA!',
  bluffKicker: 'Write a fake answer',
  bluffSubmittedTitle: 'Sent!',
  bluffWaiting: 'Waiting for the rest of the room...',
  bluffAudienceTitle: 'The players are writing fake answers',
  bluffAudienceLine: 'You are in the audience. Get ready to spot the real answer.',
  pausedTitle: 'The game is paused',
  pausedYou: 'Tap Resume when everyone is ready.',
  pausedOther: (name) => (name ? `${name} will start it again.` : 'It will start again soon.'),
  reportLabel: 'Something wrong with this question?',
  reportedLabel: 'Reported. Thank you.',
  bluffPlaceholder: 'Write a fake answer that sounds real',
  bluffSendBtn: 'Send',
  bluffYourOwnBadge: 'Yours',
  aiGeneratedTag: 'AI generated',
  phaseBLabel: 'Which one is the real answer?',
  sendingTitle: 'Sending your answer...',
  sendingOffline: 'Your connection dropped. Keep this page open and your answer will go by itself.',
  answerMissed: 'This did not reach the game before time ran out, so it was not counted.',
  lockedTitle: 'Answer sent',
  lockedChosePrefix: 'You chose',
  lockedLookUp: 'Watch the TV for the answer.',
  closestGuessLabel: 'Closest guess wins. Near misses still earn points.',
  closestGuessPlaceholder: 'Your guess',
  closestGuessError: 'Type a number only, for example 1,250 or 47.6',
  closestGuessSubmit: 'Send my guess',
  skipPromptZeroPenalty: 'Skip this one (no penalty)',
  skippedLabel: 'Skipped',
  roundUpdateFallback: 'Round result',
  niceOneFallback: 'Nice one!',
  noPointsFallback: 'No points this time',
  rankLabel: 'Rank',
  streakLabel: 'Streak',
  theAnswerLabel: 'The answer',
  theResultLabel: 'What the room said',
  howToWinLabel: 'How to win',
  onTheSpotTitle: 'You are on the spot!',
  onTheSpotDesc: 'Do it now. The others are judging on their phones.',
  onTheSpotOther: (name) => `${name} is on the spot`,
  passDareBtn: 'Pass (no points lost)',
  askRoomVerdict: (name) => `Ask the room: did ${name} earn it?`,
  onTheSpotPartner: (name) => `${name}, you decide.`,
  coupleOwnStep: 'Step 1 of 2: your own answer',
  coupleGuessStep: (partner) => `Step 2 of 2: what did ${partner} choose?`,
  coupleChangeAnswer: 'Change my own answer',
  coupleYourQuestion: 'This question is only for you',
  couplePartnerQuestion: (partner) => `${partner} was asked:`,
  couplePick: (mine, partner, guess) => `${mine}. Your guess for ${partner}: ${guess}`,
  coupleResultLabel: 'What you two said',
  couplePrivateNote: 'Your answers are not kept after the game.',
  youChoseRevealLabel: 'You chose:',
  liveStandingsTitle: 'Scores',
  youAreRank: (rank) => `You are #${rank}`,
  thisRoundPts: (pts) => `+${pts} this round`,
  nextRoundScreenHint: 'The next round starts on the TV.',
  finalStandingWon: 'You won!',
  finalStandingLabel: 'Final position',
  rankHash: (rank) => `#${rank}`,
  saveRecapBtn: 'Share on WhatsApp',
  passAndPlaySubtitle: 'Pass & Play',
  singleDeviceLabel: 'Single device',
  tegaDescLocal: 'Everyone shouts “Tega!”, then tap below to see the riddle.',
  tegaOpenLocalBtn: 'Tega! Show the riddle',
  bluffWritePhaseKicker: 'Step 1 of 2 · Write a fake answer',
  bluffVotePhaseKicker: 'Step 2 of 2 · Pick the real answer',
  passScreenKicker: 'Pass the phone',
  playersTurn: (name) => `${name}’s Turn`,
  bluffWriteLookAway: (name) => `Everyone else look away while ${name} writes a fake answer.`,
  standardLookAway: (name) => `Everyone else look away while ${name} answers.`,
  showPromptBtn: (name) => `I’m ${name}. Show the question`,
  writeFakeMeaningTag: 'Write a fake',
  spotTruthTag: 'Pick the real one',
  vibeCheckTag: 'Icebreaker',
  doubleFinalTag: 'Double points',
  saveBluffPassBtn: 'Save and pass the phone',
  answerCulturalNoteLabel: 'Answer',
  voteWord: (count) => (count === 1 ? 'vote' : 'votes'),
  trueMeaningLabel: 'Real answer',
  bluffByLabel: (name) => `${name}’s fake`,
  reportQuestionBtn: 'Report this question',
  reportedDoneBtn: 'Reported ✓',
  seeFinalRecapBtn: 'See final scores',
  nextRoundBtn: 'Next Round',
  passPlayComplete: 'Game over',
  downloadRecapBtn: 'Share on WhatsApp',
  playAgainBtn: 'Play Again',
  bluffTooCloseError: 'That is too close to the real answer. Try something else.',
  bluffDuplicateError: 'Someone already wrote that. Try something else.',
};

const SWAHILI_COPY: UiCopy = {
  lang: 'swahili',
  reconnecting: 'Inaunganisha tena...',
  reconnectingSafe: 'Inaunganisha tena. Jibu lako liko salama.',
  reconnectingSaved: 'Inaunganisha tena. Jibu lako limehifadhiwa.',
  syncing: 'Inasawazisha chumba...',
  ptsUnit: 'alama',
  secondsSuffix: 's',
  youInTitle: 'Umeingia!',
  waitingForHost: 'Subiri mwenyeji aanzishe mchezo. Tazama skrini kubwa.',
  youRunTheGame: 'Wewe ndiye unaongoza mchezo huu. Uanzishe hapa wote wakishaingia.',
  notYou: (name) => `Wewe si ${name}? Ingia kama mtu mwingine`,
  movedTitle: 'Unacheza kwenye ukurasa mwingine',
  movedDesc: 'Mchezo huu umefunguliwa tena mahali pengine, na alama zako zimeenda nawe.',
  movedPlayHere: 'Cheza hapa',
  playersInRoom: (count) => `Wachezaji ${count} chumbani`,
  audienceBanner: 'Hali ya Hadhira iko wazi: piga kura na ujibu pamoja na umati!',
  spiceToggleTitle: 'Maswali ya watu wazima (18+)',
  spiceOptedIn: 'Umewasha',
  spiceTapToOptIn: 'Gusa Kuwasha',
  submitRiddleBtn: 'Tuma Kitendawili cha Jamii',
  tegaKicker: 'Kitendawili',
  tegaHeadline: '“Kitendawili!”',
  tegaDesc: 'Piga kelele “Tega!” chumbani kisha gusa hapa chini kufungua.',
  tegaReady: 'TEGA! Tayari ✓',
  tegaButton: 'TEGA!',
  bluffKicker: 'Andika jibu la uongo',
  bluffSubmittedTitle: 'Uongo umetumwa!',
  bluffWaiting: 'Tunasubiri wachezaji wengine...',
  bluffAudienceTitle: 'Wachezaji wanaandika majibu ya uongo',
  bluffAudienceLine: 'Wewe ni mtazamaji. Jiandae kutambua jibu la kweli.',
  pausedTitle: 'Mchezo umesimamishwa',
  pausedYou: 'Gusa Endelea kila mtu akiwa tayari.',
  pausedOther: (name) => (name ? `${name} ataendeleza mchezo.` : 'Mchezo utaendelea hivi karibuni.'),
  reportLabel: 'Kuna tatizo kwenye swali hili?',
  reportedLabel: 'Imeripotiwa. Asante.',
  bluffPlaceholder: 'Andika jibu la uongo linaloaminika (herufi 80 mwisho)...',
  bluffSendBtn: 'Tuma Jibu la Uongo',
  bluffYourOwnBadge: 'Uongo wako',
  aiGeneratedTag: 'Imeundwa na AI',
  phaseBLabel: 'Jibu la kweli ni lipi?',
  sendingTitle: 'Jibu lako linatumwa...',
  sendingOffline: 'Mtandao umekatika. Usifunge ukurasa huu, jibu litaenda lenyewe.',
  answerMissed: 'Jibu hili halikufika kabla ya muda kuisha, kwa hivyo halikuhesabiwa.',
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
  theResultLabel: 'Uamuzi wa wengi',
  howToWinLabel: 'Jinsi ya kushinda',
  onTheSpotTitle: 'Ni zamu yako!',
  onTheSpotDesc: 'Fanya sasa. Wengine wanaamua kwenye simu zao.',
  onTheSpotOther: (name) => `Ni zamu ya ${name}`,
  passDareBtn: 'Ruka (hupotezi alama)',
  askRoomVerdict: (name) => `Waulize wote: ${name} amestahili?`,
  onTheSpotPartner: (name) => `${name}, amua wewe.`,
  coupleOwnStep: 'Hatua ya 1 kati ya 2: jibu lako mwenyewe',
  coupleGuessStep: (partner) => `Hatua ya 2 kati ya 2: ${partner} amechagua nini?`,
  coupleChangeAnswer: 'Badilisha jibu langu',
  coupleYourQuestion: 'Swali hili ni lako peke yako',
  couplePartnerQuestion: (partner) => `${partner} ameulizwa:`,
  couplePick: (mine, partner, guess) => `${mine}. Kisio lako kwa ${partner}: ${guess}`,
  coupleResultLabel: 'Mlichosema nyinyi wawili',
  couplePrivateNote: 'Majibu yenu hayahifadhiwi baada ya mchezo.',
  youChoseRevealLabel: 'Ulichagua:',
  liveStandingsTitle: 'Msimamo wa Alama',
  youAreRank: (rank) => `Uko nafasi ya #${rank}`,
  thisRoundPts: (pts) => `+${pts} raundi hii`,
  nextRoundScreenHint: 'Raundi inayofuata inaanza kwenye skrini kuu.',
  finalStandingWon: 'Umeshinda!',
  finalStandingLabel: 'Msimamo wa Mwisho',
  rankHash: (rank) => `Nafasi #${rank}`,
  saveRecapBtn: 'Shiriki WhatsApp',
  passAndPlaySubtitle: 'Pitisha Simu',
  singleDeviceLabel: 'Simu moja',
  tegaDescLocal: 'Kila mtu chumbani aseme “Tega!”—kisha gusa hapa chini kufungua kitendawili.',
  tegaOpenLocalBtn: 'TEGA! Fungua Kitendawili',
  bluffWritePhaseKicker: 'Hatua ya 1 · Andika jibu la uongo',
  bluffVotePhaseKicker: 'Hatua ya 2 · Chagua jibu la kweli',
  passScreenKicker: 'Pitisha Skrini',
  playersTurn: (name) => `Zamu ya ${name}`,
  bluffWriteLookAway: (name) => `Wengine wageuke pembeni wakati ${name} anaandika jibu la uongo.`,
  standardLookAway: (name) => `Wengine wageuke pembeni wakati ${name} anachagua jibu lake.`,
  showPromptBtn: (name) => `Mimi ni ${name} — Onyesha Swali`,
  writeFakeMeaningTag: 'Andika Uongo',
  spotTruthTag: 'Tafuta Ukweli',
  vibeCheckTag: 'Tujuane',
  doubleFinalTag: '2× Fainali',
  saveBluffPassBtn: 'Hifadhi Uongo & Pitisha',
  answerCulturalNoteLabel: 'Jibu & Maelezo ya Utamaduni',
  voteWord: (count) => (count === 1 ? 'kura' : 'kura'),
  trueMeaningLabel: 'Jibu la Kweli',
  bluffByLabel: (name) => `Uongo wa ${name}`,
  reportQuestionBtn: 'Ripoti swali hili',
  reportedDoneBtn: 'Imeripotiwa ✓',
  seeFinalRecapBtn: 'Tazama Muhtasari wa Mwisho',
  nextRoundBtn: 'Raundi Inayofuata',
  passPlayComplete: 'Mchezo Umekamilika',
  downloadRecapBtn: 'Shiriki Matokeo WhatsApp',
  playAgainBtn: 'Cheza Tena',
  bluffTooCloseError: 'Hiyo iko karibu sana na jibu la kweli. Andika uongo mwingine.',
  bluffDuplicateError: 'Mchezaji mwingine tayari ameandika uongo huo. Andika mwingine.',
};

/** Said differently when there is no shared screen to look at. */
const ENGLISH_ON_PHONES: UiCopy = {
  ...ENGLISH_COPY,
  waitingForHost: 'The game starts here, on your phone, when the host is ready.',
  youRunTheGame: 'You run this game and play in it too. Invite the others, then start.',
  lockedLookUp: 'The answer shows here once everyone has answered.',
  nextRoundScreenHint: 'The host starts the next round.',
};

const SWAHILI_ON_PHONES: UiCopy = {
  ...SWAHILI_COPY,
  waitingForHost: 'Mchezo utaanza hapa, kwenye simu yako, mwenyeji akiwa tayari.',
  youRunTheGame: 'Wewe ndiye unaongoza mchezo huu, na unacheza pia. Waalike wengine, kisha uanze.',
  lockedLookUp: 'Jibu litaonekana hapa wote wakishajibu.',
  nextRoundScreenHint: 'Mwenyeji ataanzisha raundi inayofuata.',
};

export function getUiCopy(mix?: LanguageMix | string, onPhones = false): UiCopy {
  const swahili = normalizeLanguageMix(mix) === 'swahili';
  if (onPhones) return swahili ? SWAHILI_ON_PHONES : ENGLISH_ON_PHONES;
  return swahili ? SWAHILI_COPY : ENGLISH_COPY;
}
