import type { CountyLandmarkId } from '../../shared/placePhotos';

export type { CountyLandmarkId };

interface LandmarkMeta {
  id: CountyLandmarkId;
  label: string;
}

const LANDMARK_LABELS: Record<CountyLandmarkId, string> = {
  mount_kenya: 'Snow-capped twin peaks of Mount Kenya',
  lake_victoria: 'Lake Victoria fishing dhow at sunset',
  fort_jesus: 'Coastal coral-stone bastions of Fort Jesus in Mombasa',
  maasai_mara: 'Acacia savanna and migration plains of Maasai Mara',
  lamu_dhow: 'Traditional Lamu lateen-sail dhow on Indian Ocean waters',
  kakamega_forest: 'Lush tropical canopy of Kakamega Forest',
  lake_turkana: 'Jade waters and volcanic shores of Lake Turkana',
  hells_gate: 'Towering red-rock Fischer’s Tower gorge in Hell’s Gate',
  thimlich_ohinga: 'Ancient dry-stone circular walls of Thimlich Ohinga',
  kericho_tea: 'Rolling emerald hills of Kericho tea plantations',
  lake_nakuru: 'Pink flamingos wading in Rift Valley Lake Nakuru',
  amboseli: 'Amboseli savanna elephants beneath Kilimanjaro snowcap',
  gedi_ruins: 'Ancient coastal stone arches of Gedi Ruins',
  nairobi_park: 'Giraffe silhouette against Nairobi skyline at Nairobi National Park',
  mount_elgon: 'Highland caves and caldera ridge of Mount Elgon',
  lake_paradise: 'Crater lake ringed by forest in Marsabit National Park',
  samburu_acacia: 'Wide acacia tree with twisted roots in Samburu National Reserve',
};

/**
 * Photo for each county, by official county code. Only counties that genuinely contain
 * one of the 17 photographed landmarks are listed; every other county shows no photo
 * (the category icon is used instead). Never guess from words in the question text.
 */
const COUNTY_LANDMARK_BY_CODE: Record<string, CountyLandmarkId> = {
  '001': 'fort_jesus', // Mombasa
  '003': 'gedi_ruins', // Kilifi
  '005': 'lamu_dhow', // Lamu
  '012': 'mount_kenya', // Meru
  '013': 'mount_kenya', // Tharaka-Nithi
  '010': 'lake_paradise', // Marsabit
  '014': 'mount_kenya', // Embu
  '019': 'mount_kenya', // Nyeri
  '020': 'mount_kenya', // Kirinyaga
  '023': 'lake_turkana', // Turkana
  '025': 'samburu_acacia', // Samburu
  '032': 'lake_nakuru', // Nakuru
  '033': 'maasai_mara', // Narok
  '034': 'amboseli', // Kajiado
  '035': 'kericho_tea', // Kericho
  '037': 'kakamega_forest', // Kakamega
  '039': 'mount_elgon', // Bungoma
  '042': 'lake_victoria', // Kisumu
  '044': 'thimlich_ohinga', // Migori
  '047': 'nairobi_park', // Nairobi
};

/** Per-question exceptions, keyed by County Clash question id. `null` means show no photo. */
const QUESTION_LANDMARK_OVERRIDES: Record<string, CountyLandmarkId | null> = {
  'cf-032-tou': 'hells_gate', // Hell's Gate National Park question
  'cf-032-eco': 'hells_gate', // Olkaria geothermal sits beside Hell's Gate
};

function extractCountyCode(countyName?: string): string | null {
  const m = /\((\d{3})\)\s*$/.exec((countyName ?? '').trim());
  return m ? m[1] : null;
}

/**
 * Returns the landmark photo for a County Clash question, or null when no photo
 * of that county is available. Matches on the county code, never on question words.
 */
export function matchCountyLandmark(countyName?: string, promptId?: string): LandmarkMeta | null {
  let id: CountyLandmarkId | null | undefined;
  if (promptId && Object.prototype.hasOwnProperty.call(QUESTION_LANDMARK_OVERRIDES, promptId)) {
    id = QUESTION_LANDMARK_OVERRIDES[promptId];
  } else {
    const code = extractCountyCode(countyName);
    id = code ? COUNTY_LANDMARK_BY_CODE[code] : null;
  }
  return id ? { id, label: LANDMARK_LABELS[id] } : null;
}
