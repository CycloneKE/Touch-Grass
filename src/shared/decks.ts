import { buildCountyClashPrompts, COUNTY_FACTS } from './countyFacts';
import { EXTRA_DECKS } from './extraDecks';
import { coupleRoundKind, planCoupleRounds } from './coupleRounds';
import { guessesPartner, icebreakerKind } from './icebreakerRules';
import { MUSIC_CATALOG, songToPromptItem } from './musicCatalog';
import { PUB_NOSTALGIA_DECK } from './pubNostalgiaDeck';
import { isAllowed } from './questionRating';
import { sameQuestion, withSameQuestions } from './repeats';
import { SPORTS_CLASSICS_DECK } from './sportsDeck';
import { TWIST_DECK } from './twistDeck';
import {
  normalizeLanguageMix,
  type CountyFactItem,
  type DifficultyPreference,
  type EnergyLevel,
  type LanguageMix,
  type MusicEraFilter,
  DEFAULT_MUSIC_THEME,
  type MusicThemeFilter,
  type OccasionType,
  type PlayMode,
  type PromptItem,
  type RoundFormat,
  type SongCatalogItem,
} from './types';

export const CURATED_DECK: PromptItem[] = [
  // ========================
  // 1. KITENDAWILI & METHALI (Advanced Riddles & Proverbs)
  // ========================
  {
    id: 'kt-c1',
    format: 'kitendawili',
    tier: 'rahisi',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['couples', 'squad', 'family', 'icebreaker', 'pub'],
    energies: ['chill', 'lit'],
    prompt: 'Kitendawili! "Nyumba yangu haina mlango."',
    englishPrompt: 'Riddle: "My house has no door." What is it?',
    swahiliPrompt: 'Kitendawili! "Nyumba yangu haina mlango." Ni nini?',
    options: ['Yai (An egg)', 'Nazi (A coconut)', 'Jiwe (A stone)', 'Kibuyu (A gourd)'],
    swahiliOptions: ['Yai', 'Nazi', 'Jiwe', 'Kibuyu'],
    correctIndex: 0,
    answer: 'Yai (An egg)',
    swahiliAnswer: 'Yai',
    acceptedKeywords: ['yai', 'egg'],
    culturalNote: 'No door, no window, yet something lives inside.',
    swahiliCulturalNote: 'Halina mlango wala dirisha, lakini kuna kitu ndani.',
    credit: 'Classic Swahili riddle',
    reviewed: false,
    reviewerNote: 'Common primary-school kitendawili; confirm wording.',
  },
  {
    id: 'kt-c2',
    format: 'kitendawili',
    tier: 'rahisi',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['couples', 'squad', 'family', 'icebreaker', 'pub'],
    energies: ['chill', 'lit'],
    prompt: 'Kitendawili! "Kila niendapo ananifuata."',
    englishPrompt: 'Riddle: "Wherever I go, it follows me." What is it?',
    swahiliPrompt: 'Kitendawili! "Kila niendapo ananifuata." Ni nini?',
    options: ['Kivuli (A shadow)', 'Mbwa (A dog)', 'Upepo (The wind)', 'Jua (The sun)'],
    swahiliOptions: ['Kivuli', 'Mbwa', 'Upepo', 'Jua'],
    correctIndex: 0,
    answer: 'Kivuli (A shadow)',
    swahiliAnswer: 'Kivuli',
    acceptedKeywords: ['kivuli', 'shadow'],
    culturalNote: 'You can run, but your shadow keeps up every time.',
    swahiliCulturalNote: 'Ukikimbia, kivuli chako kinakimbia nawe.',
    credit: 'Classic Swahili riddle',
    reviewed: false,
    reviewerNote: 'Common primary-school kitendawili; confirm wording.',
  },
  {
    id: 'kt-c3',
    format: 'kitendawili',
    tier: 'rahisi',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['couples', 'squad', 'family', 'icebreaker', 'pub'],
    energies: ['chill', 'lit'],
    prompt: 'Kitendawili! "Popo mbili zavuka mto."',
    englishPrompt: 'Riddle: "Two bats cross a river." What is it?',
    swahiliPrompt: 'Kitendawili! "Popo mbili zavuka mto." Ni nini?',
    options: ['Macho (The eyes)', 'Masikio (The ears)', 'Miguu (The legs)', 'Mikono (The hands)'],
    swahiliOptions: ['Macho', 'Masikio', 'Miguu', 'Mikono'],
    correctIndex: 0,
    answer: 'Macho (The eyes)',
    swahiliAnswer: 'Macho',
    acceptedKeywords: ['macho', 'eyes'],
    culturalNote: 'Your eyes "cross" the river long before your feet do.',
    swahiliCulturalNote: 'Macho huvuka mto kabla miguu haijafika.',
    credit: 'Classic Swahili riddle',
    reviewed: false,
    reviewerNote: 'Common primary-school kitendawili; confirm wording.',
  },
  {
    id: 'kt-c4',
    format: 'kitendawili',
    tier: 'rahisi',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['couples', 'squad', 'family', 'icebreaker', 'pub'],
    energies: ['chill', 'lit'],
    prompt: 'Kitendawili! "Kamba yangu ndefu lakini haifungi kuni."',
    englishPrompt: 'Riddle: "My rope is very long, but it cannot tie firewood." What is it?',
    swahiliPrompt: 'Kitendawili! "Kamba yangu ndefu lakini haifungi kuni." Ni nini?',
    options: ['Njia (A road or path)', 'Nyoka (A snake)', 'Mto (A river)', 'Mshipi (A belt)'],
    swahiliOptions: ['Njia', 'Nyoka', 'Mto', 'Mshipi'],
    correctIndex: 0,
    answer: 'Njia (A road or path)',
    swahiliAnswer: 'Njia',
    acceptedKeywords: ['njia', 'barabara', 'road', 'path'],
    culturalNote: 'A road stretches for miles, but try tying a bundle with it.',
    swahiliCulturalNote: 'Njia ni ndefu sana, lakini haifungi mzigo wa kuni.',
    credit: 'Classic Swahili riddle',
    reviewed: false,
    reviewerNote: 'Common primary-school kitendawili; confirm wording.',
  },
  {
    id: 'kt-c5',
    format: 'kitendawili',
    tier: 'rahisi',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['couples', 'squad', 'family', 'icebreaker', 'pub'],
    energies: ['chill', 'lit'],
    prompt: 'Kitendawili! "Kuku wangu ametagia mibani."',
    englishPrompt: 'Riddle: "My hen laid her egg among thorns." What is it?',
    swahiliPrompt: 'Kitendawili! "Kuku wangu ametagia mibani." Ni nini?',
    options: ['Nanasi (A pineapple)', 'Embe (A mango)', 'Pera (A guava)', 'Papai (A pawpaw)'],
    swahiliOptions: ['Nanasi', 'Embe', 'Pera', 'Papai'],
    correctIndex: 0,
    answer: 'Nanasi (A pineapple)',
    swahiliAnswer: 'Nanasi',
    acceptedKeywords: ['nanasi', 'pineapple'],
    culturalNote: 'The sweet fruit sits right in the middle of spiky leaves.',
    swahiliCulturalNote: 'Tunda tamu limekaa katikati ya majani yenye miiba.',
    credit: 'Classic Swahili riddle',
    reviewed: false,
    reviewerNote: 'Common primary-school kitendawili; confirm wording.',
  },
  {
    id: 'kt-c6',
    format: 'kitendawili',
    tier: 'rahisi',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['couples', 'squad', 'family', 'icebreaker', 'pub'],
    energies: ['chill', 'lit'],
    prompt: 'Kitendawili! "Nikimpiga mwanangu, watu hucheza."',
    englishPrompt: 'Riddle: "When I beat my child, people dance." What is it?',
    swahiliPrompt: 'Kitendawili! "Nikimpiga mwanangu, watu hucheza." Ni nini?',
    options: ['Ngoma (A drum)', 'Kengele (A bell)', 'Filimbi (A whistle)', 'Redio (A radio)'],
    swahiliOptions: ['Ngoma', 'Kengele', 'Filimbi', 'Redio'],
    correctIndex: 0,
    answer: 'Ngoma (A drum)',
    swahiliAnswer: 'Ngoma',
    acceptedKeywords: ['ngoma', 'drum'],
    culturalNote: 'Hit the drum and the whole compound starts dancing.',
    swahiliCulturalNote: 'Ngoma ikipigwa, kila mtu anaanza kucheza.',
    credit: 'Classic Swahili riddle',
    reviewed: false,
    reviewerNote: 'Common primary-school kitendawili; confirm wording.',
  },
  {
    id: 'kt-c7',
    format: 'kitendawili',
    tier: 'rahisi',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['couples', 'squad', 'family', 'icebreaker', 'pub'],
    energies: ['chill', 'lit'],
    prompt: 'Kitendawili! "Nyumba yangu kubwa ina nguzo moja tu."',
    englishPrompt: 'Riddle: "My big house stands on just one pole." What is it?',
    swahiliPrompt: 'Kitendawili! "Nyumba yangu kubwa ina nguzo moja tu." Ni nini?',
    options: ['Uyoga (A mushroom)', 'Mwavuli (An umbrella)', 'Mti (A tree)', 'Hema (A tent)'],
    swahiliOptions: ['Uyoga', 'Mwavuli', 'Mti', 'Hema'],
    correctIndex: 0,
    answer: 'Uyoga (A mushroom)',
    swahiliAnswer: 'Uyoga',
    acceptedKeywords: ['uyoga', 'mushroom'],
    culturalNote: 'One stem holding up a wide roof: the mushroom.',
    swahiliCulturalNote: 'Shina moja linabeba paa pana: uyoga.',
    credit: 'Classic Swahili riddle',
    reviewed: false,
    reviewerNote: 'Common primary-school kitendawili; confirm wording.',
  },
  {
    id: 'kt-c8',
    format: 'kitendawili',
    tier: 'rahisi',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['couples', 'squad', 'family', 'icebreaker', 'pub'],
    energies: ['chill', 'lit'],
    prompt: 'Kitendawili! "Ajenga nyumba ingawa hana mikono."',
    englishPrompt: 'Riddle: "It builds a house even though it has no hands." What is it?',
    swahiliPrompt: 'Kitendawili! "Ajenga nyumba ingawa hana mikono." Ni nini?',
    options: ['Ndege (A bird)', 'Mchwa (A termite)', 'Nyuki (A bee)', 'Buibui (A spider)'],
    swahiliOptions: ['Ndege', 'Mchwa', 'Nyuki', 'Buibui'],
    correctIndex: 0,
    answer: 'Ndege (A bird)',
    swahiliAnswer: 'Ndege',
    acceptedKeywords: ['ndege', 'bird'],
    culturalNote: 'A weaver bird builds a whole nest with just its beak.',
    swahiliCulturalNote: 'Ndege mfumaji hujenga kiota kwa mdomo tu.',
    credit: 'Classic Swahili riddle',
    reviewed: false,
    reviewerNote: 'Common primary-school kitendawili; confirm wording.',
  },
  {
    id: 'kt-1',
    format: 'kitendawili',
    tier: 'ngumu',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['couples', 'squad', 'family', 'icebreaker', 'pub'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'Kitendawili! "Afahamu kuchora lakini hajui achoracho."',
    englishPrompt: 'Swahili Riddle: "It knows how to draw intricate lines wherever it goes, yet has no idea what it is drawing." What is it?',
    swahiliPrompt: 'Kitendawili! "Afahamu kuchora lakini hajui achoracho." Ni kiumbe gani?',
    options: ['Konokono (A snail)', 'Mchwa (A termite)', 'Nyoka (A snake)', 'Kaa (A crab)'],
    swahiliOptions: ['Konokono', 'Mchwa', 'Nyoka', 'Kaa'],
    correctIndex: 0,
    answer: 'Konokono (A snail)',
    swahiliAnswer: 'Konokono',
    acceptedKeywords: ['konokono', 'snail'],
    culturalNote: 'A classic KCSE-level kitendawili: a snail leaves a shimmering silver trail behind it wherever it crawls without ever looking back to read its own art.',
    swahiliCulturalNote: 'Kitendawili maarufu cha kiwango cha KCSE: konokono huacha alama nzuri za ute kila apitapo bila kuona mchoro wake mwenyewe.',
    credit: 'Coastal Swahili Canon',
    reviewed: false,
    reviewerNote: 'No source found yet (searched December 2026).',
  },
  {
    id: 'kt-2',
    format: 'kitendawili',
    tier: 'ngumu',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['couples', 'squad', 'family', 'pub'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'Kitendawili! "Ameingia shimoni akiwa uchi, akatoka amevaa nguo nzuri."',
    englishPrompt: 'Swahili Riddle: "It went down into a dark pit completely bare, and climbed back out wearing fine new clothes." What is it?',
    swahiliPrompt: 'Kitendawili! "Ameingia shimoni akiwa uchi, akatoka amevaa nguo nzuri." Ni nini?',
    options: ['Mbegu (A planted seed)', 'Kipepeo (A butterfly)', 'Nyoka (A moulting snake)', 'Mzizi wa mhogo (Cassava root)'],
    swahiliOptions: ['Mbegu', 'Kipepeo', 'Nyoka anayevua gamba', 'Mzizi wa mhogo'],
    correctIndex: 0,
    answer: 'Mbegu (A planted seed)',
    swahiliAnswer: 'Mbegu',
    acceptedKeywords: ['mbegu', 'seed'],
    culturalNote: 'Dropped bare into dark soil, a seed sprouts into lush green leaves and blossoms—one of the poetic metaphors of East African farming communities.',
    swahiliCulturalNote: 'Mbegu hupandwa udongoni ikiwa tupu, kisha huchipua ikiwa imepambwa kwa majani mabichi na maua.',
    credit: 'East African Oral Archive',
    reviewed: false,
    reviewerNote: 'Confirm traditional Swahili wording (mbegu).',
  },
  {
    id: 'kt-3',
    format: 'kitendawili',
    tier: 'ngumu',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'family', 'pub', 'couples'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'Kitendawili! "Baba alinipa mfupa, nikautunza ukawa fahali."',
    englishPrompt: 'Swahili Riddle: "My father handed me a dry bone; I tended it with care until it grew into a mighty bull." What is it?',
    swahiliPrompt: 'Kitendawili! "Baba alinipa mfupa, nikautunza ukawa fahali." Jibu lake ni lipi?',
    options: ['Muwa (Sugarcane)', 'Mhindi (Maize stalk)', 'Mhogo (Cassava stem)', 'Mkonge (Sisal plant)'],
    swahiliOptions: ['Muwa', 'Mhindi', 'Mhogo', 'Mkonge'],
    correctIndex: 0,
    answer: 'Muwa (Sugarcane)',
    swahiliAnswer: 'Muwa',
    acceptedKeywords: ['muwa', 'sugarcane'],
    culturalNote: 'A hard jointed cane cutting ("mfupa") buried in damp earth grows into tall, thick sweet sugarcane.',
    swahiliCulturalNote: 'Kipande kigumu cha muwa kikifukiwa ardhini hukua na kuwa muwa mnene na mtamu kama fahali.',
    credit: 'Mombasa & Western Tradition',
    reviewed: false,
    reviewerNote: 'Confirm traditional wording (muwa).',
  },
  {
    id: 'kt-4',
    format: 'kitendawili',
    tier: 'kati',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'family', 'pub'],
    energies: ['chill', 'lit'],
    prompt: 'Kitendawili! "Ashona mikeka wala hailali."',
    englishPrompt: 'Swahili Riddle: "It spreads woven mats all across the yard, yet never lies down to sleep on a single one." What is it?',
    swahiliPrompt: 'Kitendawili! "Ashona mikeka wala hailali." Ni mmea gani?',
    options: ['Maboga (Pumpkin vines)', 'Mianzi (Bamboo groves)', 'Nazi (Coconut fronds)', 'Mkonge (Sisal leaves)'],
    swahiliOptions: ['Maboga', 'Mianzi', 'Makuti ya mnazi', 'Mkonge'],
    correctIndex: 0,
    answer: 'Maboga (Pumpkin vines)',
    swahiliAnswer: 'Maboga',
    acceptedKeywords: ['maboga', 'boga', 'pumpkin', 'malenge'],
    culturalNote: 'Pumpkin vines creep widely over the soil like woven mats spread across a courtyard—vital greens across Kenyan shambas.',
    swahiliCulturalNote: 'Mmea wa maboga hutambaa ardhini ukifunika udongo kama mkeka mpana usiolaliwa.',
    credit: 'Upcountry & Coast Archive',
    reviewed: false,
    reviewerNote: 'Confirm pumpkin vines riddle accuracy.',
  },
  {
    id: 'kt-5',
    format: 'kitendawili',
    tier: 'kati',
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'family', 'pub', 'couples'],
    energies: ['lit', 'savage', 'chill'],
    prompt: 'Kitendawili! "Akivaa nguo hapendezi, akiwa uchi apendeza."',
    englishPrompt: 'Swahili Riddle: "Dressed in its robes it looks rough, but stripped bare it delights everyone." What is it?',
    swahiliPrompt: 'Kitendawili! "Akivaa nguo hapendezi, akiwa uchi apendeza." Ni nini?',
    options: ['Mgomba / Ndizi (Banana)', 'Mhindi (Maize cob)', 'Nazi (Coconut)', 'Nanasi (Pineapple)'],
    swahiliOptions: ['Ndizi / Mgomba', 'Mhindi', 'Nazi', 'Nanasi'],
    correctIndex: 0,
    answer: 'Mgomba / Ndizi (Banana)',
    swahiliAnswer: 'Ndizi / Mgomba',
    acceptedKeywords: ['ndizi', 'mgomba', 'banana'],
    culturalNote: 'Both the ragged dry leaves of a banana stem and a ripe banana peeled out of its skin capture this classic Kenyan riddle.',
    swahiliCulturalNote: 'Ndizi ikiwa na maganda au mgomba ukiwa na majani makavu haupendezi kama tunda likishamenywa.',
    credit: 'Central & Western Elders',
    reviewed: false,
    reviewerNote: 'No source found yet (searched December 2026).',
  },
  {
    id: 'kt-6',
    format: 'kitendawili',
    tier: 'kati',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'family', 'couples', 'pub'],
    energies: ['chill', 'lit'],
    prompt: 'Kitendawili! "Afuma hana mshale."',
    englishPrompt: 'Swahili Riddle: "It shoots sharp darts in self-defence, even though it carries no bow." What animal is it?',
    swahiliPrompt: 'Kitendawili! "Afuma hana mshale." Ni mnyama gani?',
    options: ['Nungunungu (Porcupine)', 'Buibui (Spider)', 'Nyuki (Honeybee)', 'Nge (Scorpion)'],
    swahiliOptions: ['Nungunungu', 'Buibui', 'Nyuki', 'Nge'],
    correctIndex: 0,
    answer: 'Nungunungu (Porcupine)',
    swahiliAnswer: 'Nungunungu',
    acceptedKeywords: ['nungunungu', 'porcupine'],
    culturalNote: 'Covered in barbed quills that deter even lions, the porcupine ("nungunungu") shoots no arrow yet pierces like an archer.',
    swahiliCulturalNote: 'Nungunungu hujilinda kwa miiba yake mikali kana kwamba anafuma mishale.',
    credit: 'Swahili Coastal Tradition',
    reviewed: false,
    reviewerNote: 'Confirm nungunungu riddle phrasing.',
  },
  {
    id: 'kt-7',
    format: 'kitendawili',
    tier: 'kati',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'family', 'pub', 'couples'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'Methali ya Kiswahili: "Atekaye maji mtoni..." Malizia methali hii kamili!',
    englishPrompt: 'Swahili Proverb (Methali): Complete the warning—"Atekaye maji mtoni..." (One who draws water from the river...)',
    swahiliPrompt: 'Methali: "Atekaye maji mtoni..." Kamilisha methali hii kwa usahihi.',
    options: [
      '...asitukane mamba.',
      '...asikanyage tope.',
      '...asiache mtungi nyuma.',
      '...asichungulie kivuli.',
    ],
    swahiliOptions: [
      '...asitukane mamba.',
      '...asikanyage tope.',
      '...asiache mtungi nyuma.',
      '...asichungulie kivuli.',
    ],
    correctIndex: 0,
    answer: '...asitukane mamba.',
    swahiliAnswer: '...asitukane mamba.',
    culturalNote: 'Never insult the crocodile while your feet are still in the river—an evergreen warning not to burn bridges with people you depend on.',
    swahiliCulturalNote: 'Usiwadharau au kuwatukana wale wenye uwezo au ambao bado unawategemea katika himaya yao.',
    credit: 'Methali za Kiswahili',
    reviewed: false,
    reviewerNote: 'No source found yet (searched December 2026).',
  },
  {
    id: 'kt-8',
    format: 'kitendawili',
    tier: 'ngumu',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'family', 'pub', 'couples'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'Methali ya KCSE: "Aliyekutweka ndiye atakayekutua." Methali hii inabeba maana ipi ya ndani?',
    englishPrompt: 'Advanced Methali: What deep warning lies inside the Swahili proverb "Aliyekutweka ndiye atakayekutua"?',
    swahiliPrompt: 'Methali ya KCSE: "Aliyekutweka ndiye atakayekutua." Methali hii inaonya kuhusu nini?',
    options: ['Whoever lifted you up can also bring you down', 'Whoever helps you up will want to be paid', 'Whoever shares a load makes it lighter', 'Whoever climbs too high will fall alone'],
    swahiliOptions: ['Aliyekuinua anaweza pia kukushusha', 'Aliyekusaidia atataka malipo', 'Anayeshiriki mzigo huupunguza', 'Anayepanda juu sana huanguka peke yake'],
    correctIndex: 0,
    answer: 'Whoever lifted you up can also bring you down',
    swahiliAnswer: 'Aliyekuinua anaweza pia kukushusha',
    culturalNote: 'Literally "the one who hoisted the load onto your head is the one who will take it off"—a staple KCSE Fasihi proverb on patronage and power.',
    swahiliCulturalNote: 'Hutumika katika fasihi na siasa kuonya kuwa mhisani au bosi aliyekuinua anaweza kukunyang’anya neema hiyo ukikosea.',
    credit: 'KCSE Fasihi Archive',
    reviewed: false,
    reviewerNote: 'Partly checked December 2026: swahiliproverbs.afrst.illinois.edu. The wording is listed there; the meaning needs a Kiswahili speaker.',
  },
  {
    id: 'kt-9',
    format: 'kitendawili',
    tier: 'ngumu',
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'family', 'pub'],
    energies: ['chill', 'lit'],
    prompt: 'Methali: "Avumaye baharini papa,..." Malizia sehemu ya pili!',
    englishPrompt: 'Swahili Proverb: Complete—"Avumaye baharini papa,..." (The shark gets all the fame in the ocean, yet...)',
    swahiliPrompt: 'Methali: "Avumaye baharini papa,..." Malizia kipande cha pili cha methali hii.',
    options: [
      '...kumbe wengine wapo.',
      '...lakini wavuvi humshinda.',
      '...na mawimbi humtii.',
      '...hata nyangumi humkimbia.',
    ],
    swahiliOptions: [
      '...kumbe wengine wapo.',
      '...lakini wavuvi humshinda.',
      '...na mawimbi humtii.',
      '...hata nyangumi humkimbia.',
    ],
    correctIndex: 0,
    answer: '...kumbe wengine wapo.',
    swahiliAnswer: '...kumbe wengine wapo.',
    culturalNote: 'No matter how loud a champion boasts, bigger whales swim quietly beneath the surface—never underestimate the room.',
    swahiliCulturalNote: 'Huwakumbusha wanaojivuna kuwa hata kama wanavuma sana, siku zote wapo walio hodari au wakubwa zaidi.',
    credit: 'Coastal Methali Canon',
    reviewed: false,
    reviewerNote: 'No source found yet (searched December 2026).',
  },
  {
    id: 'kt-10',
    format: 'kitendawili',
    tier: 'kati',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'family', 'pub'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'Methali: "Adhabu ya kaburi..." Malizia methali hii nzito.',
    englishPrompt: 'Swahili Proverb: Complete the solemn proverb—"Adhabu ya kaburi..."',
    swahiliPrompt: 'Methali: "Adhabu ya kaburi..." Malizia methali hii maarufu.',
    options: [
      '...aijua maiti.',
      '...aisikia mchimba kaburi.',
      '...haina dawa duniani.',
      '...humaliza majonzi.',
    ],
    swahiliOptions: [
      '...aijua maiti.',
      '...aisikia mchimba kaburi.',
      '...haina dawa duniani.',
      '...humaliza majonzi.',
    ],
    correctIndex: 0,
    answer: '...aijua maiti.',
    swahiliAnswer: '...aijua maiti.',
    culturalNote: 'Only the person lying inside truly feels the weight of the grave—you cannot fully judge another person’s private struggle from the outside.',
    swahiliCulturalNote: 'Anayeumia au kupitia dhiki pekee ndiye anayeelewa ukali halisi wa mzigo huo, si mtazamaji wa nje.',
    credit: 'East African Wisdom Archive',
    reviewed: false,
    reviewerNote: 'No source found yet (searched December 2026).',
  },

  // ========================
  // 2. SHENG DICTIONARY (Deep Native Kenyan Slang)
  // ========================
  {
    id: 'sh-1',
    format: 'sheng_bluff',
    tier: 'kati',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'couples'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'In native Nairobi Sheng, how much cash is a "Jirongo"?',
    englishPrompt: 'In Kenyan street Sheng, what exact Kenyan banknote is nicknamed a "Jirongo"?',
    swahiliPrompt: 'Kwenye Sheng halisi ya mtaa, noti ya "Jirongo" ni pesa ngapi?',
    options: ['KES 500', 'KES 200', 'KES 1,000', 'KES 100'],
    swahiliOptions: ['KES 500', 'KES 200', 'KES 1,000', 'KES 100'],
    correctIndex: 0,
    answer: 'KES 500',
    swahiliAnswer: 'KES 500',
    culturalNote: 'Dating back to the 1992 Youth for Kanu ’92 era when crisp red 500-shilling notes flooded campaigns—to this day, 500 bob is a "Jirongo".',
    swahiliCulturalNote: 'Jina hili lilitokana na enzi za kampeni za mwaka 1992 ambapo noti nyekundu za mia tano zilisambaa kwa wingi—hadi leo mia tano ni Jirongo.',
    reviewed: false,
    reviewerNote: 'Native Sheng currency check (Jirongo = 500).',
  },
  {
    id: 'sh-2',
    format: 'sheng_bluff',
    tier: 'kati',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'couples'],
    energies: ['lit', 'savage'],
    prompt: 'If a friend whispers "Niaje, nirushie Ruabe kwa M-Pesa", what amount are they asking for?',
    englishPrompt: 'If a Nairobi friend asks you to send a "Ruabe" on M-Pesa, what exact amount do they mean?',
    swahiliPrompt: 'Rafiki akikuambia "Nirushie Ruabe kwa Empepe", anaomba kiasi gani hasa?',
    options: ['KES 200', 'KES 500', 'KES 100', 'KES 50'],
    swahiliOptions: ['KES 200', 'KES 500', 'KES 100', 'KES 50'],
    correctIndex: 0,
    answer: 'KES 200',
    swahiliAnswer: 'KES 200',
    culturalNote: 'Kenyan Sheng money code: 20 = mbao, 50 = chuani, 100 = soo/jongo/kioo, 200 = ruabe, 500 = jirongo, 1,000 = thao/ngwanyo.',
    swahiliCulturalNote: 'Misimbo ya pesa mtaani: mbao (20), chuani (50), kioo/soo (100), ruabe (200), jirongo (500), thao (1,000).',
    reviewed: false,
    reviewerNote: 'Native Sheng currency check (Ruabe = 200).',
  },
  {
    id: 'sh-3',
    format: 'sheng_bluff',
    tier: 'ngumu',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'couples'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'What does the Sheng verb "Kudonjo" mean when your crew arrives at the spot?',
    englishPrompt: 'In deep Nairobi Sheng, what does it mean when somebody says "Tumeshadonjo"?',
    swahiliPrompt: 'Kwenye Sheng ya ndani, mtu akisema "Tumeshadonjo" anamaanisha nini?',
    options: ['To arrive', 'To leave', 'To hide', 'To wait'],
    swahiliOptions: ['Kufika', 'Kuondoka', 'Kujificha', 'Kusubiri'],
    correctIndex: 0,
    answer: 'To arrive',
    swahiliAnswer: 'Kufika',
    culturalNote: 'Borrowed from the Dholuo verb "donjo" (to enter)—classic proof of how Kenyan Sheng blends coastal Swahili with upcountry languages.',
    swahiliCulturalNote: 'Limetoholewa kutoka neno la Kidholuo "donjo" (kuingia), mfano halisi wa jinsi Sheng inavyochota maneno kutoka makabila ya Kenya.',
    reviewed: false,
    reviewerNote: 'No source found yet (searched December 2026).',
  },
  {
    id: 'sh-4',
    format: 'sheng_bluff',
    tier: 'kati',
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'pub', 'couples'],
    energies: ['lit', 'savage'],
    prompt: 'When someone says "Usigwaye, piga simu!", what does the Sheng verb "Kugwaya" mean?',
    englishPrompt: 'In Kenyan Sheng, what does the verb "Kugwaya" (or "Usigwaye") mean?',
    swahiliPrompt: 'Mtu akikwambia "Usigwaye!" kwenye Sheng, neno "Kugwaya" lina maana gani?',
    options: ['To lose your nerve', 'To lose your phone', 'To lose your way', 'To lose your temper'],
    swahiliOptions: ['Kuingiwa na woga', 'Kupoteza simu', 'Kupotea njia', 'Kukasirika'],
    correctIndex: 0,
    answer: 'To lose your nerve',
    swahiliAnswer: 'Kuingiwa na woga',
    culturalNote: 'Whether it’s approaching a crush or stepping up to karaoke after two drinks, "usigwaye" tells your friend not to fold.',
    swahiliCulturalNote: 'Ni himizo la mtaani la kutokata tamaa au kuingiwa na woga mbele ya changamoto.',
    reviewed: false,
    reviewerNote: 'Web-checked December 2026: en.wikipedia.org/wiki/Sheng_slang',
  },
  {
    id: 'sh-5',
    format: 'sheng_bluff',
    tier: 'ngumu',
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'pub'],
    energies: ['lit', 'savage'],
    prompt: 'Define the authentic Eastlands Sheng noun "Umoroto":',
    englishPrompt: 'What does the deep Kenyan Sheng word "Umoroto" describe?',
    swahiliPrompt: 'Kwenye Sheng halisi ya Eastlands, neno "Umoroto" linamaanisha nini?',
    options: ['Hard work and hustle', 'Street gossip', 'Bad luck', 'Empty promises'],
    swahiliOptions: ['Kazi ngumu na bidii', 'Umbea wa mtaani', 'Bahati mbaya', 'Ahadi za uongo'],
    correctIndex: 0,
    answer: 'Hard work and hustle',
    swahiliAnswer: 'Kazi ngumu na bidii',
    culturalNote: 'Derived playfully from "moto" (fire/heat)—someone staying on their "umoroto" is working nonstop to change their situation.',
    swahiliCulturalNote: 'Limetokana na "moto"—mtu aliye kwenye umoroto anachapa kazi bila kupumzika.',
    reviewed: false,
    reviewerNote: 'No source found yet (searched December 2026).',
  },
  {
    id: 'sh-6',
    format: 'sheng_bluff',
    tier: 'ngumu',
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'pub'],
    energies: ['lit', 'savage'],
    prompt: 'If a crew calls someone "Oteroh", what kind of person is he?',
    englishPrompt: 'In Nairobi Sheng, calling your friend an "Oteroh" means he is:',
    swahiliPrompt: 'Mtaani wakimuita kijana "Oteroh", wanamaanisha ni mtu wa aina gani?',
    options: ['A solid, dependable guy', 'A snitch', 'A show-off', 'A new guy in the estate'],
    swahiliOptions: ['Mtu wa kutegemewa', 'Msaliti', 'Mtu wa kujionyesha', 'Mgeni mtaani'],
    correctIndex: 0,
    answer: 'A solid, dependable guy',
    swahiliAnswer: 'Mtu wa kutegemewa',
    culturalNote: 'High praise in deep Sheng—an "Oteroh" delivers when it matters most and never lets the mbogi down.',
    swahiliCulturalNote: 'Hii ni sifa kubwa mtaani kwa mtu anayesimama imara na kuwaokoa wenzake wakati mgumu.',
    reviewed: false,
    reviewerNote: 'No source found yet (searched December 2026).',
  },
  {
    id: 'sh-7',
    format: 'sheng_bluff',
    tier: 'ngumu',
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'pub'],
    energies: ['lit', 'savage'],
    prompt: 'If someone dismisses a story as pure "Uduu", what are they calling it?',
    englishPrompt: 'In Nairobi street slang, calling something "Uduu" means it is:',
    swahiliPrompt: 'Mtu akisema jambo fulani ni "Uduu", anamaanisha ni nini?',
    options: ['Nonsense', 'Gossip', 'A secret', 'A joke'],
    swahiliOptions: ['Upuuzi', 'Umbea', 'Siri', 'Mzaha'],
    correctIndex: 0,
    answer: 'Nonsense',
    swahiliAnswer: 'Upuuzi',
    culturalNote: 'From shady deals to weak excuses for showing up two hours late, genuine Nairobians shut it down with one word: "Hizo ni uduu!"',
    swahiliCulturalNote: 'Kuanzia bidhaa bandia hadi visingizio dhaifu, mtaani hukatwa kwa neno moja tu: "Huo ni uduu!"',
    reviewed: false,
    reviewerNote: 'No source found yet (searched December 2026).',
  },
  {
    id: 'sh-8',
    format: 'sheng_bluff',
    tier: 'kati',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'couples'],
    energies: ['lit', 'savage'],
    prompt: 'What does the Sheng action word "Kusiaka" mean?',
    englishPrompt: 'When somebody shouts "Siaka!" in Kenyan Sheng, what are they telling you to do?',
    swahiliPrompt: 'Kwenye Sheng, mtu akipiga kelele "Siaka!" au "Kusiaka", maana yake ni ipi?',
    options: ['To run', 'To hide', 'To shout', 'To jump'],
    swahiliOptions: ['Kukimbia', 'Kujificha', 'Kupiga kelele', 'Kuruka'],
    correctIndex: 0,
    answer: 'To run',
    swahiliAnswer: 'Kukimbia',
    culturalNote: 'When trouble or a sudden downpour hits, nobody jogs gently—you "siaka" before getting caught.',
    swahiliCulturalNote: 'Mvua ikianza ghafla au hatari ikitokea, vijana hawatembei—wanasiaka.',
    reviewed: false,
    reviewerNote: 'No source found yet (searched December 2026).',
  },
  {
    id: 'sh-9',
    format: 'sheng_bluff',
    tier: 'kati',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'icebreaker', 'couples'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'When someone pauses mid-story and asks "Unadiglo?", what does "Diglo" mean?',
    englishPrompt: 'In Nairobi Sheng, asking "Unadiglo?" mid-conversation literally asks:',
    swahiliPrompt: 'Mtu akikatiza hadithi yake na kukuuliza "Unadiglo?", anakuuliza swali lipi?',
    options: ['Do you follow?', 'Do you agree?', 'Do you remember?', 'Do you promise?'],
    swahiliOptions: ['Unanielewa?', 'Unakubali?', 'Unakumbuka?', 'Unaahidi?'],
    correctIndex: 0,
    answer: 'Do you follow?',
    swahiliAnswer: 'Unanielewa?',
    culturalNote: 'Evolved from "do you dig?" into sleek Nairobi code—if someone finishes a wild point with "Unadiglo?", you nod like an insider.',
    swahiliCulturalNote: 'Neno hili la kisasa linapima kama mwenzako yuko pamoja nawe kwenye mazungumzo ya mtaa.',
    reviewed: false,
    reviewerNote: 'No source found yet (searched December 2026).',
  },
  {
    id: 'sh-10',
    format: 'sheng_bluff',
    tier: 'ngumu',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'couples', 'icebreaker'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'If someone introduces you as "chaji yangu toka enzi", what does "Chaji" mean in Sheng?',
    englishPrompt: 'What does "Chaji" mean?',
    swahiliPrompt: 'Kwenye Sheng ya mtaa, mtu akikuita "Chaji yangu toka enzi", neno "Chaji" linamaanisha nini?',
    options: ['A close friend', 'A cousin', 'A neighbour', 'A classmate'],
    swahiliOptions: ['Rafiki wa karibu', 'Binamu', 'Jirani', 'Mwanafunzi mwenzangu'],
    correctIndex: 0,
    answer: 'A close friend',
    swahiliAnswer: 'Rafiki wa karibu',
    culturalNote: 'Your "chaji" is your day-one friend, the one who has had your back for years. "Johnte ni chaji toka enzi."',
    swahiliCulturalNote: 'Chaji ni rafiki wa dhati wa tangu zamani. "Johnte ni chaji toka enzi."',
    reviewed: false,
    reviewerNote: 'Sourced from lughayangu.com/sheng/chaji.',
  },
  {
    id: 'sh-11',
    format: 'sheng_bluff',
    tier: 'kati',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'couples'],
    energies: ['lit', 'savage', 'chill'],
    prompt: 'When a friend says "Mi hupenda kuzoza kila weekendi", what does "Kuzoza" mean?',
    englishPrompt: 'In Nairobi Sheng, what are you doing when you decide to "Kuzoza" on the weekend?',
    swahiliPrompt: 'Rafiki akisema "Mi hupenda kuzoza kila weekendi", kitendo cha "Kuzoza" ni kipi?',
    options: ['To show off', 'To sleep in', 'To gossip', 'To gamble'],
    swahiliOptions: ['Kujionyesha', 'Kulala sana', 'Kupiga umbea', 'Kucheza kamari'],
    correctIndex: 0,
    answer: 'To show off',
    swahiliAnswer: 'Kujionyesha',
    culturalNote: 'Showing up freshly dressed or paying for the whole table? That is "kuzoza", pure weekend show-off.',
    swahiliCulturalNote: 'Kuzoza ni kuvaa vizuri, kutamba na kujionyesha mtaani.',
    reviewed: false,
    reviewerNote: 'Sourced from lughayangu.com/sheng/kuzoza.',
  },
  {
    id: 'sh-12',
    format: 'sheng_bluff',
    tier: 'kati',
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'pub', 'couples'],
    energies: ['lit', 'savage'],
    prompt: 'Define the Kenyan street Sheng noun "Mchaka":',
    englishPrompt: 'What does "Mchaka" mean?',
    swahiliPrompt: '"Mchaka" maana yake ni nini?',
    options: ['A bribe', 'A tip', 'A loan', 'A fine'],
    swahiliOptions: ['Hongo', 'Bakshishi', 'Mkopo', 'Faini'],
    correctIndex: 0,
    answer: 'A bribe',
    swahiliAnswer: 'Hongo',
    culturalNote: '"Mchaka" is a bribe, the same idea as "chai" or "kitu kidogo".',
    swahiliCulturalNote: 'Mchaka ni hongo, kama "chai" au "kitu kidogo".',
    reviewed: false,
    reviewerNote: 'Sourced from lughayangu.com/sheng/mchaka.',
  },
  {
    id: 'sh-13',
    format: 'sheng_bluff',
    tier: 'ngumu',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'couples'],
    energies: ['lit', 'savage'],
    prompt: 'If someone whispers "Alimuok chwaka!", what does "Chwaka" mean in Sheng?',
    englishPrompt: 'In Nairobi Sheng, what does "Chwaka" describe in "Alimuok chwaka"?',
    swahiliPrompt: 'Mtu akisema "Alimuok chwaka!", neno "Chwaka" lina maana gani?',
    options: ['Very fast', 'Very quietly', 'Very angry', 'Very late'],
    swahiliOptions: ['Kasi sana', 'Kimya kimya', 'Kwa hasira', 'Kuchelewa sana'],
    correctIndex: 0,
    answer: 'Very fast',
    swahiliAnswer: 'Kasi sana',
    culturalNote: 'When trouble starts or the matatu is pulling off, you move "chwaka": instantly.',
    swahiliCulturalNote: 'Hali ikichafuka au matatu ikiondoka, unachomoka chwaka, mara moja.',
    reviewed: false,
    reviewerNote: 'Sourced from lughayangu.com/sheng/chwaka.',
  },
  {
    id: 'sh-14',
    format: 'sheng_bluff',
    tier: 'ngumu',
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'pub'],
    energies: ['lit', 'savage'],
    prompt: 'In street Sheng, who is a "Gwangi"?',
    englishPrompt: 'What does "Gwangi" mean?',
    swahiliPrompt: 'Kwenye Sheng halisi ya mtaa, mtu anayeitwa "Gwangi" ni nani?',
    options: ['A thief', 'A watchman', 'A tout', 'A con artist'],
    swahiliOptions: ['Mwizi', 'Mlinzi', 'Manamba', 'Tapeli'],
    correctIndex: 0,
    answer: 'A thief',
    swahiliAnswer: 'Mwizi',
    culturalNote: 'Hold your phone tight at a crowded stage, or a "gwangi" will disappear with it.',
    swahiliCulturalNote: 'Shika simu yako vizuri penye msongamano, usikutane na gwangi.',
    reviewed: false,
    reviewerNote: 'Sourced from lughayangu.com/sheng/gwangi.',
  },
  {
    id: 'sh-15',
    format: 'sheng_bluff',
    tier: 'ngumu',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'icebreaker', 'couples'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'Somebody reads a wild text message and gasps "Riswa!". What does "Riswa" express?',
    englishPrompt: 'What does "Riswa!" mean?',
    swahiliPrompt: 'Mtu akisoma ujumbe wa kushangaza kisha akasema "Riswa!", neno hilo linaonyesha hisia gani?',
    options: ['Shock and disbelief', 'Joy and relief', 'Anger', 'Boredom'],
    swahiliOptions: ['Mshangao', 'Furaha na nafuu', 'Hasira', 'Uchovu'],
    correctIndex: 0,
    answer: 'Shock and disbelief',
    swahiliAnswer: 'Mshangao',
    culturalNote: 'Borrowed from the Kenyan exclamation "ashindwe/riswa!", urban Sheng turned it into an instant gasp when drama unfolds.',
    swahiliCulturalNote: 'Hutamkwa ghafla unaposikia kisa cha kushangaza.',
    reviewed: false,
    reviewerNote: 'Sourced from lughayangu.com/sheng/riswa.',
  },
  {
    id: 'sh-16',
    format: 'sheng_bluff',
    tier: 'ngumu',
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'pub'],
    energies: ['lit', 'savage'],
    prompt: 'If a street legend says "Sitambuangi maOrdinare, mi ni OG", who are "Ordinare"?',
    englishPrompt: 'What does "Ordinare" mean?',
    swahiliPrompt: 'Kwenye Sheng ya mtaa, "Ordinare" ni mtu wa aina gani?',
    options: ['A tough guy', 'A rich guy', 'A newcomer', 'A police informer'],
    swahiliOptions: ['Mtu mkali', 'Mtu tajiri', 'Mgeni', 'Mpelelezi wa polisi'],
    correctIndex: 0,
    answer: 'A tough guy',
    swahiliAnswer: 'Mtu mkali',
    culturalNote: 'Flipping the English word "ordinary" on its head, Nairobi Sheng turned "Ordinare" into a tough-acting street heavyweight.',
    swahiliCulturalNote: 'Ingawa linafanana na neno la Kiingereza "ordinary", kwenye Sheng linaashiria mbabe wa mtaa.',
    reviewed: false,
    reviewerNote: 'Sourced from lughayangu.com/sheng/ordinare.',
  },
  {
    id: 'sh-18',
    format: 'sheng_bluff',
    tier: 'kati',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'icebreaker', 'couples'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'When someone interrupts your excuse with "Hizo ni vako!", what is "Vako"?',
    englishPrompt: 'In Nairobi Sheng, what does "Vako" mean?',
    swahiliPrompt: 'Mtu akikatiza maelezo yako na kusema "Hizo ni vako!", neno "Vako" ni nini?',
    options: ['A lie', 'An excuse', 'An insult', 'A threat'],
    swahiliOptions: ['Uongo', 'Kisingizio', 'Tusi', 'Tishio'],
    correctIndex: 0,
    answer: 'A lie',
    swahiliAnswer: 'Uongo',
    culturalNote: 'Telling your boss "Niko kwa traffic Mombasa Road" while still in bed? That is pure "vako".',
    swahiliCulturalNote: 'Vako ni hadithi za kubuni na visingizio visivyo na ukweli.',
    reviewed: false,
    reviewerNote: 'Sourced from lughayangu.com Sheng vocabulary.',
  },
  {
    id: 'sh-20',
    format: 'sheng_bluff',
    tier: 'ngumu',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'couples'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'What does "Arbesa" mean?',
    englishPrompt: 'What does "Arbesa" mean?',
    swahiliPrompt: '"Arbesa" maana yake ni nini?',
    options: ['40 bob', '30 bob', '70 bob', '400 bob'],
    swahiliOptions: ['Bob 40', 'Bob 30', 'Bob 70', 'Bob 400'],
    correctIndex: 0,
    answer: '40 bob',
    swahiliAnswer: 'Bob 40',
    culturalNote: 'It comes from "arobaini" (forty), a classic matatu fare.',
    swahiliCulturalNote: 'Limetoka kwa "arobaini", nauli ya kawaida ya matatu.',
    reviewed: false,
    reviewerNote: 'Sourced from sheng.co.ke/kamusi (Arbesa).',
  },
  {
    id: 'sh-21',
    format: 'sheng_bluff',
    tier: 'ngumu',
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'pub'],
    energies: ['lit', 'savage'],
    prompt: 'What does "Usambwenya" mean?',
    englishPrompt: 'What does "Usambwenya" mean?',
    swahiliPrompt: '"Usambwenya" maana yake ni nini?',
    options: ['Being difficult for no reason', 'Being late on purpose', 'Being cheap with money', 'Being noisy in public'],
    swahiliOptions: ['Kuwa mgumu bila sababu', 'Kuchelewa makusudi', 'Kuwa bahili', 'Kupiga kelele hadharani'],
    correctIndex: 0,
    answer: 'Being difficult for no reason',
    swahiliAnswer: 'Kuwa mgumu bila sababu',
    culturalNote: 'When someone stalls a simple deal with petty drama, tell them "Wacha usambwenya!"',
    swahiliCulturalNote: 'Mtu akiharibu dili rahisi kwa ubishi mdogo, mwambie "Acha usambwenya!"',
    reviewed: false,
    reviewerNote: 'Sourced from sheng.co.ke/kamusi (Usambwenya).',
  },
  {
    id: 'sh-22',
    format: 'sheng_bluff',
    tier: 'ngumu',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'family'],
    energies: ['chill', 'lit'],
    prompt: 'What does "Ondole" mean?',
    englishPrompt: 'What does "Ondole" mean?',
    swahiliPrompt: '"Ondole" maana yake ni nini?',
    options: ['Kicking with your toes', 'Kicking with your heel', 'Kicking in the air', 'Kicking from the halfway line'],
    swahiliOptions: ['Kupiga mpira kwa vidole', 'Kupiga mpira kwa kisigino', 'Kupiga mpira hewani', 'Kupiga mpira kutoka katikati'],
    correctIndex: 0,
    answer: 'Kicking with your toes',
    swahiliAnswer: 'Kupiga mpira kwa vidole',
    culturalNote: 'Every dusty Kenyan estate pitch had that one striker tearing sneakers open with thunderous "ondole" toe-pokes!',
    swahiliCulturalNote: 'Kila uwanja wa mtaani ulikuwa na mchezaji aliyetoboa viatu kwa kupiga ondole kali langoni.',
    reviewed: false,
    reviewerNote: 'Sourced from sheng.co.ke/kamusi (Ondole).',
  },
  {
    id: 'sh-23',
    format: 'sheng_bluff',
    tier: 'ngumu',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'couples'],
    energies: ['chill', 'lit'],
    prompt: 'Your friend shouts "Wewe unang\'edhia nini?" What does "Ng\'edhia" mean?',
    englishPrompt: 'What does "Ng\'edhia" mean?',
    swahiliPrompt: 'Rafiki akikuuliza "Unang\'edhia nini?", kitendo cha "Ng\'edhia" kinamaanisha nini?',
    options: ['To stare blankly', 'To complain', 'To giggle', 'To eavesdrop'],
    swahiliOptions: ['Kukodoa macho', 'Kulalamika', 'Kuchekacheka', 'Kusikiliza kisiri'],
    correctIndex: 0,
    answer: 'To stare blankly',
    swahiliAnswer: 'Kukodoa macho',
    culturalNote: 'Staring blankly past the TV while your tea goes cold? You are deep in "ng\'edhia".',
    swahiliCulturalNote: 'Mtu akibung’aa na kupoteza umakini, anaambiwa aache ng\'edhia.',
    reviewed: false,
    reviewerNote: 'Sourced from sheng.co.ke/kamusi (Ng\'edhia).',
  },
  {
    id: 'sh-24',
    format: 'sheng_bluff',
    tier: 'ngumu',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'couples'],
    energies: ['chill', 'lit'],
    prompt: 'What does "Achwiti" mean?',
    englishPrompt: 'What does "Achwiti" mean?',
    swahiliPrompt: '"Achwiti" maana yake ni nini?',
    options: ['Three-quarter trousers', 'Skinny jeans', 'Baggy shorts', 'School uniform'],
    swahiliOptions: ['Suruali ya robo tatu', 'Jeans za kubana', 'Kaptura pana', 'Sare ya shule'],
    correctIndex: 0,
    answer: 'Three-quarter trousers',
    swahiliAnswer: 'Suruali ya robo tatu',
    culturalNote: 'Sunday estate chills were not complete without "achwiti" (three-quarter pants) and clean sneakers.',
    swahiliCulturalNote: 'Achwiti ni suruali za three-quarter zilizovuma sana mtaani.',
    reviewed: false,
    reviewerNote: 'Sourced from sheng.co.ke/kamusi (Achwiti).',
  },
  {
    id: 'sh-25',
    format: 'sheng_bluff',
    tier: 'kati',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'couples', 'icebreaker'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'If a friend groans "Nimepiga kiblanda mbaya!", what is a "Kiblanda" in Sheng?',
    englishPrompt: 'What does "Kiblanda" mean?',
    swahiliPrompt: 'Mtu akiguna "Nimepiga kiblanda!", neno "Kiblanda" kwenye Sheng linamaanisha nini?',
    options: ['A blunder', 'A lucky win', 'A long queue', 'A quick nap'],
    swahiliOptions: ['Kosa kubwa', 'Ushindi wa bahati', 'Foleni ndefu', 'Usingizi mfupi'],
    correctIndex: 0,
    answer: 'A blunder',
    swahiliAnswer: 'Kosa kubwa',
    culturalNote: 'Born from English "blunder" + Swahili prefix "ki-", "kiblanda" is what happens when you send a risky screenshot to the wrong WhatsApp group.',
    swahiliCulturalNote: 'Limetokana na neno la Kiingereza "blunder" likapewa ladha ya Kiswahili—kosa linalokutia matatani.',
    reviewed: false,
    reviewerNote: 'Sourced from sheng.co.ke/kamusi (Kiblanda).',
  },
  {
    id: 'sh-26',
    format: 'sheng_bluff',
    tier: 'kati',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'family'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'What does "Wangora" mean?',
    englishPrompt: 'If someone points at a vehicle and calls it a "Wangora" in Sheng, what is it?',
    swahiliPrompt: '"Wangora" maana yake ni nini?',
    options: ['An old car', 'A fast car', 'A stolen car', 'A police car'],
    swahiliOptions: ['Gari kuukuu', 'Gari la kasi', 'Gari la wizi', 'Gari la polisi'],
    correctIndex: 0,
    answer: 'An old car',
    swahiliAnswer: 'Gari kuukuu',
    culturalNote: 'A "ndai" or "moti" is a clean ride. A "wangora" is the old rattling car held together by prayer and wire.',
    swahiliCulturalNote: 'Ndai au moti ni gari safi. Wangora ni gari kuukuu ambalo bado linapambana.',
    reviewed: false,
    reviewerNote: 'Sourced from sheng.co.ke/kamusi (Wangora).',
  },
  {
    id: 'sh-27',
    format: 'sheng_bluff',
    tier: 'ngumu',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'family', 'couples'],
    energies: ['chill', 'lit'],
    prompt: 'What does "Ndao" mean?',
    englishPrompt: 'What does "Ndao" mean?',
    swahiliPrompt: '"Ndao" maana yake ni nini?',
    options: ['Mandazi', 'Chapati', 'Samosa', 'Bread'],
    swahiliOptions: ['Mandazi', 'Chapati', 'Sambusa', 'Mkate'],
    correctIndex: 0,
    answer: 'Mandazi',
    swahiliAnswer: 'Mandazi',
    culturalNote: 'Call them "ndao", "KDF" or "mahamri": nothing goes with strong chai like hot mandazi.',
    swahiliCulturalNote: 'Ndao ni jina la mtaani la mandazi, rafiki wa chai ya asubuhi.',
    reviewed: false,
    reviewerNote: 'Sourced from sheng.co.ke/kamusi (Ndao).',
  },
  {
    id: 'sh-28',
    format: 'sheng_bluff',
    tier: 'rahisi',
    easinessScore: 5,
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'family', 'couples', 'icebreaker'],
    energies: ['chill', 'lit'],
    prompt: 'When someone texts "Mbogi yangu inakuom!", who are they bringing with them?',
    englishPrompt: 'What does "Mbogi" mean?',
    swahiliPrompt: 'Mtu akituma ujumbe "Mbogi yangu inakuom!", neno "Mbogi" linamaanisha nini?',
    options: ['My crew', 'My family', 'My girlfriend', 'My boss'],
    swahiliOptions: ['Kundi langu', 'Familia yangu', 'Mpenzi wangu', 'Mkubwa wangu'],
    correctIndex: 0,
    answer: 'My crew',
    swahiliAnswer: 'Kundi langu',
    culturalNote: 'Made famous by the Gengetone crew Mbogi Genje. Wherever you roll deep, that is your "mbogi".',
    swahiliCulturalNote: 'Neno maarufu kupitia muziki wa Gengetone: mbogi ni genge au marafiki wako wa karibu.',
    reviewed: false,
    reviewerNote: 'Sourced from lughayangu.com/sheng/mbogi.',
  },
  {
    id: 'sh-29',
    format: 'sheng_bluff',
    tier: 'rahisi',
    easinessScore: 5,
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'family', 'couples', 'icebreaker'],
    energies: ['chill', 'lit'],
    prompt: 'Every December in Kenya, families pack the boot to head to "Ocha". Where is Ocha?',
    englishPrompt: 'What does "Ocha" mean?',
    swahiliPrompt: '"Ocha" maana yake ni nini?',
    options: ['Upcountry', 'The coast', 'Town', 'School'],
    swahiliOptions: ['Mashambani', 'Pwani', 'Mjini', 'Shuleni'],
    correctIndex: 0,
    answer: 'Upcountry',
    swahiliAnswer: 'Mashambani',
    culturalNote: 'Same as "ushago": "ocha" is upcountry, where the traffic ends and the milk comes straight from the shamba.',
    swahiliCulturalNote: 'Ocha ni kijijini au nyumbani kwa wazazi, nje ya mji.',
    reviewed: false,
    reviewerNote: 'Sourced from sheng.co.ke/kamusi (Ocha).',
  },
  {
    id: 'sh-30',
    format: 'sheng_bluff',
    tier: 'rahisi',
    easinessScore: 5,
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'couples'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'What does "Tei" mean?',
    englishPrompt: 'In Kenyan street Sheng, what is "Tei"?',
    swahiliPrompt: '"Tei" maana yake ni nini?',
    options: ['Alcohol', 'Tea', 'Soda', 'Soup'],
    swahiliOptions: ['Pombe', 'Chai', 'Soda', 'Supu'],
    correctIndex: 0,
    answer: 'Alcohol',
    swahiliAnswer: 'Pombe',
    culturalNote: 'Also called "maji" or "gede". Every weekend group chat knows "kuna tei".',
    swahiliCulturalNote: 'Tei ni pombe, pia huitwa "maji" au "gede".',
    reviewed: false,
    reviewerNote: 'Sourced from lughayangu.com/sheng/tei.',
  },
  {
    id: 'sh-31',
    format: 'sheng_bluff',
    tier: 'rahisi',
    easinessScore: 5,
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'couples'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'When someone whispers "Kuna Sanse mbele!", who just appeared down the road?',
    englishPrompt: 'What does "Sanse" mean?',
    swahiliPrompt: '"Sanse" maana yake ni nini?',
    options: ['Police', 'Thieves', 'Hawkers', 'Touts'],
    swahiliOptions: ['Polisi', 'Wezi', 'Wachuuzi', 'Manamba'],
    correctIndex: 0,
    answer: 'Police',
    swahiliAnswer: 'Polisi',
    culturalNote: 'Everyday Sheng ("Masanse wamefika"), often swapped with "karao" or "mbang\'a".',
    swahiliCulturalNote: 'Jina la kawaida sana la mtaani kwa askari polisi, sawa na "karao".',
    reviewed: false,
    reviewerNote: 'Sourced from sheng.co.ke/kamusi (Sanse).',
  },
  {
    id: 'sh-32',
    format: 'sheng_bluff',
    tier: 'rahisi',
    easinessScore: 5,
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'family', 'couples'],
    energies: ['chill', 'lit'],
    prompt: 'If a friend says "Niko kwa hao saa hii", where are they?',
    englishPrompt: 'What does "Hao" mean?',
    swahiliPrompt: 'Rafiki akisema "Niko kwa hao saa hii", neno "Hao" linamaanisha wapi?',
    options: ['At home', 'At work', 'In town', 'At school'],
    swahiliOptions: ['Nyumbani', 'Kazini', 'Mjini', 'Shuleni'],
    correctIndex: 0,
    answer: 'At home',
    swahiliAnswer: 'Nyumbani',
    culturalNote: 'Clipped straight from the English word "house"—"hao" is one of the very first Sheng nouns every Kenyan learns.',
    swahiliCulturalNote: 'Limefupishwa moja kwa moja kutoka neno "house"—ni kati ya maneno mepesi zaidi ya Sheng ya kila siku.',
    reviewed: false,
    reviewerNote: 'Sourced from lughayangu.com/sheng/hao.',
  },
  {
    id: 'sh-33',
    format: 'sheng_bluff',
    tier: 'rahisi',
    easinessScore: 5,
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'family', 'couples'],
    energies: ['chill', 'lit'],
    prompt: 'Someone sighs "Ubao inanipiga sana leo!" What are they feeling right now?',
    englishPrompt: 'What does "Ubao" mean?',
    swahiliPrompt: '"Ubao" maana yake ni nini?',
    options: ['Hunger', 'Tiredness', 'Cold', 'Boredom'],
    swahiliOptions: ['Njaa', 'Uchovu', 'Baridi', 'Upweke'],
    correctIndex: 0,
    answer: 'Hunger',
    swahiliAnswer: 'Njaa',
    culturalNote: 'From "ubao" (a flat plank): your stomach is as flat as a board. Time to hit the kibanda.',
    swahiliCulturalNote: 'Tumbo likiwa tupu kama ubao, ubao imekushika. Ni muda wa kibanda.',
    reviewed: false,
    reviewerNote: 'Sourced from sheng.co.ke/kamusi (Ubao).',
  },
  {
    id: 'sh-34',
    format: 'sheng_bluff',
    tier: 'rahisi',
    easinessScore: 4,
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'couples', 'icebreaker'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'When the squad hails somebody as a certified "Bazu", what does the title mean?',
    englishPrompt: 'What does "Bazu" mean?',
    swahiliPrompt: '"Bazu" maana yake ni nini?',
    options: ['A boss', 'A friend', 'A joker', 'A teacher'],
    swahiliOptions: ['Mkubwa', 'Rafiki', 'Mcheshi', 'Mwalimu'],
    correctIndex: 0,
    answer: 'A boss',
    swahiliAnswer: 'Mkubwa',
    culturalNote: 'Often paired with "bazenga": a "bazu" is the boss, the one with authority and effortless style. "Mimi ni bazu."',
    swahiliCulturalNote: 'Bazu ni kinara au mwamba wa kundi. "Mimi ni bazu."',
    reviewed: false,
    reviewerNote: 'Sourced from lughayangu.com/sheng/bazu.',
  },
  {
    id: 'sh-35',
    format: 'sheng_bluff',
    tier: 'rahisi',
    easinessScore: 4,
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'couples'],
    energies: ['chill', 'lit'],
    prompt: 'At a house party, someone begs the DJ: "Cheza ile Doba ya jana!" What is a "Doba"?',
    englishPrompt: 'What does "Doba" mean?',
    swahiliPrompt: 'Kwenye sherehe, mtu akiomba "Cheza ile Doba ya jana!", neno "Doba" ni nini?',
    options: ['A song', 'A dance', 'A film', 'A game'],
    swahiliOptions: ['Wimbo', 'Densi', 'Filamu', 'Mchezo'],
    correctIndex: 0,
    answer: 'A song',
    swahiliAnswer: 'Wimbo',
    culturalNote: '"Cheza ile doba ya jana." In Kenyan nightlife a hot track is a "doba" or a "ngoma".',
    swahiliCulturalNote: 'Mtaani na klabuni, wimbo unaovuma huitwa doba au ngoma.',
    reviewed: false,
    reviewerNote: 'Sourced from lughayangu.com/sheng/doba.',
  },
  {
    id: 'sh-36',
    format: 'sheng_bluff',
    tier: 'kati',
    easinessScore: 4,
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'family', 'couples'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'What does "Mwakenya" mean?',
    englishPrompt: 'What does "Mwakenya" mean?',
    swahiliPrompt: '"Mwakenya" maana yake ni nini?',
    options: ['Exam cheat notes', 'A leaked exam paper', 'A school report card', 'A forged fee receipt'],
    swahiliOptions: ['Vikaratasi vya kuibia mtihani', 'Mtihani uliovuja', 'Ripoti ya shule', 'Risiti feki ya karo'],
    correctIndex: 0,
    answer: 'Exam cheat notes',
    swahiliAnswer: 'Vikaratasi vya kuibia mtihani',
    culturalNote: 'Named after 1980s underground pamphlets—Kenyan students adopted "Mwakenya" for tiny folded cheat sheets tucked inside pockets or rulers.',
    swahiliCulturalNote: 'Jina la karatasi ndogo za siri ambazo wanafunzi huficha siku ya mtihani.',
    reviewed: false,
    reviewerNote: 'Sourced from sheng.co.ke/kamusi (Mwakenya).',
  },
  {
    id: 'sh-37',
    format: 'sheng_bluff',
    tier: 'kati',
    easinessScore: 4,
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'couples'],
    energies: ['chill', 'lit'],
    prompt: 'What does "Ngepa" mean?',
    englishPrompt: 'What does "Ngepa" mean?',
    swahiliPrompt: '"Ngepa" maana yake ni nini?',
    options: ['A cap', 'A belt', 'A jacket', 'A pair of socks'],
    swahiliOptions: ['Kofia', 'Mshipi', 'Jaketi', 'Soksi'],
    correctIndex: 0,
    answer: 'A cap',
    swahiliAnswer: 'Kofia',
    culturalNote: 'No street outfit is complete without the right "ngepa" (cap), tilted just so.',
    swahiliCulturalNote: 'Ngepa ni kofia ya mbele inayokamilisha vazi la mtaa.',
    reviewed: false,
    reviewerNote: 'Sourced from sheng.co.ke/kamusi (Ngepa).',
  },
  {
    id: 'sh-38',
    format: 'sheng_bluff',
    tier: 'rahisi',
    easinessScore: 4,
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'family', 'couples'],
    energies: ['chill', 'lit'],
    prompt: 'When the DJ shouts "Kila mtu abanjuke!", what does the Sheng verb "Banjuka" mean?',
    englishPrompt: 'What does "Banjuka" mean?',
    swahiliPrompt: '"Banjuka" maana yake ni nini?',
    options: ['To dance', 'To sing', 'To clap', 'To sit down'],
    swahiliOptions: ['Kucheza densi', 'Kuimba', 'Kupiga makofi', 'Kuketi'],
    correctIndex: 0,
    answer: 'To dance',
    swahiliAnswer: 'Kucheza densi',
    culturalNote: 'Made famous by DNA’s hit "Banjuka": the call to hit the dance floor.',
    swahiliCulturalNote: 'Ilivuma kupitia wimbo wa DNA "Banjuka": banjuka ni kucheza bila kujizuia.',
    reviewed: false,
    reviewerNote: 'Sourced from sheng.co.ke/kamusi (Banjuka).',
  },
  {
    id: 'sh-39',
    format: 'sheng_bluff',
    tier: 'kati',
    easinessScore: 4,
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'couples'],
    energies: ['lit', 'savage', 'chill'],
    prompt: 'Someone texts "Kuna ngori mtaani, chunga sana." What does "Ngori" mean?',
    englishPrompt: 'What does "Ngori" mean?',
    swahiliPrompt: 'Mtu akikuonya "Kuna ngori mbele!", neno "Ngori" linamaanisha nini?',
    options: ['Trouble', 'A party', 'A blackout', 'A police patrol'],
    swahiliOptions: ['Matata', 'Sherehe', 'Stima kupotea', 'Doria ya polisi'],
    correctIndex: 0,
    answer: 'Trouble',
    swahiliAnswer: 'Matata',
    culturalNote: '"Ngori" means trouble, as in "zua ngori". It is also used for anything very strong or intense.',
    swahiliCulturalNote: 'Ngori ni balaa au shida, pia kitu kikali kupita kiasi.',
    reviewed: false,
    reviewerNote: 'Sourced from sheng.co.ke/kamusi (Ngori).',
  },
  {
    id: 'sh-40',
    format: 'sheng_bluff',
    tier: 'kati',
    easinessScore: 3,
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'couples'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'If a friend says "Amenilenga kwa WhatsApp wiki mzima", what does "Kulenga" mean?',
    englishPrompt: 'What does "Kulenga" mean?',
    swahiliPrompt: '"Kulenga" maana yake ni nini?',
    options: ['To ignore someone', 'To insult someone', 'To beg someone', 'To block someone'],
    swahiliOptions: ['Kumpuuza mtu', 'Kumtukana mtu', 'Kumsihi mtu', 'Kumzuia mtu'],
    correctIndex: 0,
    answer: 'To ignore someone',
    swahiliAnswer: 'Kumpuuza mtu',
    culturalNote: 'Flipping Swahili "kulenga" (to aim), Kenyan Sheng uses it for looking straight past someone or leaving messages on read!',
    swahiliCulturalNote: 'Tofauti na Kiswahili sanifu (kulenga shabaha), mtaani "kulenga" ni kupuuza mtu.',
    reviewed: false,
    reviewerNote: 'Sourced from sheng.co.ke/kamusi (Kulenga).',
  },
  {
    id: 'sh-41',
    format: 'sheng_bluff',
    tier: 'kati',
    easinessScore: 3,
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'couples'],
    energies: ['lit', 'savage', 'chill'],
    prompt: 'When the crew huddles up and asks "Rieng ni gani leo?", what is a "Rieng"?',
    englishPrompt: 'What does "Rieng" mean?',
    swahiliPrompt: 'Kikosini watu wakiulizana "Rieng ni gani?", neno "Rieng" linamaanisha nini?',
    options: ['The plan', 'The problem', 'The gossip', 'The budget'],
    swahiliOptions: ['Mpango', 'Tatizo', 'Umbea', 'Bajeti'],
    correctIndex: 0,
    answer: 'The plan',
    swahiliAnswer: 'Mpango',
    culturalNote: 'Also spelt "riang" ("Mi ndo oteroh kwa hii riang"): the game, the plan, the hustle.',
    swahiliCulturalNote: 'Rieng ni mpango wa kazi, dili au mbinu ya mjini.',
    reviewed: false,
    reviewerNote: 'Sourced from sheng.co.ke/kamusi (Rieng).',
  },
  {
    id: 'sh-42',
    format: 'sheng_bluff',
    tier: 'kati',
    easinessScore: 3,
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'couples', 'icebreaker'],
    energies: ['chill', 'lit'],
    prompt: 'Somebody greets you "Rada?" and you answer "Shavaa!" What does "Shavaa" mean?',
    englishPrompt: 'What does "Shavaa" mean?',
    swahiliPrompt: '"Shavaa" maana yake ni nini?',
    options: ['All good', 'I am broke', 'I am late', 'Not today'],
    swahiliOptions: ['Kila kitu shwari', 'Sina pesa', 'Nimechelewa', 'Si leo'],
    correctIndex: 0,
    answer: 'All good',
    swahiliAnswer: 'Kila kitu shwari',
    culturalNote: '"Rada?" "Shavaa." Short and cool.',
    swahiliCulturalNote: 'Jibu fupi la kijanja lenye maana ya "mambo yako sawa".',
    reviewed: false,
    reviewerNote: 'Sourced from lughayangu.com/sheng/shavaa.',
  },
  {
    id: 'sh-43',
    format: 'sheng_bluff',
    tier: 'kati',
    easinessScore: 3,
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'couples'],
    energies: ['chill', 'lit'],
    prompt: 'What does "Wera" mean?',
    englishPrompt: 'What does "Wera" mean?',
    swahiliPrompt: '"Wera" maana yake ni nini?',
    options: ['Work', 'Food', 'Sleep', 'Money'],
    swahiliOptions: ['Kazi', 'Chakula', 'Usingizi', 'Pesa'],
    correctIndex: 0,
    answer: 'Work',
    swahiliAnswer: 'Kazi',
    culturalNote: 'From the Kikuyu word "wĩra" (work), now everyday Sheng for your job or hustle.',
    swahiliCulturalNote: 'Limetoka kwa neno la Kikuyu "wĩra" na linamaanisha kazi.',
    reviewed: false,
    reviewerNote: 'Sourced from sheng.co.ke/kamusi (Wera).',
  },
  {
    id: 'sh-44',
    format: 'sheng_bluff',
    tier: 'kati',
    easinessScore: 3,
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'couples'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'What does "Njaro" mean?',
    englishPrompt: 'What does "Njaro" mean?',
    swahiliPrompt: '"Njaro" maana yake ni nini?',
    options: ['Style', 'Courage', 'Laziness', 'Luck'],
    swahiliOptions: ['Mtindo', 'Ujasiri', 'Uvivu', 'Bahati'],
    correctIndex: 0,
    answer: 'Style',
    swahiliAnswer: 'Mtindo',
    culturalNote: 'Your "njaro" is your style, pose and signature moves. "Njaro zake ni za uduu" means his style is fake.',
    swahiliCulturalNote: 'Njaro ni pozi, tabia au mbinu zako za kipekee.',
    reviewed: false,
    reviewerNote: 'Sourced from sheng.co.ke/kamusi (Njaro).',
  },
  {
    id: 'sh-45',
    format: 'sheng_bluff',
    tier: 'ngumu',
    easinessScore: 2,
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'pub'],
    energies: ['lit', 'savage'],
    prompt: 'Somebody spots a tycoon at the lounge and whispers "Ako na packe mbaya!" What is "Packe"?',
    englishPrompt: 'What does "Packe" mean?',
    swahiliPrompt: '"Packe" maana yake ni nini?',
    options: ['Money', 'Phones', 'Car keys', 'Friends in power'],
    swahiliOptions: ['Pesa', 'Simu', 'Funguo za gari', 'Marafiki wenye uwezo'],
    correctIndex: 0,
    answer: 'Money',
    swahiliAnswer: 'Pesa',
    culturalNote: 'Also called "ganji" or "kichele". If someone’s pockets are heavy with notes, they are holding "packe".',
    swahiliCulturalNote: 'Packe ni pesa nyingi mfukoni, sawa na "ganji".',
    reviewed: false,
    reviewerNote: 'Sourced from lughayangu.com/sheng/packe.',
  },
  {
    id: 'sh-46',
    format: 'sheng_bluff',
    tier: 'ngumu',
    easinessScore: 2,
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'couples'],
    energies: ['lit', 'savage'],
    prompt: 'What does "Pandisia" mean?',
    englishPrompt: 'What does "Pandisia" mean?',
    swahiliPrompt: '"Pandisia" maana yake ni nini?',
    options: ['To trick someone', 'To praise someone', 'To pay for someone', 'To wake someone up'],
    swahiliOptions: ['Kumdanganya mtu', 'Kumsifu mtu', 'Kumlipia mtu', 'Kumwamsha mtu'],
    correctIndex: 0,
    answer: 'To trick someone',
    swahiliAnswer: 'Kumdanganya mtu',
    culturalNote: 'If a vendor charges you double or a friend spins a smooth excuse, they tried to "pandisia" you.',
    swahiliCulturalNote: 'Kupandisia ni kumchezea mtu ujanja au kumdanganya kwa maneno matamu.',
    reviewed: false,
    reviewerNote: 'Sourced from sheng.co.ke/kamusi (Pandisia).',
  },
  {
    id: 'sh-48',
    format: 'sheng_bluff',
    tier: 'ngumu',
    easinessScore: 2,
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'family'],
    energies: ['chill', 'lit'],
    prompt: 'What does "Mchengo" mean?',
    englishPrompt: 'What does "Mchengo" mean?',
    swahiliPrompt: '"Mchengo" maana yake ni nini?',
    options: ['Rice', 'Beans', 'Githeri', 'Cabbage'],
    swahiliOptions: ['Wali', 'Maharagwe', 'Githeri', 'Kabeji'],
    correctIndex: 0,
    answer: 'Rice',
    swahiliAnswer: 'Wali',
    culturalNote: 'A twist on "mchele". In boarding school and estates, rice is "mchengo".',
    swahiliCulturalNote: 'Limetoka kwa "mchele". Shuleni na mtaani, wali huitwa mchengo.',
    reviewed: false,
    reviewerNote: 'Sourced from sheng.co.ke/kamusi (Mchengo).',
  },
  {
    id: 'sh-49',
    format: 'sheng_bluff',
    tier: 'ngumu',
    easinessScore: 1,
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'pub'],
    energies: ['lit', 'savage'],
    prompt: 'What does "Fyam" mean?',
    englishPrompt: 'What does "Fyam" mean?',
    swahiliPrompt: '"Fyam" maana yake ni nini?',
    options: ['A chaotic situation', 'A quiet evening', 'A sure deal', 'An empty wallet'],
    swahiliOptions: ['Hali ya vurugu', 'Jioni tulivu', 'Dili la uhakika', 'Mfuko mtupu'],
    correctIndex: 0,
    answer: 'A chaotic situation',
    swahiliAnswer: 'Hali ya vurugu',
    culturalNote: 'When traffic locks up, bills pile up and drama starts all at once: "kumefyam".',
    swahiliCulturalNote: 'Mambo yakichacha ghafla au vurugu zikizuka, hali imefyam.',
    reviewed: false,
    reviewerNote: 'Sourced from sheng.co.ke/kamusi (Fyam).',
  },
  {
    id: 'sh-50',
    format: 'sheng_bluff',
    tier: 'ngumu',
    easinessScore: 1,
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'pub'],
    energies: ['lit', 'savage'],
    prompt: 'What does "Kugunaguna" mean?',
    englishPrompt: 'What does "Kugunaguna" mean?',
    swahiliPrompt: '"Kugunaguna" maana yake ni nini?',
    options: ['To snitch', 'To chew loudly', 'To beg', 'To sulk'],
    swahiliOptions: ['Kusengenya na kuripoti wengine', 'Kutafuna kwa kelele', 'Kuombaomba', 'Kununa'],
    correctIndex: 0,
    answer: 'To snitch',
    swahiliAnswer: 'Kusengenya na kuripoti wengine',
    culturalNote: 'From the Swahili "kuguna" (to mutter). A "kugunaguna" habit is snitching, and nobody trusts it.',
    swahiliCulturalNote: 'Tabia ya umbea na kuchongea wengine kwa wakubwa.',
    reviewed: false,
    reviewerNote: 'Sourced from sheng.co.ke/kamusi (Kugunaguna).',
  },

  // ========================
  // 3. KCPE & KCSE REVENGE (Challenging Exam Questions & Close Distractors)
  // ========================
  {
    id: 'kc-1',
    format: 'kcpe_revenge',
    tier: 'ngumu',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'family', 'pub', 'couples'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'KCSE Biology Trap: Which blood vessel carries oxygenated blood directly FROM the lungs back to the heart’s left atrium?',
    englishPrompt: 'KCSE Biology Flashback: Which major blood vessel delivers freshly oxygenated blood from the lungs into the heart?',
    swahiliPrompt: 'Mtihani wa KCSE Biolojia: Ni mshipa upi wa damu unaobeba damu yenye oksijeni kutoka mapafuni kuingia moyoni?',
    options: [
      'Pulmonary vein',
      'Pulmonary artery',
      'Aorta',
      'Superior vena cava',
    ],
    swahiliOptions: [
      'Mshipa wa vena ya mapafu (Pulmonary vein)',
      'Mshipa wa ateri ya mapafu (Pulmonary artery)',
      'Mshipa wa Aota (Aorta)',
      'Vena kava ya juu (Superior vena cava)',
    ],
    correctIndex: 0,
    answer: 'Pulmonary vein',
    swahiliAnswer: 'Mshipa wa vena ya mapafu (Pulmonary vein)',
    culturalNote: 'The classic Form 2 biology trap: arteries normally carry oxygenated blood, EXCEPT the pulmonary artery—while the pulmonary vein returns oxygen-rich blood to the heart.',
    swahiliCulturalNote: 'Mtego wa kidato cha pili: mishipa ya vena kwa kawaida hubeba damu isiyo na oksijeni, ISIPOKUWA vena ya mapafu.',
    reviewed: false,
    reviewerNote: 'Standard textbook fact; not looked up online.',
  },
  {
    id: 'kc-2',
    format: 'kcpe_revenge',
    tier: 'ngumu',
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'pub'],
    energies: ['lit', 'savage'],
    prompt: 'KCSE History: Between December 1963 and December 1964, who served as Kenya’s ONLY Governor-General alongside Prime Minister Jomo Kenyatta?',
    englishPrompt: 'Kenyan History: Who was Kenya’s sole Governor-General between Independence (Dec 1963) and becoming a Republic (Dec 1964)?',
    swahiliPrompt: 'Historia ya Kenya KCSE: Kati ya Desemba 1963 na Desemba 1964, ni nani aliyekuwa Gavana Mkuu wa pekee wa Kenya?',
    options: [
      'Malcolm MacDonald',
      'Sir Evelyn Baring',
      'Sir Patrick Renison',
      'Charles Njonjo',
    ],
    swahiliOptions: [
      'Malcolm MacDonald',
      'Sir Evelyn Baring',
      'Sir Patrick Renison',
      'Charles Njonjo',
    ],
    correctIndex: 0,
    answer: 'Malcolm MacDonald',
    swahiliAnswer: 'Malcolm MacDonald',
    culturalNote: 'Evelyn Baring and Patrick Renison were earlier colonial governors. Malcolm MacDonald came last, saw Kenya through to independence and stayed on as Governor-General until the Republic.',
    swahiliCulturalNote: 'Kabla ya Kenya kuwa Jamhuri mwaka 1964, Malcolm MacDonald alihudumu kama Gavana Mkuu chini ya Malkia huku Kenyatta akiwa Waziri Mkuu.',
    reviewed: false,
    reviewerNote: 'Web-checked December 2026: en.wikipedia.org/wiki/Dominion_of_Kenya',
  },
  {
    id: 'kc-3',
    format: 'kcpe_revenge',
    tier: 'ngumu',
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'family', 'pub'],
    energies: ['lit', 'savage'],
    prompt: 'Most of the water flowing into Lake Turkana comes from which river?',
    englishPrompt: 'Most of the water flowing into Lake Turkana comes from which river?',
    swahiliPrompt: 'Maji mengi yanayoingia Ziwa Turkana hutoka mto upi?',
    options: ['Omo', 'Turkwel', 'Kerio', 'Ewaso Ng’iro'],
    swahiliOptions: ['Omo', 'Turkwel', 'Kerio', 'Ewaso Ng’iro'],
    correctIndex: 0,
    answer: 'Omo',
    swahiliAnswer: 'Omo',
    culturalNote: 'While Turkwel and Kerio feed Lake Turkana from the Kenyan side, the mighty Omo River pouring south from the Ethiopian highlands supplies the overwhelming majority.',
    swahiliCulturalNote: 'Ingawa mito ya Turkwel na Kerio inaingia kutokea Kenya, Mto Omo kutoka milima ya Ethiopia ndio mlishaji mkuu wa Ziwa Turkana.',
    reviewed: false,
    reviewerNote: 'Web-checked December 2026: en.wikipedia.org/wiki/Lake_Turkana',
  },
  {
    id: 'kc-4',
    format: 'kcpe_revenge',
    tier: 'kati',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'family', 'pub', 'couples'],
    energies: ['chill', 'lit'],
    prompt: 'KCSE Literature: Which Kenyan novelist wrote the beloved setbook "The River and the Source", beginning with Akoko in Yimbo?',
    englishPrompt: 'Kenyan Literature: Which pioneering Kenyan author wrote the setbook classic "The River and the Source"?',
    swahiliPrompt: 'Fasihi ya KCSE: Ni mwandishi yupi wa Kenya aliyeandika riwaya maarufu ya "The River and the Source"?',
    options: [
      'Margaret Ogola',
      'Grace Ogot',
      'Marjorie Oludhe Macgoye',
      'Rebecca Njau',
    ],
    swahiliOptions: [
      'Margaret Ogola',
      'Grace Ogot',
      'Marjorie Oludhe Macgoye',
      'Rebecca Njau',
    ],
    correctIndex: 0,
    answer: 'Margaret Ogola',
    swahiliAnswer: 'Margaret Ogola',
    culturalNote: 'Dr. Margaret Ogola’s 1994 novel won the 1995 Commonwealth Writers’ Prize for Best First Book in the Africa region. Grace Ogot wrote "The Promised Land" and Marjorie Macgoye wrote "Coming to Birth".',
    swahiliCulturalNote: 'Dk. Margaret Ogola aliandika kisa cha Akoko na vizazi vyake (1994), huku Grace Ogot na Marjorie Macgoye wakiwa waandishi wenzake mashuhuri.',
    reviewed: false,
    reviewerNote: 'Web-checked December 2026: en.wikipedia.org/wiki/Margaret_Ogola',
  },
  {
    id: 'kc-5',
    format: 'kcpe_revenge',
    tier: 'kati',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'family', 'pub'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'KCSE Agriculture & Chemistry: On bags of Kenyan NPK planting fertiliser, which element does the "K" represent?',
    englishPrompt: 'Chemistry Flashback: In standard NPK farm fertiliser, what chemical element does the symbol "K" represent?',
    swahiliPrompt: 'Kemia na Kilimo KCSE: Kwenye mifuko ya mbolea ya NPK, herufi "K" inawakilisha elementi gani ya kemikali?',
    options: ['Potassium', 'Phosphorus', 'Calcium', 'Krypton'],
    swahiliOptions: ['Potasiamu', 'Fosforasi', 'Kalsiamu', 'Kriptoni'],
    correctIndex: 0,
    answer: 'Potassium',
    swahiliAnswer: 'Potasiamu',
    culturalNote: 'Nitrogen (N), Phosphorus (P), and Potassium (K, from Latin "kalium")—one of the most frequently missed Chemistry vs. Agriculture crossover questions.',
    swahiliCulturalNote: 'Naitrojeni (N), Fosforasi (P) na Potasiamu (K kutoka Kilatini "kalium") ndio mchanganyiko mkuu wa mbolea ya NPK.',
    reviewed: false,
    reviewerNote: 'Standard textbook fact; not looked up online.',
  },
  {
    id: 'kc-6',
    format: 'kcpe_revenge',
    tier: 'ngumu',
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'family', 'pub'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'Sarufi ya KCSE Kiswahili: Neno "ukuta" liko katika ngeli ipi, na wingi wake sahihi ni upi?',
    englishPrompt: 'KCSE Kiswahili Grammar: What is the correct plural form and noun class (ngeli) of the Swahili word "ukuta" (wall)?',
    swahiliPrompt: 'Sarufi ya KCSE: Neno "ukuta" liko katika ngeli ipi na wingi wake sahihi ni upi?',
    options: [
      'Kuta — ngeli ya U-ZI',
      'Makuta — ngeli ya U-YA',
      'Mikuta — ngeli ya U-I',
      'Ukuta — ngeli ya I-ZI',
    ],
    swahiliOptions: [
      'Kuta — ngeli ya U-ZI',
      'Makuta — ngeli ya U-YA',
      'Mikuta — ngeli ya U-I',
      'Ukuta — ngeli ya I-ZI',
    ],
    correctIndex: 0,
    answer: 'Kuta — ngeli ya U-ZI',
    swahiliAnswer: 'Kuta — ngeli ya U-ZI',
    culturalNote: 'A classic KCSE Paper 2 trap: "ukuta huu" becomes "kuta hizi" (U-ZI), just like "ufagio / fagio" and "uzi / nyuzi".',
    swahiliCulturalNote: 'Mtego wa Karatasi ya Pili: umoja ni "ukuta huu umeanguka", wingi ni "kuta hizi zimeanguka" (ngeli ya U-ZI).',
    reviewed: false,
    reviewerNote: 'Kiswahili grammar; needs a Kiswahili teacher, no source looked up.',
  },
  {
    id: 'kc-7',
    format: 'kcpe_revenge',
    tier: 'ngumu',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub'],
    energies: ['lit', 'savage'],
    prompt: 'Katiba ya Kenya 2010: Ili mgombea wa urais ashinde duru ya kwanza, anahitaji 50%+1 ya kura zote NA angalau asilimia 25 katika kaunti ngapi?',
    englishPrompt: '2010 Kenyan Constitution: Besides winning 50% + 1 of national votes, a presidential winner must score at least 25% in how many counties?',
    swahiliPrompt: 'Katiba ya Kenya 2010: Ili kushinda urais duru ya kwanza, mshindi sharti apate 50%+1 na angalau 25% ya kura katika kaunti ngapi?',
    options: [
      '24 counties',
      '23 counties',
      '25 counties',
      '32 counties',
    ],
    swahiliOptions: [
      'Kaunti 24',
      'Kaunti 23',
      'Kaunti 25',
      'Kaunti 32',
    ],
    correctIndex: 0,
    answer: '24 counties',
    swahiliAnswer: 'Kaunti 24',
    culturalNote: 'Article 138(4) requires at least 25% of votes cast in more than half of the 47 counties—so half of 47 (23.5) rounds up to 24!',
    swahiliCulturalNote: 'Kifungu cha 138(4) cha Katiba kinasema zaidi ya nusu ya kaunti 47, yaani kaunti 24 au zaidi.',
    reviewed: false,
    reviewerNote: 'Web-checked December 2026: nation.africa/kenya/news/explainers/what-50-1-threshold-in-kenya-s-presidential-election-is-and-how-vote-tallying-works-5618452',
  },

  // ========================
  // 4. MATATU MADNESS (Real Routes, Stages & Street Lore)
  // ========================
  {
    id: 'mt-1',
    format: 'matatu_madness',
    tier: 'kati',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['couples', 'squad', 'family', 'pub'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'Where does a route 111 matatu from town end up?',
    englishPrompt: 'Where does a route 111 matatu from town end up?',
    swahiliPrompt: 'Matatu ya 111 kutoka mjini huishia wapi?',
    options: ['Ngong', 'Ongata Rongai', 'Kikuyu', 'Kitengela'],
    swahiliOptions: ['Ngong', 'Ongata Rongai', 'Kikuyu', 'Kitengela'],
    correctIndex: 0,
    answer: 'Ngong',
    swahiliAnswer: 'Ngong',
    culturalNote: 'Rongai uses 125/126 via Lang’ata Road, Kikuyu uses 105 via Waiyaki Way, Kitengela uses 110—while Route 111 owns Ngong Road!',
    swahiliCulturalNote: 'Rongai ni 125/126, Kikuyu ni 105, Kitengela ni 110—lakini Namba 111 ni mfalme wa Ngong Road!',
    reviewed: false,
    reviewerNote: 'Web-checked December 2026: kenyans.co.ke/node/66933',
  },
  {
    id: 'mt-2',
    format: 'matatu_madness',
    tier: 'kati',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'couples'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'In Nairobi CBD, which corridors do the matatus lining up at Ambassador stage along Moi Avenue primarily serve?',
    englishPrompt: 'CBD Stage Lore: Matatus boarding passengers at Ambassador stage on Moi Avenue mainly serve which routes?',
    swahiliPrompt: 'Kituo cha Mabasi CBD: Matatu zinazopakia abiria katika kituo cha Ambassador (Moi Avenue) huelekea maeneo yapi?',
    options: [
      'South B, South C, Mombasa Road & Kitengela / Embakasi',
      'Thika Road, Roysambu, Kahawa & Githurai',
      'Kawangware, Lavington, Uthiru & Kikuyu',
      'Eastleigh, Huruma, Kariobangi & Dandora',
    ],
    swahiliOptions: [
      'South B, South C, Mombasa Road, Embakasi na Kitengela',
      'Thika Road, Roysambu, Kahawa na Githurai',
      'Kawangware, Lavington, Uthiru na Kikuyu',
      'Eastleigh, Huruma, Kariobangi na Dandora',
    ],
    correctIndex: 0,
    answer: 'South B, South C, Mombasa Road & Kitengela / Embakasi',
    swahiliAnswer: 'South B, South C, Mombasa Road, Embakasi na Kitengela',
    culturalNote: 'Wait five minutes outside Ambassador at 6 PM and you’ll hear South B, South C, Fedha, and Kitengela conductors competing at full lung capacity.',
    swahiliCulturalNote: 'Kituo cha Ambassador ndicho lango kuu la magari ya Mombasa Road, South B, South C, Embakasi na Kitengela.',
    reviewed: false,
    reviewerNote: 'Partly checked December 2026: kenyans.co.ke/node/66933. Stage name confirmed (often spelled Ambassadeur); full route list not confirmed.',
  },
  {
    id: 'mt-3',
    format: 'matatu_madness',
    tier: 'kati',
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'pub'],
    energies: ['lit', 'savage'],
    prompt: 'Which iconic Nairobi route number became legendary across Eastlands for pimped-out nganyas serving Buruburu?',
    englishPrompt: 'Matatu Heritage: Which famous Nairobi route number is synonymous with Buruburu’s pimped-out nganyas?',
    swahiliPrompt: 'Historia ya Nganya: Ni namba ipi maarufu ya matatu za Nairobi inayohudumia mtaa wa Buruburu?',
    options: [
      'Route 58',
      'Route 45',
      'Route 33',
      'Route 237',
    ],
    swahiliOptions: [
      'Namba 58',
      'Namba 45',
      'Namba 33',
      'Namba 237',
    ],
    correctIndex: 0,
    answer: 'Route 58',
    swahiliAnswer: 'Namba 58',
    culturalNote: 'Route 58 (Buruburu) helped pioneer Nairobi’s custom graffiti, screen, and subwoofer nganya culture—rivalled only by Rongai (125/126) and Umoja (35/60).',
    swahiliCulturalNote: 'Namba 58 (Buruburu) iliongoza mapinduzi ya michoro ya rangi na miziki mikubwa kwenye matatu za jiji.',
    reviewed: false,
    reviewerNote: 'Web-checked December 2026: jambonairobi.co.ke',
  },
  {
    id: 'mt-4',
    format: 'matatu_madness',
    tier: 'rahisi',
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'pub', 'family'],
    energies: ['chill', 'lit'],
    prompt: 'The Likoni Ferry joins Mombasa Island to where?',
    englishPrompt: 'The Likoni Ferry joins Mombasa Island to where?',
    swahiliPrompt: 'Feri ya Likoni huunganisha Kisiwa cha Mombasa na wapi?',
    options: ['The South Coast', 'The North Coast', 'Kilindini Port', 'Lamu Island'],
    swahiliOptions: ['Pwani ya Kusini', 'Pwani ya Kaskazini', 'Bandari ya Kilindini', 'Kisiwa cha Lamu'],
    correctIndex: 0,
    answer: 'The South Coast',
    swahiliAnswer: 'Pwani ya Kusini',
    culturalNote: 'Nyali uses a bridge to the North Coast—while everyone headed south toward Shelly Beach, Ukunda, and Diani boards the Likoni Ferry.',
    swahiliCulturalNote: 'Upande wa kaskazini (Nyali) una daraja, lakini wasafiri wa kuelekea Likoni, Ukunda na Diani hutumia feri.',
    reviewed: false,
    reviewerNote: 'Web-checked December 2026: en.wikipedia.org/wiki/Likoni_Ferry',
  },
  {
    id: 'mt-5',
    format: 'matatu_madness',
    tier: 'rahisi',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['couples', 'squad', 'family', 'pub'],
    energies: ['chill', 'lit'],
    prompt: 'What do travellers stop for at Kikopey, near Gilgil?',
    englishPrompt: 'What do travellers stop for at Kikopey, near Gilgil?',
    swahiliPrompt: 'Wasafiri husimama Kikopey, karibu na Gilgil, kutafuta nini?',
    options: ['Nyama choma', 'Fresh fish', 'Mahamri', 'Roast maize'],
    swahiliOptions: ['Nyama choma', 'Samaki', 'Mahamri', 'Mahindi choma'],
    correctIndex: 0,
    answer: 'Nyama choma',
    swahiliAnswer: 'Nyama choma',
    culturalNote: 'Halfway to Nakuru, Kikopey’s smoky charcoal grills and foil-wrapped mbuzi choma turn any quick pit stop into a full feast.',
    swahiliCulturalNote: 'Ukiona moshi wa mkaa Kikopey njiani kuelekea Nakuru, jua ni muda wa kupakia mbuzi choma kwenye karatasi ya foil.',
    reviewed: false,
    reviewerNote: 'Web-checked December 2026: capitalfm.co.ke/lifestyle/2011/06/09/kikopey-the-best-nyama-joint',
  },

  // ========================
  // 5. MAMA MBOGA MARKET (Food Secrets & Kitchen Debates)
  // ========================
  {
    id: 'mm-1',
    format: 'mama_mboga',
    tier: 'kati',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['couples', 'squad', 'family', 'pub'],
    energies: ['chill', 'lit'],
    prompt: 'When making coastal Swahili "Mbaazi za Nazi" for breakfast with mahamri, which exact pulse goes into the coconut sauce?',
    englishPrompt: 'Coastal Kitchen Test: What exact legume is simmered in coconut milk to make Swahili "Mbaazi za Nazi"?',
    swahiliPrompt: 'Mapishi ya Pwani: Katika chakula maarufu cha "Mbaazi za Nazi", mbaazi halisi ni mbegu zipi kwa Kiingereza?',
    options: [
      'Pigeon peas',
      'Green grams (Ndengu)',
      'Cowpeas (Kunde)',
      'Black-eyed beans',
    ],
    swahiliOptions: [
      'Pigeon peas (Mbaazi)',
      'Green grams (Ndengu / Pojo)',
      'Cowpeas (Kunde)',
      'Black-eyed beans (Kunde nyeupe)',
    ],
    correctIndex: 0,
    answer: 'Pigeon peas',
    swahiliAnswer: 'Pigeon peas (Mbaazi)',
    culturalNote: 'Simmered gently in thick tui la nazi with onions and cardamom, mbaazi za nazi paired with hot mahamri is pure coastal Sunday morning.',
    swahiliCulturalNote: 'Mbaazi zikipikwa kwa tui zito la nazi na iliki kisha zikaliwa na mahamri moto ni kifungua kinywa cha hadhi ya Pwani.',
    reviewed: false,
    reviewerNote: 'Web-checked December 2026: k24.digital/lifehacks/swahili-flavour-how-to-cook-mbaazi-with-coconut-milk',
  },
  {
    id: 'mm-2',
    format: 'mama_mboga',
    tier: 'ngumu',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['couples', 'squad', 'family', 'pub'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'In Central Kenya, "Njahi" is famous in traditional stews and ceremonies—what is the true botanical English name for njahi?',
    englishPrompt: 'Kenyan Food Trap: Although often casually called "black beans", what is Kenyan "Njahi" actually?',
    swahiliPrompt: 'Mtego wa Jikoni: Ingawa wengi huita "black beans", mbegu halisi za "Njahi" zinajulikana kwa jina lipi la kitaalamu?',
    options: [
      'Lablab / Hyacinth beans',
      'Black turtle beans',
      'Bambara groundnuts',
      'Pigeon peas',
    ],
    swahiliOptions: [
      'Lablab / Hyacinth beans',
      'Black turtle beans',
      'Njugu mawe (Bambara groundnuts)',
      'Mbaazi (Pigeon peas)',
    ],
    correctIndex: 0,
    answer: 'Lablab / Hyacinth beans',
    swahiliAnswer: 'Lablab / Hyacinth beans',
    culturalNote: 'Notice that white ridge along the dark bean—njahi are lablab (dolichos) beans, prized for nutrition and fiercely defended in Kenyan food Twitter debates!',
    swahiliCulturalNote: 'Ule mstari mweupe pembeni unazitofautisha njahi (lablab beans) na maharagwe ya kawaida meusi.',
    reviewed: false,
    reviewerNote: 'Web-checked December 2026: nation.africa/kenya/business/seeds-of-gold/cowpeas-and-dolichos-the-crops-colonialists-overlooked-646878',
  },
  {
    id: 'mm-3',
    format: 'mama_mboga',
    tier: 'kati',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'family', 'pub', 'couples'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'At Kisumu’s Dunga Beach or Kibuye market, what local Dholuo name refers specifically to Nile Perch (NOT tilapia)?',
    englishPrompt: 'Lakeside Market Check: On Lake Victoria, what local name specifically means Nile Perch (as opposed to tilapia / ngege)?',
    swahiliPrompt: 'Soko la Ziwa Victoria: Kwa Dholuo, samaki mkubwa wa Nile Perch (asiye ngege) anaitwaje?',
    options: [
      'Mbuta',
      'Kamongo',
      'Ngege',
      'Omena',
    ],
    swahiliOptions: [
      'Mbuta',
      'Kamongo',
      'Ngege',
      'Omena',
    ],
    correctIndex: 0,
    answer: 'Mbuta',
    swahiliAnswer: 'Mbuta',
    culturalNote: 'Ngege is tilapia, kamongo is lungfish, omena are silver cyprinids, and mbuta is the giant Nile perch sought after from Kisumu to Mombasa.',
    swahiliCulturalNote: 'Ngege ni tilapia, kamongo ni samaki wa matope, omena ni dagaa, naye mbuta ndiye samaki mkubwa wa Nile Perch.',
    reviewed: false,
    reviewerNote: 'Web-checked December 2026: fao.org/4/T0037E/T0037E06.htm',
  },
  {
    id: 'mm-4',
    format: 'mama_mboga',
    tier: 'kati',
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'family', 'pub', 'couples'],
    energies: ['chill', 'lit'],
    prompt: 'Which aromatic spice—known in Kiswahili as "iliki"—is essential in authentic Kenyan coastal chai ya viungo?',
    englishPrompt: 'Kenyan Chai Spice Check: What is the English name for "iliki", the green pod spice in Kenyan spiced chai and pilau?',
    swahiliPrompt: 'Viungo vya Jikoni: Katika upishi wa chai ya viungo na pilau, jina la Kiingereza la kiungo cha "iliki" ni lipi?',
    options: [
      'Cardamom',
      'Cloves (Karafuu)',
      'Cinnamon (Mdalasini)',
      'Cumin (Binzari nyembamba)',
    ],
    swahiliOptions: [
      'Cardamom (Iliki)',
      'Cloves (Karafuu)',
      'Cinnamon (Mdalasini)',
      'Cumin (Binzari nyembamba)',
    ],
    correctIndex: 0,
    answer: 'Cardamom',
    swahiliAnswer: 'Cardamom (Iliki)',
    culturalNote: 'Crush two green cardamom pods into boiling milk tea and the whole house smells like a coastal tea stall—while cloves are karafuu and cinnamon is mdalasini.',
    swahiliCulturalNote: 'Punje mbili za iliki hupamba harufu ya chai ya maziwa, huku karafuu ikiwa cloves na mdalasini ikiwa cinnamon.',
    reviewed: false,
    reviewerNote: 'Web-checked December 2026: eastleighvoice.co.ke/food/161074/flavours-of-the-coast-how-to-make-tasty-mahamri-at-home',
  },
  {
    id: 'mm-5',
    format: 'mama_mboga',
    tier: 'ngumu',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'family', 'pub', 'couples'],
    energies: ['chill', 'lit'],
    prompt: 'At Kenyan grain markets, what is the standard name of the ~2 kg tin scoop used to measure dry maize, beans, and rice?',
    englishPrompt: 'Open-Air Market Lore: What Kenyan market name describes the standard ~2 kg tin container used to scoop dry beans and maize?',
    swahiliPrompt: 'Sokoni Kenya: Kopo la kupimia mahindi, maharagwe na mchele lenye ujazo wa takriban kilo 2 linaitwaje?',
    options: [
      'Gorogoro',
      'Debe',
      'Kibaba',
      'Kilo nusu',
    ],
    swahiliOptions: [
      'Gorogoro',
      'Debe',
      'Kibaba',
      'Kilo nusu',
    ],
    correctIndex: 0,
    answer: 'Gorogoro',
    swahiliAnswer: 'Gorogoro',
    culturalNote: 'Often repurposed from 2 kg cooking-fat tins, a "gorogoro" holds roughly 2 kg of maize or beans—whereas a "debe" is the full 20-litre tin (~18 kg)!',
    swahiliCulturalNote: 'Gorogoro hubeba takriban kilo mbili za nafaka, ilhali debe zima la lita ishirini huwa na takriban gorogoro tisa hadi kumi.',
    reviewed: false,
    reviewerNote: 'No source found yet (searched December 2026).',
  },

  // ========================
  // 8. ICEBREAKERS (couples have their own, in coupleDeck.ts)
  // ========================
  {
    id: 'ib-p1',
    format: 'icebreaker',
    icebreakerSubType: 'most_likely',
    tier: 'rahisi',
    modes: ['squad', 'big_room'],
    occasions: ['squad', 'icebreaker', 'pub', 'family'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'Who in this room is MOST LIKELY to lend a friend KES 5,000, forget to remind them, and feel shy asking for it back three months later?',
    englishPrompt: 'Who is most likely to lend a friend money and feel too polite to ask for it back?',
    swahiliPrompt: 'Ni nani humu chumbani anayeweza kumkopesha rafiki KES 5,000 kisha akaona aibu kudai miezi mitatu baadaye?',
    answer: 'Majority vote wins!',
    swahiliAnswer: 'Kura nyingi hushinda!',
    culturalNote: 'Every Kenyan squad has one quiet bank manager with zero debt-collection skills.',
    swahiliCulturalNote: 'Kila kundi lina rafiki mpole ambaye akitoa mkopo, anageuka yeye ndiye anayejificha.',
    reviewed: false,
    reviewerNote: 'Verify safe group banter.',
  },
  {
    id: 'ib-p2',
    format: 'icebreaker',
    icebreakerSubType: 'most_likely',
    tier: 'kati',
    modes: ['squad', 'big_room'],
    occasions: ['squad', 'icebreaker', 'pub'],
    energies: ['lit', 'savage'],
    prompt: 'Who in this room is MOST LIKELY to declare "I am focusing strictly on myself this year" and be deep in a new situationship by Friday?',
    englishPrompt: 'Who is most likely to swear off dating "until next year" and catch feelings before the weekend ends?',
    swahiliPrompt: 'Ni nani humu atakayeapa "Mwaka huu ni kujipanga tu" halafu kufikia Ijumaa ameshazama kwenye mahaba mapya?',
    answer: 'Majority vote wins!',
    swahiliAnswer: 'Kura nyingi hushinda!',
    culturalNote: 'Nairobi character development never takes a holiday—point cleanly and own the laughter.',
    swahiliCulturalNote: 'Ahadi za "mimi nimefunga ukurasa wa mapenzi" mara nyingi huvunjwa kabla ya wikendi kuisha.',
    reviewed: false,
    reviewerNote: 'Verify safe group banter.',
  },
  {
    id: 'ib-p3',
    format: 'icebreaker',
    icebreakerSubType: 'most_likely',
    tier: 'kati',
    modes: ['squad', 'big_room'],
    occasions: ['squad', 'icebreaker', 'pub', 'family'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'Who in this room is MOST LIKELY to keep the extended family WhatsApp group muted for 6 months and miss two ruracios?',
    englishPrompt: 'Who is most likely to mute the family WhatsApp group and only notice a relative’s ruracio from Instagram Stories?',
    swahiliPrompt: 'Ni nani humu aliyeweka kundi la WhatsApp la familia kimya kwa miezi sita na kusikia kuhusu ruracio mtandaoni?',
    answer: 'Majority vote wins!',
    swahiliAnswer: 'Kura nyingi hushinda!',
    culturalNote: 'Between 5 AM forwarded prayer chains and emergency contribution spreadsheets, someone in every room stays on Mute Forever.',
    swahiliCulturalNote: 'Kati ya jumbe za asubuhi na michango ya ghafla, lazima kuwepo mwanakikundi aliyechagua ukimya wa kudumu.',
    reviewed: false,
    reviewerNote: 'Verify safe group family banter.',
  },
  {
    id: 'ib-p4',
    format: 'icebreaker',
    icebreakerSubType: 'would_you_rather',
    tier: 'kati',
    modes: ['squad', 'big_room'],
    occasions: ['squad', 'family', 'icebreaker', 'pub'],
    energies: ['chill', 'lit'],
    prompt: 'Would You Rather: Double your current income in a lonely town where you know nobody OR keep your salary five minutes from your best friends and family?',
    englishPrompt: 'Life Choice: Double your income in a town where you know nobody OR keep your pay close to family and day-one friends?',
    swahiliPrompt: 'Uamuzi wa Maisha: Kulipwa mara mbili mbali na kila mtu unayemjua AU kubaki na mshahara wa sasa karibu na familia na marafiki zako?',
    options: [
      'Double income in a new lonely town',
      'Same pay, 5 minutes from my people',
    ],
    swahiliOptions: [
      'Mshahara mara mbili katika mji mpya wa upweke',
      'Mshahara huu huu karibu na watu wangu wa karibu',
    ],
    answer: 'Defend your choice to the table!',
    swahiliAnswer: 'Tetea chaguo lako mbele ya meza!',
    culturalNote: 'Money vs. community—one of the sharpest debates around any Nairobi or Mombasa dinner table.',
    swahiliCulturalNote: 'Pesa au watu wako wa karibu—swali linalogawanya meza yoyote ya marafiki.',
    reviewed: false,
    reviewerNote: 'Verify life/friendship Would You Rather prompt.',
  },
  {
    id: 'ib-p5',
    format: 'icebreaker',
    icebreakerSubType: 'dare_story',
    tier: 'kati',
    modes: ['squad', 'big_room'],
    occasions: ['squad', 'icebreaker', 'pub'],
    energies: ['lit', 'savage'],
    prompt: 'Dare: Deliver a 15-second wedding MC announcement introducing the aunties’ sudden committee telling you "Next year it’s your turn!"',
    englishPrompt: 'Live Dare: In 15 seconds, act out dodging aunties asking "When are we bringing the sufurias for your wedding?"',
    swahiliPrompt: 'Changamoto: Kwa sekunde 15, igiza ukijibu maswali ya shangazi wakiuliza "Harusi yako tunakula mchele lini?"',
    options: ['Done it (+150 pts)', 'Skip (no penalty)'],
    swahiliOptions: ['Nimeigiza vizuri! (+150 pts)', 'Ruka (Bila Adhabu)'],
    answer: 'Pure Kenyan family theatre!',
    swahiliAnswer: 'Sanaa halisi ya sherehe za familia!',
    culturalNote: 'Keep it playful—any player can tap Skip with zero point penalty.',
    swahiliCulturalNote: 'Cheza kwa furaha—yeyote anaweza kuruka bila kukatwa alama.',
    reviewed: false,
    reviewerNote: 'Verify zero-penalty skip wording.',
  },
  {
    id: 'ke-1',
    format: 'mama_mboga',
    tier: 'kati',
    easinessScore: 4,
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'family', 'couples'],
    energies: ['chill', 'lit'],
    prompt: 'Which export earned Kenya more than tea in 2024?',
    englishPrompt: 'Which export earned Kenya more than tea in 2024?',
    swahiliPrompt: 'Ni bidhaa ipi iliyoiingizia Kenya pesa nyingi kuliko chai mwaka 2024?',
    options: ['Flowers, fruit and vegetables', 'Coffee', 'Clothes and textiles', 'Soda ash'],
    swahiliOptions: ['Maua, matunda na mboga', 'Kahawa', 'Nguo na vitambaa', 'Magadi'],
    correctIndex: 0,
    answer: 'Flowers, fruit and vegetables',
    swahiliAnswer: 'Maua, matunda na mboga',
    culturalNote: 'Roses from Naivasha, avocados from Murang’a, and French beans pushed horticulture to KSh 203.6 billion—beating tea as Kenya’s #1 merchandise export.',
    swahiliCulturalNote: 'Maua ya Naivasha, parachichi na maharagwe mabichi viliinua mauzo ya nje kufikia KSh bilioni 203.6 na kuipiku chai.',
    credit: 'KNBS Kenya Facts & Figures 2025',
    reviewed: false,
    reviewerNote: 'KNBS Table 24 (p. 37 / PDF p. 57).',
  },
  {
    id: 'ke-2',
    format: 'kcpe_revenge',
    tier: 'rahisi',
    easinessScore: 4,
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'pub', 'family'],
    energies: ['chill', 'lit'],
    prompt: 'What is Kenya’s single largest source of electricity generation in KNBS 2025 figures?',
    englishPrompt: 'Which energy source generates the largest share of Kenya’s electricity (5,551 GWh in 2024)?',
    swahiliPrompt: 'Kwa mujibu wa KNBS 2025, ni chanzo kipi kinachozalisha umeme mwingi zaidi nchini Kenya (5,551 GWh mwaka 2024)?',
    options: [
      'Geothermal steam power (Rift Valley)',
      'Hydroelectric dams (Seven Forks)',
      'Wind power (Lake Turkana & Ngong)',
      'Solar farms (Garissa & Rift Valley)',
    ],
    swahiliOptions: [
      'Nishati ya mvuke wa ardhi (Geothermal)',
      'Mabwawa ya maji (Hydroelectric)',
      'Umeme wa upepo (Lake Turkana na Ngong)',
      'Nguvu za jua (Solar)',
    ],
    correctIndex: 0,
    answer: 'Geothermal steam power (Rift Valley)',
    swahiliAnswer: 'Nishati ya mvuke wa ardhi (Geothermal)',
    culturalNote: 'Olkaria and Menengai geothermal steam produced 5,551 GWh in 2024—beating hydro (3,631 GWh) and wind (1,798 GWh) to keep Kenya’s grid mostly green.',
    swahiliCulturalNote: 'Mvuke wa Olkaria na Menengai ulizalisha GWh 5,551 mwaka 2024, ukishinda maji na upepo na kufanya umeme wa Kenya kuwa kijani.',
    credit: 'KNBS Kenya Facts & Figures 2025',
    reviewed: true,
    reviewerNote: 'KNBS Table 35 (p. 58 / PDF p. 78).',
  },
  {
    id: 'ke-3',
    format: 'matatu_madness',
    tier: 'ngumu',
    easinessScore: 3,
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'pub', 'family', 'couples'],
    energies: ['chill', 'lit'],
    prompt: 'In 2024 Kenyans registered how many new station wagons for every saloon car?',
    englishPrompt: 'In 2024 Kenyans registered how many new station wagons for every saloon car?',
    swahiliPrompt: 'Mwaka 2024 Wakenya walisajili station wagon ngapi kwa kila saloon car moja?',
    options: ['About 12', 'About 4', 'About 8', 'About 16'],
    swahiliOptions: ['Takriban 12', 'Takriban 4', 'Takriban 8', 'Takriban 16'],
    correctIndex: 0,
    answer: 'About 12',
    swahiliAnswer: 'Takriban 12',
    culturalNote: ' Kenyans registered 64,204 station wagons vs just 5,367 saloon cars in 2024 (plus 68,804 motorcycles)—practical boot space for ocha trips wins every time.',
    swahiliCulturalNote: 'Wakenya walisajili Station Wagons 64,204 dhidi ya Saloon 5,367 pekee—nafasi ya mizigo ya safari ya ocha ilishinda!',
    credit: 'KNBS Kenya Facts & Figures 2025',
    reviewed: false,
    reviewerNote: 'KNBS Table 47 (p. 84 / PDF p. 104).',
  },
  {
    id: 'ke-4',
    format: 'kcpe_revenge',
    tier: 'kati',
    easinessScore: 3,
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'pub', 'family'],
    energies: ['chill', 'lit'],
    prompt: 'How many active SIM cards does Kenya have for every 100 people?',
    englishPrompt: 'How many active SIM cards does Kenya have for every 100 people?',
    swahiliPrompt: 'Kenya ina laini ngapi za simu kwa kila watu 100?',
    options: ['About 136', 'About 118', 'About 152', 'About 104'],
    swahiliOptions: ['Takriban 136', 'Takriban 118', 'Takriban 152', 'Takriban 104'],
    correctIndex: 0,
    answer: 'About 136',
    swahiliAnswer: 'Takriban 136',
    culturalNote: 'With 136.14 mobile SIMs and 80.69 mobile-money accounts per 100 inhabitants in 2024, fixed landlines dropped to just 0.02 per 100 people!',
    swahiliCulturalNote: 'Wakenya wengi wana laini zaidi ya moja na akaunti za pesa za simu (80.69 kwa watu 100), huku simu za waya zikishuka hadi 0.02.',
    credit: 'KNBS Kenya Facts & Figures 2025',
    reviewed: false,
    reviewerNote: 'KNBS Table 48 (p. 86 / PDF p. 106).',
  },
  {
    id: 'ke-5',
    format: 'kcpe_revenge',
    tier: 'rahisi',
    easinessScore: 5,
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'pub', 'family'],
    energies: ['chill', 'lit'],
    prompt: 'Which public institution is by far Kenya’s largest public-sector employer (410,700+ staff in 2024)?',
    englishPrompt: 'Which public institution employs the largest share of Kenya’s public-sector workforce (~410,700 staff in 2024)?',
    swahiliPrompt: 'Ni taasisi ipi ya umma inayoajiri wafanyakazi wengi zaidi nchini Kenya (zaidi ya 410,700 mwaka 2024)?',
    options: [
      'Teachers Service Commission (TSC)',
      'County Governments combined',
      'All National Ministries combined',
      'Parastatal State Corporations',
    ],
    swahiliOptions: [
      'Tume ya Huduma kwa Walimu (TSC)',
      'Serikali za Kaunti zote kwa pamoja',
      'Wizara zote za Serikali Kuu',
      'Mashirika ya Umma (Parastatals)',
    ],
    correctIndex: 0,
    answer: 'Teachers Service Commission (TSC)',
    swahiliAnswer: 'Tume ya Huduma kwa Walimu (TSC)',
    culturalNote: 'Out of 1.02 million public-sector workers in KNBS 2025, 410,700 serve under TSC—nearly double the entire County Governments workforce (226,500).',
    swahiliCulturalNote: 'Kati ya watumishi milioni 1.02 wa umma, walimu chini ya TSC ni 410,700—karibu mara mbili ya wafanyakazi wa serikali za kaunti.',
    credit: 'KNBS Kenya Facts & Figures 2025',
    reviewed: true,
    reviewerNote: 'KNBS Table 10 (p. 18 / PDF p. 38).',
  },
  {
    id: 'ke-6',
    format: 'kcpe_revenge',
    tier: 'kati',
    easinessScore: 3,
    modes: ['squad', 'big_room'],
    occasions: ['squad', 'pub', 'family'],
    energies: ['chill', 'lit'],
    prompt: 'In Kenya’s National Assembly, how many MPs are directly elected from single-member constituencies alongside the 47 County Women Reps?',
    englishPrompt: 'In Kenya’s National Assembly, how many elected constituency MPs sit alongside the 47 County Women Representatives?',
    swahiliPrompt: 'Katika Bunge la Kitaifa la Kenya, kuna wabunge wangapi waliochaguliwa kutoka majimbo pamoja na Wabunge Wawakilishi wa Wanawake 47?',
    options: [
      '290 constituency MPs',
      '210 constituency MPs',
      '147 constituency MPs',
      '349 constituency MPs',
    ],
    swahiliOptions: [
      'Wabunge 290 wa majimbo',
      'Wabunge 210 wa majimbo',
      'Wabunge 147 wa majimbo',
      'Wabunge 349 wa majimbo',
    ],
    correctIndex: 0,
    answer: '290 constituency MPs',
    swahiliAnswer: 'Wabunge 290 wa majimbo',
    culturalNote: 'The National Assembly has 290 constituency MPs + 47 County Women Reps + 12 nominated special-group MPs + the Speaker (350 total; 349 is the common trick distractor!).',
    swahiliCulturalNote: 'Bunge lina wabunge 290 wa majimbo + 47 wa wanawake + 12 wa kuteuliwa + Spika.',
    credit: 'KNBS Kenya Facts & Figures 2025',
    reviewed: true,
    reviewerNote: 'KNBS National Government section (p. x / PDF p. 14).',
  },
  {
    id: 'ke-7',
    format: 'kcpe_revenge',
    tier: 'kati',
    easinessScore: 3,
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'pub', 'family'],
    energies: ['chill', 'lit'],
    prompt: 'According to KNBS Facts & Figures 2025, approximately what was Kenya’s estimated population in 2024?',
    englishPrompt: 'According to KNBS Facts & Figures 2025, roughly what was Kenya’s total population in 2024?',
    swahiliPrompt: 'Kwa mujibu wa KNBS Facts & Figures 2025, idadi ya watu nchini Kenya ilikadiriwa kufikia takriban wangapi mwaka 2024?',
    options: ['52.4 million', '49.8 million', '55.1 million', '57.6 million'],
    swahiliOptions: ['Milioni 52.4', 'Milioni 49.8', 'Milioni 55.1', 'Milioni 57.6'],
    correctIndex: 0,
    answer: '52.4 million',
    swahiliAnswer: 'Milioni 52.4',
    culturalNote: 'Up from 47.56 million in the 2019 census and 48.8 million in 2020, Kenya passed the 52-million mark in 2024—with around 73% aged under 30.',
    swahiliCulturalNote: 'Kutoka milioni 47.56 katika sensa ya 2019, idadi ya Wakenya ilivuka milioni 52 mwaka 2024.',
    credit: 'KNBS Kenya Facts & Figures 2025',
    reviewed: false,
    reviewerNote: 'KNBS Table 1 (p. 2 / PDF p. 22) & Wikipedia Kenya.',
  },
  {
    id: 'ke-8',
    format: 'matatu_madness',
    tier: 'ngumu',
    easinessScore: 3,
    modes: ['squad', 'big_room'],
    occasions: ['squad', 'pub', 'family'],
    energies: ['chill', 'lit'],
    prompt: 'How many shipping containers did the Port of Mombasa handle in 2024?',
    englishPrompt: 'How many shipping containers did the Port of Mombasa handle in 2024?',
    swahiliPrompt: 'Bandari ya Mombasa ilishughulikia makontena mangapi mwaka 2024?',
    options: ['About 2 million', 'About 1 million', 'About 1.5 million', 'About 3 million'],
    swahiliOptions: ['Takriban milioni 2', 'Takriban milioni 1', 'Takriban milioni 1.5', 'Takriban milioni 3'],
    correctIndex: 0,
    answer: 'About 2 million',
    swahiliAnswer: 'Takriban milioni 2',
    culturalNote: 'Mombasa Port handled 2,004,683 TEUs and nearly 41 million tonnes of cargo in 2024—serving Kenya, Uganda, Rwanda, South Sudan, and eastern DRC.',
    swahiliCulturalNote: 'Bandari ya Mombasa ilishughulikia TEUs 2,004,683 mwaka 2024—ikihudumia Kenya na majirani wa Afrika Mashariki.',
    credit: 'KNBS Kenya Facts & Figures 2025',
    reviewed: false,
    reviewerNote: 'KNBS Table 46 (p. 82 / PDF p. 102).',
  },
  {
    id: 'ke-9',
    format: 'kcpe_revenge',
    tier: 'ngumu',
    easinessScore: 3,
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'pub', 'family'],
    energies: ['chill', 'lit'],
    prompt: 'Roughly how many passports did Kenya issue in 2024?',
    englishPrompt: 'Roughly how many passports did Kenya issue in 2024?',
    swahiliPrompt: 'Kenya ilitoa takriban pasipoti ngapi mwaka 2024?',
    options: ['About 620,000', 'About 410,000', 'About 820,000', 'About 1.1 million'],
    swahiliOptions: ['Takriban 620,000', 'Takriban 410,000', 'Takriban 820,000', 'Takriban milioni 1.1'],
    correctIndex: 0,
    answer: 'About 620,000',
    swahiliAnswer: 'Takriban 620,000',
    culturalNote: 'Nyayo House printers stayed busy: KNBS Table 56 recorded 621,794 Kenyan passports issued in 2024—alongside 2.39 million international visitors arriving.',
    swahiliCulturalNote: 'Pasipoti 621,794 zilitolewa mwaka 2024 huku watalii milioni 2.39 wakiingia nchini.',
    credit: 'KNBS Kenya Facts & Figures 2025',
    reviewed: false,
    reviewerNote: 'KNBS Table 56 (p. 102 / PDF p. 122) & Table 45.',
  },
  {
    id: 'ke-10',
    format: 'kcpe_revenge',
    tier: 'rahisi',
    easinessScore: 5,
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'pub', 'family', 'couples'],
    energies: ['chill', 'lit'],
    prompt: 'Kenya’s national motto written across the Coat of Arms is "Harambee". What does it literally mean?',
    englishPrompt: 'Printed on Kenya’s Coat of Arms, what does the Kiswahili national motto "Harambee" mean?',
    swahiliPrompt: 'Kwenye Ngao ya Taifa ya Kenya kumeandikwa kauli mbiu "Harambee". Inamaanisha nini?',
    options: ['All pull together', 'All stand together', 'All rise together', 'All build together'],
    swahiliOptions: ['Tuvute pamoja', 'Tusimame pamoja', 'Tuinuke pamoja', 'Tujenge pamoja'],
    correctIndex: 0,
    answer: 'All pull together',
    swahiliAnswer: 'Tuvute pamoja',
    culturalNote: 'Popularized at independence in 1963, Harambee became both Kenya’s national motto and the beloved grassroots tradition of community fundraisers.',
    swahiliCulturalNote: 'Tangu uhuru mwaka 1963, Harambee imekuwa nembo ya umoja na harambee za kusaidiana katika jamii.',
    credit: 'Wikipedia · Kenya',
    reviewed: false,
    reviewerNote: 'Wikipedia Kenya infobox & national motto.',
  },
  {
    id: 'ke-11',
    format: 'kcpe_revenge',
    tier: 'kati',
    easinessScore: 3,
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'pub', 'family'],
    energies: ['chill', 'lit'],
    prompt: 'Where does the country name "Kenya" come from, and what did indigenous names like Kirinyaga / Kiinyaa describe?',
    englishPrompt: 'Kenya is named after Mount Kenya—what did local names "Kĩrĩnyaga" (Kikuyu) and "Kiinyaa" (Kamba) mean?',
    swahiliPrompt: 'Jina "Kenya" linatokana na Mlima Kenya—je, majina ya asili kama "Kĩrĩnyaga" au "Kiinyaa" yalimaanisha nini?',
    options: ['Mountain of brightness', 'Mountain of rain', 'Father of rivers', 'Home of the elders'],
    swahiliOptions: ['Mlima wa mwangaza', 'Mlima wa mvua', 'Baba wa mito', 'Makao ya wazee'],
    correctIndex: 0,
    answer: 'Mountain of brightness',
    swahiliAnswer: 'Mlima wa mwangaza',
    culturalNote: 'Named after its ostrich-feather white glaciers contrasting with dark volcanic rock near the Equator, "Kiinyaa" evolved into "Kenya" by the late 1800s.',
    swahiliCulturalNote: 'Theluji nyeupe ikichanganyika na miamba myeusi karibu na Ikweta iliufanya mlima huo kuitwa Mlima wa Mng’ao.',
    credit: 'Wikipedia · Kenya',
    reviewed: false,
    reviewerNote: 'Wikipedia Kenya etymology section.',
  },
  {
    id: 'ke-12',
    format: 'kcpe_revenge',
    tier: 'rahisi',
    easinessScore: 4,
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'pub', 'family'],
    energies: ['chill', 'lit'],
    prompt: 'How many countries share a land border with Kenya?',
    englishPrompt: 'How many countries share a land border with Kenya?',
    swahiliPrompt: 'Ni nchi ngapi zinazopakana na Kenya kwa nchi kavu?',
    options: ['5', '4', '6', '3'],
    swahiliOptions: ['5', '4', '6', '3'],
    correctIndex: 0,
    answer: '5',
    swahiliAnswer: '5',
    culturalNote: 'Many players forget South Sudan at the northwestern Ilemi/Nadapal tip—five neighbours plus the Indian Ocean coastline!',
    swahiliCulturalNote: 'Wengi husahau Sudan Kusini upande wa kaskazini-magharibi—jumla ni majirani watano pamoja na Bahari Hindi.',
    credit: 'Wikipedia · Kenya',
    reviewed: false,
    reviewerNote: 'Wikipedia Kenya geography section.',
  },
  {
    id: 'ke-13',
    format: 'mama_mboga',
    tier: 'rahisi',
    easinessScore: 5,
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'family', 'couples'],
    energies: ['chill', 'lit'],
    prompt: 'In Kenyan office and home culture, what are the two sacred tea breaks famously known as in Kiswahili?',
    englishPrompt: 'What are Kenya’s famous 10 AM and 4 PM tea breaks called in Kiswahili?',
    swahiliPrompt: 'Kwenye utamaduni wa chai ya Kenya, mapumziko ya chai ya saa 4 asubuhi na saa 10 jioni huitwaje?',
    options: ['Chai ya saa nne and chai ya saa kumi', 'Chai ya saa tatu and chai ya saa tisa', 'Chai ya saa tano and chai ya saa kumi', 'Chai ya saa nne and chai ya saa tisa'],
    swahiliOptions: ['Chai ya saa nne na chai ya saa kumi', 'Chai ya saa tatu na chai ya saa tisa', 'Chai ya saa tano na chai ya saa kumi', 'Chai ya saa nne na chai ya saa tisa'],
    correctIndex: 0,
    answer: 'Chai ya saa nne and chai ya saa kumi',
    swahiliAnswer: 'Chai ya saa nne na chai ya saa kumi',
    culturalNote: 'Slow-simmered milky Kenyan chai with mandazi, mahamri, or chapati at 10 AM and 4 PM is a beloved daily ritual across offices and homesteads.',
    swahiliCulturalNote: 'Chai ya maziwa ikiwa na mandazi au mahamri saa nne asubuhi na saa kumi jioni ni utamaduni usiokwepeka.',
    credit: 'Wikipedia · Kenya',
    reviewed: true,
    reviewerNote: 'Wikipedia Kenya cuisine section (10am/4pm tea).',
  },
  {
    id: 'ke-14',
    format: 'mama_mboga',
    tier: 'rahisi',
    easinessScore: 4,
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'family'],
    energies: ['chill', 'lit'],
    prompt: 'Often handed to returning Olympic marathon champions at the airport, "Mursik" is traditional fermented milk from which Kenyan community?',
    englishPrompt: 'Served in a smoked calabash gourd to celebrate champions, "Mursik" is traditional fermented milk from which community?',
    swahiliPrompt: 'Maziwa ya mgando ya asili yanayohifadhiwa kwenye kibuyu ("Mursik") ni maarufu hasa kutoka jamii gani nchini Kenya?',
    options: ['The Kalenjin community', 'The Maasai community', 'The Samburu community', 'The Turkana community'],
    swahiliOptions: ['Jamii ya Wakalenjin', 'Jamii ya Wamaasai', 'Jamii ya Wasamburu', 'Jamii ya Waturkana'],
    correctIndex: 0,
    answer: 'The Kalenjin community',
    swahiliAnswer: 'Jamii ya Wakalenjin',
    culturalNote: 'Fermented in a gourd ("sotet") lined with charcoal from the Senna didymobotrya tree ("senetwet"), mursik gives its unmistakable smoky tang.',
    swahiliCulturalNote: 'Hutengenezwa ndani ya kibuyu kilichopikwa na makaa ya mti maalum wa asili na huashiria ukarimu na ushindi.',
    credit: 'Wikipedia · Kenya',
    reviewed: true,
    reviewerNote: 'Wikipedia Kenya cuisine section.',
  },
  {
    id: 'ke-15',
    format: 'kcpe_revenge',
    tier: 'kati',
    easinessScore: 4,
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'pub', 'family'],
    energies: ['chill', 'lit'],
    prompt: 'Olympic glory: At which Summer Olympics did Kenya record its all-time highest medal haul (14 medals including 6 golds)?',
    englishPrompt: 'At which Summer Games did Kenya win its best-ever Olympic tally (6 gold, 4 silver, 4 bronze — 14 medals)?',
    swahiliPrompt: 'Ni Michezo ipi ya Olimpiki ambapo Kenya ilishinda medali nyingi zaidi katika historia yake (dhahabu 6, fedha 4, shaba 4)?',
    options: [
      'Beijing 2008',
      'London 2012',
      'Tokyo 2020',
      'Sydney 2000',
    ],
    swahiliOptions: [
      'Beijing 2008',
      'London 2012',
      'Tokyo 2020',
      'Sydney 2000',
    ],
    correctIndex: 0,
    answer: 'Beijing 2008',
    swahiliAnswer: 'Beijing 2008',
    culturalNote: 'From Samuel Wanjiru’s blistering Olympic marathon to Pamela Jelimo and Nancy Lagat, Beijing 2008 cemented Kenya as a global athletics powerhouse.',
    swahiliCulturalNote: 'Ushindi wa kihistoria wa akina Samuel Wanjiru na Pamela Jelimo ulifanya Beijing 2008 kuwa Olimpiki bora zaidi kwa Kenya.',
    credit: 'Wikipedia · Kenya',
    reviewed: true,
    reviewerNote: 'Wikipedia Kenya Sports section (Beijing 2008 6G/4S/4B).',
  },
  {
    id: 'ke-16',
    format: 'kcpe_revenge',
    tier: 'rahisi',
    easinessScore: 5,
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'family'],
    energies: ['chill', 'lit'],
    prompt: 'Between June and September, over 1 million wildebeest and zebras storm into Kenya’s Maasai Mara across which famous river?',
    englishPrompt: 'During the Great Migration (June–Sept), over a million wildebeest cross which river into Kenya’s Maasai Mara?',
    swahiliPrompt: 'Wakati wa uhamaji mkubwa wa nyumbu (Juni–Septemba), zaidi ya nyumbu milioni moja huvuka mto gani kuingia Maasai Mara?',
    options: [
      'Mara River',
      'Tana River',
      'Athi-Galana River',
      'Ewaso Ng’iro River',
    ],
    swahiliOptions: [
      'Mto Mara',
      'Mto Tana',
      'Mto Athi-Galana',
      'Mto Ewaso Ng’iro',
    ],
    correctIndex: 0,
    answer: 'Mara River',
    swahiliAnswer: 'Mto Mara',
    culturalNote: 'Recognized as one of the Seven Wonders of the Natural World, the Mara River crossings draw wildlife lovers from every corner of the globe.',
    swahiliCulturalNote: 'Kuvuka Mto Mara kunatambuliwa kama mojawapo ya maajabu saba ya asili duniani.',
    credit: 'Wikipedia · Kenya',
    reviewed: true,
    reviewerNote: 'Wikipedia Kenya wildlife & tourism section.',
  },
  {
    id: 'ke-17',
    format: 'kcpe_revenge',
    tier: 'kati',
    easinessScore: 3,
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'pub', 'family'],
    energies: ['chill', 'lit'],
    prompt: 'Roughly what share of Kenyans are under 30?',
    englishPrompt: 'Roughly what share of Kenyans are under 30?',
    swahiliPrompt: 'Takriban asilimia ngapi ya Wakenya wana chini ya miaka 30?',
    options: ['About 73%', 'About 50%', 'About 60%', 'About 85%'],
    swahiliOptions: ['Takriban 73%', 'Takriban 50%', 'Takriban 60%', 'Takriban 85%'],
    correctIndex: 0,
    answer: 'About 73%',
    swahiliAnswer: 'Takriban 73%',
    culturalNote: 'With roughly three-quarters of citizens under 30, youth shape everything in Kenya—from Sheng slang and Silicon Savannah apps to street fashion.',
    swahiliCulturalNote: 'Zaidi ya robo tatu ya Wakenya ni vijana—ndio sababu ya ubunifu mkubwa wa Sheng, teknolojia na muziki.',
    credit: 'Wikipedia · Kenya',
    reviewed: false,
    reviewerNote: 'Wikipedia Kenya Demographics section (~73% under 30).',
  },
  {
    id: 'ke-18',
    format: 'una_uhakika',
    twistKind: 'myth_fact',
    tier: 'kati',
    easinessScore: 4,
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'family', 'couples'],
    energies: ['chill', 'lit'],
    prompt: 'True or false? Money sent home by Kenyans abroad brings in more than tourism.',
    englishPrompt: 'True or false? Money sent home by Kenyans abroad brings in more than tourism.',
    swahiliPrompt: 'Kweli au Uongo? Pesa zinazotumwa na Wakenya walio ng’ambo ni nyingi kuliko za utalii.',
    options: ['Kweli (Fact)', 'Uongo (Myth)'],
    swahiliOptions: ['Kweli', 'Uongo'],
    correctIndex: 0,
    answer: 'Kweli (Fact)',
    swahiliAnswer: 'Kweli',
    culturalNote: 'From London and Houston to Dubai and Toronto, the Kenyan diaspora consistently sends billions of dollars home—making them an economic pillar alongside agriculture!',
    swahiliCulturalNote: 'Kutoka London hadi Marekani na Mashariki ya Kati, Wakenya wa Diaspora hutuma mabilioni ya fedha za kigeni nyumbani kila mwaka.',
    credit: 'Wikipedia · Kenya',
    reviewed: false,
    reviewerNote: 'Wikipedia Kenya Economy section (diaspora remittances).',
  },
];

