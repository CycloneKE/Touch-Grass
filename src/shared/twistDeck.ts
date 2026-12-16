import type { DifficultyTier, PromptItem, TwistKind } from './types';

/**
 * UNA UHAKIKA? ("Are you sure?"): the twist round.
 *
 * Every question here looks like something an ordinary Kenyan "already knows".
 * The twist is that the obvious answer is wrong, a popular belief is a myth,
 * or the number is not what you would guess. The cultural note on each item is
 * the "Ulijua?" (did you know?) moment, so players learn something at the reveal.
 *
 * All questions are original wording from general knowledge. They have NOT been
 * through the editorial review that the `reviewed` flag stands for, so every item
 * carries reviewed: false and a reviewerNote saying what to verify.
 *
 * Three kinds (see TwistKind in types.ts):
 *  - trap:          a normal four-option question with a sharper twist
 *  - myth_fact:     two options, Kweli (Fact) or Uongo (Myth)
 *  - closest_guess: players type a number. Phones and the TV use `numericAnswer`.
 *                   `options` and `correctIndex` are a multiple-choice fallback
 *                   used by the Lite pass-and-play mode, which has no number box.
 */

const MODES: PromptItem['modes'] = ['couples', 'squad', 'big_room'];
const OCCASIONS: PromptItem['occasions'] = ['squad', 'family', 'pub', 'couples', 'icebreaker'];
const ENERGIES: PromptItem['energies'] = ['chill', 'lit', 'savage'];

export const MYTH_FACT_OPTIONS = ['Kweli (Fact)', 'Uongo (Myth)'] as const;

interface TrapInput {
  id: string;
  tier: DifficultyTier;
  prompt: string;
  englishPrompt: string;
  options: [string, string, string, string];
  /** Index into `options` of the right answer. */
  correct: number;
  note: string;
  verify: string;
}

function trap(input: TrapInput): PromptItem {
  return {
    id: input.id,
    format: 'una_uhakika',
    twistKind: 'trap',
    tier: input.tier,
    modes: MODES,
    occasions: OCCASIONS,
    energies: ENERGIES,
    category: 'Trap',
    prompt: input.prompt,
    englishPrompt: input.englishPrompt,
    options: [...input.options],
    correctIndex: input.correct,
    answer: input.options[input.correct],
    culturalNote: input.note,
    reviewed: false,
    reviewerNote: input.verify,
  };
}

interface MythInput {
  id: string;
  tier: DifficultyTier;
  statement: string;
  isFact: boolean;
  note: string;
  verify: string;
}

function myth(input: MythInput): PromptItem {
  const text = `Kweli au Uongo? ${input.statement}`;
  const englishText = `True or false? ${input.statement}`;
  return {
    id: input.id,
    format: 'una_uhakika',
    twistKind: 'myth_fact',
    tier: input.tier,
    modes: MODES,
    occasions: OCCASIONS,
    energies: ENERGIES,
    category: 'Myth or Fact',
    prompt: text,
    englishPrompt: englishText,
    options: [...MYTH_FACT_OPTIONS],
    correctIndex: input.isFact ? 0 : 1,
    answer: input.isFact ? MYTH_FACT_OPTIONS[0] : MYTH_FACT_OPTIONS[1],
    culturalNote: input.note,
    reviewed: false,
    reviewerNote: input.verify,
  };
}

interface GuessInput {
  id: string;
  tier: DifficultyTier;
  question: string;
  value: number;
  unit: string;
  /** Text shown as the correct answer at the reveal, e.g. "5,199 metres". */
  answerText: string;
  /** Four fallback options for Lite mode. The first one must equal the true answer. */
  fallback: [string, string, string, string];
  /** Set to YEAR_SCALE for year questions, so near misses are counted in years, not percent. */
  scale?: number;
  note: string;
  verify: string;
}

/** Year questions measure "close" in years: within 3 earns half, within 7 earns a quarter. */
const YEAR_SCALE = 30;

