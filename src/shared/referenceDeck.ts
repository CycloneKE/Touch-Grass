import type { PromptItem } from './types';
import { question, type Four } from './questionBuilder';

/**
 * Guess the Reference: name the cartoon or the advert from a written clue and a real photograph.
 *
 * Characters and adverts belong to their companies, so the photo never shows one. It shows an
 * ordinary thing that points to the answer, such as a pineapple for SpongeBob, and the clue leans
 * on it. Every photo is licensed CC BY 2.0 and credited on the Photo Credits page.
 */
export interface ReferencePhotoInfo {
  id: string;
  imageUrl: string;
  /** The small copy is for phones, the large one for TVs and laptops. */
  webpSrcSet: string;
  alt: string;
  swahiliAlt: string;
  title: string;
  creator: string;
  sourceUrl: string;
}

/**
 * id, what the photo shows, the same in Kiswahili, clue, Kiswahili clue, answers (right one first),
 * note, Kiswahili note, photo title, photographer, Flickr address
 */
type Row = [
  id: string, alt: string, swAlt: string, clue: string, swClue: string, options: Four,
  note: string, swNote: string, title: string, creator: string, flickr: string,
];

const ROWS: Row[] = [
  ['p01', 'Pineapples on a table', 'Mananasi mezani',
    'He lives inside one of these, at the bottom of the sea.',
    'Anaishi ndani ya moja ya hizi, chini ya bahari.',
    ['SpongeBob', 'Patrick Star', 'Squidward', 'Mr. Krabs'],
    'The address is 124 Conch Street, Bikini Bottom.',
    'Anwani ni 124 Conch Street, Bikini Bottom.',
    'Em se plantando... #saoluis #brasil #maranhão', 'Andrew Comings', 'brazilnut72/16334528172'],
  ['p02', 'A burger in a box', 'Baga kwenye boksi',
    'Which cartoon restaurant is famous for these?',
    'Ni mkahawa gani wa katuni unaojulikana kwa hizi?',
    ['The Krusty Krab', 'The Chum Bucket', 'The Salty Spitoon', 'The Frosty Mug'],
    'SpongeBob fries Krabby Patties there, and Plankton keeps trying to steal the recipe.',
    'SpongeBob hukaanga Krabby Patty hapo, na Plankton hujaribu kila mara kuiba mapishi.',
    'DOUBLE QUARTER POUNDER', 'Kazuhiko Maeda', 'monoooki/3143434713'],
  ['p03', 'A starfish', 'Kiti cha pweza',
    'He is one of these, and he lives under a rock.',
    'Yeye ni mmoja wa hawa, na anaishi chini ya mwamba.',
    ['Patrick Star', 'Squidward', 'Sebastian', 'Plankton'],
    'Patrick is SpongeBob’s best friend and neighbour.',
    'Patrick ni rafiki mkubwa na jirani wa SpongeBob.',
    'Seestern', 'Alex Onkelix', 'onkelix/19126531205'],
  ['p04', 'A clownfish', 'Samaki aina ya clownfish',
    'A father crosses the ocean to find his son, who is one of these.',
    'Baba avuka bahari kumtafuta mwanawe, ambaye ni mmoja wa hawa.',
    ['Finding Nemo', 'Shark Tale', 'The Little Mermaid', 'Moana'],
    'Nemo is a clownfish. The film came out in 2003.',
    'Nemo ni samaki aina ya clownfish. Filamu ilitoka mwaka 2003.',
    'Symbiotic Relationship', 'Tony Alter', '78428166@N00/9081794512'],
  ['p05', 'A pepperoni pizza', 'Pizza ya pepperoni',
    'Four brothers live in a sewer and order this every night.',
    'Ndugu wanne wanaishi kwenye mfereji wa maji taka na huagiza hii kila usiku.',
    ['Ninja Turtles', 'Biker Mice from Mars', 'Street Sharks', 'ThunderCats'],
    'Leonardo, Donatello, Raphael and Michelangelo are named after artists.',
    'Leonardo, Donatello, Raphael na Michelangelo wamepewa majina ya wasanii.',
    'Pepperoni pizza', 'Jose A. Perez', 'nojofoto/8291625820'],
  ['p06', 'A tray of lasagne', 'Trei ya lasagne',
    'He hates Mondays and loves this.',
    'Anachukia Jumatatu na anapenda hii.',
    ['Garfield', 'Tom', 'Sylvester', 'Scooby-Doo'],
    'Garfield the cat has loved lasagne since his comic strip began in 1978.',
    'Garfield amependa lasagne tangu vibonzo vyake vianze mwaka 1978.',
    'Lasagna is ready! Needs to rest before removing, otherwise we know what happens!', 'Dana Moos', 'dana_moos/14263516186'],
  ['p07', 'A bowl of spinach', 'Bakuli la mchicha',
    'One tin of this and his arms swell up.',
    'Mkebe mmoja wa hii na mikono yake inavimba.',
    ['Popeye', 'Johnny Bravo', 'Hercules', 'Mr. Incredible'],
    'Popeye the Sailor eats spinach just in time to save Olive Oyl.',
    'Popeye hula mchicha wakati ule ule wa kumwokoa Olive Oyl.',
    'White Chicken Alfredo Lasagna', 'Anna B', 'annas_bananas/8039953648'],
  ['p08', 'A pile of carrots', 'Rundo la karoti',
    'He chews one of these while he outsmarts a hunter.',
    'Hutafuna moja ya hizi huku akimzidi mwindaji akili.',
    ['Bugs Bunny', 'Daffy Duck', 'Roger Rabbit', 'Peter Rabbit'],
    '“What’s up, Doc?” is what he says to Elmer Fudd.',
    'Humwambia Elmer Fudd “What’s up, Doc?”',
    '素材写真 ニンジン', 'Tatsuo Yamashita', 'yto/19147176536'],
  ['p09', 'A Great Dane dog', 'Mbwa aina ya Great Dane',
    'He is this breed of dog, and he is scared of ghosts.',
    'Yeye ni mbwa wa aina hii, na anaogopa mizimu.',
    ['Scooby-Doo', 'Goofy', 'Pluto', 'Clifford'],
    'Scooby-Doo is a Great Dane, one of the tallest breeds of dog.',
    'Scooby-Doo ni Great Dane, moja ya aina ndefu zaidi za mbwa.',
    'IMG_0237', 'Bill Brine', '8099556@N08/4495351662'],
  ['p10', 'A group of meerkats', 'Kundi la meerkat',
    'He is one of these, and he sings about having no worries.',
    'Yeye ni mmoja wa hawa, na huimba kuhusu kutokuwa na wasiwasi.',
    ['Timon', 'Rafiki', 'Zazu', 'King Julien'],
    'Timon is a meerkat. “Hakuna matata” is Swahili, and now the whole world says it.',
    'Timon ni meerkat. “Hakuna matata” ni Kiswahili, na sasa dunia nzima huisema.',
    '315950_275125352523335_581632883_n[1]', 'jean pierre gallot', 'jean_pierre_gallot_69009/7772715080'],
  ['p11', 'A digital watch on a wrist', 'Saa ya kidijitali mkononi',
    'He found something like this in the woods and could not take it off.',
    'Alipata kitu kama hiki msituni na hakuweza kukivua.',
    ['Ben 10', 'Danny Phantom', 'Generator Rex', 'Jimmy Neutron'],
    'The Omnitrix turned Ben Tennyson into ten different aliens.',
    'Omnitrix ilimgeuza Ben Tennyson kuwa viumbe kumi tofauti.',
    'My Watch Time - Finish Line - 2011 Eugene Marathon', 'Michael (a.k.a. moik) McCullough', 'ex_magician/5687507387'],
  ['p12', 'A piece of cheese', 'Kipande cha jibini',
    'He steals this at night, and the cat gets into trouble.',
    'Huiba hii usiku, na paka ndiye hupata taabu.',
    ['Jerry', 'Speedy Gonzales', 'Mickey Mouse', 'Stuart Little'],
    'Tom has been chasing Jerry since 1940.',
    'Tom amekuwa akimkimbiza Jerry tangu mwaka 1940.',
    'Käse (Tessin)', 'barockschloss', 'barockschloss/15072102032'],
  ['p13', 'Orange fish in a tank', 'Samaki wa rangi ya chungwa',
    'His two fairy godparents pretend to be pets like these.',
    'Walezi wake wawili wa kichawi hujifanya wanyama wa nyumbani kama hawa.',
    ['Timmy Turner', 'Jimmy Neutron', 'Tommy Pickles', 'Arnold'],
    'Cosmo and Wanda hide in the goldfish bowl in “The Fairly OddParents”.',
    'Cosmo na Wanda hujificha kwenye bakuli la samaki katika “The Fairly OddParents”.',
    'IMG_7224', 'takuma mori', 'takuma104/5273803596'],
  ['p14', 'Jars of honey', 'Chupa za asali',
    'He got stuck in a doorway after eating too much of this.',
    'Alikwama mlangoni baada ya kula hii kupita kiasi.',
    ['Winnie the Pooh', 'Yogi Bear', 'Baloo', 'Paddington'],
    'Pooh had to wait a week in Rabbit’s doorway until he was thin enough to come out.',
    'Pooh alisubiri wiki nzima kwenye mlango wa Rabbit hadi akakonda.',
    'Jars of honey', 'J.H. Fearless', 'jessicareeder/3881377113'],
  ['p15', 'An old desk telephone', 'Simu ya zamani ya mezani',
    'When this rings, three sisters fly off to save their city.',
    'Hii ikiita, dada watatu huruka kwenda kuokoa mji wao.',
    ['The Powerpuff Girls', 'Totally Spies', 'Winx Club', 'W.I.T.C.H.'],
    'The Mayor of Townsville calls Blossom, Bubbles and Buttercup for everything, even pickle jars.',
    'Meya wa Townsville huwapigia Blossom, Bubbles na Buttercup kwa kila jambo.',
    'Old school phone', 'Lars K Jensen', 'larskjensen/3039765111'],
  ['p16', 'A young elephant', 'Mtoto wa tembo',
    'Which Kenyan supermarket had one of these in its logo?',
    'Ni duka gani kubwa la Kenya lililokuwa na mmoja wa hawa kwenye nembo yake?',
    ['Nakumatt', 'Uchumi', 'Naivas', 'Ukwala'],
    'Nakumatt began in Nakuru: the name is short for Nakuru Mattresses.',
    'Nakumatt ilianzia Nakuru: jina ni kifupi cha Nakuru Mattresses.',
    'Aug312013_nairobi_blixen_elephant_m9_2806', 'Christopher Michel', 'cmichel67/9637310262'],
  ['p17', 'A loaf of bread', 'Mkate',
    'Which brand’s yellow spread do most Kenyans put on this?',
    'Wakenya wengi hupaka siagi ya manjano ya chapa gani kwenye hii?',
    ['Blue Band', 'Kimbo', 'Kasuku', 'Zesta'],
    'The yellow Blue Band tub has been on Kenyan breakfast tables for generations.',
    'Mkebe wa manjano wa Blue Band umekuwa kwenye meza za Wakenya kwa vizazi.',
    'Rice Flour Bread', 'Gregg Tavares', 'greggman/18414801440'],
  ['p18', 'Three old mobile phones', 'Simu tatu za zamani',
    'In 2007 one of these could suddenly send money home. What was the service called?',
    'Mwaka 2007 moja ya hizi iliweza kutuma hela nyumbani. Huduma hiyo iliitwaje?',
    ['M-Pesa', 'Airtel Money', 'Orange Money', 'Sambaza'],
    'The first adverts said simply “Send Money Home”.',
    'Matangazo ya kwanza yalisema tu “Send Money Home”.',
    'Up to date we are not', 'Yun Huang Yong', 'goosmurf/3860852926'],
  ['p19', 'A bottle of milk', 'Chupa ya maziwa',
    'Which Kenyan brand of this is named after a stream?',
    'Ni chapa gani ya Kenya ya hii iliyopewa jina la kijito?',
    ['Brookside', 'Tuzo', 'Ilara', 'KCC'],
    'Brookside is based in Ruiru, just outside Nairobi.',
    'Brookside iko Ruiru, nje kidogo ya Nairobi.',
    'upload', 'RURU HEBE Lucero del Alba', 'ifita/8759448172'],
];

export const REFERENCE_PHOTOS: Record<string, ReferencePhotoInfo> = Object.fromEntries(
  ROWS.map(([id, alt, swahiliAlt, , , , , , title, creator, flickr]) => [
    id,
    {
      id,
      imageUrl: `/pictures/${id}.webp`,
      webpSrcSet: `/pictures/${id}-480.webp 480w, /pictures/${id}.webp 1024w`,
      alt,
      swahiliAlt,
      title,
      creator,
      sourceUrl: `https://www.flickr.com/photos/${flickr}`,
    },
  ])
);

export const REFERENCE_DECK: PromptItem[] = ROWS.map(([id, , , en, sw, options, note, swNote]) => ({
  ...question({
    id: `ref-${id}`,
    format: 'guess_reference',
    tier: 'kati',
    en,
    sw,
    options,
    note,
    swNote,
    check: 'Photo checked by eye, December 2026.',
  }),
  pictureId: id,
}));
