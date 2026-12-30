import type { PodiumPlace } from '../shared/podium';

const EN = { 1: 'First place', 2: 'Second place', 3: 'Third place' } as const;
const SW = { 1: 'Nafasi ya kwanza', 2: 'Nafasi ya pili', 3: 'Nafasi ya tatu' } as const;

export function placeName(place: PodiumPlace, sw: boolean): string {
  return sw ? SW[place] : EN[place];
}

/** The button that reveals a place. It never says whether one player or several are on it. */
export function showPlaceLabel(place: PodiumPlace, sw: boolean): string {
  return sw ? `Onyesha ${SW[place].toLowerCase()}` : `Show ${EN[place].toLowerCase()}`;
}

/** "Amina", "Amina and Otieno", "Amina, Otieno and Cate" */
export function joinNames(names: string[], sw: boolean): string {
  if (names.length < 2) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} ${sw ? 'na' : 'and'} ${names[names.length - 1]}`;
}