function guess(input: GuessInput): PromptItem {
  return {
    id: input.id,
    format: 'una_uhakika',
    twistKind: 'closest_guess',
    tier: input.tier,
    modes: MODES,
    occasions: OCCASIONS,
    energies: ENERGIES,
    category: 'Closest Guess',
    prompt: `Kadiria! ${input.question}`,
    englishPrompt: `Take a guess! ${input.question}`,
    numericAnswer: input.value,
    unit: input.unit,
    scoreScale: input.scale,
    options: [...input.fallback],
    correctIndex: 0,
    answer: input.answerText,
    culturalNote: input.note,
    reviewed: false,
    reviewerNote: input.verify,
  };
}

export const TWIST_DECK: PromptItem[] = [
  // ---------------------------------------------------------------
  // TRAPS: the obvious answer is the wrong one
  // ---------------------------------------------------------------
  trap({
    id: 'tw-trap-1',
    tier: 'kati',
    prompt: 'Kilimanjaro looks like it belongs to Kenya when you stand in Amboseli. So which is the highest mountain actually INSIDE Kenya?',
    englishPrompt: 'Kilimanjaro towers over Amboseli, but which is the highest mountain actually inside Kenya?',
    options: ['Mount Kenya', 'Mount Kilimanjaro', 'Mount Elgon', 'Mount Longonot'],
    correct: 0,
    note: 'Ulijua? Kilimanjaro (5,895 m) is across the border in Tanzania. Mount Kenya is Africa\'s second-highest mountain, its peak Batian reaches 5,199 m, and the country is named after it.',
    verify: 'Verify Mount Kenya Batian height (5,199 m) and Kilimanjaro height (5,895 m).',
  }),
  trap({
    id: 'tw-trap-2',
    tier: 'kati',
    prompt: 'Lake Victoria is Africa\'s biggest lake, and Kisumu sits on it. So which is the biggest lake that lies mostly inside Kenya?',
    englishPrompt: 'Lake Victoria is Africa\'s biggest lake, but which is the biggest lake that lies mostly inside Kenya?',
    options: ['Lake Turkana', 'Lake Naivasha', 'Lake Baringo', 'Lake Nakuru'],
    correct: 0,
    note: 'Ulijua? Kenya owns only about 6% of Lake Victoria, since Tanzania and Uganda hold most of it. Lake Turkana, the "Jade Sea", is the world\'s largest permanent desert lake.',
    verify: 'Verify Kenya share of Lake Victoria (about 6%) and Turkana desert-lake claim.',
  }),
  trap({
    id: 'tw-trap-3',
    tier: 'kati',
    prompt: 'Everyone knows the Nile. But which is the longest river inside Kenya?',
    englishPrompt: 'Everyone knows the Nile, but which is the longest river inside Kenya?',
    options: ['Tana River', 'Athi-Galana River', 'Nzoia River', 'Ewaso Ng\'iro'],
    correct: 0,
    note: 'Ulijua? The Tana flows about 1,000 km from the Aberdares and Mount Kenya foothills to the Indian Ocean. It powers the Seven Forks dams that light up a big share of Kenya.',
    verify: 'Verify Tana length (about 1,000 km) and that it is Kenya\'s longest river.',
  }),
  trap({
    id: 'tw-trap-4',
    tier: 'rahisi',
    prompt: 'Every Mara game drive hunts the Big Five. Which of these famous animals is NOT one of them?',
    englishPrompt: 'Every Maasai Mara game drive hunts the Big Five. Which of these famous animals is NOT one of them?',
    options: ['Cheetah', 'Buffalo', 'Leopard', 'Rhino'],
    correct: 0,
    note: 'Ulijua? The Big Five are lion, leopard, elephant, rhino and buffalo. Hunters named them as the five hardest animals to track on foot. The cheetah is the fastest land animal but is not on the list.',
    verify: 'Verify Big Five list and origin of the term.',
  }),
  trap({
    id: 'tw-trap-5',
    tier: 'kati',
    prompt: 'The Great Wildebeest Migration is Kenya\'s favourite tourism poster. In which country do the herds spend most of the year?',
    englishPrompt: 'The Great Wildebeest Migration is Kenya\'s tourism poster. In which country do the herds spend most of the year?',
    options: ['Tanzania', 'Kenya', 'Uganda', 'Ethiopia'],
    correct: 0,
    note: 'Ulijua? The herds live mostly in Tanzania\'s Serengeti. They cross the Mara River into the Maasai Mara roughly between July and October, chasing the rains and fresh grass.',
    verify: 'Verify typical Mara arrival window (roughly July to October).',
  }),
  trap({
    id: 'tw-trap-6',
    tier: 'ngumu',
    prompt: 'Mzee Jomo Kenyatta is remembered as the first President. But what was his job when Kenya got independence on 12 December 1963?',
    englishPrompt: 'Jomo Kenyatta is remembered as the first President, but what was his job at independence on 12 December 1963?',
    options: ['Prime Minister', 'President', 'Vice President', 'Governor-General'],
    correct: 0,
    note: 'Ulijua? At independence Kenyatta was Prime Minister, and the Queen was still head of state through a Governor-General. He became President when Kenya turned Republic on 12 December 1964, with Oginga Odinga as Vice President.',
    verify: 'Verify 1963 Prime Minister role, 1964 Republic date and first Vice President.',
  }),
  trap({
    id: 'tw-trap-7',
    tier: 'kati',
    prompt: 'Kenya has neighbours on every side. Which of these countries does NOT share a border with Kenya?',
    englishPrompt: 'Which of these countries does NOT share a border with Kenya?',
    options: ['Rwanda', 'Ethiopia', 'Somalia', 'South Sudan'],
    correct: 0,
    note: 'Ulijua? Kenya borders exactly five countries: Uganda, Tanzania, Ethiopia, South Sudan and Somalia. Rwanda sits behind Uganda and Tanzania, so it does not touch Kenya.',
    verify: 'Verify Kenya has five land neighbours and Rwanda is not one.',
  }),
  trap({
    id: 'tw-trap-8',
    tier: 'rahisi',
    prompt: 'Tourists say "safari" for a wildlife trip. What does the Kiswahili word "safari" actually mean?',
    englishPrompt: 'Tourists say "safari" for a wildlife trip. What does the Kiswahili word "safari" actually mean?',
    options: ['A journey', 'A lion hunt', 'A game drive', 'A camping trip'],
    correct: 0,
    note: 'Ulijua? Safari simply means a journey. It comes from the Arabic "safar", which is why you wish someone "safari njema" whether they are off to the Mara or just to shags.',
    verify: 'Verify Arabic origin (safar) and common usage of "safari njema".',
  }),
  trap({
    id: 'tw-trap-9',
    tier: 'rahisi',
    prompt: '"Harambee" is written on Kenya\'s coat of arms. What does it literally mean?',
    englishPrompt: '"Harambee" is on Kenya\'s coat of arms. What does it literally mean?',
    options: ['Let us all pull together', 'Let us celebrate', 'Unity is strength', 'Freedom and work'],
    correct: 0,
    note: 'Ulijua? Harambee is a call to pool effort. It grew into the spirit of community fundraising for schools, hospitals and even funerals. "Umoja ni nguvu" is unity is strength, and "Uhuru na Kazi" is freedom and work.',
    verify: 'Verify literal meaning of Harambee and coat of arms wording.',
  }),

  // ---------------------------------------------------------------
  // MYTH OR FACT: popular beliefs, tested
  // ---------------------------------------------------------------
  myth({
    id: 'tw-myth-1',
    tier: 'kati',
    statement: '"Madaraka Day, 1 June, is the day Kenya got its independence."',
    isFact: false,
    note: 'Ulijua? Madaraka Day marks 1 June 1963, when Kenya won internal self-rule. Independence came on 12 December 1963, and the Republic on 12 December 1964, which is why 12 December is Jamhuri Day.',
    verify: 'Verify Madaraka Day (1 June 1963) and independence (12 December 1963).',
  }),
  myth({
    id: 'tw-myth-2',
    tier: 'kati',
    statement: '"Kiswahili is an Arabic language."',
    isFact: false,
    note: 'Ulijua? Kiswahili is a Bantu language, with Bantu grammar and core words. It borrowed from Arabic (safari, kitabu), Portuguese (meza), Persian, Hindi and English because of centuries of coastal trade.',
    verify: 'Verify Bantu classification and sample loanwords.',
  }),
  myth({
    id: 'tw-myth-3',
    tier: 'rahisi',
    statement: '"Nairobi is in the Southern Hemisphere."',
    isFact: true,
    note: 'Ulijua? Nairobi sits at about 1 degree 17 minutes south, so it is just below the equator. The equator crosses Kenya further north, near Nanyuki.',
    verify: 'Verify Nairobi latitude (about 1.29 S) and equator crossing near Nanyuki.',
  }),
  myth({
    id: 'tw-myth-4',
    tier: 'rahisi',
    statement: '"The name Nairobi comes from a Maasai phrase."',
    isFact: true,
    note: 'Ulijua? Nairobi comes from the Maasai "Enkare Nairobi", meaning the place of cool waters, after the stream beside the railway depot founded in 1899.',
    verify: 'Verify Maasai origin of the name and the 1899 founding.',
  }),
  myth({
    id: 'tw-myth-5',
    tier: 'kati',
    statement: '"The red stripe on the Kenyan flag stands for the blood shed in the struggle for freedom."',
    isFact: true,
    note: 'Ulijua? Black is for the people, red for the blood shed in the struggle, green for the land and its wealth, and white for peace. The shield and crossed spears stand for defending that freedom.',
    verify: 'Verify official flag colour meanings.',
  }),
  myth({
    id: 'tw-myth-6',
    tier: 'rahisi',
    statement: '"A Kenyan has won the Nobel Peace Prize."',
    isFact: true,
    note: 'Ulijua? Professor Wangari Maathai won it in 2004 for the Green Belt Movement, which has planted tens of millions of trees. She was the first African woman to receive the prize.',
    verify: 'Verify Wangari Maathai Nobel Peace Prize (2004) and first African woman claim.',
  }),
  myth({
    id: 'tw-myth-7',
    tier: 'kati',
    statement: '"The Great Rift Valley begins in Kenya."',
    isFact: false,
    note: 'Ulijua? The Great Rift Valley system runs thousands of kilometres, from the Jordan Valley in the Middle East all the way down to Mozambique. Kenya has a famous stretch, but it neither starts nor ends here.',
    verify: 'Verify extent of the Great Rift Valley (Jordan Valley to Mozambique).',
  }),
  myth({
    id: 'tw-myth-8',
    tier: 'ngumu',
    statement: '"Mount Kenya is an extinct volcano."',
    isFact: true,
    note: 'Ulijua? Mount Kenya is the worn-down remains of a volcano that stopped erupting millions of years ago. Its glaciers are shrinking fast. Its Kikuyu name, Kirinyaga, is often translated as the mountain of brightness.',
    verify: 'Verify extinct stratovolcano status and the translation of Kirinyaga.',
  }),
  myth({
    id: 'tw-myth-9',
    tier: 'kati',
    statement: '"Most of the tea grown in Kenya is drunk by Kenyans."',
    isFact: false,
    note: 'Ulijua? Kenya is one of the world\'s biggest black tea exporters, and the great majority of the crop is sold abroad through the Mombasa tea auction. Our daily chai uses only a small share.',
    verify: 'Verify share of Kenyan tea exported versus consumed locally; consider quoting a figure.',
  }),
  myth({
    id: 'tw-myth-10',
    tier: 'ngumu',
    statement: '"The country Kenya is named after Mount Kenya."',
    isFact: true,
    note: 'Ulijua? The country took the mountain\'s name, which Europeans first wrote down in the 1840s, probably from the Kamba "Kiinyaa" or the Kikuyu "Kirinyaga".',
    verify: 'Verify etymology of Kenya and the 1840s European record.',
  }),

  // ---------------------------------------------------------------
  // CLOSEST GUESS: type a number, nearest wins
  // ---------------------------------------------------------------
  guess({
    id: 'tw-guess-1',
    tier: 'kati',
    question: 'How high is Batian, the top peak of Mount Kenya, in metres above sea level?',
    value: 5199,
    unit: 'metres',
    answerText: '5,199 metres',
    fallback: ['5,199 metres', '4,321 metres', '5,895 metres', '6,050 metres'],
    note: 'Ulijua? Batian is 5,199 m and its neighbour Nelion is 5,188 m. Both need real rock climbing. Trekkers aim for Point Lenana at 4,985 m, and 5,895 m is Kilimanjaro, over in Tanzania.',
    verify: 'Verify Batian (5,199 m), Nelion (5,188 m) and Point Lenana (4,985 m).',
  }),
  guess({
    id: 'tw-guess-2',
    tier: 'ngumu',
    question: 'In which year was Nairobi founded as a railway depot?',
    value: 1899,
    unit: 'year',
    answerText: '1899',
    fallback: ['1899', '1885', '1920', '1905'],
    scale: YEAR_SCALE,
    note: 'Ulijua? Nairobi began in 1899 as a supply camp on the Uganda Railway line from Mombasa to Lake Victoria. A few years later it replaced Mombasa as the colonial capital.',
    verify: 'Verify 1899 founding date of Nairobi.',
  }),
  guess({
    id: 'tw-guess-3',
    tier: 'kati',
    question: 'How long is the Mombasa to Nairobi Standard Gauge Railway line, in kilometres?',
    value: 472,
    unit: 'km',
    answerText: '472 km',
    fallback: ['472 km', '320 km', '590 km', '680 km'],
    note: 'Ulijua? The Madaraka Express line is about 472 km long. It opened for passengers on 31 May 2017, the day before Madaraka Day.',
    verify: 'Verify SGR Mombasa to Nairobi length (472 km) and the 31 May 2017 opening.',
  }),
  guess({
    id: 'tw-guess-4',
    tier: 'kati',
    question: 'According to the 2019 census, how many million people live in Kenya? (Decimals are allowed, for example 12.5)',
    value: 47.6,
    unit: 'million',
    answerText: '47.6 million',
    fallback: ['47.6 million', '38.6 million', '52.4 million', '60.0 million'],
    note: 'Ulijua? The 2019 census counted 47.6 million Kenyans, up from about 38.6 million in 2009. Nairobi County alone had around 4.4 million people.',
    verify: 'Verify 2019 census total (47,564,296), 2009 total and Nairobi County figure.',
  }),
  guess({
    id: 'tw-guess-5',
    tier: 'kati',
    question: 'How high above sea level is Nairobi, in metres?',
    value: 1795,
    unit: 'metres',
    answerText: '1,795 metres',
    fallback: ['1,795 metres', '1,100 metres', '2,450 metres', '650 metres'],
    note: 'Ulijua? Nairobi sits at roughly 1,795 m, which explains the chilly July evenings. Mombasa, by contrast, is right at sea level.',
    verify: 'Verify Nairobi elevation (about 1,795 m).',
  }),
  guess({
    id: 'tw-guess-6',
    tier: 'ngumu',
    question: 'In which year did Kenya win its first Olympic gold medal?',
    value: 1968,
    unit: 'year',
    answerText: '1968',
    fallback: ['1968', '1964', '1972', '1984'],
    scale: YEAR_SCALE,
    note: 'Ulijua? Kenya\'s first Olympic golds came in Mexico City in 1968, won by Naftali Temu (10,000 m), Kipchoge Keino (1,500 m) and Amos Biwott (steeplechase). Kenya\'s first medal of any colour was Wilson Kiprugut\'s bronze in 1964.',
    verify: 'Verify 1968 Olympic gold medallists and the 1964 Kiprugut bronze.',
  }),
  guess({
    id: 'tw-guess-7',
    tier: 'ngumu',
    question: 'Roughly how big is Kenya, in thousands of square kilometres? (For example, type 300 for 300,000 sq km)',
    value: 580,
    unit: 'thousand sq km',
    answerText: 'About 580 thousand sq km',
    fallback: ['About 580 thousand sq km', 'About 250 thousand sq km', 'About 820 thousand sq km', 'About 1,100 thousand sq km'],
    note: 'Ulijua? Kenya covers about 580,000 square kilometres, a little bigger than mainland France. Yet a big share of it is dry country in the north and east.',
    verify: 'Verify Kenya total area (about 580,000 sq km) and comparison with mainland France.',
  }),

  // ---------------------------------------------------------------
  // BATCH 2: 20 more questions (7 traps, 7 myth or fact, 6 closest guess)
  // ---------------------------------------------------------------
  trap({
    id: 'tw-trap-10',
    tier: 'ngumu',
    prompt: 'Eliud Kipchoge ran 1:59:40 in Vienna in 2019, the first marathon under two hours. But that time is NOT an official world record. Why not?',
    englishPrompt: 'Eliud Kipchoge ran 1:59:40 in Vienna in 2019, but it is not an official world record. Why not?',
    options: ['Rotating pacemakers and a pace car helped him', 'The course was mostly downhill', 'The clock was started late', 'A strong tailwind blew all the way'],
    correct: 0,
    note: 'Ulijua? The run was a staged event: fresh pacemakers swapped in and out, a pace car shone a laser line on the road to guide him, and drinks were handed over on the move. Record rules do not allow any of that, so his official best at the time was 2:01:09 in Berlin in 2022.',
    verify: 'Verify the Vienna 2019 conditions and 1:59:40 time. Check the current official marathon world record before keeping the Berlin 2022 reference.',
  }),
  trap({
    id: 'tw-trap-11',
    tier: 'kati',
    prompt: 'Maasai Mara and Tsavo get all the fame. But which place was Kenya\'s very first national park, opened in 1946?',
    englishPrompt: 'Maasai Mara and Tsavo get all the fame, but which was Kenya\'s very first national park, opened in 1946?',
    options: ['Nairobi National Park', 'Tsavo East National Park', 'Maasai Mara', 'Amboseli National Park'],
    correct: 0,
    note: 'Ulijua? Nairobi National Park opened in 1946, with lions and rhinos against a city skyline. Tsavo followed in 1948. The Maasai Mara is not even a national park: it is a national reserve run by a county government.',
    verify: 'Verify 1946 opening of Nairobi National Park, the 1948 Tsavo date and Maasai Mara reserve status.',
  }),
  trap({
    id: 'tw-trap-12',
    tier: 'kati',
    prompt: 'Kiswahili connects every Kenyan. But which community is the biggest in Kenya by population?',
    englishPrompt: 'Kiswahili connects every Kenyan, but which community is the biggest in Kenya by population?',
    options: ['Kikuyu', 'Luhya', 'Luo', 'Kalenjin'],
    correct: 0,
    note: 'Ulijua? The 2019 census counted about 8.1 million Kikuyu, roughly 17% of Kenyans. Next came the Luhya (about 6.8 million), the Kalenjin (about 6.4 million) and the Luo (about 5.1 million).',
    verify: 'Verify 2019 census ethnic group figures (KNBS) and the rounding.',
  }),
  trap({
    id: 'tw-trap-13',
    tier: 'kati',
    prompt: 'Mzee Kenyatta is the president everyone remembers first. But which Kenyan president served the longest?',
    englishPrompt: 'Jomo Kenyatta is remembered first, but which Kenyan president served the longest?',
    options: ['Daniel arap Moi', 'Jomo Kenyatta', 'Mwai Kibaki', 'Uhuru Kenyatta'],
    correct: 0,
    note: 'Ulijua? Moi was President for about 24 years, from 1978 to 2002. Jomo Kenyatta served about 14 years, from 1964 to 1978, while Mwai Kibaki and Uhuru Kenyatta each served about ten.',
    verify: 'Verify the terms of office of all four presidents.',
  }),
  trap({
    id: 'tw-trap-14',
    tier: 'rahisi',
    prompt: 'Uganda has the crowned crane on its flag. Which colourful bird is Kenya\'s national bird?',
    englishPrompt: 'Uganda has the crowned crane on its flag. Which colourful bird is Kenya\'s national bird?',
    options: ['Lilac-breasted roller', 'Grey crowned crane', 'African fish eagle', 'Ostrich'],
    correct: 0,
    note: 'Ulijua? The lilac-breasted roller is Kenya\'s national bird, and its feathers flash turquoise, lilac and green when it flies. The grey crowned crane is the one on Uganda\'s flag.',
    verify: 'Verify the lilac-breasted roller as Kenya\'s national bird and the crane on Uganda\'s flag.',
  }),
  trap({
    id: 'tw-trap-15',
    tier: 'ngumu',
    prompt: 'Who won Kenya\'s first Olympic marathon gold, at the Beijing Games in 2008?',
    englishPrompt: 'Who won Kenya\'s first Olympic marathon gold, at the Beijing Games in 2008?',
    options: ['Samuel Wanjiru', 'Eliud Kipchoge', 'Paul Tergat', 'Moses Tanui'],
    correct: 0,
    note: 'Ulijua? Samuel Wanjiru won in an Olympic record time when he was only 21. Eliud Kipchoge, the name most people guess, won the Olympic marathon later, in 2016 and again in 2021.',
    verify: 'Verify Wanjiru 2008 gold, his age, and Kipchoge golds (Rio 2016 and Tokyo 2020, held in 2021).',
  }),
  trap({
    id: 'tw-trap-16',
    tier: 'ngumu',
    prompt: 'Every 20 October Kenya marks Mashujaa Day. What was this holiday called before the 2010 Constitution?',
    englishPrompt: 'Every 20 October Kenya marks Mashujaa Day. What was this holiday called before the 2010 Constitution?',
    options: ['Kenyatta Day', 'Moi Day', 'Madaraka Day', 'Uhuru Day'],
    correct: 0,
    note: 'Ulijua? Mashujaa (Heroes) Day replaced Kenyatta Day. On 20 October 1952 a State of Emergency was declared and Jomo Kenyatta and five others, the Kapenguria Six, were arrested. Today the day honours all of Kenya\'s heroes.',
    verify: 'Verify the pre-2010 name of the holiday and the 20 October 1952 events.',
  }),

  myth({
    id: 'tw-myth-11',
    tier: 'kati',
    statement: '"There is snow on the equator in Kenya."',
    isFact: true,
    note: 'Ulijua? Mount Kenya sits almost exactly on the equator, and its highest peaks still hold small glaciers. The biggest, the Lewis Glacier, has shrunk dramatically in the last century.',
    verify: 'Verify Mount Kenya latitude (about 0 degrees 9 minutes south) and the Lewis Glacier retreat.',
  }),
  myth({
    id: 'tw-myth-12',
    tier: 'kati',
    statement: '"The flamingos at Lake Nakuru are born pink."',
    isFact: false,
    note: 'Ulijua? Flamingo chicks are born grey or white. They turn pink from natural pigments in the algae and tiny shrimps they eat in alkaline lakes like Nakuru, Bogoria and Elementaita. A bright pink flamingo is a well-fed flamingo.',
    verify: 'Verify flamingo colour change from carotenoid pigments in diet.',
  }),
  myth({
    id: 'tw-myth-13',
    tier: 'kati',
    statement: '"Maize, the grain behind our ugali, is originally from Africa."',
    isFact: false,
    note: 'Ulijua? Maize comes from Mexico and reached Africa in the 1500s with Portuguese traders. Older staples here were sorghum, millet and cassava, and many communities still make ugali from millet or sorghum.',
    verify: 'Verify the American origin of maize and its arrival in Africa in the 1500s.',
  }),
  myth({
    id: 'tw-myth-14',
    tier: 'rahisi',
    statement: '"Sukuma wiki" literally means "push the week".',
    isFact: true,
    note: 'Ulijua? Sukuma means push and wiki means week. The cheap, filling greens help a family stretch the budget until payday.',
    verify: 'Verify the literal meaning of sukuma wiki.',
  }),
  myth({
    id: 'tw-myth-15',
    tier: 'rahisi',
    statement: '"Hakuna matata" is a made-up Disney phrase.',
    isFact: false,
    note: 'Ulijua? Hakuna matata is real Swahili for "there are no worries". The Kenyan band Them Mushrooms sang it in "Jambo Bwana" in the early 1980s, long before The Lion King (1994) made it world famous.',
    verify: 'Verify the Them Mushrooms song Jambo Bwana (early 1980s) and The Lion King release year.',
  }),
  myth({
    id: 'tw-myth-16',
    tier: 'ngumu',
    statement: '"Nairobi is home to a major United Nations headquarters office."',
    isFact: true,
    note: 'Ulijua? The UN Office at Nairobi, in Gigiri, is one of only four UN headquarters-level offices in the world, alongside New York, Geneva and Vienna. It is the only one in the Global South, and it hosts the UN Environment Programme.',
    verify: 'Verify the UN Office at Nairobi status and the Global South claim.',
  }),
  myth({
    id: 'tw-myth-17',
    tier: 'ngumu',
    statement: '"Kenya has more than five UNESCO World Heritage Sites."',
    isFact: true,
    note: 'Ulijua? Kenya\'s sites include Lamu Old Town, Fort Jesus in Mombasa, Mount Kenya, Lake Turkana National Parks, the Rift Valley lakes, the Mijikenda Kaya forests and Thimlich Ohinga in Migori County.',
    verify: 'Verify the current list and count of Kenyan UNESCO World Heritage Sites.',
  }),

  guess({
    id: 'tw-guess-8',
    tier: 'ngumu',
    question: 'In which year did Kenyans get their current Constitution?',
    value: 2010,
    unit: 'year',
    answerText: '2010',
    fallback: ['2010', '2002', '1992', '2013'],
    scale: YEAR_SCALE,
    note: 'Ulijua? Kenyans voted for it in a referendum on 4 August 2010, and it was promulgated on 27 August 2010 at Uhuru Park. It created the 47 counties, which started running after the 2013 election.',
    verify: 'Verify referendum date (4 August 2010), promulgation date (27 August 2010) and the counties starting in 2013.',
  }),
  guess({
    id: 'tw-guess-9',
    tier: 'ngumu',
    question: 'In which year did Mzee Jomo Kenyatta die?',
    value: 1978,
    unit: 'year',
    answerText: '1978',
    fallback: ['1978', '1969', '1982', '1974'],
    scale: YEAR_SCALE,
    note: 'Ulijua? Jomo Kenyatta, born around 1897, died in Mombasa on 22 August 1978. Vice President Daniel arap Moi took over as acting President.',
    verify: 'Verify the date and place of Kenyatta\'s death and the transition to Moi.',
  }),
  guess({
    id: 'tw-guess-10',
    tier: 'kati',
    question: 'How long is Kenya\'s Indian Ocean coastline, in kilometres?',
    value: 536,
    unit: 'km',
    answerText: '536 km',
    fallback: ['536 km', '210 km', '890 km', '1,200 km'],
    note: 'Ulijua? Kenya\'s coastline is about 536 km long, running from near the Somali border at Kiunga down to Vanga near Tanzania. It is home to Mombasa, Malindi, Lamu and the coral reefs.',
    verify: 'Verify the coastline length (about 536 km) and the Kiunga to Vanga endpoints.',
  }),
  guess({
    id: 'tw-guess-11',
    tier: 'ngumu',
    question: 'In which year did the Uganda Railway reach Kisumu, then called Port Florence?',
    value: 1901,
    unit: 'year',
    answerText: '1901',
    fallback: ['1901', '1899', '1910', '1925'],
    scale: YEAR_SCALE,
    note: 'Ulijua? The railway reached Kisumu in December 1901, after about five years of building. It was nicknamed the "Lunatic Express", and the Tsavo man-eating lions attacked its workers in 1898.',
    verify: 'Verify the 1901 arrival at Kisumu (Port Florence), the "Lunatic Express" nickname and the 1898 Tsavo lions.',
  }),
  guess({
    id: 'tw-guess-12',
    tier: 'kati',
    question: 'How many members does Kenya\'s National Assembly have?',
    value: 349,
    unit: 'members',
    answerText: '349 members',
    fallback: ['349 members', '290 members', '416 members', '200 members'],
    note: 'Ulijua? The National Assembly has 349 members: 290 elected from constituencies, 47 women representatives from the counties, and 12 nominated members for special interests. The Senate is separate, with 67.',
    verify: 'Verify the composition under Article 97 of the Constitution and the Senate total of 67.',
  }),
  guess({
    id: 'tw-guess-13',
    tier: 'kati',
    question: 'In which year did Safaricom launch M-Pesa?',
    value: 2007,
    unit: 'year',
    answerText: '2007',
    fallback: ['2007', '2002', '2010', '1999'],
    scale: YEAR_SCALE,
    note: 'Ulijua? M-Pesa launched in March 2007 ("pesa" is Swahili for money) and turned Kenya into a world leader in mobile money. Today a very large share of Kenyan adults use it.',
    verify: 'Verify the March 2007 launch date and avoid quoting a usage percentage unless sourced.',
  }),
];

export const TWIST_KINDS: TwistKind[] = ['trap', 'myth_fact', 'closest_guess'];
