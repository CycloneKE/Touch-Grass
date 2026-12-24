import { REFERENCE_PHOTOS } from './referenceDeck';
import type { RoundFormat } from './types';

/**
 * Cut-out photographs used as the game's artwork: one object per round, one animal per player,
 * and the matatu on the home page. Every picture is a real photo under an open licence with its
 * background removed. The licences require the credit, which PhotoCreditsView shows.
 */
interface PhotoCredit {
  title: string;
  creator: string;
  licence: string;
  licenceUrl?: string;
  sourceUrl: string;
  /** Anything changed besides removing the background. */
  changes?: string;
}

interface GamePhoto {
  src: string;
  alt: string;
  credit: PhotoCredit;
}

export interface RoundPhoto extends GamePhoto {
  /** CSS object-position, for objects that the photo cuts off at one edge. */
  position?: string;
  /** CSS padding around the object. */
  inset?: string;
}

export interface AnimalPhoto extends GamePhoto {
  label: string;
  paint: string;
  /** Darker shade of the same paint, for the crimped edge of the bottle top. */
  shade: string;
}

const YELLOW = '#ffb930';
const RED = '#f0503f';
const BLUE = '#3478e5';
const GREEN = '#16a374';
const ORANGE = '#f5853b';

function flickr(title: string, creator: string, sourceUrl: string): PhotoCredit {
  return {
    title,
    creator,
    licence: 'CC BY 2.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/2.0/',
    sourceUrl: `https://www.flickr.com/photos/${sourceUrl}`,
  };
}

const MATATU_CREDIT: PhotoCredit = {
  title: 'Bright green Stungi matatu with scorpion decals',
  creator: 'Lebu Ayiga',
  licence: 'CC BY-SA 4.0',
  licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  sourceUrl: 'https://commons.wikimedia.org/wiki/File:Bright_green_Stungi_matatu_with_scorpion_decals.jpg',
  changes: 'Number plate and people in the windows painted out.',
};

export const HERO_PHOTO = {
  src: '/game/matatu.webp',
  alt: 'A lime green Nairobi matatu with scorpion artwork',
  width: 947,
  height: 516,
  credit: MATATU_CREDIT,
};

export const ROUND_PHOTOS: Record<RoundFormat, RoundPhoto> = {
  kitendawili: {
    src: '/game/rounds/kitendawili.webp',
    alt: 'a red kerosene lantern',
    position: 'top',
    inset: '0 0 5%',
    credit: flickr('De mechero', 'Colores Mari', 'nachoeuropa/15238495302'),
  },
  sheng_bluff: {
    src: '/game/rounds/sheng_bluff.webp',
    alt: 'a green chameleon',
    position: 'left bottom',
    inset: '5% 5% 5% 0',
    credit: flickr('caméléon', 'Guy MOLL', 'guymoll/3364296037'),
  },
  kcpe_revenge: {
    src: '/game/rounds/kcpe_revenge.webp',
    alt: 'a blue biro',
    credit: flickr('Blue pen', 'zangefarsicom zangefarsicom', 'zangefarsi/14553026420'),
  },
  roots: {
    src: '/game/rounds/roots.webp',
    alt: 'an old baobab tree',
    position: 'bottom',
    inset: '4% 0 0',
    credit: flickr('baobab tree', 'quinn norton', 'quinn/38797'),
  },
  matatu_madness: {
    src: '/game/matatu.webp',
    alt: 'a lime green matatu',
    credit: MATATU_CREDIT,
  },
  mama_mboga: {
    src: '/game/rounds/mama_mboga.webp',
    alt: 'three ripe tomatoes',
    credit: flickr('Ripe Tomatoes', 'Thomas Brightbill', 'thomasbrightbill/3929895341'),
  },
  name_the_jam: {
    src: '/game/rounds/name_the_jam.webp',
    alt: 'a microphone',
    credit: flickr('microphone', 'timrylands', '88437446@N00/3323170410'),
  },
  county_clash: {
    src: '/game/rounds/county_clash.webp',
    alt: 'two dhows sailing off Lamu',
    credit: {
      title: 'Dhow, Lamu 2',
      creator: 'Bingar1234',
      licence: 'CC BY-SA 4.0',
      licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Dhow,_Lamu_2.jpg',
    },
  },
  una_uhakika: {
    src: '/game/rounds/una_uhakika.webp',
    alt: 'a white goat staring straight at you',
    position: 'bottom',
    inset: '5% 0 0',
    credit: flickr('Untitled', 'Ivars Dicpeteris', '124813408@N04/14421278848'),
  },
  music_history: {
    src: '/game/rounds/music_history.webp',
    alt: 'an old cassette radio',
    credit: flickr('the boombox', 'Brad.K', 'stopbits/5384684136'),
  },
  think_twice: {
    src: '/game/rounds/think_twice.webp',
    alt: 'a patas monkey looking puzzled',
    position: 'bottom',
    inset: '5% 0 0',
    credit: flickr('Houston Zoo', 'Cortney Martin', 'cmartin82/3297880029/'),
  },
  bluff_facts: {
    src: '/game/rounds/bluff_facts.webp',
    alt: 'a rabbit, the trickster of many Kenyan folk tales',
    credit: flickr('Cottontail Rabbit', 'Clinton & Charles Robertson', 'dad_and_clint/252040022'),
  },
  guess_reference: {
    src: '/game/rounds/guess_reference.webp',
    alt: 'an old film camera',
    credit: flickr('Olympus OM-30 (front)', 'Tim Williams', 'timmythesuk/195779313'),
  },
  pub_nostalgia: {
    src: '/game/rounds/pub_nostalgia.webp',
    alt: 'an old television showing static',
    credit: flickr('Philips Hotel TV (RC86/11)', 'Andrés Cabanes', 'caban0es/5867470839'),
  },
  icebreaker: {
    src: '/game/rounds/icebreaker.webp',
    alt: 'a hot drink in a white cup and saucer',
    credit: flickr('sunday morning coffee', 'Chris Connelly', 'c_conn/2751097656'),
  },
};

