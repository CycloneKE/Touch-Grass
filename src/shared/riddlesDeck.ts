import type { DifficultyTier, PromptItem, QuestionMood } from './types';
import { question, type Four } from './questionBuilder';

/**
 * Riddles and proverbs from across Kenya.
 * Riddles were matched to published lists through search results; the wording still
 * needs a fluent speaker of each language.
 */
type Pair = [sw: string, en: string];

interface RiddleInput {
  id: string;
  tier: DifficultyTier;
  mood?: QuestionMood;
  /** The riddle or question, without the "Kitendawili!" opening. */
  sw: string;
  en: string;
  /** Right answer first, each as [Kiswahili, English]. */
  options: [Pair, Pair, Pair, Pair];
  note: string;
  swNote: string;
  check: string;
}

const build = (r: RiddleInput, en: string, sw: string, showSwahili: boolean): PromptItem =>
  question({
    id: r.id,
    format: 'kitendawili',
    tier: r.tier,
    mood: r.mood,
    en,
    sw,
    options: r.options.map(([s, e]) => (showSwahili ? `${s} (${e})` : e)) as Four,
    swOptions: r.options.map(([s]) => s) as Four,
    note: r.note,
    swNote: r.swNote,
    check: r.check,
  });

/** A classic "Kitendawili! Tega!" riddle. */
const riddle = (r: RiddleInput) =>
  build(r, `Riddle: "${r.en}" What is it?`, `Kitendawili! "${r.sw}" Jibu ni lipi?`, true);

/** A proverb to finish, or a question about the art of riddles. */
const saying = (r: RiddleInput) => build(r, r.en, r.sw, false);

const KAMUSI = 'Web-checked December 2026: lughafasaha.wordpress.com/2024/06/01/kamusi-ya-vitendawili';
const SWAHILIHUB = 'Web-checked December 2026: swahilihub.co.tz/vitendawili-vya-kiswahili';
const STEERE = 'Web-checked December 2026: wikisource.org/wiki/Swahili_Tales/Vitendawili';
const MHARIRI = 'Web-checked December 2026: sarufi.mhariri.com/vitendawili-vya-kiswahili-na-majibu-yake';
const KIKUYU = 'Web-checked December 2026: bluegecko.org/kenya/tribes/kikuyu/proverbs.htm. Ask a Kikuyu speaker for the original words.';
const KAMBA = 'Web-checked December 2026: machakos.org/akamba-wisdom. Ask a Kikamba speaker for the original words.';
const MAASAI = 'Web-checked December 2026: bluegecko.org/kenya/tribes/maasai/proverbs.htm. Ask a Maa speaker for the original words.';
const METHALI = 'Web-checked December 2026: swahiliproverbs.afrst.illinois.edu';
const KENYA_FOLKLORE = 'Web-checked December 2026: africa.upenn.edu/NEH/kfolklore.htm. Ask a speaker for the original words.';

