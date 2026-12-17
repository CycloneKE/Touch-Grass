import { buildCountyClashPrompts, COUNTY_FACTS } from './countyFacts';
import { MUSIC_CATALOG, songToPromptItem } from './musicCatalog';
import { PUB_NOSTALGIA_DECK } from './pubNostalgiaDeck';
import { TWIST_DECK } from './twistDeck';
import {
  normalizeLanguageMix,
  type CountyFactItem,
  type EnergyLevel,
  type LanguageMix,
  type MusicEraFilter,
  type MusicThemeFilter,
  type OccasionType,
  type PlayMode,
  type PromptItem,
  type SongCatalogItem,
} from './types';

export const CURATED_DECK: PromptItem[] = [
  // ========================
  // 1. KITENDAWILI & METHALI (Advanced Riddles & Proverbs)
  // ========================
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
    reviewerNote: 'Verify KCSE kitendawili wording & answer (konokono).',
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
    reviewerNote: 'Verify banana/mgomba riddle.',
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
    reviewerNote: 'Verify exact methali wording.',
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
    options: [
      'Whoever lifted you into status or power can also bring you down',
      'Always help a stranger balance a heavy load at dusk',
      'A heavy burden feels lighter when shared with siblings',
      'Never climb higher than the branch holding your weight',
    ],
    swahiliOptions: [
      'Aliyekupandisha cheo au kukusaidia ndiye anayeweza kukushusha pia',
      'Msaidie msafiri kubeba mzigo mzito kabla ya giza kuingia',
      'Mzigo mzito huwa mwepesi ukibebwa na ndugu wawili',
      'Usikwee mti mrefu kuliko tawi linalokushikilia',
    ],
    correctIndex: 0,
    answer: 'Whoever lifted you into status or power can also bring you down',
    swahiliAnswer: 'Aliyekupandisha cheo au kukusaidia ndiye anayeweza kukushusha pia',
    culturalNote: 'Literally "the one who hoisted the load onto your head is the one who will take it off"—a staple KCSE Fasihi proverb on patronage and power.',
    swahiliCulturalNote: 'Hutumika katika fasihi na siasa kuonya kuwa mhisani au bosi aliyekuinua anaweza kukunyang’anya neema hiyo ukikosea.',
    credit: 'KCSE Fasihi Archive',
    reviewed: false,
    reviewerNote: 'Verify KCSE proverb meaning.',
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
    reviewerNote: 'Verify methali wording.',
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
    reviewerNote: 'Verify methali wording.',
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
    options: [
      'A KES 500 banknote',
      'A KES 200 banknote',
      'A KES 1,000 banknote',
      'A KES 100 banknote',
    ],
    swahiliOptions: [
      'Noti ya shilingi 500',
      'Noti ya shilingi 200',
      'Noti ya shilingi 1,000',
      'Noti ya shilingi 100',
    ],
    correctIndex: 0,
    answer: 'A KES 500 banknote',
    swahiliAnswer: 'Noti ya shilingi 500',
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
    options: [
      'KES 200',
      'KES 500',
      'KES 100',
      'KES 50',
    ],
    swahiliOptions: [
      'Shilingi 200',
      'Shilingi 500',
      'Shilingi 100',
      'Shilingi 50',
    ],
    correctIndex: 0,
    answer: 'KES 200',
    swahiliAnswer: 'Shilingi 200',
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
    options: [
      'To arrive, walk in, or make an entrance at a place',
      'To dodge the bouncer and slip out the back door',
      'To order another round before the kitchen closes',
      'To stay quiet in the corner observing the room',
    ],
    swahiliOptions: [
      'Kuingia ndani au kufika eneo husika',
      'Kutoroka mlango wa nyuma kabla ya bili kuletwa',
      'Kuagiza raundi nyingine kabla jikoni hakujafungwa',
      'Kukaa kimya pembeni ukiwatazama watu',
    ],
    correctIndex: 0,
    answer: 'To arrive, walk in, or make an entrance at a place',
    swahiliAnswer: 'Kuingia ndani au kufika eneo husika',
    culturalNote: 'Borrowed from the Dholuo verb "donjo" (to enter)—classic proof of how Kenyan Sheng blends coastal Swahili with upcountry languages.',
    swahiliCulturalNote: 'Limetoholewa kutoka neno la Kidholuo "donjo" (kuingia), mfano halisi wa jinsi Sheng inavyochota maneno kutoka makabila ya Kenya.',
    reviewed: false,
    reviewerNote: 'Verify Kudonjo Sheng etymology.',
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
    options: [
      'To chicken out, panic, or get cold feet',
      'To brag noisily about money you do not have',
      'To leave a WhatsApp voice note over three minutes long',
      'To get stuck in evening traffic without fuel',
    ],
    swahiliOptions: [
      'Kuogopa, kusita au kupoteza ujasiri',
      'Kujigamba kwa sauti kubwa kuhusu pesa',
      'Kutuma ujumbe mrefu wa sauti kwenye WhatsApp',
      'Kukwama kwenye msongamano wa magari bila mafuta',
    ],
    correctIndex: 0,
    answer: 'To chicken out, panic, or get cold feet',
    swahiliAnswer: 'Kuogopa, kusita au kupoteza ujasiri',
    culturalNote: 'Whether it’s approaching a crush or stepping up to karaoke after two drinks, "usigwaye" tells your friend not to fold.',
    swahiliCulturalNote: 'Ni himizo la mtaani la kutokata tamaa au kuingiwa na woga mbele ya changamoto.',
    reviewed: false,
    reviewerNote: 'Verify Kugwaya Sheng definition.',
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
    options: [
      'Relentless hustle, hard work, and daily grind',
      'Showing off freshly bought designer sneakers',
      'Midnight estate gossip outside a kiosk',
      'An unexpected M-Pesa reversal after a party',
    ],
    swahiliOptions: [
      'Juhudi kubwa, kuhangaika na kusaka riziki kwa bidii',
      'Kujionyesha na viatu vipya vya gharama',
      'Porojo za usiku nje ya duka la mtaani',
      'Kufuta muamala wa M-Pesa baada ya sherehe',
    ],
    correctIndex: 0,
    answer: 'Relentless hustle, hard work, and daily grind',
    swahiliAnswer: 'Juhudi kubwa, kuhangaika na kusaka riziki kwa bidii',
    culturalNote: 'Derived playfully from "moto" (fire/heat)—someone staying on their "umoroto" is working nonstop to change their situation.',
    swahiliCulturalNote: 'Limetokana na "moto"—mtu aliye kwenye umoroto anachapa kazi bila kupumzika.',
    reviewed: false,
    reviewerNote: 'Verify Umoroto Sheng definition.',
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
    options: [
      'A certified champion, solid guy, and dependable real one',
      'A snitch who leaks weekend plans to everyone',
      'A rookie who always orders the weakest round',
      'A flashy talker who vanishes when bills drop',
    ],
    swahiliOptions: [
      'Bingwa, mtu imara na wa kutegemewa kila wakati',
      'Msaliti anayevujisha mipango ya kundi',
      'Mgeni wa jiji asiyejua mitaa vizuri',
      'Mwongeaji mwingi anayetoroka bili ikifika',
    ],
    correctIndex: 0,
    answer: 'A certified champion, solid guy, and dependable real one',
    swahiliAnswer: 'Bingwa, mtu imara na wa kutegemewa kila wakati',
    culturalNote: 'High praise in deep Sheng—an "Oteroh" delivers when it matters most and never lets the mbogi down.',
    swahiliCulturalNote: 'Hii ni sifa kubwa mtaani kwa mtu anayesimama imara na kuwaokoa wenzake wakati mgumu.',
    reviewed: false,
    reviewerNote: 'Verify Oteroh Sheng definition.',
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
    options: [
      'Total nonsense, fake, or worthless hype',
      'Freshly cooked street food worth queuing for',
      'An exclusive VIP backroom only locals know',
      'A smooth lie told to calm down traffic police',
    ],
    swahiliOptions: [
      'Upuuzi mtupu, kitu feki au kisicho na maana',
      'Chakula kitamu cha mtaani kinachogombewa',
      'Sehemu ya siri ya VIP inayojulikana na wenyeji tu',
      'Uongo mtamu wa kujinasua kwenye trafiki',
    ],
    correctIndex: 0,
    answer: 'Total nonsense, fake, or worthless hype',
    swahiliAnswer: 'Upuuzi mtupu, kitu feki au kisicho na maana',
    culturalNote: 'From shady deals to weak excuses for showing up two hours late, genuine Nairobians shut it down with one word: "Hizo ni uduu!"',
    swahiliCulturalNote: 'Kuanzia bidhaa bandia hadi visingizio dhaifu, mtaani hukatwa kwa neno moja tu: "Huo ni uduu!"',
    reviewed: false,
    reviewerNote: 'Verify Uduu Sheng meaning.',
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
    options: [
      'Bolt and take off running at full speed',
      'Lower your voice before the landlord hears',
      'Pass the roast meat platter down the table',
      'Check your phone balance before ordering',
    ],
    swahiliOptions: [
      'Kutimua mbio kali na kukimbia haraka',
      'Kupunguza sauti kabla mwenye nyumba hajasikia',
      'Kupitisha sinia la nyama choma mezani',
      'Kuangalia salio la simu kabla ya kuagiza',
    ],
    correctIndex: 0,
    answer: 'Bolt and take off running at full speed',
    swahiliAnswer: 'Kutimua mbio kali na kukimbia haraka',
    culturalNote: 'When trouble or a sudden downpour hits, nobody jogs gently—you "siaka" before getting caught.',
    swahiliCulturalNote: 'Mvua ikianza ghafla au hatari ikitokea, vijana hawatembei—wanasiaka.',
    reviewed: false,
    reviewerNote: 'Verify Siaka Sheng meaning.',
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
    options: [
      '"Are you following / catching my drift?"',
      '"Have you paid your share of the bill yet?"',
      '"Are we still meeting up later tonight?"',
      '"Did you hear who else arrived?"',
    ],
    swahiliOptions: [
      '"Je, unanielewa au unashika ninachosema?"',
      '"Umeshalipa sehemu yako ya bili?"',
      '"Bado tutakutana usiku wa leo?"',
      '"Umesikia ni nani mwingine amefika?"',
    ],
    correctIndex: 0,
    answer: '"Are you following / catching my drift?"',
    swahiliAnswer: '"Je, unanielewa au unashika ninachosema?"',
    culturalNote: 'Evolved from "do you dig?" into sleek Nairobi code—if someone finishes a wild point with "Unadiglo?", you nod like an insider.',
    swahiliCulturalNote: 'Neno hili la kisasa linapima kama mwenzako yuko pamoja nawe kwenye mazungumzo ya mtaa.',
    reviewed: false,
    reviewerNote: 'Verify Diglo Sheng meaning.',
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
    reviewerNote: 'Verify KCSE Biology pulmonary vein fact.',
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
    culturalNote: 'Before Sir Evelyn Baring (Emergency governor) and Patrick Renison left, Malcolm MacDonald oversaw the final colonial transition and stayed on briefly as Governor-General.',
    swahiliCulturalNote: 'Kabla ya Kenya kuwa Jamhuri mwaka 1964, Malcolm MacDonald alihudumu kama Gavana Mkuu chini ya Malkia huku Kenyatta akiwa Waziri Mkuu.',
    reviewed: false,
    reviewerNote: 'Verify Malcolm MacDonald Governor-General 1963-1964.',
  },
  {
    id: 'kc-3',
    format: 'kcpe_revenge',
    tier: 'ngumu',
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'family', 'pub'],
    energies: ['lit', 'savage'],
    prompt: 'KCSE Geography: Over 80% of Lake Turkana’s incoming river water flows in from WHICH river?',
    englishPrompt: 'East African Geography: Over 80% of Lake Turkana’s inflow comes from which major river?',
    swahiliPrompt: 'Jiografia KCSE: Zaidi ya asilimia 80 ya maji yanayoingia Ziwa Turkana yanatoka katika mto upi?',
    options: [
      'Omo River (from Ethiopia)',
      'Turkwel River',
      'Kerio River',
      'Ewaso Ng’iro River',
    ],
    swahiliOptions: [
      'Mto Omo (kutoka Ethiopia)',
      'Mto Turkwel',
      'Mto Kerio',
      'Mto Ewaso Ng’iro',
    ],
    correctIndex: 0,
    answer: 'Omo River (from Ethiopia)',
    swahiliAnswer: 'Mto Omo (kutoka Ethiopia)',
    culturalNote: 'While Turkwel and Kerio feed Lake Turkana from the Kenyan side, the mighty Omo River pouring south from the Ethiopian highlands supplies the overwhelming majority.',
    swahiliCulturalNote: 'Ingawa mito ya Turkwel na Kerio inaingia kutokea Kenya, Mto Omo kutoka milima ya Ethiopia ndio mlishaji mkuu wa Ziwa Turkana.',
    reviewed: false,
    reviewerNote: 'Verify Omo River share of Lake Turkana inflow.',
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
    culturalNote: 'Dr. Margaret Ogola’s 1994 masterpiece swept the Commonwealth Writers’ Prize—while Grace Ogot wrote "The Promised Land" and Marjorie Macgoye wrote "Coming to Birth".',
    swahiliCulturalNote: 'Dk. Margaret Ogola aliandika kisa cha Akoko na vizazi vyake (1994), huku Grace Ogot na Marjorie Macgoye wakiwa waandishi wenzake mashuhuri.',
    reviewed: false,
    reviewerNote: 'Verify Margaret Ogola attribution.',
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
    options: [
      'Potassium (Kalium)',
      'Phosphorus',
      'Calcium',
      'Krypton',
    ],
    swahiliOptions: [
      'Potasiamu (Potassium / Kalium)',
      'Fosforasi (Phosphorus)',
      'Kalsiamu (Calcium)',
      'Kriptoni (Krypton)',
    ],
    correctIndex: 0,
    answer: 'Potassium (Kalium)',
    swahiliAnswer: 'Potasiamu (Potassium / Kalium)',
    culturalNote: 'Nitrogen (N), Phosphorus (P), and Potassium (K, from Latin "kalium")—one of the most frequently missed Chemistry vs. Agriculture crossover questions.',
    swahiliCulturalNote: 'Naitrojeni (N), Fosforasi (P) na Potasiamu (K kutoka Kilatini "kalium") ndio mchanganyiko mkuu wa mbolea ya NPK.',
    reviewed: false,
    reviewerNote: 'Verify NPK chemistry notation.',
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
    reviewerNote: 'Verify Swahili ngeli U-ZI for ukuta/kuta.',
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
    reviewerNote: 'Verify Article 138(4) 24-county threshold.',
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
    prompt: 'You hop onto a Route 111 matatu near Railways / Kencom in Nairobi CBD. Which exact corridor will it take you along?',
    englishPrompt: 'Nairobi Commuter Test: Along which exact Nairobi corridor does a Route 111 matatu run out of CBD?',
    swahiliPrompt: 'Mtihani wa Nairobi: Ukipanda matatu ya Namba 111 mjini, itapita barabara ipi kuu?',
    options: [
      'Ngong Road through Dagoretti Corner & Karen toward Ngong',
      'Lang’ata Road through Galleria toward Ongata Rongai',
      'Waiyaki Way through Kangemi toward Kikuyu',
      'Mombasa Road through Cabanas toward Kitengela',
    ],
    swahiliOptions: [
      'Barabara ya Ngong kupitia Dagoretti Corner na Karen hadi Ngong',
      'Barabara ya Lang’ata kupitia Galleria hadi Ongata Rongai',
      'Barabara ya Waiyaki Way kupitia Kangemi hadi Kikuyu',
      'Barabara ya Mombasa kupitia Cabanas hadi Kitengela',
    ],
    correctIndex: 0,
    answer: 'Ngong Road through Dagoretti Corner & Karen toward Ngong',
    swahiliAnswer: 'Barabara ya Ngong kupitia Dagoretti Corner na Karen hadi Ngong',
    culturalNote: 'Rongai uses 125/126 via Lang’ata Road, Kikuyu uses 105 via Waiyaki Way, Kitengela uses 110—while Route 111 owns Ngong Road!',
    swahiliCulturalNote: 'Rongai ni 125/126, Kikuyu ni 105, Kitengela ni 110—lakini Namba 111 ni mfalme wa Ngong Road!',
    reviewed: false,
    reviewerNote: 'Verify Nairobi routes 111, 125/126, 105, 110.',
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
    reviewerNote: 'Verify Ambassador stage Nairobi routes.',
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
    reviewerNote: 'Verify Route 58 Buruburu.',
  },
  {
    id: 'mt-4',
    format: 'matatu_madness',
    tier: 'ngumu',
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'pub', 'family'],
    energies: ['chill', 'lit'],
    prompt: 'At the Kenyan coast, which two areas does the Likoni Ferry directly link across Kilindini Harbour?',
    englishPrompt: 'Coastal Transit: Which two landmasses does Mombasa’s Likoni Ferry directly connect?',
    swahiliPrompt: 'Usafiri wa Pwani: Kivuko cha Feri ya Likoni kinaunganisha maeneo yapi mawili moja kwa moja?',
    options: [
      'Mombasa Island and Likoni (South Coast toward Diani)',
      'Mombasa Island and Nyali (North Coast)',
      'Kilifi town and Malindi across Kilifi Creek',
      'Lamu Island and Mokowe jetty',
    ],
    swahiliOptions: [
      'Kisiwa cha Mombasa na Likoni (Pwani ya Kusini)',
      'Kisiwa cha Mombasa na Nyali (Pwani ya Kaskazini)',
      'Mji wa Kilifi na Malindi',
      'Kisiwa cha Lamu na Mokowe',
    ],
    correctIndex: 0,
    answer: 'Mombasa Island and Likoni (South Coast toward Diani)',
    swahiliAnswer: 'Kisiwa cha Mombasa na Likoni (Pwani ya Kusini)',
    culturalNote: 'Nyali uses a bridge to the North Coast—while everyone headed south toward Shelly Beach, Ukunda, and Diani boards the Likoni Ferry.',
    swahiliCulturalNote: 'Upande wa kaskazini (Nyali) una daraja, lakini wasafiri wa kuelekea Likoni, Ukunda na Diani hutumia feri.',
    reviewed: false,
    reviewerNote: 'Verify Likoni Ferry geography.',
  },
  {
    id: 'mt-5',
    format: 'matatu_madness',
    tier: 'rahisi',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['couples', 'squad', 'family', 'pub'],
    energies: ['chill', 'lit'],
    prompt: 'On a road trip along the Nairobi–Nakuru highway, why do mats and private cars always pull over at Kikopey just past Gilgil?',
    englishPrompt: 'Kenyan Highway Ritual: Travellers stopping at Kikopey near Gilgil are almost always hunting for what?',
    swahiliPrompt: 'Safari ya Nakuru: Wasafiri wanaosimama eneo la Kikopey karibu na Gilgil mara nyingi hufuata nini hasa?',
    options: [
      'Freshly roasted goat nyama choma by the roadside',
      'Hot coastal mahamri and cardamom chai',
      'Sun-dried Lake Victoria omena and mandazi',
      'Fresh roasted green maize and boiled eggs',
    ],
    swahiliOptions: [
      'Nyama choma ya mbuzi moto moto kando ya barabara',
      'Mahamri ya pwani na chai ya iliki',
      'Omena mikavu ya Ziwa Victoria na mandazi',
      'Mahindi ya kuchoma na mayai ya kuchemsha',
    ],
    correctIndex: 0,
    answer: 'Freshly roasted goat nyama choma by the roadside',
    swahiliAnswer: 'Nyama choma ya mbuzi moto moto kando ya barabara',
    culturalNote: 'Halfway to Nakuru, Kikopey’s smoky charcoal grills and foil-wrapped mbuzi choma turn any quick pit stop into a full feast.',
    swahiliCulturalNote: 'Ukiona moshi wa mkaa Kikopey njiani kuelekea Nakuru, jua ni muda wa kupakia mbuzi choma kwenye karatasi ya foil.',
    reviewed: false,
    reviewerNote: 'Verify Kikopey Gilgil nyama choma reputation.',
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
    reviewerNote: 'Verify mbaazi = pigeon peas.',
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
    reviewerNote: 'Verify njahi = lablab/hyacinth beans.',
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
    reviewerNote: 'Verify Lake Victoria Luo fish names.',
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
    reviewerNote: 'Verify Swahili spice translations.',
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
    reviewerNote: 'Verify Kenyan gorogoro vs debe measure.',
  },

  // ========================
  // 8. ICEBREAKERS & COUPLES CHALLENGES (Love, Family, Friendship, Money & Life in Kenya)
  // ========================
  {
    id: 'ib-c1',
    format: 'icebreaker',
    icebreakerSubType: 'couple_match',
    tier: 'kati',
    modes: ['couples'],
    occasions: ['couples', 'icebreaker'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'Family & In-Laws Sync: A sibling calls on the 20th of the month with an urgent KES 15,000 shortfall. What rule do you and your partner actually agree on?',
    englishPrompt: 'Money & Family Sync: A relative calls mid-month with an urgent KES 15,000 request. What rule does your partner expect?',
    swahiliPrompt: 'Ndoa na Familia: Ndugu anaomba msaada wa haraka wa KES 15,000 tarehe ishirini. Mwenzi wako anatarajia utaratibu upi?',
    options: [
      'Talk it over together first before sending anything',
      'Handle it if urgent, then tell each other honestly later',
      'Help strictly out of personal fun-money allowance',
      'Pitch in half now and politely cap the rest',
    ],
    swahiliOptions: [
      'Kujadiliana pamoja kwanza kabla ya kutuma pesa',
      'Kutatua dharura kisha kumwambia mwenzi ukweli baadaye',
      'Kutoa kutoka fedha binafsi pekee bila kugusa bajeti ya pamoja',
      'Kuchangia nusu sasa na kuweka mpaka wazi',
    ],
    answer: 'Sync your honest money boundary & talk about why!',
    swahiliAnswer: 'Linganisheni msimamo wenu kuhusu pesa na familia!',
    culturalNote: '"Black tax" and supporting extended family without hurting your own household is one of the realest Kenyan couple conversations—match picks and unpack why.',
    swahiliCulturalNote: 'Kusaidia ndugu bila kuvuruga bajeti ya nyumbani ni gumzo la msingi kwa wapenzi wengi—linganisheni mitazamo yenu!',
    reviewed: false,
    reviewerNote: 'Couples family/money boundary check.',
  },
  {
    id: 'ib-c2',
    format: 'icebreaker',
    icebreakerSubType: 'couple_match',
    tier: 'kati',
    modes: ['couples'],
    occasions: ['couples', 'icebreaker'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'In-Law Boundaries: If one of your parents drops subtle criticism about how you run your home during a visit, what is your partner’s ideal move?',
    englishPrompt: 'Family Boundaries: When a parent criticises how you both run your home, how does your partner want you to react?',
    swahiliPrompt: 'Mipaka ya Wakwe: Mzazi akitoa lawama kuhusu jinsi mnavyoendesha nyumba yenu, mwenzi wako anatarajia msimamo upi?',
    options: [
      'Back my partner privately and address my parent 1-on-1 later',
      'Step in warmly on the spot so my partner isn’t alone',
      'Smile politely to keep peace, then laugh about it together later',
      'Hold a calm joint conversation with both parents next week',
    ],
    swahiliOptions: [
      'Kumlinda mwenzi faraghani na kuzungumza na mzazi wangu baadaye',
      'Kuingilia kati kwa heshima papo hapo mwenzi asijisikie mpweke',
      'Kutabasamu kuweka amani kisha kulimaliza pamoja baadaye',
      'Kuwakabili wazazi pamoja kwa utulivu wiki inayofuata',
    ],
    answer: 'United front wins Couple Sync points!',
    swahiliAnswer: 'Umoja wenu mbele ya familia ndio ushindi!',
    culturalNote: 'Kenyan relationships test teamwork when elders weigh in—knowing whether your partner wants instant backup or quiet diplomacy prevents silent resentment.',
    swahiliCulturalNote: 'Kujua kama mwenzi wako anataka utetezi wa papo hapo au diplomasia ya faragha huepusha migongano ya kifamilia.',
    reviewed: false,
    reviewerNote: 'Couples in-law boundaries check.',
  },
  {
    id: 'ib-c3',
    format: 'icebreaker',
    icebreakerSubType: 'couple_match',
    tier: 'kati',
    modes: ['couples'],
    occasions: ['couples', 'icebreaker'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'Friendship Loyalty Check: A long-time friend of your partner consistently makes slick "jokes" at your expense. How should it be handled?',
    englishPrompt: 'Friendship & Loyalty: When your partner’s old friend keeps making subtle digs at you, what should happen next?',
    swahiliPrompt: 'Urafiki na Uaminifu: Rafiki wa zamani wa mwenzi wako akiendelea kutoa vijembe dhidi yako, hatua ipi ni bora?',
    options: [
      'The partner whose friend it is pulls them aside privately',
      'Check them lightly in the moment with a calm boundary',
      'Quietly reduce group hangouts without big drama',
      'Wait to see if it happens one more time before speaking up',
    ],
    swahiliOptions: [
      'Mwenye rafiki huyo amvute pembeni na kumweka sawa faraghani',
      'Kumjibu kwa utani mzito papo hapo aelewe mipaka',
      'Kupunguza kukutana nao kimya kimya bila ugomvi',
      'Kusubiri aonyeshe tena ndipo hatua ichukuliwe',
    ],
    answer: 'Match expectations on protecting each other!',
    swahiliAnswer: 'Linganisheni msimamo wa kulindana mbele ya marafiki!',
    culturalNote: 'Balancing day-one squad friendships with protecting your partner’s peace is an art—matching here shows how closely you read each other.',
    swahiliCulturalNote: 'Kusawazisha urafiki wa muda mrefu na heshima ya mpenzi wako ni nguzo ya uhusiano imara.',
    reviewed: false,
    reviewerNote: 'Couples friendship loyalty prompt.',
  },
  {
    id: 'ib-c4',
    format: 'icebreaker',
    icebreakerSubType: 'would_you_rather',
    tier: 'kati',
    modes: ['couples'],
    occasions: ['couples', 'icebreaker'],
    energies: ['chill', 'lit'],
    prompt: 'Life Goals Crossroads: Put savings into a quiet 25-guest ruracio + first plot/investment, OR host one grand Kenyan wedding everyone remembers?',
    englishPrompt: 'Future Planning: Would you rather keep it to 25 guests + buy land/invest, OR host the huge unforgettable Kenyan celebration?',
    swahiliPrompt: 'Ndoto za Maisha: Ungependelea sherehe ndogo ya watu 25 na kununua shamba/uwekezaji, AU harusi kubwa isiyosahaulika?',
    options: [
      'Quiet 25-guest celebration + land / investment',
      'Full unforgettable Kenyan celebration with our people',
    ],
    swahiliOptions: [
      'Sherehe ndogo ya watu 25 + uwekezaji wa kudumu',
      'Sherehe kubwa ya kukata na shoka na ndugu na marafiki',
    ],
    answer: 'Compare life priorities and see where you meet!',
    swahiliAnswer: 'Linganisheni vipaumbele vyenu vya maisha ya baadaye!',
    culturalNote: 'From kamati ya harusi WhatsApp groups to plots in Juja or Kisaju, every Kenyan couple debates legacy vs. celebration.',
    swahiliCulturalNote: 'Kuanzia vikao vya harusi hadi ununuzi wa ardhi, hili ni swali linalofichua malengo halisi ya wapenzi.',
    reviewed: false,
    reviewerNote: 'Couples life/wedding priorities prompt.',
  },
  {
    id: 'ib-c5',
    format: 'icebreaker',
    icebreakerSubType: 'couple_match',
    tier: 'rahisi',
    modes: ['couples'],
    occasions: ['couples', 'icebreaker'],
    energies: ['chill', 'lit'],
    prompt: 'Stress & Love Sync: After a brutal week where your partner goes unusually quiet, what actually reaches them fastest?',
    englishPrompt: 'Love & Care Sync: When your partner is overwhelmed and quiet, which gesture reaches them best?',
    swahiliPrompt: 'Upendo na Utulivu: Mwenzi wako akizidiwa na mawazo na kukaa kimya, ni hatua ipi inayomsaidia haraka zaidi?',
    options: [
      'Quiet company on the couch with zero pressure to explain',
      'Quietly taking chores, errands, or dinner off their plate',
      'Sitting down together for an honest late-night talk',
      'Pulling them out for fresh air and a long scenic drive',
    ],
    swahiliOptions: [
      'Kukaa karibu kwa utulivu bila kumshinikiza aongee',
      'Kumsaidia kazi za nyumbani na maandalizi ya chakula kimya kimya',
      'Kuketi pamoja usiku kwa mazungumzo ya wazi kutoka moyoni',
      'Kumtoa nje kupunga hewa na kuendesha gari kwa utulivu',
    ],
    answer: 'Match what truly restores your partner!',
    swahiliAnswer: 'Linganisheni kile kinachompa mwenzi wako ahueni ya kweli!',
    culturalNote: 'What comforts you isn’t always what comforts your partner—getting this right is better than a thousand flowers.',
    swahiliCulturalNote: 'Kujua namna ya kumtuliza mpenzi wako anapokuwa na msongo wa mawazo ni lugha bora ya mapenzi.',
    reviewed: false,
    reviewerNote: 'Couples emotional support sync.',
  },
  {
    id: 'ib-c6',
    format: 'icebreaker',
    icebreakerSubType: 'dare_story',
    tier: 'rahisi',
    modes: ['couples'],
    occasions: ['couples', 'icebreaker'],
    energies: ['chill', 'lit'],
    prompt: 'Gratitude & Roots Story: Share one moment from the past year when your partner defended you, showed up unexpectedly, or made you feel deeply chosen.',
    englishPrompt: 'Heart-to-Heart Story: Tell your partner about a moment this year when they showed up for you and made you feel truly chosen.',
    swahiliPrompt: 'Hadithi ya Moyo: Msimulie mwenzi wako tukio moja la mwaka huu alipokusimamia au kukufanya ujisikie umechaguliwa kweli.',
    options: ['Shared & Connected (+150 pts)', 'Skip (Zero Penalty)'],
    swahiliOptions: ['Nimeshirikisha kutoka moyoni (+150 pts)', 'Ruka (Bila Adhabu)'],
    answer: 'Honesty and presence win the round!',
    swahiliAnswer: 'Ukweli na shukrani hushinda raundi hii!',
    culturalNote: 'Big milestones get the photos, but the small Tuesday sacrifices are what hold Kenyan couples together.',
    swahiliCulturalNote: 'Matukio makubwa hupigwa picha, lakini mambo madogo ya kila siku ndiyo hujenga ndoa na urafiki imara.',
    reviewed: false,
    reviewerNote: 'Warm couples gratitude prompt.',
  },
  {
    id: 'ib-c7',
    format: 'icebreaker',
    icebreakerSubType: 'would_you_rather',
    tier: 'kati',
    modes: ['couples'],
    occasions: ['couples', 'icebreaker'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'Career & Roots Dilemma: If your dream opportunity opened in Kigali or Mombasa while both your families are settled in Nairobi, what wins?',
    englishPrompt: 'Life Crossroads: Take a dream career leap in Mombasa/Kigali for 3 years OR stay rooted near family and your circle in Nairobi?',
    swahiliPrompt: 'Njia Panda ya Maisha: Ungemshawishi mwenzi muhamie Mombasa au Kigali kwa fursa kubwa ya kikazi, AU mubaki Nairobi karibu na familia na marafiki?',
    options: [
      'Pack up together and build a fresh 3-year chapter',
      'Stay rooted near our Kenyan family & day-one community',
    ],
    swahiliOptions: [
      'Tufunge virago pamoja tujenge sura mpya ugenini',
      'Tubaki imara karibu na familia na marafiki zetu',
    ],
    answer: 'See whether ambition or roots win tonight!',
    swahiliAnswer: 'Oneni kama ndoto mpya au mizizi ya nyumbani itashinda!',
    culturalNote: 'Moving towns tests both friendship circles and family duty—great couples talk about the trade-offs before the job offer arrives.',
    swahiliCulturalNote: 'Kuhama mji hupima uimara wa uhusiano, urafiki na wajibu kwa wazazi.',
    reviewed: false,
    reviewerNote: 'Couples relocation/life goal dilemma.',
  },
  {
    id: 'ib-c8',
    format: 'icebreaker',
    icebreakerSubType: 'couple_match',
    tier: 'kati',
    modes: ['couples'],
    occasions: ['couples'],
    energies: ['lit', 'savage'],
    isSpicy: true,
    prompt: 'Spice Dial (Opt-In): Which unfiltered romantic move from your partner still gives you butterflies every single time?',
    englishPrompt: 'Spice Dial (Opt-In): Which romantic gesture from your partner still sparks instant chemistry every time?',
    swahiliPrompt: 'Kipimo cha Ukaribu (Hiari): Ni kitendo gani cha mahaba kutoka kwa mwenzi wako kinachokuwasha hisia kila wakati?',
    options: [
      'Slow undivided attention—phones locked away all night',
      'An unexpected spicy Sheng/Swahili voice note mid-workday',
      'Planning an out-of-town night away without announcing details',
      'Unrushed touch, back rub, and genuine admiration',
    ],
    swahiliOptions: [
      'Umakini wa pamoja usiku mzima simu zikiwa zimezimwa',
      'Ujumbe wa sauti wenye mahaba katikati ya siku ya kazi',
      'Kupanga safari ya siri ya usiku mmoja nje ya mji',
      'Mguso wa polepole, masaji na maneno ya sifa za kweli',
    ],
    answer: 'Bonus points when both picks match!',
    swahiliAnswer: 'Alama za ziada mkiendana kwenye chaguo!',
    culturalNote: 'Mutual opt-in Spice Dial card—keep the conversation flowing or tap Skip with zero penalty.',
    swahiliCulturalNote: 'Kadi ya hiari ya wapenzi—mnaweza kuzungumza wazi au kuruka bila kupoteza alama.',
    reviewed: false,
    reviewerNote: 'Verify 18+ Spice Dial tone & consent.',
  },
  {
    id: 'ib-c9',
    format: 'icebreaker',
    icebreakerSubType: 'dare_story',
    tier: 'kati',
    modes: ['couples'],
    occasions: ['couples', 'icebreaker'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'Friendship Check: Name one friend who kept you honest during a hard season—and what boundary or lesson they taught you about love or life.',
    englishPrompt: 'Friendship & Life: Shout out a friend who kept you grounded in a tough season and one real lesson they taught you.',
    swahiliPrompt: 'Urafiki wa Kweli: Mtaje rafiki aliyekushika mkono wakati mgumu na somo moja kubwa alilokufundisha kuhusu maisha au mapenzi.',
    options: ['Shared & Appreciated (+150 pts)', 'Skip (Zero Penalty)'],
    swahiliOptions: ['Nimetaja na kushukuru (+150 pts)', 'Ruka (Bila Adhabu)'],
    answer: 'Real friendships shape strong relationships!',
    swahiliAnswer: 'Marafiki wa kweli hujenga maisha na mahusiano bora!',
    culturalNote: 'Healthy love doesn’t erase true friendships—celebrating the people who shaped you deepens how well you know each other.',
    swahiliCulturalNote: 'Upendo wa kweli huthamini marafiki waliokukuza kabla na wakati wa uhusiano wenu.',
    reviewed: false,
    reviewerNote: 'Couples friendship appreciation story.',
  },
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
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['couples', 'squad', 'family', 'icebreaker', 'pub'],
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
    prompt: 'Thubutu Challenge: Deliver a 15-second wedding MC announcement introducing the aunties’ sudden committee telling you "Next year it’s your turn!"',
    englishPrompt: 'Live Dare: In 15 seconds, act out dodging aunties asking "When are we bringing the sufurias for your wedding?"',
    swahiliPrompt: 'Thubutu: Kwa sekunde 15, igiza ukijibu maswali ya shangazi wakiuliza "Harusi yako tunakula mchele lini?"',
    options: ['Nailed it! (+150 pts)', 'Skip (Zero Penalty)'],
    swahiliOptions: ['Nimeigiza vizuri! (+150 pts)', 'Ruka (Bila Adhabu)'],
    answer: 'Pure Kenyan family theatre!',
    swahiliAnswer: 'Sanaa halisi ya sherehe za familia!',
    culturalNote: 'Keep it playful—any player can tap Skip with zero point penalty.',
    swahiliCulturalNote: 'Cheza kwa furaha—yeyote anaweza kuruka bila kukatwa alama.',
    reviewed: false,
    reviewerNote: 'Verify zero-penalty skip wording.',
  },
];

export function formatPromptText(item: PromptItem, mix: LanguageMix): string {
  const lang = normalizeLanguageMix(mix);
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
  couples: ['icebreaker', 'kitendawili', 'name_the_jam', 'sheng_bluff', 'mama_mboga', 'una_uhakika'],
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
    'pub_nostalgia',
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
    'pub_nostalgia',
  ],
};

export function filterSongCatalog(
  songs: SongCatalogItem[],
  musicTheme: MusicThemeFilter = 'all',
  musicEra: MusicEraFilter = 'all'
): SongCatalogItem[] {
  const exact = songs.filter((song) => {
    const themeOk = musicTheme === 'all' || song.theme === musicTheme;
    const eraOk = musicEra === 'all' || song.era === musicEra;
    return themeOk && eraOk;
  });
  if (exact.length > 0) return exact;

  // Graceful fallback if a specific theme+era pairing has no direct matches (e.g., Gengetone + before 2000)
  const themeMatches = musicTheme !== 'all' ? songs.filter((s) => s.theme === musicTheme) : [];
  if (themeMatches.length > 0) return themeMatches;

  const eraMatches = musicEra !== 'all' ? songs.filter((s) => s.era === musicEra) : [];
  if (eraMatches.length > 0) return eraMatches;

  return songs;
}

/** How many recently dealt questions a device or server remembers between games. */
export const RECENT_PROMPT_MEMORY = 60;

export function buildCuratedDeck(params: {
  mode: PlayMode;
  occasion: OccasionType;
  energy: EnergyLevel;
  totalRounds: number;
  spiceEnabled: boolean;
  extraPrompts?: PromptItem[];
  musicTheme?: MusicThemeFilter;
  musicEra?: MusicEraFilter;
  songCatalog?: SongCatalogItem[];
  countyFacts?: CountyFactItem[];
  /** Ids dealt in recent games. They are held back unless nothing fresh is left. */
  recentIds?: Iterable<string>;
}): PromptItem[] {
  const recent = new Set(params.recentIds ?? []);
  const allExtras = params.extraPrompts ?? [];
  const enabledFormats = [...MODE_ENABLED_FORMATS[params.mode]];
  if (params.occasion === 'pub' && !enabledFormats.includes('pub_nostalgia')) {
    enabledFormats.push('pub_nostalgia');
  }
  const enabledFormatSet = new Set(enabledFormats);

  const activeSongs = filterSongCatalog(
    params.songCatalog ?? MUSIC_CATALOG,
    params.musicTheme ?? 'all',
    params.musicEra ?? 'all'
  );
  const musicPrompts = activeSongs.map(songToPromptItem);
  const countyPrompts = buildCountyClashPrompts(params.countyFacts ?? COUNTY_FACTS);

  const pool = [
    ...allExtras,
    ...CURATED_DECK,
    ...PUB_NOSTALGIA_DECK,
    ...TWIST_DECK,
    ...musicPrompts,
    ...countyPrompts,
  ].filter((item) => {
    if (item.isSpicy && !params.spiceEnabled) return false;
    if (!item.modes.includes(params.mode)) return false;
    if (!item.isAiGenerated && !enabledFormatSet.has(item.format)) return false;
    return true;
  });

  // Score relevance by occasion & energy while keeping randomness
  const scored = pool
    .map((item) => {
      let relevance = Math.random() * 2;
      if (item.occasions.includes(params.occasion)) relevance += 4;
      if (item.energies.includes(params.energy)) relevance += 3;
      if (item.isAiGenerated) relevance += 8;
      // Seen in a recent game: sort it behind every fresh question, but keep it
      // available so a small format (a handful of items) never runs dry.
      if (recent.has(item.id)) relevance -= 100;
      return { item, relevance };
    })
    .sort((a, b) => b.relevance - a.relevance)
    .map((s) => s.item);

  const selected: PromptItem[] = [];
  const usedIds = new Set<string>();
  const usedFormats = new Set<PromptItem['format']>();

  const pickItem = (predicate: (it: PromptItem) => boolean): PromptItem | null => {
    const found = scored.find((it) => !usedIds.has(it.id) && predicate(it));
    if (!found) return null;
    usedIds.add(found.id);
    usedFormats.add(found.format);
    selected.push(found);
    return found;
  };

  // 1. Always guarantee at least 1 Vibe Check & Thubutu (icebreaker) and 1 Name the Jam
  pickItem((it) => it.format === 'icebreaker');
  pickItem((it) => it.format === 'name_the_jam');

  // If the group picked Pub Quiz occasion, guarantee a Pub Nostalgia showdown too!
  if (params.occasion === 'pub' || params.mode === 'big_room') {
    pickItem((it) => it.format === 'pub_nostalgia');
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

  // 3. Fill up to totalRounds using ONLY unused enabled formats until ALL enabled formats are used
  const availableFormats = Array.from(new Set(scored.map((it) => it.format)));
  while (selected.length < params.totalRounds) {
    const unusedFormats = availableFormats.filter((fmt) => !usedFormats.has(fmt));
    if (unusedFormats.length === 0) break;
    const picked = pickItem((it) => !usedFormats.has(it.format));
    if (!picked) break;
  }

  // 4. If totalRounds exceeds enabled formats (e.g., 7-round Couples mode),
  // lean on Vibe Check (icebreaker) in Couples mode, then fill cleanly
  while (selected.length < params.totalRounds) {
    let picked: PromptItem | null = null;
    if (params.mode === 'couples' || params.occasion === 'couples') {
      picked = pickItem((it) => it.format === 'icebreaker');
    }
    if (!picked) {
      const lastFmt = selected[selected.length - 1]?.format;
      picked = pickItem((it) => it.format !== lastFmt) ?? pickItem(() => true);
    }
    if (!picked) break;
  }

  // 5. Order rounds so no two identical formats sit back-to-back (and shuffle non-adjacent order)
  const ordered: PromptItem[] = [];
  const remaining = [...selected].sort(() => Math.random() - 0.5);
  while (remaining.length > 0) {
    const lastFmt = ordered[ordered.length - 1]?.format;
    const diffIdx = remaining.findIndex((it) => it.format !== lastFmt);
    const idx = diffIdx >= 0 ? diffIdx : 0;
    ordered.push(remaining.splice(idx, 1)[0]);
  }

  return ordered;
}