/**
 * The question for a slang card, worded the way people actually ask it.
 * The stored prompts lean on dictionary names and staged example sentences
 * ("According to Go Sheng Kamusi...", "In deep Nairobi Sheng..."), which no one
 * says out loud. Asking plainly also keeps the word itself front and centre.
 * Cards written by the AI tool or the community keep their own wording.
 */
export function plainSlangQuestion(item: PromptItem, mix: LanguageMix): string | null {
  if (item.format !== 'sheng_bluff' || item.isAiGenerated || item.credit?.includes('·')) return null;
  const word = getShengWordLabel(item);
  if (!word || word === 'Sheng') return null;
  return normalizeLanguageMix(mix) === 'swahili'
    ? `“${word}” maana yake ni nini?`
    : `What does “${word}” mean?`;
}

/** Slang words people actually use. Rare dictionary finds (rated 1 or 2 of 5) stay out of party games. */
export function isEverydaySlang(item: PromptItem): boolean {
  if (item.format !== 'sheng_bluff' || item.isAiGenerated) return true;
  return getPromptEasiness(item).score >= 3;
}

export function formatPromptText(item: PromptItem, mix: LanguageMix): string {
  const lang = normalizeLanguageMix(mix);
  const slang = plainSlangQuestion(item, lang);
  if (slang) return slang;
  if (lang === 'swahili') {
    return item.swahiliPrompt || item.prompt;
  }
  return item.englishPrompt || item.prompt;
}

