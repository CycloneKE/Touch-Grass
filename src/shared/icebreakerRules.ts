import type { IcebreakerSubType, PromptItem, RoundRevealSummary } from './types.ts';

/**
 * How icebreaker rounds are won. The TV, the phones and pass-and-play all use this file,
 * so the rule a player reads is always the rule that scores.
 *
 * One idea: you score by matching the room, never by being popular.
 *  - Most likely to:   score if the person you named is the room's top pick. No voting for yourself.
 *  - Would you rather: the bigger side scores. A dead heat pays everybody a little.
 *  - Couple match:     both pick the same and both score. Different answers pay a little.
 *  - This or that:     would you rather for two. Choose, then guess your partner's choice.
 *  - Guess my answer:  couples only. Answer for yourself, then guess your partner's answer.
 *                      A right guess scores, so in these two one partner can pull ahead.
 *  - Dares:            one named player is on the spot. The others judge.
 */

export const ROOM_MATCH_POINTS = 150;
export const DARE_POINTS = 150;
export const KNOW_ME_POINTS = 200;
/** This or that, for two: a guess between only two choices is worth less. */
export const QUICK_GUESS_POINTS = 100;
export const SPLIT_POINTS = 50;
export const DARE_TIMER_MS = 60000;

/** Judge buttons in a dare, in this order. */
export const VERDICT_EARNED = 0;
export const VERDICT_NOT_THIS_TIME = 1;

type IcebreakerPrompt = Pick<PromptItem, 'format' | 'icebreakerSubType' | 'options'>;

/** The kind of icebreaker, or undefined for any other round. */
export function icebreakerKind(prompt: IcebreakerPrompt | null | undefined): IcebreakerSubType | undefined {
  if (prompt?.format !== 'icebreaker') return undefined;
  const kind = prompt.icebreakerSubType ?? 'would_you_rather';
  // A choice question with nothing to choose from can only be played as a dare.
  if ((kind === 'would_you_rather' || kind === 'couple_match' || kind === 'know_me') && (prompt.options?.length ?? 0) < 2) {
    return 'dare_story';
  }
  return kind;
}

/** With only two players there is nobody else to agree on, so they may name themselves. */
export function canVoteForSelf(playerCount: number): boolean {
  return playerCount < 3;
}

/** Rounds with two steps: your own answer, then your partner's. */
export function guessesPartner(kind: IcebreakerSubType | undefined, forTwo: boolean): boolean {
  return kind === 'know_me' || (forTwo && kind === 'would_you_rather');
}

export function icebreakerPoints(kind: IcebreakerSubType, tierPoints: number, forTwo = false): number {
  if (forTwo && kind === 'would_you_rather') return QUICK_GUESS_POINTS;
  if (kind === 'couple_match') return tierPoints;
  if (kind === 'know_me') return KNOW_ME_POINTS;
  return kind === 'dare_story' ? DARE_POINTS : ROOM_MATCH_POINTS;
}

/** What each kind of couple round is called on screen. */
export function coupleRoundName(kind: IcebreakerSubType, sw: boolean): string {
  switch (kind) {
    case 'know_me':
      return sw ? 'Kisia jibu langu' : 'Guess my answer';
    case 'most_likely':
      return sw ? 'Mimi au wewe' : 'Me or you';
    case 'couple_match':
      return sw ? 'Tuko pamoja?' : 'Same page';
    case 'would_you_rather':
      return sw ? 'Hiki au kile' : 'This or that';
    case 'dare_story':
      return sw ? 'Zamu yako' : 'Your turn';
  }
}

/** What a couple round is about, for the title card on the TV. */
export function coupleRoundLine(kind: IcebreakerSubType, sw: boolean): string {
  switch (kind) {
    case 'know_me':
      return sw ? 'Unamjua mwenzi wako kiasi gani?' : 'How well do you know each other?';
    case 'most_likely':
      return sw ? 'Ni nani kati yenu wawili?' : 'Which one of you is it?';
    case 'couple_match':
      return sw ? 'Je, mtachagua jibu moja?' : 'Will you choose the same answer?';
    case 'would_you_rather':
      return sw ? 'Machaguo mawili. Chagua lako, kisha kisia la mwenzi wako' : 'Two choices. Pick yours, then call your partner’s';
    case 'dare_story':
      return sw ? 'Mmoja wenu anafanya, mwingine anaamua' : 'One of you does it, the other decides';
  }
}

