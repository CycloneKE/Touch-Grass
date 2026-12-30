import type { PlayerPublic, PlayMode } from './types.ts';

export type PodiumPlace = 1 | 2 | 3;
type Contender = Pick<PlayerPublic, 'id' | 'name' | 'avatarId' | 'score'>;

/** One step of the podium. More than one player stands on it when they are level on points. */
export interface PodiumStep {
  place: PodiumPlace;
  players: Contender[];
}

/** While the podium is being revealed: what everyone may see so far, and which place comes next. */
export interface PodiumState {
  shown: PodiumStep[];
  next: PodiumPlace;
}

/** The podium, winners first. Players level on points share a place (600, 600, 400 is 1st, 1st, 3rd). */
export function podiumPlaces(players: readonly Contender[]): PodiumStep[] {
  if (!players.some((p) => p.score > 0)) return [];
  return ([1, 2, 3] as const)
    .map((place) => ({
      place,
      players: players
        .filter((p) => 1 + players.filter((o) => o.score > p.score).length === place)
        .map(({ id, name, avatarId, score }) => ({ id, name, avatarId, score })),
    }))
    .filter((step) => step.players.length > 0);
}

/**
 * The places to reveal before the winner, lowest first. The winner is not among them, because the
 * final screen shows the winner. Empty when there is nothing to build up to:
 *  - with two players, or in a couples game, naming second place already names the winner;
 *  - when everyone on the podium is level;
 *  - players without a single point are not called out.
 */
export function podiumBuildUp(players: readonly Contender[], mode: PlayMode): PodiumStep[] {
  if (mode === 'couples' || players.length <= 2) return [];
  return podiumPlaces(players)
    .filter((step) => step.place > 1 && step.players[0].score > 0)
    .reverse();
}
