export type NostalgiaArtId =
  | 'pompadour_hero'
  | 'pink_farmhouse_dog'
  | 'brain_helmet_chimp'
  | 'football_head_kid'
  | 'fairy_goldfish_kid'
  | 'airbender_glider_boy'
  | 'svg_dexter_rival'
  | 'svg_spongebob_house'
  | 'svg_kim_gadget'
  | 'svg_tommy_pickles'
  | 'svg_samurai_villain'
  | 'svg_danny_portal'
  | 'billboard_green_safari_2000s'
  | 'billboard_yellow_signal_2000s'
  | 'billboard_mpesa_hills_2000s'
  | 'prop_omnitrix_watch'
  | 'prop_krabby_patty'
  | 'prop_powerpuff_hotline'
  | 'reveal_svg_blueband_billboard'
  | 'reveal_svg_tusker_billboard'
  | 'reveal_svg_dexter_button'
  | 'reveal_svg_pokeball_prop'
  | 'reveal_svg_nakumatt_billboard'
  | 'reveal_svg_cocacola_billboard'
  | 'reveal_svg_brookside_billboard'
  | 'reveal_svg_mystery_machine'
  | 'reveal_svg_johnny_shades'
  | 'reveal_svg_courage_pc';

export interface NostalgiaArtMeta {
  id: NostalgiaArtId;
  kind: 'image' | 'svg';
  imageUrl?: string;
  /** Smaller WebP copies (640 and 1200 pixels wide), used where the browser supports them. */
  webpSrcSet?: string;
  alt: string;
  swahiliAlt: string;
  clueLabel: string;
  swahiliClueLabel: string;
  tileRevealGroup?: 'kenyan_billboard' | 'cartoon_prop';
}