/** One short line, shown while people are choosing, that says how to win. */
export function icebreakerRule(
  kind: IcebreakerSubType,
  points: number,
  sw: boolean,
  multiplier = 1,
  performerName = '',
  /** Two people playing as a couple: there is no room to agree with, only each other. */
  forTwo = false
): string {
  const split = SPLIT_POINTS * multiplier;
  if (forTwo && kind === 'most_likely') {
    return sw
      ? `Chagueni mmoja wenu. Mkimtaja mtu yule yule, kila mmoja +${points}.`
      : `Pick one of you. Name the same person: +${points} each.`;
  }
  if (forTwo && kind === 'dare_story') {
    return sw
      ? `${performerName || 'Mmoja wenu'} anafanya, mwenzi wake anaamua. Akikubali: +${points}.`
      : `${performerName || 'One of you'} does it, the other decides. A yes earns +${points}.`;
  }
  if (guessesPartner(kind, forTwo)) kind = 'know_me';
  switch (kind) {
    case 'know_me':
      return sw
        ? `Jibu kwa ajili yako, kisha kisia jibu la mwenzi wako. Ukipatia: +${points}.`
        : `Answer for yourself, then guess your partner's answer. A right guess: +${points}.`;
    case 'most_likely':
      return sw
        ? `Taja mtu unayedhani wengi watamchagua. Ukilingana na wengi: +${points}. Kuchaguliwa hakukupi alama.`
        : `Name the person you think most of the room will pick. Match the room: +${points}. Being picked earns nothing.`;
    case 'couple_match':
      return sw
        ? `Mkichagua sawa, kila mmoja +${points}. Mkitofautiana, +${split}.`
        : `Pick the same answer: +${points} each. Different answers: +${split} each.`;
    case 'would_you_rather':
      return sw
        ? `Upande wenye watu wengi hupata +${points}. Mkigawanyika sawa, kila mmoja +${split}.`
        : `The bigger side scores +${points}. An even split pays everyone +${split}.`;
    case 'dare_story':
      return sw
        ? `${performerName || 'Mchezaji mmoja'} anafanya, wengine wanaamua. Angalau nusu wakikubali: +${points}.`
        : `${performerName || 'One player'} performs, everyone else judges. If at least half say yes: +${points}.`;
  }
}

export function verdictLabels(sw: boolean): [string, string] {
  return sw ? ['Amestahili!', 'Si leo'] : ['Earned it!', 'Not this time'];
}

/** Whose turn it is on the spot: fewest dares so far, then the lowest score, then luck. */
export function pickPerformer<T extends { id: string; score: number }>(
  players: T[],
  turnsTaken: ReadonlyMap<string, number>,
  random: () => number = Math.random
): T | undefined {
  const turns = (p: T) => turnsTaken.get(p.id) ?? 0;
  const fewest = Math.min(...players.map(turns));
  const waiting = players.filter((p) => turns(p) === fewest);
  const lowest = Math.min(...waiting.map((p) => p.score));
  const pool = waiting.filter((p) => p.score === lowest);
  return pool[Math.floor(random() * pool.length)];
}

export interface IcebreakerVote {
  voterId: string;
  voterName: string;
  optionIndex?: number;
  targetId?: string;
  /** Guess my answer only: what this player thinks their partner chose. */
  guessIndex?: number;
}

export interface IcebreakerResult {
  /** What happened, for the reveal: "Most likely: Amina (3 votes)". */
  headline: string;
  awards: { playerId: string; points: number; reason: string }[];
  tallies: NonNullable<RoundRevealSummary['voteTallies']>;
  coupleMatched?: boolean;
  /** Guess my answer only: who guessed, and whether they were right. */
  guesses?: { playerId: string; right: boolean }[];
}

