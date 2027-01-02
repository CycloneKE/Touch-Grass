import type { RoundFormat } from './types';

/**
 * The colour of the room. Each mood is one dark base plus three lights that glow behind the
 * glass panels. The base and lights stay close together on the colour wheel so a screen feels
 * calm, and the orange of the main button sits away from them so it always stands out.
 */
export type Mood =
  | 'dusk'
  | 'think'
  | 'rush'
  | 'trick'
  | 'memory'
  | 'music'
  | 'together'
  | 'win'
  | 'right'
  | 'wrong';

interface MoodColours {
  base: string;
  lights: [string, string, string];
}

export const MOODS: Record<Mood, MoodColours> = {
  // Nairobi just after sunset: home, lobby and menus.
  dusk: { base: '#0a1c30', lights: ['#17808a', '#1c5fa4', '#ff8247'] },
  // Cool and quiet, for riddles and knowledge.
  think: { base: '#04263a', lights: ['#14988f', '#1f74bd', '#63c7a6'] },
  // Hot, for the clock and quick hands.
  rush: { base: '#35090f', lights: ['#e0352c', '#a81645', '#dd6a16'] },
  // Mischief, for bluffing and trick questions.
  trick: { base: '#2b0a22', lights: ['#c42f6c', '#8a2b6b', '#f0764e'] },
  // Old photographs and evening television.
  memory: { base: '#1c2718', lights: ['#73904f', '#3f7f78', '#d08a63'] },
  // Stage lights.
  music: { base: '#0b1440', lights: ['#3563f0', '#158fc0', '#f0705a'] },
  // Warm and close, for getting to know each other.
  together: { base: '#40141f', lights: ['#d9566a', '#c96a48', '#8f3a63'] },
  // The winners' screen.
  win: { base: '#430f2c', lights: ['#e0486a', '#c9403a', '#f08a5a'] },
  // A right or wrong answer on a player's own phone.
  right: { base: '#04301f', lights: ['#12a068', '#0e8c7a', '#7cc25c'] },
  wrong: { base: '#1d1a24', lights: ['#8c3f4b', '#4a4a63', '#6b4a52'] },
};

export const ROUND_MOOD: Record<RoundFormat, Mood> = {
  kitendawili: 'think',
  kcpe_revenge: 'think',
  county_clash: 'think',
  roots: 'think',
  matatu_madness: 'rush',
  mama_mboga: 'rush',
  sheng_bluff: 'trick',
  una_uhakika: 'trick',
  think_twice: 'trick',
  bluff_facts: 'trick',
  pub_nostalgia: 'memory',
  guess_reference: 'memory',
  name_the_jam: 'music',
  music_history: 'music',
  football: 'rush',
  sports: 'rush',
  movies: 'memory',
  pop_culture: 'music',
  online_life: 'trick',
  icebreaker: 'together',
  made_in_africa: 'together',
};
