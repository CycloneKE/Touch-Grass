import type { DifficultyTier, PromptItem, QuestionMood } from './types';
import { question, type Four } from './questionBuilder';

/**
 * More Sheng, old and new.
 * Only easy and medium cards are dealt in slang rounds, so nothing here is 'ngumu'.
 * A word in straight double quotes becomes the whole question: What does "X" mean?
 * Story questions use curly quotes so that the full question is shown.
 */
interface SlangInput {
  id: string;
  tier: DifficultyTier;
  mood?: QuestionMood;
  options: Four;
  swOptions: Four;
  note: string;
  swNote: string;
  check: string;
}

const word = (label: string, s: SlangInput) =>
  question({
    ...s,
    format: 'sheng_bluff',
    en: `In Sheng, what does "${label}" mean?`,
    sw: `Katika Sheng, "${label}" maana yake ni nini?`,
  });

const story = (en: string, sw: string, s: SlangInput) => question({ ...s, format: 'sheng_bluff', en, sw });

const WIKI = 'Web-checked December 2026: en.wikipedia.org/wiki/Sheng_slang';
const MONEY = 'Web-checked December 2026: standardmedia.co.ke/evewoman/living/article/2000177467/10-old-skul-slang-names-for-money';

export const SLANG_DECK: PromptItem[] = [
  word('Wantam', {
    id: 'sx-1', tier: 'rahisi',
    options: ['One term only', 'One team only', 'One time only', 'One tribe only'],
    swOptions: ['Muhula mmoja tu', 'Timu moja tu', 'Mara moja tu', 'Kabila moja tu'],
    note: 'It was among the most searched meanings in Kenya on Google in 2025. The other side answered with "Tutam", two terms.',
    swNote: 'Ni kati ya maana zilizotafutwa zaidi Google Kenya 2025. Upande wa pili ulijibu "Tutam", mihula miwili.',
    check: 'Web-checked December 2026: the-star.co.ke/news/2025-12-04-wantam-among-kenyas-top-trending-meanings-of-2025',
  }),
  word('Umebant', {
    id: 'sx-2', tier: 'kati', mood: 'funny',
    options: ['You have failed', 'You have changed', 'You have won', 'You have arrived'],
    swOptions: ['Umeshindwa', 'Umebadilika', 'Umeshinda', 'Umefika'],
    note: 'Children playing games said it in the early 2000s. Gen Z brought it back in 2025.',
    swNote: 'Watoto walilisema michezoni miaka ya 2000. Gen Z wakalirudisha 2025.',
    check: 'Web-checked December 2026: k24.digital/heartbeat/umebant-kenyas-old-school-slang-making-a-comeback-with-gen-z',
  }),
  word('Karao', {
    id: 'sx-3', tier: 'rahisi',
    options: ['Police officer', 'Watchman', 'Soldier', 'Conductor'],
    swOptions: ['Polisi', 'Mlinzi', 'Mwanajeshi', 'Kondakta'],
    note: 'In some schools it also means a prefect.',
    swNote: 'Katika baadhi ya shule pia ni kiranja.',
    check: 'Web-checked December 2026: kenya-slang.com',
  }),
  word('Chapaa', {
    id: 'sx-4', tier: 'rahisi',
    options: ['Money', 'Food', 'Work', 'Trouble'],
    swOptions: ['Pesa', 'Chakula', 'Kazi', 'Shida'],
    note: 'Sheng has a long list for this one: munde, niado, ganji and mkwanja are others.',
    swNote: 'Sheng ina majina mengi ya pesa: munde, niado, ganji na mkwanja.',
    check: 'Web-checked December 2026: kenya-slang.com; lexifari.com/dictionary/sheng',
  }),
  word('Keja', {
    id: 'sx-5', tier: 'rahisi',
    options: ['House', 'Car', 'Office', 'Shop'],
    swOptions: ['Nyumba', 'Gari', 'Ofisi', 'Duka'],
    note: 'Going "keja hunting" is a Nairobi sport with no winners.',
    swNote: 'Kutafuta keja Nairobi ni mchezo usio na mshindi.',
    check: WIKI,
  }),
  word('Kuomoka', {
    id: 'sx-6', tier: 'rahisi',
    options: ['To get rich', 'To give up', 'To move away', 'To wake up'],
    swOptions: ['Kutajirika', 'Kukata tamaa', 'Kuhama', 'Kuamka'],
    note: 'The Standard listed it as the Sheng word of 2020: get some money, then change your class.',
    swNote: 'The Standard ililitaja kuwa neno la Sheng la 2020: pata pesa, kisha ubadilishe maisha.',
    check: 'Web-checked December 2026: standardmedia.co.ke/entertainment/news/article/2001397623/kumuok-most-popular-sheng-words-2020-and-their-meanings',
  }),
  word('Kuhepa', {
    id: 'sx-7', tier: 'rahisi',
    options: ['To sneak away', 'To fall asleep', 'To show off', 'To borrow money'],
    swOptions: ['Kutoroka', 'Kulala', 'Kujionyesha', 'Kukopa pesa'],
    note: 'It is what happens to three friends at the moment the bill arrives.',
    swNote: 'Ndicho hutokea kwa marafiki watatu bili inapofika.',
    check: 'Web-checked December 2026: shengmtaa.com/shengs/kuhepa',
  }),
  word('Kudishi', {
    id: 'sx-8', tier: 'rahisi',
    options: ['To eat', 'To cook', 'To serve', 'To share'],
    swOptions: ['Kula', 'Kupika', 'Kupakua', 'Kugawana'],
    note: 'It comes from the English word "dish".',
    swNote: 'Linatokana na neno la Kiingereza "dish".',
    check: 'Web-checked December 2026: kenyaexperience.org/education/sheng',
  }),
  word('Mbao', {
    id: 'sx-9', tier: 'rahisi',
    options: ['Twenty shillings', 'Fifty shillings', 'Ten shillings', 'Five shillings'],
    swOptions: ['Shilingi ishirini', 'Shilingi hamsini', 'Shilingi kumi', 'Shilingi tano'],
    note: 'In ordinary Kiswahili it is timber.',
    swNote: 'Katika Kiswahili cha kawaida ni miti iliyopasuliwa.',
    check: WIKI,
  }),
  word('Finje', {
    id: 'sx-10', tier: 'kati',
    options: ['Fifty shillings', 'Forty shillings', 'Five shillings', 'Twenty shillings'],
    swOptions: ['Shilingi hamsini', 'Shilingi arobaini', 'Shilingi tano', 'Shilingi ishirini'],
    note: 'The same note has also been called hamsa and chuani.',
    swNote: 'Noti hiyo hiyo pia imeitwa hamsa na chuani.',
    check: WIKI,
  }),
  word('Kobole', {
    id: 'sx-11', tier: 'kati',
    options: ['Five-shilling coin', 'One-shilling coin', 'Ten-shilling coin', 'Fifty-cent coin'],
    swOptions: ['Sarafu ya shilingi tano', 'Sarafu ya shilingi moja', 'Sarafu ya shilingi kumi', 'Sarafu ya senti hamsini'],
    note: 'The coin arrived in 1985. When a smaller one replaced it, people called the new one ngovo.',
    swNote: 'Ilitoka 1985. Sarafu ndogo ilipochukua nafasi yake, watu waliiita ngovo.',
    check: MONEY,
  }),
  word('Mathe', {
    id: 'sx-12', tier: 'rahisi',
    options: ['Mother', 'Teacher', 'Sister', 'Landlady'],
    swOptions: ['Mama', 'Mwalimu', 'Dada', 'Mwenye nyumba'],
    note: 'A cousin of the English "mother". Say it to her face at your own risk.',
    swNote: 'Linafanana na "mother" la Kiingereza. Mwite hivyo kwa hatari yako mwenyewe.',
    check: WIKI,
  }),
  word('Sonko', {
    id: 'sx-13', tier: 'rahisi',
    options: ['Rich person', 'Thief', 'Big eater', 'Politician'],
    swOptions: ['Tajiri', 'Mwizi', 'Mlafi', 'Mwanasiasa'],
    note: 'A former Nairobi governor carried it as a nickname. Nobody agrees where the word began.',
    swNote: 'Gavana wa zamani wa Nairobi aliitwa hivyo. Asili ya neno inabishaniwa.',
    check: 'Web-checked December 2026: the-star.co.ke/news/2021-01-09-from-kanairo-to-jinauwo-the-popular-sheng-words-of-2020',
  }),
  word('Kanjo', {
    id: 'sx-14', tier: 'kati',
    options: ['County officer', 'Tax collector', 'Matatu tout', 'Market trader'],
    swOptions: ['Askari wa kaunti', 'Mtoza ushuru', 'Manamba', 'Mchuuzi'],
    note: 'It is said to be a short form of "Nairobi City Council". Shout it in town and hawkers will run.',
    swNote: 'Inasemekana ni kifupi cha "City Council". Ukiita mjini, wachuuzi hukimbia.',
    check: 'Partly checked December 2026: meaning on mglshub.com/blog/100-sheng-words-meanings-2026; the origin has one source only',
  }),
  word('Panya route', {
    id: 'sx-15', tier: 'kati', mood: 'surprising',
    options: ['A secret path', 'A dead end', 'A city sewer', 'A slow bus'],
    swOptions: ['Njia ya siri', 'Njia iliyofungwa', 'Mtaro wa jiji', 'Basi la polepole'],
    note: 'Literally a rat\'s road, used for smuggling. The Oxford English Dictionary added it in September 2024.',
    swNote: 'Hutumiwa kwa magendo. Oxford English Dictionary iliongeza neno hili Septemba 2024.',
    check: 'Web-checked December 2026: standardmedia.co.ke/health/national/article/2001502996/panya-route-kitu-kidogo-now-in-oxford-english-dictionary',
  }),
  word('Kumuok', {
    id: 'sx-16', tier: 'kati',
    options: ['To come', 'To cook', 'To call', 'To kiss'],
    swOptions: ['Kuja', 'Kupika', 'Kupiga simu', 'Kubusu'],
    note: 'Look inside it: the English word "come", pulled apart and turned around.',
    swNote: 'Ndani yake kuna neno la Kiingereza "come", limevunjwa na kugeuzwa.',
    check: 'Web-checked December 2026: shengmtaa.com/shengs/kumuok',
  }),
  word('Kusota', {
    id: 'sx-17', tier: 'rahisi',
    options: ['To be broke', 'To be late', 'To be drunk', 'To be bored'],
    swOptions: ['Kukosa pesa', 'Kuchelewa', 'Kulewa', 'Kuchoshwa'],
    note: 'It has its own season. It is called January.',
    swNote: 'Lina msimu wake. Unaitwa Januari.',
    check: 'Partly checked December 2026: polyglotclub.com gives it as struggle or hardship. Ask a Sheng speaker.',
  }),
  word('Ndai', {
    id: 'sx-18', tier: 'kati',
    options: ['Car', 'Phone', 'Shoe', 'Watch'],
    swOptions: ['Gari', 'Simu', 'Kiatu', 'Saa'],
    note: 'In Kikuyu and Kikamba the same word means a riddle.',
    swNote: 'Kwa Kikuyu na Kikamba neno hilo hilo ni kitendawili.',
    check: WIKI,
  }),
  word('Imbo', {
    id: 'sx-19', tier: 'kati',
    options: ['Fake', 'Stolen', 'Broken', 'Expensive'],
    swOptions: ['Bandia', 'Ya wizi', 'Iliyovunjika', 'Ghali'],
    note: 'Useful when a new pair of shoes has four stripes instead of three.',
    swNote: 'Linafaa viatu vipya vikiwa na mistari minne badala ya mitatu.',
    check: WIKI,
  }),
  word('Kujaa gas', {
    id: 'sx-20', tier: 'kati', mood: 'funny',
    options: ['To get angry', 'To get drunk', 'To get sleepy', 'To get scared'],
    swOptions: ['Kukasirika', 'Kulewa', 'Kusinzia', 'Kuogopa'],
    note: 'Word for word: to fill up with gas. Stand back.',
    swNote: 'Yaani mtu amefura kama mtungi. Kaa mbali.',
    check: WIKI,
  }),
  word('Soo', {
    id: 'sx-21', tier: 'rahisi',
    options: ['One hundred shillings', 'One thousand shillings', 'Two hundred shillings', 'Five hundred shillings'],
    swOptions: ['Shilingi mia moja', 'Shilingi elfu moja', 'Shilingi mia mbili', 'Shilingi mia tano'],
    note: 'It is also called kioo and red.',
    swNote: 'Pia huitwa kioo na red.',
    check: WIKI,
  }),
  story(
    'Mchongoano is a contest of funny insults. Its name is said to come from a Kiswahili verb. Which one?',
    'Mchongoano ni shindano la matusi ya kuchekesha. Jina lake linasemekana kutoka kwa kitenzi kipi?',
    {
      id: 'sx-22', tier: 'kati', mood: 'funny',
      options: ['To sharpen', 'To laugh', 'To bite', 'To shout'],
      swOptions: ['Kuchongoa', 'Kucheka', 'Kuuma', 'Kupayuka'],
      note: 'You sharpen your wit on the other person. Another writer thinks the word began in Sheng.',
      swNote: 'Unanoa akili zako kwa mwenzako. Mwandishi mwingine anasema neno lilianza kwenye Sheng.',
      check: 'Web-checked December 2026: jpanafrican.org/docs/vol6no6/6.6-Kihara.pdf',
    }
  ),
  story(
    'Safaricom built the name Bonga Points on a slang word. What does “bonga” mean?',
    'Safaricom ilitumia neno la mtaani katika Bonga Points. “Bonga” ni nini?',
    {
      id: 'sx-23', tier: 'rahisi',
      options: ['Talk', 'Win', 'Save', 'Dance'],
      swOptions: ['Ongea', 'Shinda', 'Weka akiba', 'Cheza ngoma'],
      note: 'The more you talk, the more points you get.',
      swNote: 'Ukiongea zaidi, unapata pointi zaidi.',
      check: 'Web-checked December 2026: kenyaexperience.org/education/sheng',
    }
  ),
  story(
    'Around 2020 a version of Sheng called Shembeteng spread online. How does it disguise a word?',
    'Karibu 2020, Sheng iitwayo Shembeteng ilienea mtandaoni. Hufichaje neno?',
    {
      id: 'sx-24', tier: 'kati', mood: 'funny',
      options: ['It adds extra syllables', 'It says it backwards', 'It drops the vowels', 'It swaps it for a number'],
      swOptions: ['Huongeza silabi', 'Hulisema kinyume', 'Huondoa irabu', 'Huweka nambari'],
      note: 'Pieces such as mbata, mbete and mbiti are pushed into the word. Even its own name has one: Sh-embet-eng.',
      swNote: 'Vipande kama mbata, mbete na mbiti huongezwa. Hata jina lake linacho: Sh-embet-eng.',
      check: 'Web-checked December 2026: nation.africa/kenya/life-and-style/weekend/20-years-of-sherehe-sheng-genge-shembeteng-tone-in-literature-4370168',
    }
  ),
  story(
    'It is 2025. A Kenyan teenager looks at your new car and says “Ni mbaya!” What do they think of it?',
    'Ni 2025. Kijana anatazama gari lako jipya na kusema “Ni mbaya!” Anamaanisha nini?',
    {
      id: 'sx-25', tier: 'rahisi', mood: 'funny',
      options: ['It is amazing', 'It is ugly', 'It is too old', 'It is stolen'],
      swOptions: ['Linapendeza sana', 'Halipendezi', 'Limezeeka', 'Ni la wizi'],
      note: 'The words say "it is bad". The meaning is the opposite, so say thank you.',
      swNote: 'Maneno ni kinyume cha maana. Sema asante.',
      check: 'Web-checked December 2026: k24.digital/entertainment/slangs-that-took-over-kenyan-streets-in-2025',
    }
  ),
];
