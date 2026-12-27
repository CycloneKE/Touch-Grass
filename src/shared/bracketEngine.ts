import { BRAND_NAME } from './brand';
import type { PackId } from './curatedPacks';

export type BracketSize = 4 | 6 | 8 | 16;
export type SeedingMode = 'seeded' | 'random' | 'manual';
export type MatchStatus = 'pending' | 'live' | 'completed' | 'bye';

export interface BracketTeam {
  id: string;
  name: string;
  seed: number; // 1-based seed rank
}

export interface BracketMatch {
  id: string;
  roundIdx: number; // 0 = opening round, ..., totalRounds-1 = final
  slotIdx: number; // position within round (0-based)
  isThirdPlace?: boolean;
  teamA: BracketTeam | null;
  teamB: BracketTeam | null;
  scoreA: number;
  scoreB: number;
  status: MatchStatus;
  winnerId: string | null;
  loserId: string | null;
  winMethod?: 'score' | 'tiebreaker' | 'bye' | 'walkover';
  currentQuestionIdx?: number;
  completedAtMs?: number;
}

export interface SavedBracketTournament {
  version: 2;
  id: string;
  title: string;
  teamCount: BracketSize;
  bracketSlots: 4 | 8 | 16;
  seedingMode: SeedingMode;
  packId: PackId;
  questionsPerMatch: 3 | 5 | 7;
  includeThirdPlace: boolean;
  teams: BracketTeam[];
  matches: BracketMatch[];
  createdAtMs: number;
  championId: string | null;
  runnerUpId: string | null;
  thirdPlaceId: string | null;
  profileRecorded?: boolean;
}

export interface BracketPodium {
  champion: BracketTeam | null;
  runnerUp: BracketTeam | null;
  thirdPlace: BracketTeam | null;
}

export interface TeamStandingRow {
  team: BracketTeam;
  wins: number;
  losses: number;
  pointsFor: number;
  pointsAgainst: number;
  eliminated: boolean;
  isChampion: boolean;
}

/** Returns the next power-of-two bracket size required to hold `teamCount`. */
export function getBracketSlotCount(teamCount: BracketSize): 4 | 8 | 16 {
  if (teamCount <= 4) return 4;
  if (teamCount <= 8) return 8;
  return 16;
}

/** Total knockout rounds excluding the optional 3rd-place playoff. */
export function getTotalRounds(bracketSlots: 4 | 8 | 16): number {
  if (bracketSlots === 4) return 2;
  if (bracketSlots === 8) return 3;
  return 4;
}

export function getRoundLabel(roundIdx: number, bracketSlots: 4 | 8 | 16): string {
  const total = getTotalRounds(bracketSlots);
  const fromEnd = total - 1 - roundIdx;
  if (fromEnd === 0) return 'Grand Final';
  if (fromEnd === 1) return 'Semifinals';
  if (fromEnd === 2) return 'Quarterfinals';
  return 'Round of 16';
}

export function getRoundLabelSw(roundIdx: number, bracketSlots: 4 | 8 | 16): string {
  const total = getTotalRounds(bracketSlots);
  const fromEnd = total - 1 - roundIdx;
  if (fromEnd === 0) return 'Fainali Kuu';
  if (fromEnd === 1) return 'Nusu Fainali';
  if (fromEnd === 2) return 'Robo Fainali';
  return 'Hatua ya 16';
}

/**
 * Generates standard NCAA-style seeded bracket ordering of length `size` (power of 2).
 * Each pair (arr[2i], arr[2i+1]) represents a Round 1 matchup of 1-based seeds.
 * - 4:  [1, 4, 2, 3]
 * - 8:  [1, 8, 4, 5, 2, 7, 3, 6]
 * - 16: [1, 16, 8, 9, 4, 13, 5, 12, 2, 15, 7, 10, 3, 14, 6, 11]
 */
export function buildStandardSeedOrder(size: 4 | 8 | 16): number[] {
  let order = [1, 2];
  while (order.length < size) {
    const nextSize = order.length * 2;
    const expanded: number[] = [];
    for (const seed of order) {
      expanded.push(seed, nextSize + 1 - seed);
    }
    order = expanded;
  }
  return order;
}