export function formatPromptOptions(item: PromptItem, mix: LanguageMix): string[] | undefined {
  const lang = normalizeLanguageMix(mix);
  if (lang === 'swahili' && item.swahiliOptions && item.swahiliOptions.length > 0) {
    return item.swahiliOptions;
  }
  return item.options;
}

export function formatPromptAnswer(item: PromptItem, mix: LanguageMix): string {
  const lang = normalizeLanguageMix(mix);
  if (lang === 'swahili') {
    if (item.swahiliAnswer) return item.swahiliAnswer;
    if (item.swahiliOptions && typeof item.correctIndex === 'number' && item.swahiliOptions[item.correctIndex]) {
      return item.swahiliOptions[item.correctIndex];
    }
  }
  return item.answer;
}

export function formatPromptCulturalNote(item: PromptItem, mix: LanguageMix): string {
  const lang = normalizeLanguageMix(mix);
  if (lang === 'swahili' && item.swahiliCulturalNote) {
    return item.swahiliCulturalNote;
  }
  return item.culturalNote;
}

const MODE_ENABLED_FORMATS: Record<PlayMode, PromptItem['format'][]> = {
  couples: ['icebreaker', 'kitendawili', 'name_the_jam', 'sheng_bluff', 'mama_mboga', 'una_uhakika', 'music_history', 'roots', 'made_in_africa', 'think_twice', 'bluff_facts', 'guess_reference', 'football', 'movies', 'pop_culture', 'online_life'],
  squad: [
    'icebreaker',
    'name_the_jam',
    'kitendawili',
    'sheng_bluff',
    'kcpe_revenge',
    'matatu_madness',
    'mama_mboga',
    'county_clash',
    'una_uhakika',
    'music_history',
    'roots',
    'made_in_africa',
    'think_twice',
    'bluff_facts',
    'pub_nostalgia',
    'guess_reference',
    'football',
    'movies',
    'pop_culture',
    'online_life',
  ],
  big_room: [
    'icebreaker',
    'name_the_jam',
    'kitendawili',
    'sheng_bluff',
    'kcpe_revenge',
    'matatu_madness',
    'mama_mboga',
    'county_clash',
    'una_uhakika',
    'music_history',
    'roots',
    'made_in_africa',
    'think_twice',
    'bluff_facts',
    'pub_nostalgia',
    'guess_reference',
    'football',
    'movies',
    'pop_culture',
    'online_life',
  ],
};

