import { useEffect, type CSSProperties } from 'react';
import { MOODS, ROUND_MOOD, type Mood } from '../shared/moods';
import type { GamePhase, RoundFormat } from '../shared/types';

/** The mood as CSS variables, to colour one card differently from the rest of the screen. */
export function moodVars(mood: Mood): CSSProperties {
  const { base, lights } = MOODS[mood];
  return {
    '--mood-base': base,
    '--mood-a': lights[0],
    '--mood-b': lights[1],
    '--mood-c': lights[2],
  } as CSSProperties;
}

function applyMood(mood: Mood) {
  for (const [name, value] of Object.entries(moodVars(mood))) {
    document.documentElement.style.setProperty(name, value);
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', MOODS[mood].base);
}

/** Lights the whole screen with a mood while the calling view is open. */
export function useMood(mood: Mood) {
  useEffect(() => {
    applyMood(mood);
  }, [mood]);
  useEffect(() => () => applyMood('dusk'), []);
}

/** The mood for a moment in a game: the round's own while it is played, gold for the winners. */
export function gameMood(phase: GamePhase | undefined, format: RoundFormat | undefined): Mood {
  if (phase === 'GAME_OVER' || phase === 'PODIUM') return 'win';
  if (!phase || !format || phase === 'LOBBY') return 'dusk';
  return ROUND_MOOD[format];
}
