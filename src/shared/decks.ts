import { buildCountyClashPrompts, COUNTY_FACTS } from './countyFacts';
import { MUSIC_CATALOG, songToPromptItem } from './musicCatalog';
import { TWIST_DECK } from './twistDeck';
import type {
  CountyFactItem,
  EnergyLevel,
  LanguageMix,
  MusicEraFilter,
  MusicThemeFilter,
  OccasionType,
  PlayMode,
  PromptItem,
  SongCatalogItem,
} from './types';

export const CURATED_DECK: PromptItem[] = [
  // ========================
  // 1. KITENDAWILI! TEGA! (Local Riddles)
  // ========================
  {
    id: 'kt-1',
    format: 'kitendawili',
    tier: 'rahisi',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['couples', 'squad', 'family', 'icebreaker', 'pub'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'Kitendawili! "Nyumba yangu haina mlango." (My house has no door.)',
    englishPrompt: 'Riddle: "My house has no door at all." What is it?',
    options: ['Yai (An egg)', 'Chungwa (An orange)', 'Nazi (A coconut)', 'Mlima (A mountain)'],
    correctIndex: 0,
    answer: 'Yai (An egg)',
    acceptedKeywords: ['yai', 'egg', 'mayai'],
    culturalNote: 'One of the most beloved Swahili vitendawili across coastal and Kenyan households—a smooth shell with zero doors.',
    credit: 'Coastal Swahili Tradition',
    reviewed: false,
    reviewerNote: 'Verify coastal Swahili phrasing.',
  },
  {
    id: 'kt-2',
    format: 'kitendawili',
    tier: 'rahisi',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['couples', 'squad', 'family', 'pub'],
    energies: ['chill', 'lit'],
    prompt: 'Kitendawili! "Askari wangu wamevaa sare nyeupe na hukaa mstari mmoja."',
    englishPrompt: 'Riddle: "My soldiers wear white uniforms and stand neatly in a row."',
    options: ['Meno (Teeth)', 'Mawingu (Clouds)', 'Kucha (Fingernails)', 'Mahindi (Maize cobs)'],
    correctIndex: 0,
    answer: 'Meno (Teeth)',
    acceptedKeywords: ['meno', 'teeth', 'jino', 'tooth'],
    culturalNote: 'Classic primary school Swahili riddle—two rows of white guards inside your mouth.',
    credit: 'East African Oral Archive',
    reviewed: false,
    reviewerNote: 'Confirm primary school riddle wording.',
  },
  {
    id: 'kt-3',
    format: 'kitendawili',
    tier: 'kati',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'family', 'pub', 'couples'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'Kitendawili! "Nikitembea ananifuata, nikitulia anatulia, lakini usiku hupotea."',
    englishPrompt: 'Riddle: "When I walk it follows me, when I stop it stops, yet at night it disappears."',
    options: ['Kivuli (Shadow)', 'Upepo (Wind)', 'Sauti (Voice)', 'Ndoto (Dream)'],
    correctIndex: 0,
    answer: 'Kivuli (Shadow)',
    acceptedKeywords: ['kivuli', 'shadow'],
    culturalNote: 'In traditional evening storytelling circles, shadows and moonlight inspired dozens of quick-wit vitendawili.',
    credit: 'Mombasa & Lamu Collection',
    reviewed: false,
    reviewerNote: 'Confirm traditional Swahili wording.',
  },
  {
    id: 'kt-4',
    format: 'kitendawili',
    tier: 'kati',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'family', 'pub'],
    energies: ['chill', 'lit'],
    prompt: 'Kitendawili! "Baba yangu alinijengea nyumba ya kijani, ndani yake kuna sakafu nyekundu na wakazi weusi."',
    englishPrompt: 'Riddle: "My father built me a green house; inside is a red floor with black residents."',
    options: ['Tikiti maji (Watermelon)', 'Papai (Pawpaw)', 'Parachichi (Avocado)', 'Nanasi (Pineapple)'],
    correctIndex: 0,
    answer: 'Tikiti maji (Watermelon)',
    acceptedKeywords: ['tikiti', 'watermelon', 'tikitimaji'],
    culturalNote: 'Green rind, red flesh, black seeds—tikiti maji is a staple riddle from Nairobi to Dar es Salaam.',
    credit: 'Upcountry & Coast Archive',
    reviewed: false,
    reviewerNote: 'Confirm distractor balance.',
  },
  {
    id: 'kt-5',
    format: 'kitendawili',
    tier: 'ngumu',
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'family', 'pub'],
    energies: ['lit', 'savage'],
    prompt: 'Kitendawili! "Kuku wangu anatagia miibani." (My hen lays eggs inside thorns.)',
    englishPrompt: 'Riddle: "My hen lays her eggs right inside a patch of thorns."',
    options: ['Nanasi (Pineapple)', 'Kaktasi (Cactus)', 'Mbuyu (Baobab)', 'Katani (Sisal)'],
    correctIndex: 0,
    answer: 'Nanasi (Pineapple)',
    acceptedKeywords: ['nanasi', 'pineapple'],
    culturalNote: 'Thika farmers know this best: a spiky crown guarding golden sweetness.',
    credit: 'Central Kenya Elders',
    reviewed: false,
    reviewerNote: 'Verify plural Swahili "miibani" spelling.',
  },
  {
    id: 'kt-6',
    format: 'kitendawili',
    tier: 'kati',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'family', 'couples', 'pub'],
    energies: ['chill', 'lit'],
    prompt: 'Kitendawili! "Huku ngozi, huku ngozi, katikati nyama tamu."',
    englishPrompt: 'Riddle: "Skin on this side, skin on that side, sweet meat right in the middle."',
    options: ['Jicho (The eye)', 'Mkate (Bread)', 'Ndizi (Banana)', 'Chapati'],
    correctIndex: 0,
    answer: 'Jicho (The eye)',
    acceptedKeywords: ['jicho', 'macho', 'eye', 'eyes'],
    culturalNote: 'Upper eyelid, lower eyelid—the eye sits sheltered between two layers of skin.',
    credit: 'Kamba & Swahili Tradition',
    reviewed: false,
    reviewerNote: 'Confirm riddle origin credit.',
  },

  // ========================
  // 2. SHENG DICTIONARY (Bluffing + Slang Trivia)
  // ========================
  {
    id: 'sh-1',
    format: 'sheng_bluff',
    tier: 'rahisi',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['couples', 'squad', 'icebreaker', 'pub'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'What does the Sheng phrase "Kupiga Luku" actually mean?',
    englishPrompt: 'What does the Kenyan slang phrase "Kupiga Luku" mean?',
    options: [
      'To dress up sharply and look stylish',
      'To pretend you did not see a matatu conductor',
      'To finish ugali before the stew arrives',
      'To ghost a group chat after viewing a message',
    ],
    correctIndex: 0,
    answer: 'To dress up sharply and look stylish',
    culturalNote: 'Derived from "look"—when you show up to brunch or a wedding with your sharpest outfit, umepiga luku!',
    reviewed: false,
    reviewerNote: 'Genuine Nairobi Sheng check.',
  },
  {
    id: 'sh-2',
    format: 'sheng_bluff',
    tier: 'kati',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'couples'],
    energies: ['lit', 'savage'],
    prompt: 'What does the Kenyan Sheng expression "Kukula Bluetick" mean?',
    englishPrompt: 'What does the Kenyan expression "Kukula Bluetick" mean?',
    options: [
      'Being left on read on WhatsApp with no reply',
      'Winning a bet on a weekend football accumulator',
      'Eating roasted maize near a traffic roundabout',
      'Getting caught without fare on Mombasa Road',
    ],
    correctIndex: 0,
    answer: 'Being left on read on WhatsApp with no reply',
    culturalNote: 'Literally "eating the blue ticks"—when someone reads your text and vanishes.',
    reviewed: false,
    reviewerNote: 'Genuine Kenyan youth Sheng check.',
  },
  {
    id: 'sh-3',
    format: 'sheng_bluff',
    tier: 'kati',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'icebreaker'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'Define the Sheng word "Mbogi":',
    englishPrompt: 'What does the Nairobi slang word "Mbogi" refer to?',
    options: [
      'Your close crew, squad, or tight-knit gang',
      'A double-decker bus stuck in Uhuru Highway traffic',
      'A secret extra chapati hidden in the kitchen',
      'Paying for drinks using Fuliza',
    ],
    correctIndex: 0,
    answer: 'Your close crew, squad, or tight-knit gang',
    culturalNote: 'Made globally famous by Gengetone group Mbogi Genje—your ride-or-die circle.',
    reviewed: false,
    reviewerNote: 'Genuine Eastlands Sheng check.',
  },
  {
    id: 'sh-4',
    format: 'sheng_bluff',
    tier: 'ngumu',
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'pub'],
    energies: ['lit', 'savage'],
    prompt: 'What does the classic Sheng term "Mchongoano" mean?',
    englishPrompt: 'What is "Mchongoano" in Kenyan urban culture?',
    options: [
      'Playful, creative roasting battles between friends',
      'Splitting a nyama choma platter evenly',
      'Bargaining at Gikomba market at 6 AM',
      'Sneaking extra pilau onto your plate',
    ],
    correctIndex: 0,
    answer: 'Playful, creative roasting battles between friends',
    culturalNote: 'An iconic Kenyan playground & estate art form—witty, exaggerated comebacks with zero malice.',
    reviewed: false,
    reviewerNote: 'Genuine Kenyan Sheng heritage check.',
  },
  {
    id: 'sh-5',
    format: 'sheng_bluff',
    tier: 'ngumu',
    modes: ['squad', 'big_room'],
    occasions: ['squad', 'pub'],
    energies: ['lit', 'savage'],
    prompt: 'Define the genuine Kenyan Sheng verb "Kuomoka":',
    englishPrompt: 'In Kenyan Sheng slang, what does "Kuomoka" mean?',
    options: [
      'Making a big financial breakthrough or hitting sudden success',
      'Falling asleep inside a noisy matatu before your stage',
      'Refusing to share mutura after paying the bill',
      'Changing outfits three times before going out',
    ],
    correctIndex: 0,
    answer: 'Making a big financial breakthrough or hitting sudden success',
    culturalNote: 'Genuine Nairobi Sheng—when someone goes from hustling to landing a major win, friends say "ameomoka!"',
    reviewed: false,
    reviewerNote: 'Replaced Swahili metaphor with genuine Sheng "Kuomoka".',
  },

  // ========================
  // 3. KCPE & KCSE REVENGE (Exam Nostalgia)
  // ========================
  {
    id: 'kc-1',
    format: 'kcpe_revenge',
    tier: 'rahisi',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'family', 'pub', 'couples'],
    energies: ['chill', 'lit'],
    prompt: 'KCPE Science Flashback: Which part of a bean seed grows FIRST during germination?',
    englishPrompt: 'Primary Science Flashback: Which part of a bean seed emerges first during germination?',
    options: ['Radicle (root)', 'Plumule (shoot)', 'Cotyledon', 'Testa (seed coat)'],
    correctIndex: 0,
    answer: 'Radicle (root)',
    culturalNote: 'Every Class 5 student memorized "Radicle = Root, Plumule = Shoot" before wrapping beans in wet cotton wool!',
    reviewed: false,
    reviewerNote: 'Verify KCPE science syllabus wording.',
  },
  {
    id: 'kc-2',
    format: 'kcpe_revenge',
    tier: 'kati',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'family', 'pub'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'KCPE Kiswahili: "Mgeni njoo, mwenyeji..." Complete the famous proverb!',
    englishPrompt: 'Swahili Proverb: Complete "Mgeni njoo, mwenyeji..."',
    options: ['apone', 'afurahi', 'alale', 'aondoke'],
    correctIndex: 0,
    answer: 'apone',
    culturalNote: '"Mgeni njoo, mwenyeji apone" — when a visitor arrives, the host thrives (often because better food gets cooked!).',
    reviewed: false,
    reviewerNote: 'Verify Swahili proverb accuracy.',
  },
  {
    id: 'kc-3',
    format: 'kcpe_revenge',
    tier: 'kati',
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'family', 'pub'],
    energies: ['lit', 'savage'],
    prompt: 'KCPE GHC / Social Studies: Which Kenyan lake is a freshwater lake in the Rift Valley (unlike Nakuru or Bogoria)?',
    englishPrompt: 'Geography: Which Rift Valley lake in Kenya is famous for being freshwater?',
    options: ['Lake Naivasha', 'Lake Magadi', 'Lake Elementaita', 'Lake Bogoria'],
    correctIndex: 0,
    answer: 'Lake Naivasha',
    culturalNote: 'Naivasha and Baringo are the Rift Valley’s freshwater gems—famous for hippos, flower farms, and tilapia.',
    reviewed: false,
    reviewerNote: 'Verify Rift Valley freshwater lakes list.',
  },
  {
    id: 'kc-4',
    format: 'kcpe_revenge',
    tier: 'ngumu',
    modes: ['squad', 'big_room'],
    occasions: ['squad', 'pub'],
    energies: ['lit', 'savage'],
    prompt: 'KCSE History: In which year did Kenya officially become a Republic with Jomo Kenyatta as first President?',
    englishPrompt: 'History: In what year did Kenya transition from Dominion status to a Republic?',
    options: ['1964', '1963', '1965', '1962'],
    correctIndex: 0,
    answer: '1964',
    culturalNote: 'Independence (Madaraka & Jamhuri) happened in 1963, and exactly one year later on 12 December 1964 Kenya became a Republic.',
    reviewed: false,
    reviewerNote: 'Verify historical date (12 Dec 1964).',
  },
  {
    id: 'kc-5',
    format: 'kcpe_revenge',
    tier: 'rahisi',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'family', 'pub', 'couples'],
    energies: ['chill', 'lit'],
    prompt: 'High School Setbook Nostalgia: Who wrote the classic Kenyan play "Betrayal in the City"?',
    englishPrompt: 'Kenyan Literature: Who wrote the legendary setbook play "Betrayal in the City"?',
    options: ['Francis Imbuga', 'Ngũgĩ wa Thiong’o', 'Margaret Ogola', 'Meja Mwangi'],
    correctIndex: 0,
    answer: 'Francis Imbuga',
    culturalNote: '"When the madness of an entire nation disturbs a solitary mind..." Boss, Mulili, and Jusper remain unforgettable.',
    reviewed: false,
    reviewerNote: 'Verify KCSE literature setbook attribution.',
  },

  // ========================
  // 4. MATATU MADNESS (Transit & Street Culture)
  // ========================
  {
    id: 'mt-1',
    format: 'matatu_madness',
    tier: 'rahisi',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['couples', 'squad', 'family', 'pub'],
    energies: ['chill', 'lit'],
    prompt: 'Matatu Sacco Check: Which Nairobi route number famously runs along Ngong Road toward Rongai / Karen / Ngong?',
    englishPrompt: 'Nairobi Transit: Which iconic matatu route runs from CBD toward Rongai?',
    options: ['Route 125 / 126', 'Route 44', 'Route 237', 'Route 11B'],
    correctIndex: 0,
    answer: 'Route 125 / 126',
    culturalNote: 'Rongai nganyas (125/126) are legendary for wild artwork, bass-heavy sound systems, and "flying squad" nicknames.',
    reviewed: false,
    reviewerNote: 'Confirm NTSA route numbers 125/126.',
  },
  {
    id: 'mt-2',
    format: 'matatu_madness',
    tier: 'kati',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'pub', 'couples'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'When a makanga shouts "Beba! Beba! Mbele iko sawa!" while holding the door, what is actually true?',
    englishPrompt: 'When a matatu conductor insists "There is plenty of space at the back!", what is usually true?',
    options: [
      'You will be standing bent at a 45-degree angle near the door',
      'There is an empty leather recliner waiting by the window',
      'The matatu is turning back to the petrol station',
      'Air conditioning has just been turned on',
    ],
    correctIndex: 0,
    answer: 'You will be standing bent at a 45-degree angle near the door',
    culturalNote: 'Universal rule of East African commuting: "Mbele iko viti" is always an optimistic poem.',
    reviewed: false,
    reviewerNote: 'Verify tone for family/squad play.',
  },
  {
    id: 'mt-3',
    format: 'matatu_madness',
    tier: 'kati',
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'pub'],
    energies: ['lit', 'savage'],
    prompt: 'What happens to a normal KES 50 matatu fare the exact second the first drop of Nairobi rain hits the windscreen?',
    englishPrompt: 'How do Kenyan matatu fares behave the moment rain starts falling?',
    options: [
      'Instant surge to KES 100–150 without warning',
      'Discounted by 20% for loyal commuters',
      'Converted into free tokens',
      'Fixed strictly by parliamentary statute',
    ],
    correctIndex: 0,
    answer: 'Instant surge to KES 100–150 without warning',
    culturalNote: 'Dynamic surge pricing existed in Nairobi matatus decades before ride-hailing apps were invented!',
    reviewed: false,
    reviewerNote: 'Confirm typical fare example.',
  },
  {
    id: 'mt-4',
    format: 'matatu_madness',
    tier: 'ngumu',
    modes: ['squad', 'big_room'],
    occasions: ['squad', 'pub'],
    energies: ['lit', 'savage'],
    prompt: 'Which major Nairobi highway corridor do Route 45 (Githurai) and Route 237 (Thika) matatus use to enter CBD?',
    englishPrompt: 'Which major Nairobi express highway do Githurai (45) and Thika (237) matatus travel along?',
    options: ['Thika Superhighway (A2)', 'Mombasa Road', 'Ngong Road', 'Lang’ata Road'],
    correctIndex: 0,
    answer: 'Thika Superhighway (A2)',
    culturalNote: 'From Pangani Tunnel past Garden City and Roysambu, Thika Superhighway moves hundreds of thousands of commuters daily.',
    reviewed: false,
    reviewerNote: 'Replaced Archives stage item with verified Route 45/237 Thika Road fact.',
  },

  // ========================
  // 5. MAMA MBOGA MARKET (Food & Everyday Life)
  // ========================
  {
    id: 'mm-1',
    format: 'mama_mboga',
    tier: 'rahisi',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['couples', 'squad', 'family', 'pub'],
    energies: ['chill', 'lit'],
    prompt: 'You buy tomatoes and onions from Mama Mboga and pay promptly—what sacred bonus MUST go into the brown paper bag?',
    englishPrompt: 'After buying tomatoes and onions at a Kenyan kiosk, what free bonus does Mama Mboga always add?',
    options: ['Dania (Coriander)', 'Avocado', 'Ginger root', 'Pilipili hoho'],
    correctIndex: 0,
    answer: 'Dania (Coriander)',
    culturalNote: 'No matter the inflation rate, a loyal customer expects that little sprig of dania ("ongeza dania kidogo!") on top.',
    reviewed: false,
    reviewerNote: 'Confirm everyday Kenyan market humor.',
  },
  {
    id: 'mm-2',
    format: 'mama_mboga',
    tier: 'kati',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['couples', 'squad', 'family', 'pub'],
    energies: ['chill', 'lit'],
    prompt: 'In Kenyan street food culture, what are the 3 core ingredients inside a classic "Smokie Pasua"?',
    englishPrompt: 'What makes up the iconic Kenyan street snack known as a "Smokie Pasua"?',
    options: [
      'Split smokie sausage, kachumbari, and chili/tomato sauce',
      'Boiled egg, avocado, and pilau masala',
      'Chapati, ndengu, and coconut cream',
      'Mutura, sukuma wiki, and ugali',
    ],
    correctIndex: 0,
    answer: 'Split smokie sausage, kachumbari, and chili/tomato sauce',
    culturalNote: 'Sliced lengthwise ("pasua") and stuffed with fresh onion-tomato kachumbari—best eaten standing next to the trolley.',
    reviewed: false,
    reviewerNote: 'Verify street snack ingredients.',
  },
  {
    id: 'mm-3',
    format: 'mama_mboga',
    tier: 'kati',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'family', 'pub', 'couples'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'At a weekend Nyama Choma joint, if the platter says "1 Kilo Choma", what does every Kenyan secretly know about the bone-to-meat ratio?',
    englishPrompt: 'At a Kenyan nyama choma spot, what is the unwritten law of ordering "1 Kilo"?',
    options: [
      'About 40% is bones and mbavu unless you know the butcher personally',
      'It arrives boneless and weighed to the milligram',
      'It always comes with 6 free chapatis',
      'It is served cold with ice cubes',
    ],
    correctIndex: 0,
    answer: 'About 40% is bones and mbavu unless you know the butcher personally',
    culturalNote: 'Tip from seasoned choma veterans: tip the guy at the grill early and ask for "nyama laini, bila mifupa mingi".',
    reviewed: false,
    reviewerNote: 'Confirm lighthearted choma banter.',
  },
  {
    id: 'mm-4',
    format: 'mama_mboga',
    tier: 'ngumu',
    modes: ['squad', 'big_room', 'couples'],
    occasions: ['squad', 'family', 'pub'],
    energies: ['chill', 'lit'],
    prompt: 'Roughly how much does a standard street-side "Rolex" (chapati + two-egg omelette rolled up) cost in Kampala / border towns in KES equivalent?',
    englishPrompt: 'What two East African staples combine to create the Ugandan street food "Rolex"?',
    options: [
      'Chapati + rolled egg omelette (around KES 60–100)',
      'Mandazi + beef samosa',
      'Matooke + peanut sauce',
      'Ugali + omena',
    ],
    correctIndex: 0,
    answer: 'Chapati + rolled egg omelette (around KES 60–100)',
    culturalNote: 'Named from "Rolled Eggs"—Kampala’s gift to East African late-night cravings, now loved across the region.',
    reviewed: false,
    reviewerNote: 'Confirm Kampala Rolex price range note.',
  },

  // Note: Name the Jam (69+ songs) and County Clash (47 counties × 5 categories)
  // are dynamically generated in buildCuratedDeck from MUSIC_CATALOG and COUNTY_FACTS.

  // ========================
  // 8. ICEBREAKERS & COUPLES CHALLENGES (Vibe Check & Thubutu)
  // ========================
  {
    id: 'ib-c1',
    format: 'icebreaker',
    icebreakerSubType: 'couple_match',
    tier: 'rahisi',
    modes: ['couples'],
    occasions: ['couples', 'icebreaker'],
    energies: ['chill', 'lit'],
    prompt: 'Couple Sync: Where would your partner rather spend a surprise Sunday afternoon together?',
    englishPrompt: 'Couple Sync: Pick the Sunday plan your partner would choose!',
    options: [
      'Nyama choma & chill with close friends',
      'Quiet coffee + Karura Forest walk',
      'Cozy couch + Kenyan comedy & chapati',
      'Spontaneous road trip to Naivasha',
    ],
    answer: 'Match your partner to score +200 Couple Sync points!',
    culturalNote: 'In Couples Mode, both partners choose secretly—if your picks match, you lock in the sync bonus!',
    reviewed: false,
    reviewerNote: 'Check couples warmth and pacing.',
  },
  {
    id: 'ib-c2',
    format: 'icebreaker',
    icebreakerSubType: 'couple_match',
    tier: 'kati',
    modes: ['couples'],
    occasions: ['couples', 'icebreaker'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'Couple Sync: Who takes longer to actually get into the car after saying "Niko ready, natoka sasa"?',
    englishPrompt: 'Couple Sync: Who really delays longest after saying "I am ready, stepping out now"?',
    options: ['Partner A (First Player)', 'Partner B (Second Player)', 'Equal—both blame Nairobi traffic', 'Neither, we are punctual!'],
    answer: 'Match each other’s honesty!',
    culturalNote: 'Every Kenyan relationship has an official "5 minutes away" translator.',
    reviewed: false,
    reviewerNote: 'Confirm relatable couples prompt.',
  },
  {
    id: 'ib-c3',
    format: 'icebreaker',
    icebreakerSubType: 'couple_match',
    tier: 'kati',
    modes: ['couples'],
    occasions: ['couples'],
    energies: ['lit', 'savage'],
    isSpicy: true,
    prompt: 'Spice Dial (Opt-In): What is the quickest green-flag move that instantly wins your partner over after a long week?',
    englishPrompt: 'Spice Dial: Which gesture melts your partner fastest after a hectic week?',
    options: [
      'Bringing home their favorite street food unasked',
      'Uninterrupted phone-free evening & massage',
      'Planning a surprise weekend coastal escape',
      'Writing a sweet Sheng/Swahili voice note',
    ],
    answer: 'Bonus points when both picks match!',
    culturalNote: 'Mutual opt-in Spice Dial card—you can always tap Skip with zero penalty.',
    reviewed: false,
    reviewerNote: 'Verify 18+ Spice Dial tone & consent.',
  },
  {
    id: 'ib-c4',
    format: 'icebreaker',
    icebreakerSubType: 'dare_story',
    tier: 'rahisi',
    modes: ['couples'],
    occasions: ['couples', 'icebreaker'],
    energies: ['chill', 'lit'],
    prompt: 'Date Night Story: Share one tiny habit of your partner’s that secretly makes you smile—even when you pretend it annoys you.',
    englishPrompt: 'Share one small quirk of your partner that secretly makes you smile.',
    options: ['Shared & Smiled (+150 pts)', 'Skip (Zero Penalty)'],
    answer: 'Honesty & laughter win the round!',
    culturalNote: 'Couples apps thrive when they spark warm real-life conversation rather than rushing deep questions.',
    reviewed: false,
    reviewerNote: 'Confirm non-intrusive date night prompt.',
  },
  {
    id: 'ib-p1',
    format: 'icebreaker',
    icebreakerSubType: 'most_likely',
    tier: 'rahisi',
    modes: ['squad', 'big_room'],
    occasions: ['squad', 'icebreaker', 'pub', 'family'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'Who in this room is MOST LIKELY to say "Niko hapo Town, five minutes" while still in the shower?',
    englishPrompt: 'Who is most likely to claim they are "five minutes away" while still getting ready?',
    answer: 'Majority vote wins!',
    culturalNote: 'Kenyan Standard Time (KST) strikes again. Everyone votes for the person who fits best!',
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
    prompt: 'Who in this room is MOST LIKELY to argue with a waiter politely, then leave a generous tip anyway?',
    englishPrompt: 'Who is most likely to debate the bill playfully and still over-tip?',
    answer: 'Majority vote wins!',
    culturalNote: 'Every squad has the designated bill auditor with a soft heart.',
    reviewed: false,
    reviewerNote: 'Verify safe group banter.',
  },
  {
    id: 'ib-p3',
    format: 'icebreaker',
    icebreakerSubType: 'would_you_rather',
    tier: 'rahisi',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['couples', 'squad', 'family', 'icebreaker', 'pub'],
    energies: ['chill', 'lit'],
    prompt: 'Would You Rather: Free lifetime SGR First-Class tickets to Mombasa OR never pay Nairobi matatu/fuel surge again?',
    englishPrompt: 'Would You Rather: Lifetime SGR First-Class to Mombasa OR zero commute costs forever?',
    options: ['Lifetime SGR First-Class to Coast', 'Zero Nairobi commute/fuel costs forever'],
    answer: 'See where the room splits!',
    culturalNote: 'Coast getaway vs. daily traffic freedom—everyone earns points for voting and defending their pick.',
    reviewed: false,
    reviewerNote: 'Verify SGR reference.',
  },
  {
    id: 'ib-p4',
    format: 'icebreaker',
    icebreakerSubType: 'dare_story',
    tier: 'kati',
    modes: ['squad', 'big_room'],
    occasions: ['squad', 'icebreaker', 'pub'],
    energies: ['lit', 'savage'],
    prompt: 'Thubutu Challenge: In 15 seconds, impersonate a Nairobi makanga calling passengers for Westlands vs. Rongai—room votes if you nailed it!',
    englishPrompt: 'Live Dare: Do your best 15-second Nairobi matatu conductor impression!',
    options: ['Nailed it! (+200 pts)', 'Skip (Zero Penalty)'],
    answer: 'Pure living-room theatre!',
    culturalNote: 'Keep it playful—anyone can tap Skip with zero point penalty.',
    reviewed: false,
    reviewerNote: 'Verify zero-penalty skip wording.',
  },
  {
    id: 'ib-c5',
    format: 'icebreaker',
    icebreakerSubType: 'couple_match',
    tier: 'rahisi',
    modes: ['couples'],
    occasions: ['couples', 'icebreaker'],
    energies: ['chill', 'lit'],
    prompt: 'Couple Sync: Which Kenyan comfort meal can your partner eat three days in a row without complaining?',
    englishPrompt: 'Couple Sync: Pick the comfort meal your partner would happily eat three days straight!',
    options: [
      'Chapati & beef stew / ndengu',
      'Ugali, nyama choma & kachumbari',
      'Coastal pilau with kachumbari',
      'Mukimo & sautéed greens',
    ],
    answer: 'Match your partner to score Couple Sync points!',
    culturalNote: 'Food loyalty runs deep—match your picks to prove you really know their cravings.',
    reviewed: false,
    reviewerNote: 'Verify comfort meal options.',
  },
  {
    id: 'ib-c6',
    format: 'icebreaker',
    icebreakerSubType: 'would_you_rather',
    tier: 'kati',
    modes: ['couples'],
    occasions: ['couples', 'icebreaker'],
    energies: ['chill', 'lit', 'savage'],
    prompt: 'Couples Vibe Check: Weekend surprise—would you rather get a handwritten Swahili love letter or a spontaneous Naivasha getaway?',
    englishPrompt: 'Couples Vibe Check: A heartfelt handwritten letter OR a spontaneous weekend getaway?',
    options: ['Heartfelt handwritten love letter', 'Spontaneous weekend getaway'],
    answer: 'Compare notes & talk about why!',
    culturalNote: 'No wrong answer—couples earn points together for sharing their love language.',
    reviewed: false,
    reviewerNote: 'Verify romantic prompt tone.',
  },
];

export function formatPromptText(item: PromptItem, mix: LanguageMix): string {
  if (mix === 'english' && item.englishPrompt) {
    return item.englishPrompt;
  }
  if (mix === 'swahili_en' && item.shengPrompt) {
    return item.shengPrompt;
  }
  return item.prompt;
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
  const enabledFormatSet = new Set(MODE_ENABLED_FORMATS[params.mode]);

  const activeSongs = filterSongCatalog(
    params.songCatalog ?? MUSIC_CATALOG,
    params.musicTheme ?? 'all',
    params.musicEra ?? 'all'
  );
  const musicPrompts = activeSongs.map(songToPromptItem);
  const countyPrompts = buildCountyClashPrompts(params.countyFacts ?? COUNTY_FACTS);

  const pool = [...allExtras, ...CURATED_DECK, ...TWIST_DECK, ...musicPrompts, ...countyPrompts].filter((item) => {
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

  // 4. If totalRounds exceeds enabled formats (e.g., 7-round Couples mode has 5 enabled formats),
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