function matchesMusicTheme(song: SongCatalogItem, filter: MusicThemeFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'kenya') return song.regionGroup === 'kenya';
  return song.theme === filter;
}

export function filterSongCatalog(
  songs: SongCatalogItem[],
  musicTheme: MusicThemeFilter = 'all',
  musicEra: MusicEraFilter = 'all'
): SongCatalogItem[] {
  const exact = songs.filter((song) => {
    const themeOk = matchesMusicTheme(song, musicTheme);
    const eraOk = musicEra === 'all' || song.era === musicEra;
    return themeOk && eraOk;
  });
  if (exact.length > 0) return exact;

  // Graceful fallback if a specific theme+era pairing has no direct matches (e.g., Gengetone + before 2000)
  const themeMatches = musicTheme !== 'all' ? songs.filter((s) => matchesMusicTheme(s, musicTheme)) : [];
  if (themeMatches.length > 0) return themeMatches;

  const eraMatches = musicEra !== 'all' ? songs.filter((s) => s.era === musicEra) : [];
  if (eraMatches.length > 0) return eraMatches;

  return songs;
}

/**
 * How much likelier a question of each tier is to be dealt. These are odds, not a ranking:
 * every question that suits the game keeps a real chance, so none stays hidden for good.
 * Zero means never, unless a small pack has nothing else. Icebreakers have no right answer
 * and are left alone.
 */
