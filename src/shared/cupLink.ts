/**
 * What the TV and the moderator's phone say to each other during a pub cup.
 *
 * The TV owns the cup and makes every change to it. The phone only sends requests, and the
 * server (src/server/cupLinks.ts) only decides who may talk to whom and passes messages on.
 */

import {
  formatBracketShareText,
  getBracketPodium,
  getRoundLabel,
  type BracketMatch,
  type SavedBracketTournament,
} from './bracketEngine.ts';

export const CUP_LINK_ID = /^[a-f0-9]{32}$/;

export type CupTvScreen = 'match' | 'bracket' | 'standings';

export interface CupMatchSummary {
  id: string;
  label: string;
  teamA: string;
  teamB: string;
  scoreA: number;
  scoreB: number;
  status: 'pending' | 'live' | 'completed';
}

export interface CupLiveMatch extends CupMatchSummary {
  questionNumber: number;
  questionCount: number;
  isTiebreak: boolean;
  onLastQuestion: boolean;
  question: string;
  /** Private: the crowd only sees it once `answerShown` is true. */
  answer: string;
  note?: string;
  answerShown: boolean;
}

/** Everything the phone needs to draw itself. Sent whole after every change on the TV. */
export interface CupSnapshot {
  stage: 'setup' | 'playing' | 'finished';
  title: string;
  tvScreen: CupTvScreen;
  live: CupLiveMatch | null;
  matches: CupMatchSummary[];
  champion?: string;
  shareText?: string;
  message?: string;
}

/**
 * Requests about a question carry the match and the question number the moderator was looking
 * at, so a late or double tap cannot act on the next question.
 */
export type CupCommand =
  | { kind: 'show'; screen: CupTvScreen }
  | { kind: 'open_match'; matchId: string }
  | { kind: 'close_match'; matchId: string }
  | { kind: 'reopen_match'; matchId: string }
  | { kind: 'score'; matchId: string; side: 'A' | 'B'; delta: 1 | -1 }
  | { kind: 'reveal'; matchId: string; questionNumber: number }
  | { kind: 'next'; matchId: string; questionNumber: number }
  | { kind: 'tiebreaker'; matchId: string; questionNumber: number }
  | { kind: 'winner'; matchId: string; side: 'A' | 'B'; walkover: boolean }
  | { kind: 'rematch' };

/** A phone that scanned the code and is waiting for the moderator to pick its number on the TV. */
export interface CupPairRequest {
  id: string;
  number: string;
}

export type CupTvMessage =
  | { type: 'tv:open'; linkId: string; tvKey: string; phoneKey?: string }
  | { type: 'tv:accept'; requestId: string }
  | { type: 'tv:snapshot'; snapshot: CupSnapshot }
  /** Cancel the phone. The link is gone after this, so an old photo of the code is useless. */
  | { type: 'tv:end' };

export type CupPhoneMessage =
  | { type: 'phone:hello'; linkId: string; phoneKey?: string }
  | { type: 'phone:command'; command: CupCommand };

export type CupToTv =
  | { type: 'link'; phoneOnline: boolean; requests: CupPairRequest[] }
  | { type: 'paired'; phoneKey: string }
  | { type: 'command'; command: CupCommand }
  /** This link belongs to another screen. Make a new one. */
  | { type: 'refused' }
  /** The same cup was opened in another tab, which now holds the link. */
  | { type: 'replaced' };

export type CupToPhone =
  | { type: 'number'; number: string }
  | { type: 'paired'; phoneKey: string }
  | { type: 'connected'; tvOnline: boolean }
  | { type: 'snapshot'; snapshot: CupSnapshot }
  /** The TV has not opened this link yet, or the server has restarted. Ask again shortly. */
  | { type: 'waiting' }
  | { type: 'refused'; reason: 'taken' | 'busy' | 'ended' }
  | { type: 'replaced' };

function summarize(match: BracketMatch, cup: SavedBracketTournament): CupMatchSummary {
  return {
    id: match.id,
    label: match.isThirdPlace ? '3rd-Place Playoff' : getRoundLabel(match.roundIdx, cup.bracketSlots),
    teamA: match.teamA?.name ?? '',
    teamB: match.teamB?.name ?? '',
    scoreA: match.scoreA,
    scoreB: match.scoreB,
    status: match.status === 'bye' ? 'completed' : match.status,
  };
}

export function buildCupSnapshot(
  cup: SavedBracketTournament | null,
  options: {
    tvScreen: CupTvScreen;
    origin: string;
    message?: string | null;
    live?: (Omit<CupLiveMatch, keyof CupMatchSummary> & { matchId: string }) | null;
  }
): CupSnapshot {
  if (!cup) return { stage: 'setup', title: '', tvScreen: 'bracket', live: null, matches: [] };
  const playable = cup.matches.filter((m) => m.status !== 'bye' && m.teamA && m.teamB);
  const liveMatch = playable.find((m) => m.id === options.live?.matchId);
  let live: CupLiveMatch | null = null;
  if (options.live && liveMatch) {
    const { matchId: _matchId, ...question } = options.live;
    live = { ...summarize(liveMatch, cup), ...question };
  }
  const champion = getBracketPodium(cup).champion?.name;
  return {
    stage: champion ? 'finished' : 'playing',
    title: cup.title,
    tvScreen: options.tvScreen,
    live,
    matches: playable.map((m) => summarize(m, cup)),
    champion,
    shareText: champion ? formatBracketShareText(cup, options.origin) : undefined,
    message: options.message ?? undefined,
  };
}