export const ANIMAL_PHOTOS: Record<string, AnimalPhoto> = {
  simba: {
    src: '/game/animals/simba.webp',
    label: 'Simba',
    alt: 'a lion',
    paint: BLUE,
    shade: '#1f4fa3',
    credit: flickr('JaxZoo_1-30-15-4900', 'Rob Bixby', 'scubabix/16380908206'),
  },
  nyati: {
    src: '/game/animals/nyati.webp',
    label: 'Nyati',
    alt: 'a buffalo',
    paint: YELLOW,
    shade: '#c98310',
    credit: flickr('Buffel', 'Martijn.Munneke', 'martijnmunneke/6290937334'),
  },
  tai: {
    src: '/game/animals/tai.webp',
    label: 'Tai',
    alt: 'a martial eagle',
    paint: RED,
    shade: '#a92e22',
    credit: flickr('Martial Eagle', 'Jon Mountjoy', 'mountjoy/5192232645'),
  },
  twiga: {
    src: '/game/animals/twiga.webp',
    label: 'Twiga',
    alt: 'a giraffe sticking out its tongue',
    paint: GREEN,
    shade: '#0b6b4b',
    credit: {
      title: 'Giraffe animal head',
      creator: 'Kat Spence',
      licence: 'Public domain',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Giraffe_animal_head.jpg',
    },
  },
  kifaru: {
    src: '/game/animals/kifaru.webp',
    label: 'Kifaru',
    alt: 'a rhino',
    paint: ORANGE,
    shade: '#b3561a',
    credit: flickr('Rino', 'J. Todd Poling', 'bigdog3c/2923741022'),
  },
  chui: {
    src: '/game/animals/chui.webp',
    label: 'Chui',
    alt: 'a leopard',
    paint: '#3d3570',
    shade: '#251f4b',
    credit: flickr('paradise_park24', 'Charlie Marshall', '100915417@N07/9624900270'),
  },
  kobe: {
    src: '/game/animals/kobe.webp',
    label: 'Kobe',
    alt: 'a tortoise',
    paint: '#7ccbea',
    shade: '#3f8cab',
    credit: flickr('Victor', 'Bushtography', 'bushtography/17061451947'),
  },
  punda: {
    src: '/game/animals/punda.webp',
    label: 'Punda',
    alt: 'a zebra',
    paint: '#ee7fa6',
    shade: '#b04a70',
    credit: flickr('796713933109_0_ALB', 'Brian Switek', '80811273@N00/1533134639'),
  },
};

/** Every distinct photograph above, for the credits page. The matatu and its round share one photo. */
export const GAME_PHOTO_CREDITS: GamePhoto[] = [
  ...new Map<string, GamePhoto>(
    [HERO_PHOTO, ...Object.values(ROUND_PHOTOS), ...Object.values(ANIMAL_PHOTOS)].map((p) => [p.src, p])
  ).values(),
];

/** The photo hints in Guess the Reference. */
export const PICTURE_CREDITS: GamePhoto[] = Object.values(REFERENCE_PHOTOS).map(({ id, alt, title, creator, sourceUrl }) => {
  return {
    src: `/pictures/${id}-480.webp`,
    alt,
    credit: { ...flickr(title, creator, ''), sourceUrl, changes: 'Cropped' },
  };
});