/** Deterministic or Math.random Fisher-Yates shuffle returning a new array. */
export function shuffleTeams<T>(items: T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Builds clean BracketTeam objects with 1-based seeds. */
export function normalizeTeams(names: string[], teamCount: BracketSize): BracketTeam[] {
  return Array.from({ length: teamCount }, (_, i) => {
    const cleaned = (names[i] ?? '').trim().slice(0, 18) || `Team ${i + 1}`;
    return {
      id: `t${i + 1}`,
      name: cleaned,
      seed: i + 1,
    };
  });
}

/**
 * Generates ordered Round 1 slots (team or null for BYE) based on seeding mode.
 */
export function computeOpeningSlots(
  teams: BracketTeam[],
  bracketSlots: 4 | 8 | 16,
  seedingMode: SeedingMode,
  rng: () => number = Math.random
): Array<BracketTeam | null> {
  if (seedingMode === 'seeded') {
    const order = buildStandardSeedOrder(bracketSlots);
    const bySeed = new Map(teams.map((t) => [t.seed, t]));
    return order.map((seed) => bySeed.get(seed) ?? null);
  }

  if (seedingMode === 'random') {
    const shuffled = shuffleTeams(teams, rng);
    const padded: Array<BracketTeam | null> = [...shuffled];
    // Spread BYEs evenly across the top slots so no two BYEs face each other
    while (padded.length < bracketSlots) {
      padded.push(null);
    }
    if (teams.length < bracketSlots) {
      const byeCount = bracketSlots - teams.length;
      const result: Array<BracketTeam | null> = [];
      let teamIdx = 0;
      for (let pair = 0; pair < bracketSlots / 2; pair++) {
        result.push(shuffled[teamIdx++] ?? null);
        if (pair < byeCount) {
          result.push(null);
        } else {
          result.push(shuffled[teamIdx++] ?? null);
        }
      }
      return result;
    }
    return padded;
  }

  // manual mode: teams stay in exact host order; BYEs pair against top listed slots
  const result: Array<BracketTeam | null> = [];
  const byeCount = bracketSlots - teams.length;
  let teamIdx = 0;
  for (let pair = 0; pair < bracketSlots / 2; pair++) {
    result.push(teams[teamIdx++] ?? null);
    if (pair < byeCount) {
      result.push(null);
    } else {
      result.push(teams[teamIdx++] ?? null);
    }
  }
  return result;
}

/**
 * Generates a complete bracket tournament with automatic Round 1 BYE progression.
 */
export function createBracketTournament(options: {
  title?: string;
  teamNames: string[];
  teamCount: BracketSize;
  seedingMode: SeedingMode;
  packId: PackId;
  questionsPerMatch?: 3 | 5 | 7;
  includeThirdPlace?: boolean;
  rng?: () => number;
}): SavedBracketTournament {
  const bracketSlots = getBracketSlotCount(options.teamCount);
  const totalRounds = getTotalRounds(bracketSlots);
  const teams = normalizeTeams(options.teamNames, options.teamCount);
  const openingSlots = computeOpeningSlots(teams, bracketSlots, options.seedingMode, options.rng);

  const matches: BracketMatch[] = [];

  for (let r = 0; r < totalRounds; r++) {
    const matchCount = bracketSlots / Math.pow(2, r + 1);
    for (let s = 0; s < matchCount; s++) {
      const teamA = r === 0 ? openingSlots[s * 2] ?? null : null;
      const teamB = r === 0 ? openingSlots[s * 2 + 1] ?? null : null;
      matches.push({
        id: `r${r}-${s}`,
        roundIdx: r,
        slotIdx: s,
        teamA,
        teamB,
        scoreA: 0,
        scoreB: 0,
        status: 'pending',
        winnerId: null,
        loserId: null,
        currentQuestionIdx: 0,
      });
    }
  }

  const includeThirdPlace = Boolean(options.includeThirdPlace && bracketSlots >= 4);
  if (includeThirdPlace) {
    matches.push({
      id: 'third-place',
      roundIdx: totalRounds - 1,
      slotIdx: 1,
      isThirdPlace: true,
      teamA: null,
      teamB: null,
      scoreA: 0,
      scoreB: 0,
      status: 'pending',
      winnerId: null,
      loserId: null,
      currentQuestionIdx: 0,
    });
  }

  // Auto-advance Round 1 BYEs so top seeds jump straight to Round 2
  const createdAtMs = Date.now();
  let tournament: SavedBracketTournament = {
    version: 2,
    id: `br_${createdAtMs.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    title: options.title?.trim().slice(0, 48) || 'Pub Night Championship',
    teamCount: options.teamCount,
    bracketSlots,
    seedingMode: options.seedingMode,
    packId: options.packId,
    questionsPerMatch: options.questionsPerMatch ?? 3,
    includeThirdPlace,
    teams,
    matches,
    createdAtMs,
    championId: null,
    runnerUpId: null,
    thirdPlaceId: null,
  };

  for (const m of tournament.matches) {
    if (m.roundIdx === 0 && ((m.teamA && !m.teamB) || (!m.teamA && m.teamB))) {
      const autoWinner = m.teamA ?? m.teamB;
      if (autoWinner) {
        tournament = advanceMatchResult(tournament, m.id, {
          winnerId: autoWinner.id,
          scoreA: 0,
          scoreB: 0,
          winMethod: 'bye',
        });
      }
    }
  }

  return tournament;
}

/** Updates a live match score & question index without ending it yet. */
export function updateLiveMatchState(
  tournament: SavedBracketTournament,
  matchId: string,
  patch: { scoreA?: number; scoreB?: number; currentQuestionIdx?: number; status?: MatchStatus }
): SavedBracketTournament {
  return {
    ...tournament,
    matches: tournament.matches.map((m) => {
      if (m.id !== matchId || m.status === 'completed' || m.status === 'bye') return m;
      return {
        ...m,
        scoreA: patch.scoreA !== undefined ? Math.max(0, Math.round(patch.scoreA)) : m.scoreA,
        scoreB: patch.scoreB !== undefined ? Math.max(0, Math.round(patch.scoreB)) : m.scoreB,
        currentQuestionIdx:
          patch.currentQuestionIdx !== undefined
            ? Math.max(0, Math.round(patch.currentQuestionIdx))
            : m.currentQuestionIdx,
        status: patch.status ?? 'live',
      };
    }),
  };
}

/**
 * Records a match result and automatically propagates the winner (and semifinal loser
 * if 3rd-place playoff is enabled) into the next bracket slot.
 */
export function advanceMatchResult(
  tournament: SavedBracketTournament,
  matchId: string,
  result: {
    winnerId: string;
    scoreA: number;
    scoreB: number;
    winMethod?: 'score' | 'tiebreaker' | 'bye' | 'walkover';
    completedAtMs?: number;
  }
): SavedBracketTournament {
  const totalRounds = getTotalRounds(tournament.bracketSlots);
  const matches = tournament.matches.map((m) => ({ ...m }));
  const target = matches.find((m) => m.id === matchId);
  if (!target) return tournament;

  const winnerTeam =
    target.teamA?.id === result.winnerId
      ? target.teamA
      : target.teamB?.id === result.winnerId
      ? target.teamB
      : null;
  if (!winnerTeam) return tournament;

  const loserTeam =
    target.teamA && target.teamA.id !== winnerTeam.id
      ? target.teamA
      : target.teamB && target.teamB.id !== winnerTeam.id
      ? target.teamB
      : null;

  target.scoreA = Math.max(0, Math.round(result.scoreA));
  target.scoreB = Math.max(0, Math.round(result.scoreB));
  target.winnerId = winnerTeam.id;
  target.loserId = loserTeam?.id ?? null;
  target.status = result.winMethod === 'bye' ? 'bye' : 'completed';
  target.winMethod = result.winMethod ?? 'score';
  target.completedAtMs = result.completedAtMs ?? Date.now();

  let championId = tournament.championId;
  let runnerUpId = tournament.runnerUpId;
  let thirdPlaceId = tournament.thirdPlaceId;

  if (target.isThirdPlace) {
    thirdPlaceId = winnerTeam.id;
  } else if (target.roundIdx + 1 >= totalRounds) {
    championId = winnerTeam.id;
    runnerUpId = loserTeam?.id ?? null;
  } else {
    // Route winner forward
    const nextRoundIdx = target.roundIdx + 1;
    const nextSlotIdx = Math.floor(target.slotIdx / 2);
    const nextMatch = matches.find(
      (m) => !m.isThirdPlace && m.roundIdx === nextRoundIdx && m.slotIdx === nextSlotIdx
    );
    if (nextMatch) {
      if (target.slotIdx % 2 === 0) nextMatch.teamA = winnerTeam;
      else nextMatch.teamB = winnerTeam;
    }

    // Route semifinal loser to 3rd-place match if enabled
    if (tournament.includeThirdPlace && target.roundIdx === totalRounds - 2 && loserTeam) {
      const thirdMatch = matches.find((m) => m.isThirdPlace);
      if (thirdMatch) {
        if (target.slotIdx === 0) thirdMatch.teamA = loserTeam;
        else thirdMatch.teamB = loserTeam;
      }
    }
  }

  return {
    ...tournament,
    matches,
    championId,
    runnerUpId,
    thirdPlaceId,
  };
}

/**
 * Re-opens a completed match and removes its winner/loser from downstream slots.
 * Returns { ok: false, reason } if the downstream match is already completed or live.
 */
export function reopenCompletedMatch(
  tournament: SavedBracketTournament,
  matchId: string
): { ok: true; tournament: SavedBracketTournament } | { ok: false; reason: string } {
  const totalRounds = getTotalRounds(tournament.bracketSlots);
  const matches = tournament.matches.map((m) => ({ ...m }));
  const target = matches.find((m) => m.id === matchId);
  if (!target) return { ok: false, reason: 'Match not found.' };
  if (target.status !== 'completed') {
    return { ok: false, reason: 'Only completed matches can be re-opened.' };
  }

  let championId = tournament.championId;
  let runnerUpId = tournament.runnerUpId;
  let thirdPlaceId = tournament.thirdPlaceId;

  if (target.isThirdPlace) {
    thirdPlaceId = null;
  } else if (target.roundIdx + 1 >= totalRounds) {
    championId = null;
    runnerUpId = null;
  } else {
    const nextRoundIdx = target.roundIdx + 1;
    const nextSlotIdx = Math.floor(target.slotIdx / 2);
    const nextMatch = matches.find(
      (m) => !m.isThirdPlace && m.roundIdx === nextRoundIdx && m.slotIdx === nextSlotIdx
    );
    if (nextMatch && (nextMatch.status === 'completed' || nextMatch.status === 'live')) {
      return {
        ok: false,
        reason: 'Re-open the next round match first before changing this result.',
      };
    }

    if (tournament.includeThirdPlace && target.roundIdx === totalRounds - 2) {
      const thirdMatch = matches.find((m) => m.isThirdPlace);
      if (thirdMatch && (thirdMatch.status === 'completed' || thirdMatch.status === 'live')) {
        return {
          ok: false,
          reason: 'Re-open the 3rd-place match first before changing this semifinal.',
        };
      }
      if (thirdMatch) {
        if (target.slotIdx === 0) thirdMatch.teamA = null;
        else thirdMatch.teamB = null;
      }
    }

    if (nextMatch) {
      if (target.slotIdx % 2 === 0) nextMatch.teamA = null;
      else nextMatch.teamB = null;
    }
  }

  target.winnerId = null;
  target.loserId = null;
  target.status = 'pending';
  target.winMethod = undefined;
  target.completedAtMs = undefined;

  return {
    ok: true,
    tournament: {
      ...tournament,
      matches,
      championId,
      runnerUpId,
      thirdPlaceId,
    },
  };
}

/** Returns podium teams from tournament state. */
export function getBracketPodium(tournament: SavedBracketTournament): BracketPodium {
  const byId = new Map(tournament.teams.map((t) => [t.id, t]));
  return {
    champion: tournament.championId ? byId.get(tournament.championId) ?? null : null,
    runnerUp: tournament.runnerUpId ? byId.get(tournament.runnerUpId) ?? null : null,
    thirdPlace: tournament.thirdPlaceId ? byId.get(tournament.thirdPlaceId) ?? null : null,
  };
}

/** Computes real match progress stats excluding automatic BYEs. */
export function getBracketProgress(tournament: SavedBracketTournament): {
  playableTotal: number;
  completedPlayable: number;
  readyCount: number;
  liveCount: number;
  remainingTeams: number;
  hasAnyPlayed: boolean;
} {
  const playable = tournament.matches.filter((m) => m.status !== 'bye');
  const completedPlayable = playable.filter((m) => m.status === 'completed').length;
  const liveCount = playable.filter((m) => m.status === 'live').length;
  const readyCount = playable.filter(
    (m) => m.teamA && m.teamB && (m.status === 'pending' || m.status === 'live')
  ).length;
  const eliminatedIds = new Set(
    tournament.matches
      .filter((m) => !m.isThirdPlace && m.status === 'completed' && m.loserId)
      .map((m) => m.loserId!)
  );

  return {
    playableTotal: playable.length,
    completedPlayable,
    readyCount,
    liveCount,
    remainingTeams: Math.max(0, tournament.teams.length - eliminatedIds.size),
    hasAnyPlayed: completedPlayable > 0 || liveCount > 0,
  };
}

/** Computes tournament-wide standings sorted by champion → wins → point differential. */
export function computeTournamentStandings(tournament: SavedBracketTournament): TeamStandingRow[] {
  const map = new Map<string, TeamStandingRow>(
    tournament.teams.map((team) => [
      team.id,
      {
        team,
        wins: 0,
        losses: 0,
        pointsFor: 0,
        pointsAgainst: 0,
        eliminated: false,
        isChampion: team.id === tournament.championId,
      },
    ])
  );

  for (const m of tournament.matches) {
    if (m.status !== 'completed') continue;
    if (m.teamA) {
      const rowA = map.get(m.teamA.id);
      if (rowA) {
        rowA.pointsFor += m.scoreA;
        rowA.pointsAgainst += m.scoreB;
        if (m.winnerId === m.teamA.id) rowA.wins += 1;
        else {
          rowA.losses += 1;
          if (!m.isThirdPlace) rowA.eliminated = true;
        }
      }
    }
    if (m.teamB) {
      const rowB = map.get(m.teamB.id);
      if (rowB) {
        rowB.pointsFor += m.scoreB;
        rowB.pointsAgainst += m.scoreA;
        if (m.winnerId === m.teamB.id) rowB.wins += 1;
        else {
          rowB.losses += 1;
          if (!m.isThirdPlace) rowB.eliminated = true;
        }
      }
    }
  }

  return Array.from(map.values()).sort(
    (a, b) =>
      Number(b.isChampion) - Number(a.isChampion) ||
      b.wins - a.wins ||
      b.pointsFor - b.pointsAgainst - (a.pointsFor - a.pointsAgainst) ||
      a.team.seed - b.team.seed
  );
}

/** Formats a shareable WhatsApp-ready tournament summary. */
export function formatBracketShareText(
  tournament: SavedBracketTournament,
  originUrl: string
): string {
  const podium = getBracketPodium(tournament);
  const progress = getBracketProgress(tournament);
  const lines = [
    `${BRAND_NAME.toUpperCase()} · ${tournament.title.toUpperCase()}`,
    `Format: ${tournament.teamCount}-Team ${tournament.seedingMode === 'seeded' ? 'Seeded' : tournament.seedingMode === 'random' ? 'Random Draw' : 'Manual'} Knockout`,
  ];

  if (podium.champion) {
    lines.push(`1st: ${podium.champion.name} (#${podium.champion.seed})`);
    if (podium.runnerUp) lines.push(`2nd: ${podium.runnerUp.name} (#${podium.runnerUp.seed})`);
    if (podium.thirdPlace) lines.push(`3rd: ${podium.thirdPlace.name} (#${podium.thirdPlace.seed})`);
  } else {
    lines.push(`Progress: ${progress.completedPlayable}/${progress.playableTotal} matches complete`);
  }

  lines.push(`Host your pub night bracket: ${originUrl}/brackets`);
  return lines.join('\n');
}