export const RIDDLES_DECK: PromptItem[] = [
  riddle({
    id: 'kx-1', tier: 'kati',
    sw: 'Wanangu wawili hugombana mchana, usiku hupatana.',
    en: 'My two children quarrel all day and make peace at night.',
    options: [['Mlango na fremu yake', 'A door and its frame'], ['Paka na panya', 'A cat and a rat'], ['Jua na mwezi', 'The sun and the moon'], ['Kinu na mchi', 'A mortar and pestle']],
    note: 'By day the door keeps banging on its frame. At night it is shut and all is quiet.',
    swNote: 'Mchana mlango hugongana na fremu. Usiku hufungwa na kimya hutanda.',
    check: KAMUSI,
  }),
  riddle({
    id: 'kx-2', tier: 'ngumu',
    sw: 'Hausimiki, hausimami.',
    en: 'You cannot prop it up, and it will not stand.',
    options: [['Mkufu', 'A neck chain'], ['Ngazi', 'A ladder'], ['Mshumaa', 'A candle'], ['Kinu', 'A mortar']],
    note: 'Let go of a chain and it falls in a heap. This riddle was written down in Zanzibar before 1870.',
    swNote: 'Ukiuachilia mkufu, huanguka chini. Kitendawili hiki kiliandikwa Zanzibar kabla ya 1870.',
    check: STEERE,
  }),
  riddle({
    id: 'kx-3', tier: 'kati',
    sw: 'Chauma bila meno, chaumiza bila silaha.',
    en: 'It bites without teeth and wounds without a weapon.',
    options: [['Moto', 'Fire'], ['Nyoka', 'A snake'], ['Nge', 'A scorpion'], ['Nyuki', 'A bee']],
    note: 'The three animals all carry a weapon: fangs or a sting. Fire needs neither.',
    swNote: 'Wanyama hao watatu wana silaha: meno ya sumu au mwiba. Jibu halihitaji chochote.',
    check: KAMUSI,
  }),
  riddle({
    id: 'kx-4', tier: 'kati', mood: 'funny',
    sw: 'Adui, lakini popote uendako yuko nawe.',
    en: 'He is an enemy, yet wherever you go he is with you.',
    options: [['Inzi', 'A fly'], ['Panya', 'A rat'], ['Fisi', 'A hyena'], ['Kunguru', 'A crow']],
    note: 'Nobody invites a fly, and it never misses a meal.',
    swNote: 'Hakuna anayemwalika, na hakosi chakula hata siku moja.',
    check: MHARIRI,
  }),
  riddle({
    id: 'kx-5', tier: 'ngumu', mood: 'moving',
    sw: 'Ubwabwa wa mwana mtamu.',
    en: "The child's soft rice is sweet.",
    options: [['Usingizi', 'Sleep'], ['Maziwa ya mama', "Mother's milk"], ['Wimbo', 'A song'], ['Asali', 'Honey']],
    note: 'Nothing is sweeter to a tired child than sleep.',
    swNote: 'Kwa mtoto aliyechoka, hakuna kitamu kuliko kulala.',
    check: 'Web-checked December 2026: activelittlefeet.com/wp-content/uploads/2024/02/Vitendawili-na-Majibu.pdf',
  }),
  riddle({
    id: 'kx-6', tier: 'kati', mood: 'funny',
    sw: 'Liwali amekonda lakini hana mganga.',
    en: 'The governor has grown thin, but no healer is called.',
    options: [['Sindano', 'A needle'], ['Mwanzi', 'A bamboo cane'], ['Mshale', 'An arrow'], ['Mshumaa', 'A candle']],
    note: 'It was made thin, so there is nothing to cure.',
    swNote: 'Iliumbwa nyembamba, kwa hiyo hakuna cha kutibu.',
    check: SWAHILIHUB,
  }),
  riddle({
    id: 'kx-7', tier: 'kati',
    sw: 'Kanipa ngozi nikapikia, nyama nikala, mchuzi nikanywa, mfupa nikautumia.',
    en: 'It gave me skin to cook with, meat to eat, soup to drink and a bone to use.',
    options: [['Nazi', 'A coconut'], ['Boga', 'A pumpkin'], ['Embe', 'A mango'], ['Papai', 'A pawpaw']],
    note: 'The husk is fuel, the white part is food, the water is a drink and the shell makes a ladle.',
    swNote: 'Makumbi ni kuni, nyama yake ni chakula, maji yake ni kinywaji na kifuu hutengeneza upawa.',
    check: SWAHILIHUB,
  }),
  riddle({
    id: 'kx-8', tier: 'rahisi',
    sw: 'Ukiukata haukatiki, ukiushika haushikiki.',
    en: 'Cut it and it is not cut. Grab it and you hold nothing.',
    options: [['Moshi', 'Smoke'], ['Chuma', 'Iron'], ['Barafu', 'Ice'], ['Mpira', 'Rubber']],
    note: 'You can see it, smell it and cry because of it, but never hold it.',
    swNote: 'Unauona, unaunusa na unakutoa machozi, lakini huwezi kuushika.',
    check: SWAHILIHUB,
  }),
  riddle({
    id: 'kx-9', tier: 'rahisi',
    sw: 'Nikune kichwa nikupe moto.',
    en: 'Scratch my head and I will give you fire.',
    options: [['Njiti ya kiberiti', 'A matchstick'], ['Mshumaa', 'A candle'], ['Taa ya mafuta', 'An oil lamp'], ['Jiko la mkaa', 'A charcoal stove']],
    note: 'A candle, a lamp and a stove all wait for someone else to light them.',
    swNote: 'Mshumaa, taa na jiko vyote husubiri kuwashwa na kitu kingine.',
    check: KAMUSI,
  }),
  riddle({
    id: 'kx-10', tier: 'kati', mood: 'funny',
    sw: 'Fika umwone umpendaye.',
    en: 'Come and see the one you love.',
    options: [['Kioo', 'A mirror'], ['Dirisha', 'A window'], ['Barua', 'A letter'], ['Pete', 'A ring']],
    note: 'The riddle says out loud what we all think in front of one.',
    swNote: 'Kitendawili kinasema wazi kile sisi sote hufikiria tukijitazama.',
    check: 'Web-checked December 2026: wisc.pb.unizin.org/lctlresources/chapter/vitendawili-riddles-vya-kiswahili',
  }),
  riddle({
    id: 'kx-11', tier: 'rahisi',
    sw: 'Mbio zake si za kawaida, lakini hazisogei.',
    en: 'It runs in a strange way, for it never moves from its place.',
    options: [['Saa', 'A clock'], ['Mto', 'A river'], ['Baiskeli', 'A bicycle'], ['Upepo', 'The wind']],
    note: 'It has been running all day and it is still on the same wall.',
    swNote: 'Imekimbia siku nzima na bado iko kwenye ukuta ule ule.',
    check: 'Web-checked December 2026: savanisbookshop.com/blog/vitendawili-and-answers',
  }),
  riddle({
    id: 'kx-12', tier: 'kati', mood: 'funny',
    sw: 'Babu hupiga kelele akojoapo.',
    en: 'Grandfather makes a lot of noise when he pees.',
    options: [['Mvua', 'Rain'], ['Mto', 'A river'], ['Kisima', 'A well'], ['Birika', 'A kettle']],
    note: 'Think of a storm on an iron sheet roof. Riddles are allowed to be rude.',
    swNote: 'Fikiria dhoruba juu ya paa la mabati. Vitendawili vinaruhusiwa utani.',
    check: 'Web-checked December 2026: scribd.com/document/772684997/Vitendawili-Na-Majibu',
  }),
  riddle({
    id: 'kx-13', tier: 'ngumu',
    sw: "Tatarata mpaka ng'ambo ya mto.",
    en: 'It goes thread by thread until it is on the far side of the river.',
    options: [['Utando wa buibui', "A spider's web"], ['Daraja la kamba', 'A rope bridge'], ['Wavu wa samaki', 'A fishing net'], ['Mzizi wa mti', 'A tree root']],
    note: 'The spider crosses water without a boat, on a road it makes itself.',
    swNote: 'Buibui huvuka maji bila mashua, kwa njia anayoitengeneza mwenyewe.',
    check: `${KAMUSI}. The English is a free translation.`,
  }),
  riddle({
    id: 'kx-14', tier: 'ngumu', mood: 'funny',
    sw: 'Nikikutazama, naona hadi matumbo yako.',
    en: 'When I look at you, I see right through to your intestines.',
    options: [['Ghala la nafaka', 'A granary'], ['Mzinga wa nyuki', 'A beehive'], ['Kibuyu', 'A gourd'], ['Ngoma', 'A drum']],
    note: 'A Kikuyu riddle. The walls were woven, so you could see the harvest inside.',
    swNote: 'Kitendawili cha Wakikuyu. Kuta zilisukwa, kwa hiyo mavuno yalionekana ndani.',
    check: KIKUYU,
  }),
  riddle({
    id: 'kx-15', tier: 'ngumu', mood: 'surprising',
    sw: 'Nilizunguka msitu kwa pikipiki nyekundu.',
    en: 'I went round the forest on a red motorcycle.',
    options: [['Upinde wa mvua', 'A rainbow'], ['Moto wa msituni', 'A bush fire'], ['Machweo', 'A sunset'], ['Radi', 'Lightning']],
    note: 'A Kikuyu riddle, and proof that old riddles keep getting new vehicles.',
    swNote: 'Kitendawili cha Wakikuyu, na ushahidi kwamba vitendawili vya kale hupata magari mapya.',
    check: KIKUYU,
  }),
  riddle({
    id: 'kx-16', tier: 'ngumu', mood: 'moving',
    sw: 'Vibuyu viwili vya baba yangu vinalingana.',
    en: "My father's two calabashes are the same size.",
    options: [['Dunia na mbingu', 'Earth and sky'], ['Jua na mwezi', 'Sun and moon'], ['Mchana na usiku', 'Day and night'], ['Maisha na kifo', 'Life and death']],
    note: 'A Kamba riddle. In Kikamba the answer is "itu na nthi".',
    swNote: 'Kitendawili cha Wakamba. Kwa Kikamba jibu ni "itu na nthi".',
    check: KAMBA,
  }),
  riddle({
    id: 'kx-17', tier: 'kati', mood: 'funny',
    sw: 'Mwanamke huyu mdogo hupika kuliko mama yako.',
    en: 'This small woman cooks better than your mother.',
    options: [['Nyuki', 'A bee'], ['Siafu', 'A safari ant'], ['Buibui', 'A spider'], ['Kuku', 'A hen']],
    note: 'A Kamba riddle. Nobody\'s mother can cook honey.',
    swNote: 'Kitendawili cha Wakamba. Hakuna mama anayeweza kupika asali.',
    check: KAMBA,
  }),
  riddle({
    id: 'kx-18', tier: 'ngumu', mood: 'surprising',
    sw: 'Seh!',
    en: 'Seh!',
    options: [['Sindano ikichoma mchanga', 'A needle stabbing sand'], ['Nyoka akipita nyasini', 'A snake crossing grass'], ['Mvua ikigusa majani', 'Rain touching leaves'], ['Mshale ukipita hewani', 'An arrow crossing the air']],
    note: 'This whole Kamba riddle is one sound. Grown-ups competed at riddles even more than children did.',
    swNote: 'Kitendawili hiki chote cha Wakamba ni sauti moja. Watu wazima walishindana kwa vitendawili kuliko watoto.',
    check: 'Web-checked December 2026: books.openedition.org/obp/1203 (Ruth Finnegan, Oral Literature in Africa)',
  }),
  riddle({
    id: 'kx-19', tier: 'ngumu',
    sw: 'Ng\'ombe wangu wa kahawia ana ndama wenye mbio.',
    en: 'My brown cow has very fast calves.',
    options: [['Upinde na mishale', 'A bow and arrows'], ['Upepo na vumbi', 'The wind and dust'], ['Simba na watoto', 'A lioness and cubs'], ['Mto na samaki', 'A river and its fish']],
    note: 'A Maasai riddle. The mother stays in the hand while the calves fly away.',
    swNote: 'Kitendawili cha Wamaasai. Mama hubaki mkononi, ndama huruka mbali.',
    check: MAASAI,
  }),
  saying({
    id: 'kx-20', tier: 'kati', mood: 'funny',
    en: 'A Luo proverb is about a cowardly hyena. What happens to him?',
    sw: 'Methali ya Kijaluo inamhusu fisi mwoga. Humpata nini?',
    options: [['Huishi miaka mingi', 'He lives for many years'], ['Hulala njaa kila siku', 'He goes to bed hungry'], ['Hula mifupa mitupu', 'He eats only dry bones'], ['Hufukuzwa na wenzake', 'He is chased by his friends']],
    note: 'Brave hyenas become stories. Careful ones become grandfathers.',
    swNote: 'Fisi jasiri hubaki hadithi. Fisi mwangalifu huwa babu.',
    check: KENYA_FOLKLORE,
  }),
  saying({
    id: 'kx-21', tier: 'kati', mood: 'funny',
    en: 'Finish the Kikuyu proverb: "Frowning frogs cannot stop the ... drinking from the pool."',
    sw: 'Malizia methali ya Kikuyu: "Vyura wakikunja uso, hawawezi kuzuia ... kunywa bwawani."',
    options: [['Ng\'ombe', 'Cows'], ['Tembo', 'Elephants'], ['Ndege', 'Birds'], ['Fisi', 'Hyenas']],
    note: 'Do your work. Somebody will always be frowning.',
    swNote: 'Fanya kazi yako. Daima kutakuwa na mtu wa kununa.',
    check: KENYA_FOLKLORE,
  }),
  saying({
    id: 'kx-22', tier: 'rahisi', mood: 'proud',
    en: 'Finish the Maasai proverb: "A zebra takes its ... wherever it goes."',
    sw: 'Malizia methali ya Kimaasai: "Punda milia hubeba ... yake popote aendapo."',
    options: [['Mistari', 'Stripes'], ['Mavumbi', 'Dust'], ['Mizigo', 'Loads'], ['Miguu', 'Legs']],
    note: 'You can leave home, but where you come from goes with you.',
    swNote: 'Unaweza kuondoka nyumbani, lakini asili yako huenda nawe.',
    check: 'Web-checked December 2026: artsandculture.google.com/story/YgUR93bcVYetIw',
  }),
  saying({
    id: 'kx-23', tier: 'kati', mood: 'moving',
    en: 'Finish the Meru proverb: "There is no hyena without a ..."',
    sw: 'Malizia methali ya Kimeru: "Hakuna fisi asiye na ..."',
    options: [['Rafiki', 'Friend'], ['Njaa', 'Hunger'], ['Kicheko', 'Laugh'], ['Kidonda', 'Wound']],
    note: 'Even the animal everyone insults is loved by somebody.',
    swNote: 'Hata mnyama anayetukanwa na wote hupendwa na mtu fulani.',
    check: 'Partly checked December 2026: afriprov.tangaza.ac.ke, search summary only. Ask a Kimeru speaker.',
  }),
  saying({
    id: 'kx-24', tier: 'ngumu', mood: 'surprising',
    en: 'A Somali proverb says that to be sure of something, you should even give up a what?',
    sw: 'Methali ya Kisomali inasema ili ujue jambo kwa hakika, utoe hata nini?',
    options: [['Ngamia jike', 'A female camel'], ['Kisima cha maji', 'A well of water'], ['Mfuko wa dhahabu', 'A bag of gold'], ['Farasi wa vita', 'A war horse']],
    note: 'She gives milk, calves and transport in dry country, so the truth must be worth a great deal.',
    swNote: 'Hutoa maziwa, ndama na usafiri nchi kavu, kwa hiyo ukweli una thamani kubwa.',
    check: 'Web-checked December 2026: arcadia.sba.uniroma3.it/handle/2307/2611',
  }),
  saying({
    id: 'kx-25', tier: 'rahisi', mood: 'funny',
    en: 'A Kiswahili proverb says hurry cost the frog something. What does he not have?',
    sw: 'Malizia methali: "Haraka haraka ilimfanya chura akose ..."',
    options: [['Mkia', 'A tail'], ['Meno', 'Teeth'], ['Shingo', 'A neck'], ['Masikio', 'Ears']],
    note: 'He hurried off before everything had been handed out.',
    swNote: 'Aliondoka kwa haraka kabla ya kila kitu kugawiwa.',
    check: `${METHALI}/hurry.html`,
  }),
  saying({
    id: 'kx-26', tier: 'kati', mood: 'funny',
    en: 'A Kiswahili proverb about working together says one hand cannot kill a what?',
    sw: 'Malizia methali: "Mkono mmoja hauvunji ..."',
    options: [['Chawa', 'Louse'], ['Nyoka', 'Snake'], ['Mbu', 'Mosquito'], ['Kuku', 'Chicken']],
    note: 'Try it: you need two thumbnails.',
    swNote: 'Jaribu: unahitaji kucha mbili za vidole gumba.',
    check: `${METHALI}/cooperation.html`,
  }),
  saying({
    id: 'kx-27', tier: 'rahisi', mood: 'funny',
    en: 'A guest is a guest for two days. What does the Kiswahili proverb say to give them on the third?',
    sw: 'Malizia methali: "Mgeni siku mbili; siku ya tatu mpe ..."',
    options: [['Jembe', 'A hoe'], ['Nauli', 'Bus fare'], ['Mkeka', 'A sleeping mat'], ['Ufagio', 'A broom']],
    note: 'In a longer version the welcome gets colder every day until the guest is sent home.',
    swNote: 'Kuna toleo refu ambapo makaribisho hupoa kila siku hadi mgeni arudi kwao.',
    check: `${METHALI}/hospitality.html`,
  }),
  saying({
    id: 'kx-28', tier: 'kati',
    en: 'The proverb "Kikulacho ki nguoni mwako" says the thing that bites you is where?',
    sw: 'Malizia methali: "Kikulacho ki ... mwako."',
    options: [['Nguoni', 'In your clothes'], ['Shambani', 'In your field'], ['Kitandani', 'In your bed'], ['Moyoni', 'In your heart']],
    note: 'The person who harms you is often someone close to you.',
    swNote: 'Mtu anayekudhuru mara nyingi ni wa karibu nawe.',
    check: 'Web-checked December 2026: en.wikiquote.org/wiki/Swahili_proverbs',
  }),
  saying({
    id: 'kx-29', tier: 'rahisi',
    en: 'In the Kiswahili proverb, if you do not fill a crack, what will you have to build?',
    sw: 'Malizia methali: "Usipoziba ufa utajenga ..."',
    options: [['Ukuta', 'A wall'], ['Paa', 'A roof'], ['Daraja', 'A bridge'], ['Nyumba', 'A house']],
    note: 'It comes from old building work: a small crack was cheap to mend.',
    swNote: 'Inatokana na ujenzi wa kale: ufa mdogo ulikuwa rahisi kuziba.',
    check: 'Web-checked December 2026: dailynews.co.tz/?p=151174',
  }),
  saying({
    id: 'kx-30', tier: 'kati',
    en: 'A proverb about raising children says to bend a fish while it is still what?',
    sw: 'Malizia methali: "Samaki mkunje angali ..."',
    options: [['Mbichi', 'Fresh'], ['Mdogo', 'Small'], ['Hai', 'Alive'], ['Majini', 'In the water']],
    note: 'Once it dries it snaps. Teach children early.',
    swNote: 'Akikauka huvunjika. Wafunze watoto mapema.',
    check: 'Web-checked December 2026: en.wikiquote.org/wiki/Swahili_proverbs',
  }),
  saying({
    id: 'kx-31', tier: 'kati', mood: 'funny',
    en: 'What does the Kiswahili proverb say will break if you ignore your elders?',
    sw: 'Malizia methali: "Asiyesikia la mkuu huvunjika ..."',
    options: [['Guu', 'Your leg'], ['Jino', 'Your tooth'], ['Mkono', 'Your arm'], ['Moyo', 'Your heart']],
    note: '"Guu" is a big, serious leg, not the everyday "mguu".',
    swNote: '"Guu" ni mguu mkubwa, si "mguu" wa kila siku.',
    check: 'Web-checked December 2026: afrika.univie.ac.at (Swahili Sprichwoerter, English edition)',
  }),
  saying({
    id: 'kx-32', tier: 'kati',
    en: 'A Kamba storyteller calls out "Kwata ndai!" What are you being told to do with the riddle?',
    sw: 'Mtambaji wa Kikamba anaita "Kwata ndai!" Unaambiwa ufanye nini na kitendawili?',
    options: [['Kukidaka', 'Catch it'], ['Kukifungua', 'Open it'], ['Kukizika', 'Bury it'], ['Kukinunua', 'Buy it']],
    note: 'The crowd answers "Nakwata": I have caught it. In Kiswahili the answer is "Tega!": set the trap.',
    swNote: 'Watu hujibu "Nakwata", yaani nimedaka. Kwa Kiswahili hujibu "Tega!".',
    check: 'Partly checked December 2026: machakos.org/akamba-wisdom. Sources give both catch and take, so ask a Kikamba speaker.',
  }),
  saying({
    id: 'kx-33', tier: 'ngumu', mood: 'proud',
    en: 'Two Kikuyu singers would face each other in a duel called gicandi. What was their song made of?',
    sw: 'Waimbaji wawili wa Kikuyu walishindana katika gicandi. Wimbo wao ulijaa nini?',
    options: [['Vitendawili', 'Riddles'], ['Matusi', 'Insults'], ['Sala', 'Prayers'], ['Majina ya mababu', 'Names of ancestors']],
    note: 'It could run to 127 verses, and both singers knew the whole poem by heart.',
    swNote: 'Ulifika beti 127, na waimbaji wote wawili waliujua wote kwa kichwa.',
    check: KIKUYU,
  }),
];