export const NOSTALGIA_ART_CATALOG: Record<NostalgiaArtId, NostalgiaArtMeta> = {
  pompadour_hero: {
    id: 'pompadour_hero',
    kind: 'image',
    imageUrl: '/art/pompadour_hero.jpg',
    webpSrcSet: '/art/pompadour_hero-640.webp 640w, /art/pompadour_hero-1200.webp 1200w',
    alt: 'Cartoon illustration of a muscular blond character wearing sunglasses in a retro milkshake diner',
    swahiliAlt: 'Mchoro wa katuni wa kijana mwenye misuli na miwani meusi ndani ya mgahawa wa zamani',
    clueLabel: 'Visual Character Clue',
    swahiliClueLabel: 'Kielelezo cha Mhusika',
  },
  pink_farmhouse_dog: {
    id: 'pink_farmhouse_dog',
    kind: 'image',
    imageUrl: '/art/pink_farmhouse_dog.jpg',
    webpSrcSet: '/art/pink_farmhouse_dog-640.webp 640w, /art/pink_farmhouse_dog-1200.webp 1200w',
    alt: 'Cartoon illustration of a frightened pink dog on a lonely wooden farmhouse porch under a full moon',
    swahiliAlt: 'Mchoro wa katuni wa mbwa mdogo wa waridi akiwa na woga kwenye veranda ya nyumba ya mbao usiku',
    clueLabel: 'Visual Character Clue',
    swahiliClueLabel: 'Kielelezo cha Mhusika',
  },
  brain_helmet_chimp: {
    id: 'brain_helmet_chimp',
    kind: 'image',
    imageUrl: '/art/brain_helmet_chimp.jpg',
    webpSrcSet: '/art/brain_helmet_chimp-640.webp 640w, /art/brain_helmet_chimp-1200.webp 1200w',
    alt: 'Cartoon illustration of a green chimpanzee villain wearing a tall striped helmet over an oversized brain',
    swahiliAlt: 'Mchoro wa katuni wa sokwe wa kijani aliyevaa kofia ndefu yenye mistari juu ya ubongo mkubwa',
    clueLabel: 'Visual Character Clue',
    swahiliClueLabel: 'Kielelezo cha Mhusika',
  },
  football_head_kid: {
    id: 'football_head_kid',
    kind: 'image',
    imageUrl: '/art/football_head_kid.jpg',
    webpSrcSet: '/art/football_head_kid-640.webp 640w, /art/football_head_kid-1200.webp 1200w',
    alt: 'Cartoon illustration of a nine-year-old boy with a wide horizontal head and tiny blue cap on brownstone steps',
    swahiliAlt: 'Mchoro wa katuni wa mvulana mwenye kichwa kipana na kofia ndogo ya buluu kwenye ngazi za jengo la matofali',
    clueLabel: 'Visual Character Clue',
    swahiliClueLabel: 'Kielelezo cha Mhusika',
  },
  fairy_goldfish_kid: {
    id: 'fairy_goldfish_kid',
    kind: 'image',
    imageUrl: '/art/fairy_goldfish_kid.jpg',
    webpSrcSet: '/art/fairy_goldfish_kid-640.webp 640w, /art/fairy_goldfish_kid-1200.webp 1200w',
    alt: 'Cartoon illustration of a boy in a pink cap standing beside two glowing green and pink goldfish bowls',
    swahiliAlt: 'Mchoro wa katuni wa mvulana aliyevaa kofia ya waridi kando ya bakuli mbili za samaki wanaong’aa',
    clueLabel: 'Visual Character Clue',
    swahiliClueLabel: 'Kielelezo cha Mhusika',
  },
  airbender_glider_boy: {
    id: 'airbender_glider_boy',
    kind: 'image',
    imageUrl: '/art/airbender_glider_boy.jpg',
    webpSrcSet: '/art/airbender_glider_boy-640.webp 640w, /art/airbender_glider_boy-1200.webp 1200w',
    alt: 'Cartoon illustration of a young bald monk gliding through mountain clouds with a flying lemur nearby',
    swahiliAlt: 'Mchoro wa katuni wa mtawa kijana akipaa juu ya mawingu ya milima akiwa na mnyama mwenye mabawa',
    clueLabel: 'Visual Character Clue',
    swahiliClueLabel: 'Kielelezo cha Mhusika',
  },
  svg_dexter_rival: {
    id: 'svg_dexter_rival',
    kind: 'svg',
    alt: 'Stylized cartoon silhouette of a boy rival with a jagged black bowl cut, square glasses, and purple lab emblem',
    swahiliAlt: 'Mchoro wa mpinzani mwenye nywele nyeusi za bakuli, miwani ya mraba, na nembo ya maabara ya zambarau',
    clueLabel: 'Character Silhouette Clue',
    swahiliClueLabel: 'Kivuli cha Mhusika',
  },
  svg_spongebob_house: {
    id: 'svg_spongebob_house',
    kind: 'svg',
    alt: 'Stylized underwater cartoon illustration of a yellow pineapple house next to a stone head and pink rock',
    swahiliAlt: 'Mchoro wa katuni wa nyumba ya nanasi chini ya bahari kando ya sanamu ya jiwe na mwamba wa waridi',
    clueLabel: 'Neighborhood Visual Clue',
    swahiliClueLabel: 'Kielelezo cha Mtaa',
  },
  svg_kim_gadget: {
    id: 'svg_kim_gadget',
    kind: 'svg',
    alt: 'Stylized cartoon illustration of a glowing yellow folding mission communicator with black tactical gloves',
    swahiliAlt: 'Mchoro wa katuni wa kifaa cha mawasiliano ya siri chenye mwanga wa manjano na glavu nyeusi',
    clueLabel: 'Spy Gear Visual Clue',
    swahiliClueLabel: 'Kielelezo cha Kifaa',
  },
  svg_tommy_pickles: {
    id: 'svg_tommy_pickles',
    kind: 'svg',
    alt: 'Stylized cartoon illustration of a baby blue shirt, white diaper safety pin, and red toy screwdriver',
    swahiliAlt: 'Mchoro wa katuni wa shati la buluu la mtoto, pini ya nepi nyeupe, na bisibisi nyekundu ya kuchezea',
    clueLabel: 'Character Prop Clue',
    swahiliClueLabel: 'Kielelezo cha Mhusika',
  },
  svg_samurai_villain: {
    id: 'svg_samurai_villain',
    kind: 'svg',
    alt: 'Stylized cartoon duel silhouette of a white-robed swordsman facing a towering horned shadow with flaming eyes',
    swahiliAlt: 'Mchoro wa pambano kati ya mpiganaji mwenye joho jeupe na kivuli kirefu chenye pembe na macho ya moto',
    clueLabel: 'Villain & Hero Clue',
    swahiliClueLabel: 'Kielelezo cha Pambano',
  },
  svg_danny_portal: {
    id: 'svg_danny_portal',
    kind: 'svg',
    alt: 'Stylized cartoon illustration of a glowing neon-green oval portal framing a white-haired ghostly teen hero',
    swahiliAlt: 'Mchoro wa katuni wa lango la kijani linalong’aa likiwa na kivuli cha kijana mwenye nywele nyeupe',
    clueLabel: 'Portal Visual Clue',
    swahiliClueLabel: 'Kielelezo cha Mhusika',
  },
  billboard_green_safari_2000s: {
    id: 'billboard_green_safari_2000s',
    kind: 'image',
    imageUrl: '/art/billboard_green_safari_2000s.jpg',
    webpSrcSet: '/art/billboard_green_safari_2000s-640.webp 640w, /art/billboard_green_safari_2000s-1200.webp 1200w',
    alt: 'Vintage Kenyan roadside steel billboard displaying a bright green panel with a snow-capped mountain silhouette and golden sunrise rays',
    swahiliAlt: 'Bango la zamani la barabarani Kenya lenye rangi ya kijani, kivuli cha mlima wenye theluji na miale ya jua la asubuhi',
    clueLabel: '2000s Billboard Clue',
    swahiliClueLabel: 'Kielelezo cha Bango la 2000s',
    tileRevealGroup: 'kenyan_billboard',
  },
  billboard_yellow_signal_2000s: {
    id: 'billboard_yellow_signal_2000s',
    kind: 'image',
    imageUrl: '/art/billboard_yellow_signal_2000s.jpg',
    webpSrcSet: '/art/billboard_yellow_signal_2000s-640.webp 640w, /art/billboard_yellow_signal_2000s-1200.webp 1200w',
    alt: 'Early 2000s Nairobi highway billboard in bright yellow showing a large red exclamation burst next to a classic mobile phone and signal arcs',
    swahiliAlt: 'Bango kubwa la manjano kwenye barabara ya Nairobi la miaka ya 2000 lenye alama nyekundu ya mshangao na simu ya zamani',
    clueLabel: '2000s Billboard Clue',
    swahiliClueLabel: 'Kielelezo cha Bango la 2000s',
    tileRevealGroup: 'kenyan_billboard',
  },
  billboard_mpesa_hills_2000s: {
    id: 'billboard_mpesa_hills_2000s',
    kind: 'image',
    imageUrl: '/art/billboard_mpesa_hills_2000s.jpg',
    webpSrcSet: '/art/billboard_mpesa_hills_2000s-640.webp 640w, /art/billboard_mpesa_hills_2000s-1200.webp 1200w',
    alt: 'Late 2000s Kenyan highway billboard beside tea hills showing a chunky keypad phone beaming golden signal arcs toward a rural iron-roof home',
    swahiliAlt: 'Bango la barabarani karibu na mashamba ya chai likionyesha simu ya zamani ikituma miale ya dhahabu hadi nyumba ya kijijini',
    clueLabel: '2000s Billboard Clue',
    swahiliClueLabel: 'Kielelezo cha Bango la 2000s',
    tileRevealGroup: 'kenyan_billboard',
  },
  prop_omnitrix_watch: {
    id: 'prop_omnitrix_watch',
    kind: 'image',
    imageUrl: '/art/prop_omnitrix_watch.jpg',
    webpSrcSet: '/art/prop_omnitrix_watch-640.webp 640w, /art/prop_omnitrix_watch-1200.webp 1200w',
    alt: 'Cartoon illustration of a bulky black and silver alien wristwatch with a glowing lime-green circular hourglass dial',
    swahiliAlt: 'Mchoro wa katuni wa saa nene nyeusi na fedha yenye uso wa kijani unaong’aa na nembo ya saa ya mchanga',
    clueLabel: 'Cartoon Prop Clue',
    swahiliClueLabel: 'Kielelezo cha Kifaa cha Katuni',
    tileRevealGroup: 'cartoon_prop',
  },
  prop_krabby_patty: {
    id: 'prop_krabby_patty',
    kind: 'image',
    imageUrl: '/art/prop_krabby_patty.jpg',
    webpSrcSet: '/art/prop_krabby_patty-640.webp 640w, /art/prop_krabby_patty-1200.webp 1200w',
    alt: 'Cartoon illustration of a towering sesame-seed underwater burger on a wooden barrel plate with lettuce, tomato, cheese, and onion rings',
    swahiliAlt: 'Mchoro wa katuni wa baga kubwa yenye ufuta chini ya bahari juu ya pipa la mbao ikiwa na saladi, nyanya na jibini',
    clueLabel: 'Cartoon Prop Clue',
    swahiliClueLabel: 'Kielelezo cha Kifaa cha Katuni',
    tileRevealGroup: 'cartoon_prop',
  },
  prop_powerpuff_hotline: {
    id: 'prop_powerpuff_hotline',
    kind: 'image',
    imageUrl: '/art/prop_powerpuff_hotline.jpg',
    webpSrcSet: '/art/prop_powerpuff_hotline-640.webp 640w, /art/prop_powerpuff_hotline-1200.webp 1200w',
    alt: 'Cartoon illustration of a chunky cream retro smiling-face rotary landline telephone ringing on a wooden bedside table',
    swahiliAlt: 'Mchoro wa katuni wa simu ya mezani ya zamani yenye tabasamu jeupe na macho makubwa ikilia juu ya meza ya mbao',
    clueLabel: 'Cartoon Prop Clue',
    swahiliClueLabel: 'Kielelezo cha Kifaa cha Katuni',
    tileRevealGroup: 'cartoon_prop',
  },
  reveal_svg_blueband_billboard: {
    id: 'reveal_svg_blueband_billboard',
    kind: 'svg',
    alt: 'Stylized sunny yellow Kenyan roadside billboard featuring a blue-and-yellow spread tub and golden slice of buttered bread against morning rays',
    swahiliAlt: 'Bango la manjano la barabarani likionyesha mkebe wa buluu na manjano na kipande cha mkate wa dhahabu kwenye mwanga wa asubuhi',
    clueLabel: '2000s Billboard Clue',
    swahiliClueLabel: 'Kielelezo cha Bango la 2000s',
    tileRevealGroup: 'kenyan_billboard',
  },
  reveal_svg_tusker_billboard: {
    id: 'reveal_svg_tusker_billboard',
    kind: 'svg',
    alt: 'Stylized dark emerald and gold highway billboard showing a chilled amber bottle silhouette flanked by twin ivory tusks at sunset',
    swahiliAlt: 'Bango la kijani cheusi na dhahabu la barabarani likionyesha chupa yenye baridi kando ya pembe mbili za ndovu wakati wa machweo',
    clueLabel: '2000s Billboard Clue',
    swahiliClueLabel: 'Kielelezo cha Bango la 2000s',
    tileRevealGroup: 'kenyan_billboard',
  },
  reveal_svg_dexter_button: {
    id: 'reveal_svg_dexter_button',
    kind: 'svg',
    alt: 'Stylized cartoon laboratory console with a glowing oversized glossy red dome button framed by yellow-and-black hazard stripes',
    swahiliAlt: 'Mchoro wa katuni wa meza ya maabara yenye kitufe kikubwa chekundu kinachong’aa kikiwa kimezungukwa na mistari ya onyo ya manjano',
    clueLabel: 'Cartoon Prop Clue',
    swahiliClueLabel: 'Kielelezo cha Kifaa cha Katuni',
    tileRevealGroup: 'cartoon_prop',
  },
  reveal_svg_pokeball_prop: {
    id: 'reveal_svg_pokeball_prop',
    kind: 'svg',
    alt: 'Stylized cartoon spherical capture capsule split crimson on top and crisp white below with a bold black band and glowing center button',
    swahiliAlt: 'Mchoro wa katuni wa tufe lenye nusu ya juu nyekundu na ya chini nyeupe likiwa na mkanda mweusi na kitufe cheupe cha katikati',
    clueLabel: 'Cartoon Prop Clue',
    swahiliClueLabel: 'Kielelezo cha Kifaa cha Katuni',
    tileRevealGroup: 'cartoon_prop',
  },
  reveal_svg_nakumatt_billboard: {
    id: 'reveal_svg_nakumatt_billboard',
    kind: 'svg',
    alt: 'Stylized royal-blue and red Kenyan roadside billboard showing a white elephant silhouette beside a yellow wire shopping trolley',
    swahiliAlt: 'Bango la buluu na nyekundu la barabarani likionyesha kivuli cheupe cha tembo kando ya kigari cha ununuzi cha manjano',
    clueLabel: '2000s Billboard Clue',
    swahiliClueLabel: 'Kielelezo cha Bango la 2000s',
    tileRevealGroup: 'kenyan_billboard',
  },
  reveal_svg_cocacola_billboard: {
    id: 'reveal_svg_cocacola_billboard',
    kind: 'svg',
    alt: 'Stylized bright crimson Kenyan highway billboard featuring a tilted curved dark glass bottle across a flowing white ribbon wave',
    swahiliAlt: 'Bango jekundu la barabarani likionyesha chupa ya kioo iliyopinda juu ya utepe mweupe wenye mawimbi',
    clueLabel: '2000s Billboard Clue',
    swahiliClueLabel: 'Kielelezo cha Bango la 2000s',
    tileRevealGroup: 'kenyan_billboard',
  },
  reveal_svg_brookside_billboard: {
    id: 'reveal_svg_brookside_billboard',
    kind: 'svg',
    alt: 'Stylized red, white, and green Kenyan billboard showing a classic milk carton beside a tall splashing glass of fresh milk above green hills',
    swahiliAlt: 'Bango jekundu, jeupe na kijani likionyesha pakiti ya maziwa kando ya glasi ya maziwa safi juu ya vilima vya kijani',
    clueLabel: '2000s Billboard Clue',
    swahiliClueLabel: 'Kielelezo cha Bango la 2000s',
    tileRevealGroup: 'kenyan_billboard',
  },
  reveal_svg_mystery_machine: {
    id: 'reveal_svg_mystery_machine',
    kind: 'svg',
    alt: 'Stylized cartoon turquoise and lime-green van decorated with bright orange daisy flowers driving down a moonlit road',
    swahiliAlt: 'Mchoro wa gari la katuni la rangi ya buluu na kijani likiwa na maua ya rangi ya chungwa chini ya mwanga wa mwezi',
    clueLabel: 'Cartoon Prop Clue',
    swahiliClueLabel: 'Kielelezo cha Kifaa cha Katuni',
    tileRevealGroup: 'cartoon_prop',
  },
  reveal_svg_johnny_shades: {
    id: 'reveal_svg_johnny_shades',
    kind: 'svg',
    alt: 'Stylized cartoon closeup of bold black wrap-around sunglasses beneath a tall golden pompadour silhouette and pocket comb',
    swahiliAlt: 'Mchoro wa miwani meusi mikubwa chini ya mtindo mrefu wa nywele za njano na chanuo la mfukoni',
    clueLabel: 'Cartoon Prop Clue',
    swahiliClueLabel: 'Kielelezo cha Kifaa cha Katuni',
    tileRevealGroup: 'cartoon_prop',
  },
  reveal_svg_courage_pc: {
    id: 'reveal_svg_courage_pc',
    kind: 'svg',
    alt: 'Stylized cartoon beige attic CRT computer glowing green between two startled pink ears peeking over the keyboard',
    swahiliAlt: 'Mchoro wa kompyuta ya zamani yenye mwanga wa kijani chumbani huku masikio mawili ya waridi yakichungulia nyuma yake',
    clueLabel: 'Cartoon Prop Clue',
    swahiliClueLabel: 'Kielelezo cha Kifaa cha Katuni',
    tileRevealGroup: 'cartoon_prop',
  },
};