/** Scores one icebreaker. `votes` holds only real votes: leave out anyone who skipped. */
export function scoreIcebreaker(input: {
  kind: IcebreakerSubType;
  votes: IcebreakerVote[];
  /** Choices as the players saw them. Not used for "most likely" or dares. */
  options: string[];
  /** Couples: each partner's own choices, when they had different questions. */
  optionsOf?: (playerId: string) => string[];
  nameOf: (playerId: string) => string;
  performer?: { id: string; name: string } | null;
  performerPassed?: boolean;
  tierPoints: number;
  multiplier: number;
  sw: boolean;
  /** Two people playing as a couple. */
  forTwo?: boolean;
}): IcebreakerResult {
  const { kind, votes, forTwo = false, options, nameOf, performer, multiplier, sw } = input;
  const points = icebreakerPoints(kind, input.tierPoints, forTwo) * multiplier;
  const split = SPLIT_POINTS * multiplier;

  const groups = new Map<string | number, IcebreakerVote[]>();
  for (const v of votes) {
    const key = kind === 'most_likely' ? v.targetId : v.optionIndex;
    if (key === undefined) continue;
    groups.set(key, [...(groups.get(key) ?? []), v]);
  }
  const ranked = [...groups.entries()].sort((a, b) => b[1].length - a[1].length);
  const top = ranked[0]?.[1].length ?? 0;
  const leaders = ranked.filter(([, g]) => g.length === top);
  const labels = verdictLabels(sw);
  const labelOf = (key: string | number) =>
    kind === 'most_likely' ? nameOf(String(key)) : kind === 'dare_story' ? labels[Number(key)] : options[Number(key)];
  const tally = (winning: (key: string | number) => boolean) =>
    ranked.map(([key, g]) => ({
      label: labelOf(key) ?? '',
      count: g.length,
      voterNames: g.map((v) => v.voterName),
      isWinner: winning(key),
    }));
  const pay = (group: IcebreakerVote[], pts: number, reason: string) =>
    group.map((v) => ({ playerId: v.voterId, points: pts, reason }));
  const everyone = ranked.flatMap(([, g]) => g);

  if (guessesPartner(kind, forTwo)) {
    const [a, b] = votes;
    const choicesOf = (v: IcebreakerVote) => input.optionsOf?.(v.voterId) ?? options;
    const complete = votes.length === 2 && votes.every((v) => choicesOf(v)[v.optionIndex ?? -1] !== undefined);
    if (!complete) {
      return {
        headline: sw ? 'Hakuna majibu ya kulinganisha' : 'Not enough answers to compare',
        awards: [],
        tallies: [],
      };
    }
    const read = [[a, b], [b, a]].map(([me, partner]) => ({
      me,
      partner,
      right: me.guessIndex !== undefined && me.guessIndex === partner.optionIndex,
    }));
    const right = read.filter((r) => r.right);
    return {
      headline: right.length === 2
        ? sw ? 'Mnajuana vizuri!' : 'You both guessed right!'
        : right.length === 1
          ? sw
            ? `${right[0].me.voterName} amepatia jibu la ${right[0].partner.voterName}`
            : `${right[0].me.voterName} knows ${right[0].partner.voterName}`
          : sw ? 'Hakuna aliyepatia. Elezaneni!' : 'Neither of you guessed it. Explain!',
      awards: right.map((r) => ({
        playerId: r.me.voterId,
        points,
        reason: sw ? `Umepatia jibu la ${r.partner.voterName}` : `Guessed ${r.partner.voterName}'s answer`,
      })),
      // One card for each person: what they chose, and what their partner thought it was.
      tallies: read.map(({ me: guesser, partner: chooser, right: hit }) => ({
        chooserId: chooser.voterId,
        label: `${chooser.voterName}: ${choicesOf(chooser)[chooser.optionIndex!]}`,
        count: 1,
        voterNames: [guesser.voterName],
        isWinner: hit,
        detail: guesser.guessIndex === undefined
          ? sw ? `${guesser.voterName} hakukisia` : `${guesser.voterName} did not guess`
          : hit
            ? sw ? `${guesser.voterName} amepatia` : `${guesser.voterName} guessed it`
            : sw
              ? `${guesser.voterName} alikisia: ${choicesOf(chooser)[guesser.guessIndex]}`
              : `${guesser.voterName} guessed: ${choicesOf(chooser)[guesser.guessIndex]}`,
      })),
      guesses: read.map((r) => ({ playerId: r.me.voterId, right: r.right })),
    };
  }

  if (kind === 'dare_story') {
    const name = performer?.name ?? '';
    const yes = groups.get(VERDICT_EARNED)?.length ?? 0;
    const passed = Boolean(input.performerPassed);
    const earned = !passed && Boolean(performer) && yes > 0 && yes * 2 >= everyone.length;
    const headline = passed
      ? sw ? `${name} ameruka. Hakuna alama iliyopotea.` : `${name} passed. No points lost.`
      : everyone.length === 0
        ? sw ? 'Hakuna aliyepiga kura' : 'Nobody judged this one'
        : earned
          ? sw ? `${name} amestahili!` : `${name} earned it!`
          : sw ? `Si leo, ${name}` : `Not this time, ${name}`;
    return {
      headline,
      awards: earned && performer
        ? [{ playerId: performer.id, points, reason: forTwo
            ? sw ? 'Mwenzi wako amekubali' : 'Your partner said yes'
            : sw ? 'Wengi wamekubali' : 'The room said yes' }]
        : [],
      tallies: passed ? [] : tally((key) => key === (earned ? VERDICT_EARNED : VERDICT_NOT_THIS_TIME)),
    };
  }

  if (kind === 'couple_match') {
    const matched = everyone.length >= 2 && ranked.length === 1;
    return {
      headline: everyone.length < 2
        ? sw ? 'Hakuna majibu ya kulinganisha' : 'Not enough answers to compare'
        : matched
          ? sw ? `Mmechagua sawa: ${labelOf(ranked[0][0])}` : `You both picked: ${labelOf(ranked[0][0])}`
          : sw ? 'Mmechagua tofauti. Elezeni!' : 'You picked differently. Explain yourselves!',
      awards: everyone.length < 2
        ? []
        : pay(everyone, matched ? points : split,
            matched ? (sw ? 'Mmechagua sawa' : 'You both picked the same') : sw ? 'Majibu tofauti' : 'Different answers'),
      tallies: tally(() => matched),
      coupleMatched: matched,
    };
  }

  if (kind === 'most_likely') {
    // One vote is not agreement, so the top pick needs at least two.
    const agreed = top >= 2;
    const names = leaders.map(([key]) => nameOf(String(key))).join(' & ');
    return {
      headline: everyone.length === 0
        ? sw ? 'Hakuna aliyepata kura' : 'Nobody got a vote'
        : !agreed
          ? sw
            ? forTwo ? 'Mmetofautiana. Kila mtu ajitetee!' : 'Hamkukubaliana. Hakuna alama.'
            : forTwo ? 'You disagree. Make your case!' : 'No agreement, so nobody scores'
          : leaders.length > 1
            ? sw ? `Sare: ${names}` : `A tie: ${names}`
            : forTwo
              ? sw ? `Mmekubaliana: ${names}` : `You both say ${names}`
              : sw ? `Aliyechaguliwa zaidi: ${names}` : `Most likely: ${names}`,
      awards: agreed
        ? leaders.flatMap(([, g]) => pay(g, points, forTwo
            ? sw ? 'Mmekubaliana' : 'You agreed'
            : sw ? 'Umelingana na wengi' : 'Matched the room'))
        : [],
      tallies: tally((key) => agreed && leaders.some(([k]) => k === key)),
    };
  }

  const evenSplit = leaders.length > 1;
  const enough = everyone.length >= 2;
  return {
    headline: !enough
      ? sw ? 'Hakuna majibu ya kulinganisha' : 'Not enough answers to compare'
      : evenSplit
        ? sw ? 'Mmegawanyika sawa. Teteeni upande wenu!' : 'Dead even. Defend your side!'
        : sw ? `Wengi wamechagua: ${labelOf(leaders[0][0])}` : `Most of you picked: ${labelOf(leaders[0][0])}`,
    awards: !enough
      ? []
      : evenSplit
        ? pay(everyone, split, sw ? 'Mgawanyiko sawa' : 'Even split')
        : pay(leaders[0][1], points, sw ? 'Upande wa wengi' : 'On the bigger side'),
    tallies: tally((key) => enough && !evenSplit && key === leaders[0][0]),
  };
}