const TIER_ODDS: Record<DifficultyPreference, Record<PromptItem['tier'], number>> = {
  easy: { rahisi: 4, kati: 1, ngumu: 0 },
  mixed: { rahisi: 1, kati: 1.3, ngumu: 1.3 },
  hard: { rahisi: 0, kati: 1, ngumu: 4 },
};

const TIER_RANK: Record<PromptItem['tier'], number> = { rahisi: 0, kati: 1, ngumu: 2 };

/** How many dealt questions a screen remembers: more than there are, so all get a turn. */
export const RECENT_PROMPT_MEMORY = 1500;
/** Once everything has been shown, the latest of those are still held back the longest. */
export const HELD_BACK = 360;

export interface DeckParams {
  mode: PlayMode;
  occasion: OccasionType;
  energy: EnergyLevel;
  totalRounds: number;
  spiceEnabled: boolean;
  /** How hard the questions should be. Defaults to mixed. */
  difficulty?: DifficultyPreference;
  extraPrompts?: PromptItem[];
  musicTheme?: MusicThemeFilter;
  musicEra?: MusicEraFilter;
  songCatalog?: SongCatalogItem[];
  countyFacts?: CountyFactItem[];
  /** Optional curated/offline pack items to build this game exclusively from. */
  packItems?: PromptItem[];
  /** The host's own choice of categories. Takes the place of a pack, and only these are played. */
  formats?: RoundFormat[] | null;
  /** The host's own questions. All of them are played; the rest of the deck fills up around them. */
  ownPrompts?: PromptItem[];
  /** Ids dealt in recent games, oldest first. The oldest come back first when nothing fresh is left. */
  recentIds?: Iterable<string>;
  /** How hard players have found a question. Defaults to the mark its writer gave it. */
  tierOf?: (item: PromptItem) => PromptItem['tier'];
  /** A last check on each question, for games that cannot use every kind. */
  accept?: (item: PromptItem) => boolean;
}

