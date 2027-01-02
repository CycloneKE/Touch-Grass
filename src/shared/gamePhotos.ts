import { REFERENCE_PHOTOS } from './referencePhotos';
import type { RoundFormat } from './types';

/**
 * Cut-out photographs used as the game's artwork: one object per
 * round. Every picture is a real photo under an open licence with its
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
  made_in_africa: {
    src: '/game/rounds/made_in_africa.webp',
    alt: 'a woven basket in bright colours',
    credit: flickr('Basket', 'Michael Pedersen', '46289172@N04/4435187155'),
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
  football: {
    src: '/game/rounds/football.webp',
    alt: 'a muddy, well-used football',
    credit: flickr('A well-used football.', 'Joe Lodge', 'joe57spike/4790758010'),
  },
  sports: {
    src: '/game/rounds/sports.webp',
    alt: 'a silver cup won in a 1931 running race',
    credit: flickr('trophycup7', 'Lamerie', 'lamerie/74771768'),
  },
  movies: {
    src: '/game/rounds/movies.webp',
    alt: 'a striped box of popcorn',
    credit: {
      ...flickr('Truffle Popcorn @ Inn At Little Washington', 'cdorobek', 'cdorobek/8234062626'),
      changes: 'Name on the box painted out.',
    },
  },
  pop_culture: {
    src: '/game/rounds/pop_culture.webp',
    alt: 'a pair of purple sunglasses',
    credit: flickr('Safilo Bogota Event', 'AMGW Agency', 'amgwagency/9009017621'),
  },
  online_life: {
    src: '/game/rounds/online_life.webp',
    alt: 'a see-through green game controller',
    credit: {
      ...flickr('XBOX Controller @ BarcampLondon5 - Day 1', 'Cristiano Betta', 'cristiano_betta/2909881729'),
      changes: 'Logo and cable removed.',
    },
  },
  icebreaker: {
    src: '/game/rounds/icebreaker.webp',
    alt: 'a hot drink in a white cup and saucer',
    credit: flickr('sunday morning coffee', 'Chris Connelly', 'c_conn/2751097656'),
  },
};

/** Every distinct photograph above, for the credits page. */
export const GAME_PHOTO_CREDITS: GamePhoto[] = [
  ...new Map<string, GamePhoto>(
    Object.values(ROUND_PHOTOS).map((p) => [p.src, p])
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
