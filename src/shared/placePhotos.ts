export type CountyLandmarkId =
  | 'mount_kenya'
  | 'lake_victoria'
  | 'fort_jesus'
  | 'maasai_mara'
  | 'lamu_dhow'
  | 'kakamega_forest'
  | 'lake_turkana'
  | 'hells_gate'
  | 'thimlich_ohinga'
  | 'kericho_tea'
  | 'lake_nakuru'
  | 'amboseli'
  | 'gedi_ruins'
  | 'nairobi_park'
  | 'mount_elgon'
  | 'lake_paradise'
  | 'samburu_acacia';

export interface PlacePhotoMeta {
  id: CountyLandmarkId;
  placeName: string;
  fileName: string;
  creator: string;
  licence: string;
  licenceUrl: string;
  sourceUrl: string;
  /** Our own copy of the photo (served from /photos), so a game never depends on Wikimedia being reachable. */
  imageUrl: string;
  /** Smaller, sharper WebP copies (800 and 1600 pixels wide) for browsers that support them. */
  webpSrcSet: string;
  /** The photo's original address on Wikimedia Commons, kept for the credit link and for refreshing the copy. */
  commonsUrl: string;
  /** CSS object-position, for tall photos that would otherwise be cropped to the wrong part. */
  focus?: string;
  alt: string;
}