/** Every question that suits this game, before any are chosen. */
export function suitablePrompts(params: DeckParams): PromptItem[] {
  const allExtras = params.extraPrompts ?? [];
  const enabledFormats = [...MODE_ENABLED_FORMATS[params.mode]];
  if (params.occasion === 'pub' && !enabledFormats.includes('pub_nostalgia')) {
    enabledFormats.push('pub_nostalgia');
  }
  const enabledFormatSet = new Set(enabledFormats);

  const mix = params.formats && params.formats.length > 0 ? new Set(params.formats) : null;
  const hasCustomPack = !mix && Array.isArray(params.packItems) && params.packItems.length > 0;
  const activeSongs = filterSongCatalog(
    params.songCatalog ?? MUSIC_CATALOG,
    params.musicTheme ?? DEFAULT_MUSIC_THEME,
    params.musicEra ?? 'all'
  );
  const musicPrompts = activeSongs.map(songToPromptItem);
  const countyPrompts = buildCountyClashPrompts(params.countyFacts ?? COUNTY_FACTS);

  // Packs carry every song, so the music setting has to be applied to them here.
  const activeSongIds = new Set(activeSongs.map((song) => song.id));

  const everything = () => [
    ...allExtras,
    ...CURATED_DECK,
    ...PUB_NOSTALGIA_DECK,
    ...SPORTS_CLASSICS_DECK,
    ...TWIST_DECK,
    ...EXTRA_DECKS,
    ...musicPrompts,
    ...countyPrompts,
  ];

  const suitable = mix || hasCustomPack
    ? (mix ? everything() : [...allExtras, ...params.packItems!]).filter((item) => {
        if (mix && !item.isAiGenerated && !mix.has(item.format)) return false;
        if (item.format === 'name_the_jam' && !item.isAiGenerated && !activeSongIds.has(item.id)) return false;
        if (item.isSpicy && !params.spiceEnabled) return false;
        if (!isEverydaySlang(item)) return false;
        // Questions for a group and questions for two people who are together never mix.
        if (item.format === 'icebreaker') return item.modes.includes(params.mode);
        return true;
      })
    : everything().filter((item) => {
        if (item.isSpicy && !params.spiceEnabled) return false;
        if (!isEverydaySlang(item)) return false;
        if (!item.modes.includes(params.mode)) return false;
        if (!item.isAiGenerated && !enabledFormatSet.has(item.format)) return false;
        return true;
      });
  return params.accept ? suitable.filter(params.accept) : suitable;
}