export const TILE_REVEAL_TOTAL_TILES = 9;
export const TILE_REVEAL_INITIAL_OPEN = 2;
export const TILE_REVEAL_POINTS_PER_HIDDEN = 40;
export const TILE_REVEAL_INTERVAL_MS = 3200;

/**
 * Generates a deterministic edge-first 3x3 reveal sequence so the dead-center
 * tile (index 4) never spoils the puzzle on the opening flip.
 */
export function buildTileRevealOrder(seed: string): number[] {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const outer = [0, 1, 2, 3, 5, 6, 7, 8];
  let state = hash >>> 0;
  const nextRand = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  for (let i = outer.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [outer[i], outer[j]] = [outer[j], outer[i]];
  }
  // Keep center tile (4) for the late suspense phase (position 6, 7, or 8)
  const insertAt = 5 + ((hash >>> 0) % 3); // index 5, 6, or 7
  outer.splice(Math.min(insertAt, outer.length), 0, 4);
  return outer;
}

export function getTileRevealBonus(hiddenTiles: number, multiplier = 1): number {
  const safeHidden = Math.max(0, Math.min(TILE_REVEAL_TOTAL_TILES, Math.floor(hiddenTiles)));
  return safeHidden * TILE_REVEAL_POINTS_PER_HIDDEN * Math.max(1, multiplier);
}

export function getNostalgiaArt(id: string | null | undefined): NostalgiaArtMeta | null {
  if (!id) return null;
  return (NOSTALGIA_ART_CATALOG as Record<string, NostalgiaArtMeta | undefined>)[id] ?? null;
}
