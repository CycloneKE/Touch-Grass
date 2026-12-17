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
  | 'svg_danny_portal';

export interface NostalgiaArtMeta {
  id: NostalgiaArtId;
  kind: 'image' | 'svg';
  imageUrl?: string;
  alt: string;
  swahiliAlt: string;
  clueLabel: string;
  swahiliClueLabel: string;
}

export const NOSTALGIA_ART_CATALOG: Record<NostalgiaArtId, NostalgiaArtMeta> = {
  pompadour_hero: {
    id: 'pompadour_hero',
    kind: 'image',
    imageUrl: '/src/assets/images/cartoon_pompadour_hero_1797519907890.jpg',
    alt: 'Cartoon illustration of a muscular blond character wearing sunglasses in a retro milkshake diner',
    swahiliAlt: 'Mchoro wa katuni wa kijana mwenye misuli na miwani meusi ndani ya mgahawa wa zamani',
    clueLabel: 'Visual Character Clue',
    swahiliClueLabel: 'Kielelezo cha Mhusika',
  },
  pink_farmhouse_dog: {
    id: 'pink_farmhouse_dog',
    kind: 'image',
    imageUrl: '/src/assets/images/cartoon_pink_dog_1797519909004.jpg',
    alt: 'Cartoon illustration of a frightened pink dog on a lonely wooden farmhouse porch under a full moon',
    swahiliAlt: 'Mchoro wa katuni wa mbwa mdogo wa waridi akiwa na woga kwenye veranda ya nyumba ya mbao usiku',
    clueLabel: 'Visual Character Clue',
    swahiliClueLabel: 'Kielelezo cha Mhusika',
  },
  brain_helmet_chimp: {
    id: 'brain_helmet_chimp',
    kind: 'image',
    imageUrl: '/src/assets/images/cartoon_brain_chimp_1797519908646.jpg',
    alt: 'Cartoon illustration of a green chimpanzee villain wearing a tall striped helmet over an oversized brain',
    swahiliAlt: 'Mchoro wa katuni wa sokwe wa kijani aliyevaa kofia ndefu yenye mistari juu ya ubongo mkubwa',
    clueLabel: 'Visual Character Clue',
    swahiliClueLabel: 'Kielelezo cha Mhusika',
  },
  football_head_kid: {
    id: 'football_head_kid',
    kind: 'image',
    imageUrl: '/src/assets/images/cartoon_football_kid_1797519909472.jpg',
    alt: 'Cartoon illustration of a nine-year-old boy with a wide horizontal head and tiny blue cap on brownstone steps',
    swahiliAlt: 'Mchoro wa katuni wa mvulana mwenye kichwa kipana na kofia ndogo ya buluu kwenye ngazi za jengo la matofali',
    clueLabel: 'Visual Character Clue',
    swahiliClueLabel: 'Kielelezo cha Mhusika',
  },
  fairy_goldfish_kid: {
    id: 'fairy_goldfish_kid',
    kind: 'image',
    imageUrl: '/src/assets/images/cartoon_fairy_kid_1797519908714.jpg',
    alt: 'Cartoon illustration of a boy in a pink cap standing beside two glowing green and pink goldfish bowls',
    swahiliAlt: 'Mchoro wa katuni wa mvulana aliyevaa kofia ya waridi kando ya bakuli mbili za samaki wanaong’aa',
    clueLabel: 'Visual Character Clue',
    swahiliClueLabel: 'Kielelezo cha Mhusika',
  },
  airbender_glider_boy: {
    id: 'airbender_glider_boy',
    kind: 'image',
    imageUrl: '/src/assets/images/cartoon_airbender_boy_1797519910739.jpg',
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
};

export function getNostalgiaArt(id: string | null | undefined): NostalgiaArtMeta | null {
  if (!id) return null;
  return (NOSTALGIA_ART_CATALOG as Record<string, NostalgiaArtMeta | undefined>)[id] ?? null;
}