export function buildCuratedDeck(params: DeckParams): PromptItem[] {
  const own = params.ownPrompts ?? [];
  if (own.length > 0) {
    const rest = params.totalRounds - own.length;
    const onlyOwn = params.formats?.length === 0;
    const others = rest > 0 && !onlyOwn
      ? buildCuratedDeck({ ...params, ownPrompts: undefined, totalRounds: rest })
      : [];
    // A couples game keeps its rounds, with the host's own questions as the last but one.
    if (params.mode === 'couples' && others.some(isForTwo)) {
      const lastKind = coupleRoundKind(others[others.length - 1]);
      let decider = others.length - 1;
      while (decider > 0 && coupleRoundKind(others[decider - 1]) === lastKind) decider -= 1;
      return [...others.slice(0, decider), ...own, ...others.slice(decider)];
    }
    return orderRounds([...own, ...others], params.difficulty ?? 'mixed', params.tierOf);
  }

  // Later positions were dealt more recently.
  const shown = withSameQuestions(params.recentIds ?? []);
  const seenBefore = new Set(shown);
  const recent = new Map(shown.slice(-HELD_BACK).map((id, i) => [id, i]));
  const difficulty = params.difficulty ?? 'mixed';
  const tierOf = params.tierOf ?? ((item: PromptItem) => item.tier);
  const allowed = (it: PromptItem) => isAllowed(it, difficulty, tierOf(it));
  const mix = params.formats && params.formats.length > 0 ? new Set(params.formats) : null;
  const pool = suitablePrompts(params);

  // Draw lots. Questions written for this occasion and energy hold more tickets, but every
  // suitable question holds one. (The double log turns odds into a random order.)
  const scored = pool
    .map((item) => {
      let odds = 1;
      if (item.occasions.includes(params.occasion)) odds *= 2;
      if (item.energies.includes(params.energy)) odds *= 1.5;
      if (item.format !== 'icebreaker' && !item.isAiGenerated) odds *= TIER_ODDS[difficulty][tierOf(item)] || 1;
      let order = Math.log(odds) - Math.log(-Math.log(Math.random() || Number.MIN_VALUE));
      // The host asked for these.
      if (item.isAiGenerated) order += 1000;
      // Seen lately: behind every fresh question, the longest ago first.
      const seen = recent.get(item.id);
      if (seen !== undefined) order -= 1000 + seen;
      // Seen long ago: still behind every question never shown here.
      else if (seenBefore.has(item.id)) order -= 500;
      // Against the host's difficulty: only when there is truly nothing else.
      if (!allowed(item)) order -= 100_000;
      return { item, order };
    })
    .sort((a, b) => b.order - a.order)
    .map((s) => s.item);

  const selected: PromptItem[] = [];
  const usedIds = new Set<string>();
  const usedFormats = new Set<PromptItem['format']>();

  const pickItem = (predicate: (it: PromptItem) => boolean): PromptItem | null => {
    const found = scored.find((it) => !usedIds.has(it.id) && predicate(it));
    if (!found) return null;
    usedIds.add(found.id);
    const partner = sameQuestion(found.id);
    if (partner) usedIds.add(partner);
    usedFormats.add(found.format);
    selected.push(found);
    return found;
  };

  const isNew = (it: PromptItem) => !seenBefore.has(it.id) && allowed(it);
  const newLeft = () => scored.filter((it) => !usedIds.has(it.id) && isNew(it));
  /** For favourites: a question never shown here, or none at all while other new ones are left. */
  const pickNew = (predicate: (it: PromptItem) => boolean): PromptItem | null =>
    pickItem((it) => isNew(it) && predicate(it)) ?? (newLeft().length > 0 ? null : pickItem(predicate));

  /** Quiz questions for Head to head: every category once before any comes back. */
  const pickQuiz = (played: PromptItem['format'][], easy: boolean): PromptItem | null => {
    // Each partner gets a different question, so both must have choices: "closest guess" needs a shared one.
    const quiz = scored.filter(
      (it) => it.format !== 'icebreaker' && !usedIds.has(it.id) && allowed(it) && it.twistKind !== 'closest_guess'
    );
    const asked = quiz.find((it) => it.isAiGenerated);
    if (asked) return pickItem((it) => it === asked);
    const fresh = quiz.filter(isNew);
    const rested = quiz.filter((it) => !recent.has(it.id));
    const open = fresh.length > 0 ? fresh : rested.length > 0 ? rested : quiz;
    const times = (f: PromptItem['format']) => played.filter((p) => p === f).length;
    const formats = [...new Set(open.map((it) => it.format))];
    const fewest = Math.min(...formats.map(times));
    const waiting = formats.filter((f) => times(f) === fewest);
    const format = !mix && played.length === 0 && waiting.includes('name_the_jam')
      ? 'name_the_jam'
      : waiting[Math.floor(Math.random() * waiting.length)];
    const from = open.filter((it) => it.format === format);
    const chosen = (easy ? from.find((it) => tierOf(it) === 'rahisi') : undefined) ?? from[0];
    return chosen ? pickItem((it) => it === chosen) : null;
  };

  /** The other partner's question: the same kind and just as hard, so neither has it easier. */
  const withTwin = (item: PromptItem): PromptItem => {
    const kind = icebreakerKind(item);
    if (item.format === 'icebreaker' ? !guessesPartner(kind, true) : item.twistKind === 'closest_guess') return item;
    const alike = (it: PromptItem) =>
      it.format === item.format &&
      icebreakerKind(it) === kind &&
      it.twistKind === item.twistKind &&
      it.options?.length === item.options?.length &&
      Boolean(it.isSpicy) === Boolean(item.isSpicy);
    const asHard = (it: PromptItem) => alike(it) && tierOf(it) === tierOf(item);
    const twin =
      pickItem((it) => asHard(it) && isNew(it)) ??
      (kind ? pickItem((it) => alike(it) && isNew(it)) : null) ??
      // Nothing new: one from long ago, even if it is not quite as hard, before a recent one.
      pickItem((it) => asHard(it) && !recent.has(it.id)) ??
      pickItem((it) => alike(it) && allowed(it) && !recent.has(it.id)) ??
      pickItem((it) => alike(it) && allowed(it));
    return twin ? { ...item, twin } : item;
  };

  function dealCoupleRounds(): PromptItem[] {
    const withQuiz = scored.some((it) => it.format !== 'icebreaker' && allowed(it));
    const plan = planCoupleRounds(params.totalRounds, withQuiz);
    // Flirty questions, only when both asked for them: one in a round, in up to half the rounds.
    let spicyLeft = params.spiceEnabled ? Math.max(2, Math.floor(plan.length / 2)) : 0;
    const quizFormats: PromptItem['format'][] = [];
    const pickCouple = (kind: string, spicyFirst: boolean): PromptItem | null => {
      const fits = (it: PromptItem) => it.format === 'icebreaker' && coupleRoundKind(it) === kind;
      const spicy = spicyFirst ? pickItem((it) => fits(it) && isNew(it) && Boolean(it.isSpicy)) : null;
      return spicy ?? pickItem((it) => fits(it) && isNew(it) && !it.isSpicy) ?? pickItem(fits);
    };
    // The deciding round chooses first, so it always has the newest questions.
    const rounds = [...plan].reverse().map(({ kind, size }) => {
      const items: PromptItem[] = [];
      while (items.length < size) {
        const spicyFirst = spicyLeft > 0 && !items.some((it) => it.isSpicy);
        const next = kind === 'quiz'
          ? pickQuiz(quizFormats, difficulty === 'mixed' && items.length === 0)
          : pickCouple(kind, spicyFirst);
        if (!next) break;
        if (next.isSpicy) spicyLeft -= 1;
        if (kind === 'quiz') quizFormats.push(next.format);
        items.push(withTwin(next));
      }
      return { kind, items };
    }).reverse();
    // A small pack can run dry. Any other kind then makes up the length.
    let missing = params.totalRounds - rounds.reduce((n, r) => n + r.items.length, 0);
    for (const r of rounds) {
      while (missing > 0) {
        const extra = r.kind === 'quiz' ? pickQuiz(quizFormats, false) : pickCouple(r.kind, false);
        if (!extra) break;
        r.items.push(withTwin(extra));
        missing -= 1;
      }
    }
    // Every round climbs from light to personal, or from easy to hard.
    const rank = (it: PromptItem) => TIER_RANK[it.format === 'icebreaker' ? it.tier : tierOf(it)] + Math.random() * 0.8;
    return rounds.flatMap((r) => r.items.map((it) => ({ it, at: rank(it) })).sort((x, y) => x.at - y.at).map((x) => x.it));
  }

  // 0. A couples game is played in rounds, each a different kind of challenge.
  if (params.mode === 'couples' && (!mix || mix.has('icebreaker')) && scored.some(isForTwo)) {
    return dealCoupleRounds();
  }

  // 1. Always guarantee at least 1 Vibe Check & Thubutu (icebreaker) and 1 Name the Jam
  // (A host's own mix has no favourites: every chosen category gets the same chance.)
  if (!mix) {
    // (Icebreakers have no answer to remember, so an old one is better than none.)
    if (!usedFormats.has('icebreaker')) pickItem((it) => it.format === 'icebreaker');
    pickNew((it) => it.format === 'name_the_jam');
  }

  // Pub nights and big rooms always get a throwback question and a photo to shout at.
  if (!mix && (params.occasion === 'pub' || params.mode === 'big_room')) {
    pickNew((it) => it.format === 'pub_nostalgia');
    pickNew((it) => it.format === 'guess_reference');
  }

  // 2. Include any custom AI prompts without repeating formats prematurely
  for (const aiItem of scored.filter((it) => it.isAiGenerated)) {
    if (selected.length >= params.totalRounds) break;
    if (!usedIds.has(aiItem.id) && !usedFormats.has(aiItem.format)) {
      usedIds.add(aiItem.id);
      usedFormats.add(aiItem.format);
      selected.push(aiItem);
    }
  }

  // A host's own mix: every chosen category gets a round first, in random order. The rest go
  // where the most questions are still new to this screen, so a small category is not used up
  // while a large one has hundreds waiting. The cap stops the largest from taking over.
  if (mix) {
    const tally = (items: PromptItem[]) => {
      const n = new Map<PromptItem['format'], number>();
      for (const it of items) n.set(it.format, (n.get(it.format) ?? 0) + 1);
      return n;
    };
    const played = tally(selected);
    const count = (f: PromptItem['format']) => played.get(f) ?? 0;
    const cap = Math.ceil(params.totalRounds / mix.size) + 1;
    let easyLeft = difficulty === 'mixed' ? Math.max(1, Math.round(params.totalRounds / 7)) : 0;
    const sizes = tally(scored.filter(allowed));
    let left = [...mix];
    while (selected.length < params.totalRounds && left.length > 0) {
      const waiting = left.filter((f) => count(f) === 0);
      const roomFor = waiting.length > 0 ? waiting : left.filter((f) => count(f) < cap);
      const open = roomFor.length > 0 ? roomFor : left;
      // New questions first. Once they run out, larger categories still go further.
      const fresh = tally(newLeft());
      const withNew = open.filter((f) => fresh.has(f));
      const next = withNew.length > 0 ? withNew : open;
      const supply = withNew.length > 0 ? fresh : sizes;
      const share = (f: PromptItem['format']) =>
        waiting.length > 0 ? Math.random() : ((supply.get(f) ?? 1) / (count(f) + 1)) * (0.7 + Math.random() * 0.6);
      const format = next.map((f) => ({ f, at: share(f) })).sort((x, y) => y.at - x.at)[0].f;
      const easy = easyLeft > 0 && format !== 'icebreaker'
        ? pickItem((it) => it.format === format && tierOf(it) === 'rahisi' && isNew(it))
        : null;
      if (easy) easyLeft -= 1;
      if (easy ?? pickItem((it) => it.format === format)) played.set(format, count(format) + 1);
      else left = left.filter((f) => f !== format);
    }
  }

  // Mixed games always keep one easy round per seven, so everybody scores early on.
  if (difficulty === 'mixed') {
    const already = selected.filter((it) => it.format !== 'icebreaker' && tierOf(it) === 'rahisi').length;
    for (let left = Math.max(1, Math.round(params.totalRounds / 7)) - already; left > 0 && selected.length < params.totalRounds; left--) {
      if (!pickNew((it) => tierOf(it) === 'rahisi' && it.format !== 'icebreaker' && !usedFormats.has(it.format))) break;
    }
  }

  // A longer game gets one question that goes quiet or proud and one that gets a laugh, so the
  // room does not stay on one note. The difficulty setting still decides which are allowed.
  if (params.totalRounds >= 5) {
    for (const moods of [['moving', 'proud'], ['funny']]) {
      if (selected.length >= params.totalRounds) break;
      if (selected.some((it) => it.mood !== undefined && moods.includes(it.mood))) continue;
      pickNew((it) => it.mood !== undefined && moods.includes(it.mood) && allowed(it) && !usedFormats.has(it.format));
    }
  }

  // 3. Fill up to totalRounds using ONLY unused enabled formats until ALL enabled formats are used
  const availableFormats = Array.from(new Set(scored.map((it) => it.format)));
  while (selected.length < params.totalRounds) {
    const unusedFormats = availableFormats.filter((fmt) => !usedFormats.has(fmt));
    if (unusedFormats.length === 0) break;
    const picked = pickNew((it) => !usedFormats.has(it.format));
    if (!picked) break;
  }

  // 4. More rounds than kinds of round: fill up, never two of the same kind in a row
  while (selected.length < params.totalRounds) {
    const lastFmt = selected[selected.length - 1]?.format;
    if (!(pickNew((it) => it.format !== lastFmt) ?? pickItem(() => true))) break;
  }

  return orderRounds(selected, difficulty, tierOf);
}