export function buildCommonsImageUrl(fileName: string, width = 960): string {
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(fileName)}?width=${width}`;
}

export function buildCommonsSourceUrl(fileName: string): string {
  return `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(fileName)}`;
}

function makeEntry(
  id: CountyLandmarkId,
  placeName: string,
  fileName: string,
  creator: string,
  licence: string,
  licenceUrl: string,
  alt: string,
  focus?: string
): PlacePhotoMeta {
  return {
    id,
    placeName,
    fileName,
    creator,
    licence,
    licenceUrl,
    sourceUrl: buildCommonsSourceUrl(fileName),
    imageUrl: `/photos/${id}.jpg`,
    webpSrcSet: `/photos/${id}-800.webp 800w, /photos/${id}-1600.webp 1600w`,
    commonsUrl: buildCommonsImageUrl(fileName, 960),
    focus,
    alt,
  };
}

export const PLACE_PHOTOS: Record<CountyLandmarkId, PlacePhotoMeta> = {
  mount_kenya: makeEntry(
    'mount_kenya',
    'Mount Kenya',
    'Mount Kenya Peaks.jpg',
    'Galkey',
    'CC BY-SA 4.0',
    'https://creativecommons.org/licenses/by-sa/4.0/',
    'Jagged snow-dusted peaks of Mount Kenya rising above highland clouds'
  ),
  lake_victoria: makeEntry(
    'lake_victoria',
    'Lake Victoria (Kisumu lakeside)',
    'KISU - Fisherman returning at sunset on Lake Victoria, Kisumu, Kenya, 2012.jpg',
    'Josep M. Gracia',
    'CC BY-SA 4.0',
    'https://creativecommons.org/licenses/by-sa/4.0/',
    'Traditional boat returning at sunset on Lake Victoria in Kisumu, Kenya'
  ),
  fort_jesus: makeEntry(
    'fort_jesus',
    'Fort Jesus',
    'Fort Jesus Mombasa Old Town 3.jpg',
    'Bertina Kanaka',
    'CC BY-SA 4.0',
    'https://creativecommons.org/licenses/by-sa/4.0/',
    'Coral-stone walls and coastal bastions of Fort Jesus in Mombasa Old Town'
  ),
  maasai_mara: makeEntry(
    'maasai_mara',
    'Maasai Mara',
    'Masai Mara landscape.jpg',
    'Byrdyak',
    'CC BY-SA 4.0',
    'https://creativecommons.org/licenses/by-sa/4.0/',
    'Open savanna grassland and acacia plains in the Maasai Mara landscape'
  ),
  lamu_dhow: makeEntry(
    'lamu_dhow',
    'Lamu dhow',
    'Dhow, Lamu 2.jpg',
    'Bingar1234',
    'CC BY-SA 4.0',
    'https://creativecommons.org/licenses/by-sa/4.0/',
    'Traditional wooden sailing dhow gliding across coastal waters at Lamu'
  ),
  kakamega_forest: makeEntry(
    'kakamega_forest',
    'Kakamega Forest',
    'KakamegaForest.jpg',
    'Doron',
    'CC BY-SA 3.0',
    'https://creativecommons.org/licenses/by-sa/3.0/',
    'Lush tropical rainforest canopy inside Kakamega Forest'
  ),
  lake_turkana: makeEntry(
    'lake_turkana',
    'Lake Turkana',
    'LakeTurkanaSouthIsland.jpg',
    'Doron',
    'CC BY-SA 3.0',
    'https://creativecommons.org/licenses/by-sa/3.0/',
    'Volcanic shoreline and jade-green waters at South Island on Lake Turkana'
  ),
  hells_gate: makeEntry(
    'hells_gate',
    "Hell's Gate",
    "Hell's Gate National Park (Kenya) 11.jpg",
    'Superchilum',
    'CC BY-SA 4.0',
    'https://creativecommons.org/licenses/by-sa/4.0/',
    "Red-rock cliffs and canyon formations in Hell's Gate National Park, Kenya",
    '50% 42%'
  ),
  thimlich_ohinga: makeEntry(
    'thimlich_ohinga',
    'Thimlich Ohinga',
    'Thimlich Ohinga Cultural Landscape- Kenya.JPG',
    'Wycondi',
    'CC BY-SA 3.0',
    'https://creativecommons.org/licenses/by-sa/3.0/',
    'Ancient dry-stone enclosure walls at Thimlich Ohinga Cultural Landscape in Migori'
  ),
  kericho_tea: makeEntry(
    'kericho_tea',
    'Kericho tea fields',
    'Tea Field by Baraka.jpg',
    'TimothyBaraka',
    'CC BY-SA 4.0',
    'https://creativecommons.org/licenses/by-sa/4.0/',
    'Rolling emerald tea fields across the highlands of Kericho',
    '50% 65%'
  ),
  lake_nakuru: makeEntry(
    'lake_nakuru',
    'Lake Nakuru flamingos',
    'Large number of flamingos at Lake Nakuru.jpg',
    'Syllabub',
    'CC BY-SA 3.0',
    'https://creativecommons.org/licenses/by-sa/3.0/',
    'Flock of pink flamingos wading along the shallow shoreline of Lake Nakuru'
  ),
  amboseli: makeEntry(
    'amboseli',
    'Amboseli with Kilimanjaro',
    'Amboseli National Park and Mt. Kilimanjaro.jpg',
    'Ninaras',
    'CC BY 4.0',
    'https://creativecommons.org/licenses/by/4.0/',
    'Savanna landscape of Amboseli National Park beneath snow-capped Mount Kilimanjaro'
  ),
  gedi_ruins: makeEntry(
    'gedi_ruins',
    'Gedi Ruins',
    'Great Mosque of Gede.jpg',
    'Mgiganteus',
    'CC BY-SA 3.0',
    'https://creativecommons.org/licenses/by-sa/3.0/',
    'Historic coral-stone ruins of the Great Mosque at Gedi in Kilifi'
  ),
  nairobi_park: makeEntry(
    'nairobi_park',
    'Nairobi National Park skyline',
    'Buffalo Nairobi Skyline Savannah Kenya May19 R1600769.jpg',
    'Timothy A. Gonsalves',
    'CC BY-SA 4.0',
    'https://creativecommons.org/licenses/by-sa/4.0/',
    'Nairobi National Park savanna wildlife with the Nairobi city skyline behind it'
  ),
  mount_elgon: makeEntry(
    'mount_elgon',
    'Mount Elgon',
    'Mount Elgon-2.jpg',
    'Kristina Just',
    'CC BY-SA 2.0',
    'https://creativecommons.org/licenses/by-sa/2.0/',
    'Highland ridge and moorland slopes of Mount Elgon'
  ),
  lake_paradise: makeEntry(
    'lake_paradise',
    'Lake Paradise, Marsabit',
    'Lake Paradise.jpg',
    'Nagarjun',
    'CC BY 2.0',
    'https://creativecommons.org/licenses/by/2.0/',
    'A crater lake ringed by forest inside Marsabit National Park, with a buffalo grazing on the shore'
  ),
  samburu_acacia: makeEntry(
    'samburu_acacia',
    'Samburu National Reserve',
    'Acacia tree with twisted roots, Samburu National Reserve, Kenya.jpg',
    'Daniel Case',
    'CC BY-SA 4.0',
    'https://creativecommons.org/licenses/by-sa/4.0/',
    'A wide acacia with twisted roots and weaver bird nests in Samburu National Reserve'
  ),
};

export const PLACE_PHOTOS_LIST: PlacePhotoMeta[] = Object.values(PLACE_PHOTOS);

export function getPlacePhoto(landmarkId: CountyLandmarkId | null | undefined): PlacePhotoMeta | null {
  if (!landmarkId) return null;
  return PLACE_PHOTOS[landmarkId] ?? null;
}