/** Written for two people who are together, not for a group. */
function isForTwo(it: PromptItem | undefined): boolean {
  return it?.format === 'icebreaker' && it.modes.length === 1 && it.modes[0] === 'couples';
}

/** Orders rounds so no two of the same kind sit back to back where that can be avoided. */
function orderRounds(
  selected: PromptItem[],
  difficulty: DifficultyPreference,
  tierOf: (item: PromptItem) => PromptItem['tier'] = (item) => item.tier
): PromptItem[] {
  const kind = (it: PromptItem | undefined) => (it?.ownCategory ? 'own' : it?.format);
  const ordered: PromptItem[] = [];
  // Mixed games climb: gentle openers first, the hardest questions near the double-points
  // finale. The random part keeps the order from feeling mechanical.
  const climb = (it: PromptItem) =>
    difficulty === 'mixed' && it.format !== 'icebreaker'
      ? TIER_RANK[tierOf(it)] + Math.random() * 0.8
      : Math.random() * 2.8;
  const remaining = selected
    .map((item) => ({ item, at: climb(item) }))
    .sort((a, b) => a.at - b.at)
    .map((x) => x.item);
  while (remaining.length > 0) {
    const lastKind = kind(ordered[ordered.length - 1]);
    const lastMood = ordered[ordered.length - 1]?.mood;
    const freshIdx = remaining.findIndex((it) => kind(it) !== lastKind && (!lastMood || it.mood !== lastMood));
    const diffIdx = freshIdx >= 0 ? freshIdx : remaining.findIndex((it) => kind(it) !== lastKind);
    const next = remaining.splice(Math.max(diffIdx, 0), 1)[0];
    // Only this kind is left: put it back at the latest place where it has no neighbour of its kind.
    let at = ordered.length;
    if (diffIdx < 0) {
      while (at > 0 && (kind(ordered[at - 1]) === kind(next) || kind(ordered[at]) === kind(next))) at -= 1;
      if (at === 0 && kind(ordered[0]) === kind(next)) at = ordered.length;
    }
    ordered.splice(at, 0, next);
  }

  return ordered;
}

export interface EasinessRatingInfo {
  /** 5 is the easiest. Stored with questions and saved results; players see `difficulty`. */
  score: 1 | 2 | 3 | 4 | 5;
  /** The same rating the way players read it: 5 is the hardest and pays the most. */
  difficulty: 1 | 2 | 3 | 4 | 5;
  labelEn: string;
  labelSw: string;
  hintEn: string;
  hintSw: string;
}

export const EASINESS_RATING_META: Record<1 | 2 | 3 | 4 | 5, EasinessRatingInfo> = {
  5: {
    score: 5,
    difficulty: 1,
    labelEn: 'Very Easy',
    labelSw: 'Rahisi Sana',
    hintEn: 'Everyday Kenyan staple almost everyone gets right',
    hintSw: 'Neno au swali la kila siku linalojulikana na wengi',
  },
  4: {
    score: 4,
    difficulty: 2,
    labelEn: 'Easy',
    labelSw: 'Rahisi',
    hintEn: 'Common urban slang or well-known local knowledge',
    hintSw: 'Sheng au maarifa ya kawaida mjini',
  },
  3: {
    score: 3,
    difficulty: 3,
    labelEn: 'Moderate',
    labelSw: 'Wastani',
    hintEn: 'Conversational Sheng or mid-level Kenyan trivia',
    hintSw: 'Kiwango cha kati kinachohitaji uelewa wa mtaa',
  },
  2: {
    score: 2,
    difficulty: 4,
    labelEn: 'Tricky',
    labelSw: 'Ngumu Kiasi',
    hintEn: 'Deep neighborhood slang or razor-close distractors',
    hintSw: 'Sheng ya ndani au machaguo yanayokaribiana sana',
  },
  1: {
    score: 1,
    difficulty: 5,
    labelEn: 'Hardcore',
    labelSw: 'Ngumu Sana',
    hintEn: 'Rare word or deep local trivia',
    hintSw: 'Mtihani mzito kwa wataalamu wa mitaa tu',
  },
};

const SHENG_EASINESS_BY_ID: Record<string, 1 | 2 | 3 | 4 | 5> = {
  'sh-1': 3,
  'sh-2': 3,
  'sh-3': 2,
  'sh-4': 4,
  'sh-5': 2,
  'sh-6': 2,
  'sh-7': 3,
  'sh-8': 4,
  'sh-9': 3,
  'sh-10': 3,
  'sh-11': 3,
  'sh-12': 3,
  'sh-13': 2,
  'sh-14': 2,
  'sh-15': 3,
  'sh-16': 2,
  'sh-18': 4,
  'sh-20': 2,
  'sh-21': 1,
  'sh-22': 2,
  'sh-23': 1,
  'sh-24': 2,
  'sh-25': 3,
  'sh-26': 3,
  'sh-27': 3,
};

/**
 * Rates any prompt item on a 1 (Hardcore) to 5 (Very Easy) "easiness to get correct" scale.
 */
export function getPromptEasiness(item: Pick<PromptItem, 'id' | 'tier' | 'easinessScore'>): EasinessRatingInfo {
  const mappedScore = item.easinessScore ?? SHENG_EASINESS_BY_ID[item.id];
  if (mappedScore) {
    return EASINESS_RATING_META[mappedScore];
  }
  const fallbackScore: 1 | 2 | 3 | 4 | 5 =
    item.tier === 'rahisi' ? 5 : item.tier === 'kati' ? 3 : 2;
  return EASINESS_RATING_META[fallbackScore];
}

export interface ShengDictionaryWord {
  id: string;
  word: string;
  meaningEn: string;
  meaningSw: string;
  noteEn: string;
  noteSw: string;
  source: string;
  easiness: EasinessRatingInfo;
  prompt: PromptItem;
}

const SHENG_WORD_BY_ID: Record<string, string> = {
  'sh-1': 'Jirongo',
  'sh-2': 'Ruabe',
  'sh-3': 'Kudonjo',
  'sh-4': 'Kugwaya',
  'sh-5': 'Umoroto',
  'sh-6': 'Oteroh',
  'sh-7': 'Uduu',
  'sh-8': 'Kusiaka',
  'sh-9': 'Diglo',
  'sh-10': 'Chaji',
  'sh-11': 'Kuzoza',
  'sh-12': 'Mchaka',
  'sh-13': 'Chwaka',
  'sh-14': 'Gwangi',
  'sh-15': 'Riswa!',
  'sh-16': 'Ordinare',
  'sh-18': 'Vako',
  'sh-20': 'Arbesa',
  'sh-21': 'Usambwenya',
  'sh-22': 'Ondole',
  'sh-23': "Ng'edhia",
  'sh-24': 'Achwiti',
  'sh-25': 'Kiblanda',
  'sh-26': 'Wangora',
  'sh-27': 'Ndao',
  'sh-28': 'Mbogi',
  'sh-29': 'Ocha',
  'sh-30': 'Tei',
  'sh-31': 'Sanse',
  'sh-32': 'Hao',
  'sh-33': 'Ubao',
  'sh-34': 'Bazu',
  'sh-35': 'Doba',
  'sh-36': 'Mwakenya',
  'sh-37': 'Ngepa',
  'sh-38': 'Banjuka',
  'sh-39': 'Ngori',
  'sh-40': 'Kulenga',
  'sh-41': 'Rieng',
  'sh-42': 'Shavaa',
  'sh-43': 'Wera',
  'sh-44': 'Njaro',
  'sh-45': 'Packe',
  'sh-46': 'Pandisia',
  'sh-48': 'Mchengo',
  'sh-49': 'Fyam',
  'sh-50': 'Kugunaguna',
};

export function getShengWordLabel(item: PromptItem): string {
  if (SHENG_WORD_BY_ID[item.id]) return SHENG_WORD_BY_ID[item.id];
  const quoteMatch = item.prompt.match(/"([^"]{2,24})"/);
  return quoteMatch?.[1] ?? 'Sheng';
}

/** Returns all curated Sheng Dictionary cards paired with their word label, meaning, source, and easiness rating. */
export function getShengDictionaryWords(): ShengDictionaryWord[] {
  return CURATED_DECK.filter((item) => item.format === 'sheng_bluff').map((item) => ({
    id: item.id,
    word: getShengWordLabel(item),
    meaningEn: item.answer,
    meaningSw: item.swahiliAnswer || item.answer,
    noteEn: item.culturalNote,
    noteSw: item.swahiliCulturalNote || item.culturalNote,
    source: item.credit || 'Kenyan Street Canon',
    easiness: getPromptEasiness(item),
    prompt: item,
  }));
}

