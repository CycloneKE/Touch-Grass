import type { DifficultyTier, IcebreakerSubType, PromptItem } from './types.ts';

/**
 * Questions for two people who are together. Everything here is played in Couples mode only.
 *
 * Writing rules:
 *  - Work for a new couple and for a long marriage: never assume a wedding, children or a shared home.
 *  - Never assume who earns, cooks or proposes.
 *  - Choices are short, fair and close to each other. No joke choice, no "right" choice.
 *  - The note is a follow-up to talk about after the reveal, not a lesson.
 *
 * The tier says how personal a question is, not how hard: rahisi is light, kati is closer and
 * ngumu goes deep. A game moves from light to deep.
 */
type Text = [en: string, sw: string];

function forTwo(
  id: string,
  type: IcebreakerSubType,
  tier: DifficultyTier,
  ask: Text,
  choices: Text[],
  talk: Text,
  isSpicy = false
): PromptItem {
  return {
    id,
    format: 'icebreaker',
    icebreakerSubType: type,
    tier,
    modes: ['couples'],
    occasions: ['couples', 'icebreaker'],
    energies: isSpicy ? ['lit', 'savage'] : ['chill', 'lit', 'savage'],
    prompt: ask[0],
    englishPrompt: ask[0],
    swahiliPrompt: ask[1],
    options: choices.length > 0 ? choices.map((c) => c[0]) : undefined,
    swahiliOptions: choices.length > 0 ? choices.map((c) => c[1]) : undefined,
    answer: 'Compare your answers',
    swahiliAnswer: 'Linganisheni majibu yenu',
    culturalNote: talk[0],
    swahiliCulturalNote: talk[1],
    ...(isSpicy ? { isSpicy: true } : {}),
    reviewed: false,
    reviewerNote: 'Check the tone with a real couple and the Kiswahili with a fluent speaker.',
  };
}

const DONE: Text[] = [['Done it', 'Nimefanya'], ['Skip', 'Ruka']];

type Choice = [id: string, tier: DifficultyTier, ask: Text, choices: Text[], talk: Text];
type Open = [id: string, tier: DifficultyTier, ask: Text, talk: Text];

/** Answer for yourself, then guess what your partner chose. */
const GUESS_MY_ANSWER: Choice[] = [
  ['couple-km-1', 'rahisi', ['A free Sunday with no plans. What do you want most?', 'Jumapili bila mipango. Unataka nini zaidi?'],
    [['Sleep in', 'Kulala hadi mchana'], ['Go out for lunch', 'Kwenda kula nje'], ['Visit family', 'Kutembelea familia'], ['A series at home', 'Kutazama series nyumbani']],
    ['Plan the next free Sunday around one of these.', 'Pangeni Jumapili ijayo kwa kuchagua moja.']],
  ['couple-km-2', 'rahisi', ['Which meal could you eat three days in a row?', 'Ni chakula gani unaweza kula siku tatu mfululizo?'],
    [['Chapati and beans', 'Chapati na maharagwe'], ['Pilau', 'Pilau'], ['Ugali and fish', 'Ugali na samaki'], ['Chips and chicken', 'Chipsi na kuku']],
    ['Who cooks it best: you, your partner or someone at home?', 'Nani hukipika vizuri zaidi: wewe, mwenzi wako au mtu wa nyumbani?']],
  ['couple-km-3', 'rahisi', ['You are hungry and annoyed. What fixes it fastest?', 'Una njaa na umekasirika. Nini kinakutuliza haraka?'],
    [['Food', 'Chakula'], ['Quiet time alone', 'Muda wa kimya peke yangu'], ['A hug', 'Kukumbatiwa'], ['Talking it out', 'Kuzungumza']],
    ['Tell each other which one never works.', 'Ambianeni ni ipi haisaidii kamwe.']],
  ['couple-km-4', 'rahisi', ['On a road trip, what is your job?', 'Kwenye safari ya gari, kazi yako ni ipi?'],
    [['Driving', 'Kuendesha'], ['Choosing the music', 'Kuchagua muziki'], ['Handling the snacks', 'Kushughulikia vitafunio'], ['Sleeping', 'Kulala']],
    ['Where would the two of you drive tomorrow if you could?', 'Mngeenda wapi kesho kama mngeweza?']],
  ['couple-km-5', 'rahisi', ['What do you check first on your phone in the morning?', 'Asubuhi unafungua nini kwanza kwenye simu?'],
    [['WhatsApp', 'WhatsApp'], ['TikTok or Instagram', 'TikTok au Instagram'], ['The news', 'Habari'], ['M-Pesa or bank messages', 'Jumbe za M-Pesa au benki']],
    ['What would you like to see there from your partner?', 'Ungependa kuona ujumbe gani kutoka kwa mwenzi wako?']],
  ['couple-km-6', 'rahisi', ['Which small thing annoys you most at home?', 'Ni jambo gani dogo hukukera zaidi nyumbani?'],
    [['Dirty dishes left overnight', 'Vyombo vichafu usiku kucha'], ['Lights left on', 'Taa kuachwa zikiwaka'], ['Clothes on the chair', 'Nguo kwenye kiti'], ['An empty water jug', 'Jagi la maji tupu']],
    ['Be honest: which of these do you do yourself?', 'Sema ukweli: ni ipi unafanya wewe mwenyewe?']],
  ['couple-km-7', 'rahisi', ['Someone hands you KES 5,000 to spend today. Where does it go?', 'Umepewa KES 5,000 utumie leo. Zinaenda wapi?'],
    [['Food and drinks', 'Chakula na vinywaji'], ['Clothes or shoes', 'Nguo au viatu'], ['Something for the house', 'Kitu cha nyumba'], ['Straight to savings', 'Moja kwa moja kwenye akiba']],
    ['What did you last buy that made you really happy?', 'Ni kitu gani ulinunua mwisho kikakufurahisha sana?']],
  ['couple-km-8', 'rahisi', ['What time of day are you at your best?', 'Ni wakati gani wa siku unakuwa katika hali nzuri zaidi?'],
    [['Early morning', 'Alfajiri'], ['Late morning', 'Kabla ya mchana'], ['Evening', 'Jioni'], ['After midnight', 'Baada ya usiku wa manane']],
    ['Which of you should never be asked a question before tea?', 'Nani kati yenu hafai kuulizwa swali kabla ya chai?']],
  ['couple-km-9', 'rahisi', ['At a party, where are we most likely to find you?', 'Kwenye sherehe, tutakupata wapi?'],
    [['On the dance floor', 'Nikicheza densi'], ['Near the food', 'Karibu na chakula'], ['In one long conversation', 'Kwenye mazungumzo marefu'], ['Planning how to leave', 'Nikipanga kuondoka']],
    ['Agree on a secret signal that means "let us go home".', 'Kubalianeni ishara ya siri ya "twende nyumbani".']],
  ['couple-km-10', 'rahisi', ['Pick your perfect weather for a day together.', 'Chagua hali ya hewa bora kwa siku yenu pamoja.'],
    [['Hot coast sun', 'Jua la Pwani'], ['Cold and misty', 'Baridi na ukungu'], ['Heavy rain, staying in', 'Mvua kubwa, tukiwa ndani'], ['A cool, clear evening', 'Jioni tulivu yenye anga safi']],
    ['Where in Kenya does that weather live? Go there.', 'Hali hiyo iko wapi Kenya? Nendeni.']],
  ['couple-km-11', 'rahisi', ['Which chore would you pay someone else to do forever?', 'Ni kazi gani ya nyumbani ungelipa mtu aifanye milele?'],
    [['Washing dishes', 'Kuosha vyombo'], ['Ironing', 'Kupiga pasi'], ['Cleaning the bathroom', 'Kusafisha bafu'], ['Cooking every day', 'Kupika kila siku']],
    ['Is there a swap to make here?', 'Je, mnaweza kubadilishana kazi hapa?']],
  ['couple-km-12', 'rahisi', ['You are choosing the film tonight. What is it?', 'Wewe unachagua filamu leo usiku. Ni ya aina gani?'],
    [['Action', 'Mapigano'], ['Comedy', 'Vichekesho'], ['Romance', 'Mapenzi'], ['A true crime story', 'Uhalifu wa kweli']],
    ['Which film have you watched together more than once?', 'Ni filamu gani mmetazama pamoja zaidi ya mara moja?']],
  ['couple-km-13', 'kati', ['After a bad day, what do you need first?', 'Baada ya siku mbaya, unahitaji nini kwanza?'],
    [['Someone to listen', 'Mtu wa kunisikiliza'], ['Time alone', 'Muda peke yangu'], ['A good meal', 'Chakula kizuri'], ['Something to laugh at', 'Kitu cha kunichekesha']],
    ['How can your partner tell it was a bad day before you say so?', 'Mwenzi wako anajuaje siku ilikuwa mbaya kabla hujasema?']],
  ['couple-km-14', 'kati', ['Which would make you feel most loved this week?', 'Ni lipi lingekufanya uhisi unapendwa zaidi wiki hii?'],
    [['Kind words', 'Maneno mazuri'], ['Help with my work', 'Kusaidiwa kazi zangu'], ['A surprise gift', 'Zawadi ya ghafla'], ['A whole evening together', 'Jioni nzima pamoja']],
    ['Give your partner their answer before the week ends.', 'Mpe mwenzi wako jibu lake kabla wiki haijaisha.']],
  ['couple-km-15', 'kati', ['When you two disagree, what do you usually do first?', 'Mkitofautiana, huwa unafanya nini kwanza?'],
    [['Go quiet', 'Nanyamaza'], ['Talk it out at once', 'Naongea papo hapo'], ['Walk away to cool down', 'Naondoka nitulie'], ['Say sorry to end it', 'Naomba msamaha yaishe']],
    ['What would make the first ten minutes easier?', 'Nini kingefanya dakika kumi za kwanza ziwe rahisi?']],
  ['couple-km-16', 'kati', ['A cousin asks for KES 10,000 today. What do you do?', 'Binamu anaomba KES 10,000 leo. Unafanya nini?'],
    [['Send it all', 'Natuma zote'], ['Send what I can', 'Natuma ninachoweza'], ['Ask my partner first', 'Namuuliza mwenzi wangu kwanza'], ['Say no kindly', 'Nakataa kwa upole']],
    ['At what amount should you always tell each other?', 'Ni kiasi gani lazima mwambiane kila mara?']],
  ['couple-km-17', 'kati', ['What do you worry about most at night?', 'Usiku huwa unawaza nini zaidi?'],
    [['Money', 'Pesa'], ['Work', 'Kazi'], ['Family', 'Familia'], ['The future', 'Maisha ya baadaye']],
    ['Say one part of it out loud. Your partner only listens.', 'Taja sehemu moja kwa sauti. Mwenzi wako asikilize tu.']],
  ['couple-km-18', 'kati', ['Which compliment do you like hearing most?', 'Ni sifa gani unapenda kusikia zaidi?'],
    [['You look good', 'Umependeza'], ['You are clever', 'Una akili'], ['You make me laugh', 'Unanichekesha'], ['I can depend on you', 'Ninaweza kukutegemea']],
    ['Say your partner’s one now, and mean it.', 'Mwambie mwenzi wako sifa yake sasa, kwa dhati.']],
  ['couple-km-19', 'kati', ['Your phone is on 1%. Who gets the last call?', 'Simu ina chaji 1%. Unampigia nani mwisho?'],
    [['My partner', 'Mwenzi wangu'], ['My mother', 'Mama yangu'], ['A brother or sister', 'Ndugu yangu'], ['My best friend', 'Rafiki yangu wa karibu']],
    ['Do you know that number without looking?', 'Je, unaijua nambari hiyo kwa kichwa?']],
  ['couple-km-20', 'kati', ['What did you notice first about your partner?', 'Uligundua nini kwanza kwa mwenzi wako?'],
    [['The smile', 'Tabasamu'], ['The voice', 'Sauti'], ['The style', 'Mavazi'], ['The way they talk to people', 'Anavyozungumza na watu']],
    ['Tell the story of that day, one sentence each.', 'Simulieni siku hiyo, kila mtu sentensi moja kwa zamu.']],
  ['couple-km-21', 'kati', ['How do you like to be told you got something wrong?', 'Ungependa kuambiwaje umekosea?'],
    [['Straight away', 'Papo hapo'], ['Later, in private', 'Baadaye, faraghani'], ['In a message', 'Kwa ujumbe'], ['With a little humour', 'Kwa utani kidogo']],
    ['When did your partner get this just right?', 'Ni lini mwenzi wako alifanya hivi vizuri?']],
  ['couple-km-22', 'kati', ['Which visitor makes you most nervous?', 'Ni mgeni yupi hukutia wasiwasi zaidi?'],
    [['My partner’s parents', 'Wazazi wa mwenzi wangu'], ['My own parents', 'Wazazi wangu'], ['My boss', 'Bosi wangu'], ['Old school friends', 'Marafiki wa shule']],
    ['What do you clean first when they call from the gate?', 'Unasafisha nini kwanza wakipiga simu wakiwa langoni?']],
  ['couple-km-23', 'kati', ['You get a month off work, fully paid. What do you do?', 'Umepewa mwezi wa mapumziko wenye malipo. Unafanya nini?'],
    [['Travel', 'Kusafiri'], ['Go to shags', 'Kwenda ushago'], ['Start a business', 'Kuanza biashara'], ['Rest at home', 'Kupumzika nyumbani']],
    ['Which week of it would you spend together?', 'Ni wiki gani mngekaa pamoja?']],
  ['couple-km-24', 'kati', ['Which habit are you proudest of?', 'Ni tabia gani unajivunia zaidi?'],
    [['Keeping time', 'Kufika kwa wakati'], ['Saving money', 'Kuweka akiba'], ['Keeping my word', 'Kutimiza ahadi'], ['Staying calm', 'Kubaki mtulivu']],
    ['Partner, do you agree? Give one example.', 'Mwenzi, unakubali? Toa mfano mmoja.']],
  ['couple-km-25', 'kati', ['What do you miss most about being a child?', 'Unakosa nini zaidi kuhusu utoto wako?'],
    [['Playing outside till dark', 'Kucheza nje hadi giza'], ['Food cooked at home', 'Chakula cha nyumbani'], ['School holidays', 'Likizo za shule'], ['Having no bills', 'Kutokuwa na bili']],
    ['Share one childhood story your partner has not heard.', 'Simulia kisa kimoja cha utotoni ambacho mwenzi wako hajakisikia.']],
  ['couple-km-26', 'kati', ['How do you usually hide that you are upset?', 'Huwa unafichaje kwamba umeudhika?'],
    [['I say "I am fine"', 'Nasema "niko sawa"'], ['I get very busy', 'Najishughulisha sana'], ['I make jokes', 'Nafanya utani'], ['I stay on my phone', 'Nakaa kwenye simu']],
    ['What should your partner say when they spot it?', 'Mwenzi wako aseme nini akigundua?']],
  ['couple-km-27', 'ngumu', ['Which would you find hardest to forgive?', 'Ni lipi lingekuwa gumu zaidi kusamehe?'],
    [['A lie about money', 'Uongo kuhusu pesa'], ['A secret kept for years', 'Siri ya miaka mingi'], ['Being embarrassed in public', 'Kuaibishwa hadharani'], ['Being ignored when it mattered', 'Kupuuzwa wakati muhimu']],
    ['Answer the why gently. There is no wrong choice.', 'Elezeni sababu kwa upole. Hakuna jibu baya.']],
  ['couple-km-28', 'ngumu', ['What do you want more of in this relationship?', 'Unataka nini zaidi katika uhusiano huu?'],
    [['Time', 'Muda'], ['Laughter', 'Kicheko'], ['Honest talks', 'Mazungumzo ya kweli'], ['Adventure', 'Matukio mapya']],
    ['Choose one small thing to start this week.', 'Chagueni jambo moja dogo la kuanza wiki hii.']],
  ['couple-km-29', 'ngumu', ['Ten years from now, what matters most to you?', 'Miaka kumi ijayo, nini kitakuwa muhimu zaidi kwako?'],
    [['A home of our own', 'Nyumba yetu wenyewe'], ['Good health', 'Afya njema'], ['Work I am proud of', 'Kazi ninayojivunia'], ['A close family', 'Familia iliyo karibu']],
    ['What is one step you could take towards it this year?', 'Ni hatua gani moja mnaweza kuchukua mwaka huu?']],
  ['couple-km-30', 'ngumu', ['When do you feel closest to your partner?', 'Ni wakati gani unahisi ukaribu zaidi na mwenzi wako?'],
    [['Laughing together', 'Tukicheka pamoja'], ['Solving a problem together', 'Tukitatua tatizo pamoja'], ['Talking late at night', 'Tukiongea usiku'], ['Sitting in silence', 'Tukikaa kimya pamoja']],
    ['Describe the last time it happened.', 'Eleza mara ya mwisho ilipotokea.']],
  ['couple-km-31', 'ngumu', ['Which fear do you talk about least?', 'Ni hofu gani huizungumzii sana?'],
    [['Failing', 'Kushindwa'], ['Being alone', 'Kuwa peke yangu'], ['Letting people down', 'Kuwavunja watu moyo'], ['Losing someone', 'Kumpoteza mtu']],
    ['Your partner may ask one question. You may say "not tonight".', 'Mwenzi wako aulize swali moja. Unaweza kusema "si leo".']],
  ['couple-km-32', 'ngumu', ['Who taught you the most about love?', 'Nani alikufundisha zaidi kuhusu mapenzi?'],
    [['My parents', 'Wazazi wangu'], ['A grandparent', 'Babu au bibi'], ['My friends', 'Marafiki zangu'], ['My own mistakes', 'Makosa yangu mwenyewe']],
    ['What is one lesson you kept, and one you dropped?', 'Ni funzo gani ulilibeba, na gani uliliacha?']],
  ['couple-km-33', 'ngumu', ['What is hardest for you to ask for?', 'Ni kitu gani ni kigumu kwako kuomba?'],
    [['Help', 'Msaada'], ['Money', 'Pesa'], ['Affection', 'Mapenzi'], ['Time to myself', 'Muda wangu mwenyewe']],
    ['How could your partner make asking easier?', 'Mwenzi wako anawezaje kurahisisha kuomba?']],
  ['couple-km-34', 'ngumu', ['Which moment with your partner would you live again?', 'Ni wakati gani na mwenzi wako ungependa urudie?'],
    [['The day we met', 'Siku tulipokutana'], ['Our first trip', 'Safari yetu ya kwanza'], ['A hard time we got through', 'Wakati mgumu tulioushinda'], ['An ordinary happy day', 'Siku ya kawaida yenye furaha']],
    ['Tell it from your side. Then hear theirs.', 'Simulia upande wako. Kisha sikiliza wake.']],
  ['couple-km-35', 'ngumu', ['What do you hope people say about you two?', 'Ungependa watu waseme nini kuhusu nyinyi wawili?'],
    [['They are good to each other', 'Wanatendeana mema'], ['They are fun', 'Wanachangamka'], ['They built something', 'Wamejenga kitu'], ['They help others', 'Wanasaidia wengine']],
    ['Who do you both admire as a couple?', 'Ni wapenzi gani nyote mnawaheshimu?']],
  ['couple-km-36', 'ngumu', ['Which change in yourself are you proudest of?', 'Ni badiliko gani ndani yako unalojivunia zaidi?'],
    [['I am more patient', 'Nina subira zaidi'], ['I speak up more', 'Najieleza zaidi'], ['I handle money better', 'Natumia pesa vizuri zaidi'], ['I trust more easily', 'Naamini watu kwa urahisi']],
    ['Partner, say when you noticed it.', 'Mwenzi, sema uligundua lini.']],
];

/** Name one of the two of you. Agree and you both score. */
const ME_OR_YOU: Open[] = [
  ['couple-my-1', 'rahisi', ['Who takes longer to get ready?', 'Nani huchukua muda mrefu kujiandaa?'], ['How many minutes? Both say a number at once.', 'Dakika ngapi? Semeni nambari pamoja.']],
  ['couple-my-2', 'rahisi', ['Who falls asleep first during a film?', 'Nani hulala kwanza filamu ikiendelea?'], ['Which film has that person never seen the end of?', 'Ni filamu gani hajawahi kuona mwisho wake?']],
  ['couple-my-3', 'rahisi', ['Who says "I am five minutes away" before leaving the house?', 'Nani husema "nafika dakika tano" kabla ya kutoka nyumbani?'], ['What is the longest five minutes on record?', 'Dakika tano ndefu zaidi zilikuwa ngapi?']],
  ['couple-my-4', 'rahisi', ['Who is better at bargaining in the market?', 'Nani anajua kupatana bei sokoni?'], ['What was the best price either of you ever got?', 'Ni bei gani bora mmewahi kupata?']],
  ['couple-my-5', 'rahisi', ['Who would survive longer without a phone?', 'Nani angekaa muda mrefu bila simu?'], ['Try one evening this week and find out.', 'Jaribuni jioni moja wiki hii mjue.']],
  ['couple-my-6', 'rahisi', ['Who picks the restaurant after saying "anywhere is fine"?', 'Nani huchagua hoteli baada ya kusema "popote ni sawa"?'], ['Name the next place now, before it starts again.', 'Tajeni mahali pa kwenda sasa, kabla haijaanza tena.']],
  ['couple-my-7', 'rahisi', ['Who sings louder when nobody is watching?', 'Nani huimba kwa sauti zaidi bila kuonekana?'], ['One line each. Now.', 'Mstari mmoja kila mtu. Sasa.']],
  ['couple-my-8', 'rahisi', ['Who finishes the other person’s food?', 'Nani humaliza chakula cha mwenzake?'], ['Which food is never for sharing?', 'Ni chakula gani hakigawanywi kamwe?']],
  ['couple-my-9', 'rahisi', ['Who is more likely to cry during an advert?', 'Nani anaweza kulia akitazama tangazo?'], ['What was the last thing that got you?', 'Ni nini kilikugusa mara ya mwisho?']],
  ['couple-my-10', 'kati', ['Who texted first?', 'Nani alituma ujumbe wa kwanza?'], ['Can you find that message?', 'Je, mnaweza kuupata ujumbe huo?']],
  ['couple-my-11', 'kati', ['Who fell first?', 'Nani alipenda kwanza?'], ['How did the other one find out?', 'Mwingine alijuaje?']],
  ['couple-my-12', 'kati', ['Who says sorry first?', 'Nani huomba msamaha kwanza?'], ['What does a good sorry sound like to you?', 'Msamaha mzuri unasikikaje kwako?']],
  ['couple-my-13', 'kati', ['Who remembers dates and birthdays better?', 'Nani hukumbuka tarehe na siku za kuzaliwa vizuri zaidi?'], ['Without checking: what day did you first meet?', 'Bila kuangalia: mlikutana tarehe gani?']],
  ['couple-my-14', 'kati', ['Who is better with money?', 'Nani anatunza pesa vizuri zaidi?'], ['What could the other one teach them about enjoying it?', 'Mwingine anaweza kumfundisha nini kuhusu kuifurahia?']],
  ['couple-my-15', 'kati', ['Who is more stubborn?', 'Nani ni mkaidi zaidi?'], ['Name a time it turned out to be useful.', 'Tajeni wakati ukaidi ulisaidia.']],
  ['couple-my-16', 'kati', ['Who would the other’s family call first with news?', 'Familia ya mwenzake ingempigia nani kwanza kukiwa na habari?'], ['What does your partner do that wins people over?', 'Mwenzi wako hufanya nini kinachovutia watu?']],
  ['couple-my-17', 'kati', ['Who stays calmer in an emergency?', 'Nani hubaki mtulivu zaidi kwenye dharura?'], ['Tell the story that proves it.', 'Simulieni kisa kinachothibitisha.']],
  ['couple-my-18', 'ngumu', ['Who has changed more since you met?', 'Nani amebadilika zaidi tangu mkutane?'], ['Name one change you love.', 'Taja badiliko moja unalolipenda.']],
  ['couple-my-19', 'ngumu', ['Who finds it harder to say "I need you"?', 'Nani huona ugumu zaidi kusema "nakuhitaji"?'], ['How do they show it instead?', 'Huonyeshaje badala yake?']],
  ['couple-my-20', 'ngumu', ['Who gives up more for the other without saying so?', 'Nani hujitolea zaidi kwa mwenzake bila kusema?'], ['Say thank you for one of those things.', 'Sema asante kwa jambo moja kati ya hayo.']],
];

/** Pick for the two of you. Choose the same and you both score. */
const SAME_PAGE: Choice[] = [
  ['couple-sp-1', 'kati', ['A relative asks to stay with you for three months. What is the fair answer?', 'Ndugu anaomba kukaa nanyi miezi mitatu. Jibu la haki ni lipi?'],
    [['Yes, all three months', 'Ndiyo, miezi yote mitatu'], ['Yes, but one month', 'Ndiyo, lakini mwezi mmoja'], ['Help with rent elsewhere', 'Kumsaidia kodi kwingine'], ['Not this time', 'Si wakati huu']],
    ['Would the answer change if it were your side of the family?', 'Je, jibu lingebadilika kama ni upande wako wa familia?']],
  ['couple-sp-2', 'kati', ['A parent criticises how you two live. Who should reply?', 'Mzazi anakosoa mnavyoishi. Nani amjibu?'],
    [['The one whose parent it is', 'Mwenye mzazi huyo'], ['Both of us together', 'Sote wawili pamoja'], ['Whoever is calmer', 'Aliye mtulivu zaidi'], ['Nobody, let it pass', 'Hakuna, tuache ipite']],
    ['Agree on one sentence you would both be happy to say.', 'Kubalianeni sentensi moja ambayo nyote mngesema.']],
  ['couple-sp-3', 'kati', ['A friend keeps making jokes about your partner. What is right?', 'Rafiki yako anamtania mwenzi wako kila mara. Lipi ni sawa?'],
    [['Stop it on the spot', 'Kumkomesha papo hapo'], ['Speak to the friend alone', 'Kuongea naye faraghani'], ['Ask my partner first', 'Kumuuliza mwenzi wangu kwanza'], ['See the friend less', 'Kupunguza kukutana naye']],
    ['Is there a joke that already crossed the line?', 'Je, kuna utani uliowahi kuvuka mpaka?']],
  ['couple-sp-4', 'kati', ['How should two people who live together handle money?', 'Watu wawili wanaoishi pamoja wapangeje pesa?'],
    [['One shared pot', 'Mfuko mmoja wa pamoja'], ['Shared bills, own savings', 'Bili za pamoja, akiba binafsi'], ['Split by what each earns', 'Kugawa kulingana na mapato'], ['Everything separate', 'Kila mtu na zake']],
    ['Which part of money is hardest to talk about?', 'Ni sehemu gani ya pesa ni ngumu kuzungumzia?']],
  ['couple-sp-5', 'rahisi', ['KES 20,000 for one weekend. How do you spend it?', 'KES 20,000 kwa wikendi moja. Mnazitumiaje?'],
    [['A night at the coast', 'Usiku mmoja Pwani'], ['Naivasha and a boat ride', 'Naivasha na safari ya mashua'], ['Two great dinners in town', 'Milo miwili mizuri mjini'], ['Camping and a hike', 'Kupiga kambi na kupanda mlima']],
    ['Pick a month and start a small fund.', 'Chagueni mwezi na mwanze akiba ndogo.']],
  ['couple-sp-6', 'rahisi', ['Which house rule matters most?', 'Ni sheria gani ya nyumba ni muhimu zaidi?'],
    [['No phones at meals', 'Hakuna simu wakati wa kula'], ['Never sleep angry', 'Tusilale tukiwa na hasira'], ['Say when you will be late', 'Sema ukichelewa'], ['Clean up as you go', 'Safisha unapoendelea']],
    ['Which one do you already break?', 'Ni ipi tayari mnaivunja?']],
  ['couple-sp-7', 'kati', ['Should partners know each other’s phone password?', 'Je, wapenzi wajuane password za simu?'],
    [['Yes, always', 'Ndiyo, kila mara'], ['Only for emergencies', 'Kwa dharura tu'], ['Only if both offer it', 'Kama wote wamejitolea'], ['No, it is private', 'Hapana, ni faragha']],
    ['What does trust look like to you, apart from phones?', 'Uaminifu ni nini kwako, mbali na simu?']],
  ['couple-sp-8', 'kati', ['How much of your relationship belongs online?', 'Ni kiasi gani cha uhusiano kiwe mtandaoni?'],
    [['Post freely', 'Kupost bila shida'], ['Only big days', 'Siku kubwa tu'], ['Only if both agree', 'Tukikubaliana wote'], ['Nothing at all', 'Hakuna kabisa']],
    ['Which photo of the two of you is your favourite?', 'Ni picha gani yenu wawili unaipenda zaidi?']],
  ['couple-sp-9', 'ngumu', ['One of you gets a great job in another city. What now?', 'Mmoja wenu amepata kazi nzuri mji mwingine. Mnafanyaje?'],
    [['Move together', 'Tuhamie pamoja'], ['Try it apart for a year', 'Tujaribu mwaka mmoja mbali'], ['Visit every weekend', 'Kutembeleana kila wikendi'], ['Look for one closer', 'Tutafute ya karibu']],
    ['What would you each need to say yes?', 'Kila mmoja angehitaji nini ili akubali?']],
  ['couple-sp-10', 'ngumu', ['What keeps two people together longest?', 'Ni nini huwaweka watu wawili pamoja muda mrefu zaidi?'],
    [['Friendship', 'Urafiki'], ['Respect', 'Heshima'], ['Patience', 'Subira'], ['Shared goals', 'Malengo ya pamoja']],
    ['Where have you seen that in real life?', 'Umeona hilo wapi katika maisha halisi?']],
  ['couple-sp-11', 'rahisi', ['You have one evening and no money. What do you do?', 'Mna jioni moja na hamna pesa. Mnafanya nini?'],
    [['A long walk', 'Matembezi marefu'], ['Cook what is in the house', 'Kupika kilichopo nyumbani'], ['Music and dancing', 'Muziki na densi'], ['Cards or a board game', 'Karata au mchezo wa bao']],
    ['What was your best cheap date so far?', 'Ni date gani ya bei nafuu ilikuwa bora zaidi?']],
  ['couple-sp-12', 'kati', ['You have a disagreement in the car on the way to a party. What next?', 'Mmetofautiana garini mkienda sherehe. Mnafanyaje?'],
    [['Finish it before going in', 'Tumalize kabla ya kuingia'], ['Pause it until home', 'Tuiache hadi nyumbani'], ['Go in and act normal', 'Tuingie kama kawaida'], ['Turn back and talk', 'Turudi tuzungumze']],
    ['Agree on a word that means "later, I promise".', 'Kubalianeni neno la "baadaye, naahidi".']],
];

/** Two choices each. */
const THIS_OR_THAT: Choice[] = [
  ['couple-tt-1', 'rahisi', ['One holiday together: the coast or the mountains?', 'Likizo moja pamoja: Pwani au milimani?'], [['The coast', 'Pwani'], ['The mountains', 'Milimani']], ['Say the exact place you are picturing.', 'Taja mahali hasa unapowaza.']],
  ['couple-tt-2', 'rahisi', ['Cook together or order in?', 'Kupika pamoja au kuagiza chakula?'], [['Cook together', 'Kupika pamoja'], ['Order in', 'Kuagiza']], ['Who is the boss in the kitchen?', 'Nani ni bosi jikoni?']],
  ['couple-tt-3', 'rahisi', ['A long voice note or a long text?', 'Voice note ndefu au ujumbe mrefu?'], [['A voice note', 'Voice note'], ['A text', 'Ujumbe']], ['Send each other one tomorrow.', 'Tumianeni moja kesho.']],
  ['couple-tt-4', 'kati', ['A small wedding and a plot of land, or a big wedding everyone remembers?', 'Harusi ndogo na shamba, au harusi kubwa isiyosahaulika?'], [['Small wedding and land', 'Harusi ndogo na shamba'], ['Big wedding', 'Harusi kubwa']], ['Who must be on the guest list either way?', 'Nani lazima awe kwenye orodha ya wageni vyovyote vile?']],
  ['couple-tt-5', 'kati', ['Live in town near work or in shags near family?', 'Kuishi mjini karibu na kazi au ushago karibu na familia?'], [['In town', 'Mjini'], ['In shags', 'Ushago']], ['What would you miss most about the other one?', 'Ungekosa nini zaidi kuhusu upande wa pili?']],
  ['couple-tt-6', 'kati', ['Know everything about each other’s past, or start from today?', 'Kujua yote ya zamani, au kuanza leo?'], [['Know everything', 'Kujua yote'], ['Start from today', 'Kuanza leo']], ['Where is the line between private and secret?', 'Mpaka uko wapi kati ya faragha na siri?']],
  ['couple-tt-7', 'kati', ['Work together in one business, or keep work apart?', 'Kufanya biashara moja pamoja, au kila mtu na kazi yake?'], [['One business', 'Biashara moja'], ['Keep work apart', 'Kila mtu na yake']], ['If you opened one, what would it sell?', 'Mkianzisha, ingeuza nini?']],
  ['couple-tt-8', 'ngumu', ['More money and less time together, or less money and more time?', 'Pesa zaidi na muda mchache pamoja, au pesa kidogo na muda mwingi?'], [['More money', 'Pesa zaidi'], ['More time', 'Muda zaidi']], ['Which one are you living now?', 'Mnaishi upande gani sasa?']],
];

/** One of you does it, the other decides. */
const YOUR_TURN: Open[] = [
  ['couple-yt-1', 'rahisi', ['Copy the way your partner answers a phone call. They judge.', 'Iga jinsi mwenzi wako anavyopokea simu. Yeye ndiye mwamuzi.'], ['Swap roles if you dare.', 'Badilishaneni mkithubutu.']],
  ['couple-yt-2', 'rahisi', ['Introduce your partner like an MC welcoming the guest of honour.', 'Mtambulishe mwenzi wako kama MC anayemkaribisha mgeni wa heshima.'], ['What title did they earn?', 'Amepewa cheo gani?']],
  ['couple-yt-3', 'rahisi', ['Hum a song that reminds you of your partner. They name it.', 'Imba kwa kuguna wimbo unaokukumbusha mwenzi wako. Yeye autaje.'], ['Play it properly after this game.', 'Uchezeni vizuri mchezo ukiisha.']],
  ['couple-yt-4', 'rahisi', ['Name five things your partner loves in 20 seconds.', 'Taja vitu vitano anavyopenda mwenzi wako kwa sekunde 20.'], ['Partner, which one was missing?', 'Mwenzi, ni kipi kilikosekana?']],
  ['couple-yt-5', 'rahisi', ['Describe your first date as a football commentator.', 'Simulia date yenu ya kwanza kama mtangazaji wa mpira.'], ['What was the final score?', 'Matokeo yalikuwa ngapi kwa ngapi?']],
  ['couple-yt-6', 'rahisi', ['Teach your partner to say something sweet in your mother tongue.', 'Mfundishe mwenzi wako kusema neno tamu kwa lugha yako ya mama.'], ['They must use it once tomorrow.', 'Lazima alitumie mara moja kesho.']],
  ['couple-yt-7', 'kati', ['Tell your partner about a time this year they made your day easier.', 'Mwambie mwenzi wako wakati alipokurahisishia siku mwaka huu.'], ['Did they know it mattered that much?', 'Je, alijua ilikuwa muhimu hivyo?']],
  ['couple-yt-8', 'kati', ['Say three things you admire about your partner. Looks do not count.', 'Taja mambo matatu unayovutiwa nayo kwa mwenzi wako. Sura haihesabiki.'], ['Which one surprised them?', 'Ni lipi lilimshangaza?']],
  ['couple-yt-9', 'kati', ['Tell the story of how you met in exactly three sentences.', 'Simulia mlivyokutana kwa sentensi tatu tu.'], ['What did they leave out?', 'Ameacha nini?']],
  ['couple-yt-10', 'kati', ['Plan your next date out loud: the day, the place and the food.', 'Panga date yenu ijayo kwa sauti: siku, mahali na chakula.'], ['If your partner said yes, put it in the calendar now.', 'Mwenzi akikubali, iwekeni kwenye kalenda sasa.']],
  ['couple-yt-11', 'kati', ['Tell your partner something you were too shy to say when you met.', 'Mwambie mwenzi wako jambo uliloona aibu kusema mlipokutana.'], ['What would have happened if you had said it?', 'Ingekuwaje kama ungelisema?']],
  ['couple-yt-12', 'kati', ['Look at each other in silence for 20 seconds. The first to laugh loses.', 'Tazamaneni kimya kwa sekunde 20. Atakayecheka kwanza ameshindwa.'], ['What were you thinking about?', 'Mlikuwa mnawaza nini?']],
  ['couple-yt-13', 'ngumu', ['Finish this sentence honestly: "I feel safe with you when..."', 'Kamilisha kwa ukweli: "Ninahisi salama nawe wakati..."'], ['Partner, just say thank you.', 'Mwenzi, sema asante tu.']],
  ['couple-yt-14', 'ngumu', ['Name one thing you want the two of you to do better this year.', 'Taja jambo moja unalotaka mfanye vizuri zaidi mwaka huu.'], ['Say it as "we", not "you".', 'Semeni "sisi", si "wewe".']],
  ['couple-yt-15', 'ngumu', ['Tell your partner about a promise you intend to keep.', 'Mwambie mwenzi wako ahadi unayokusudia kutimiza.'], ['How can they help you keep it?', 'Anawezaje kukusaidia kuitimiza?']],
  ['couple-yt-16', 'ngumu', ['Tell your partner one thing they do that nobody else has done for you.', 'Mwambie mwenzi wako jambo analokufanyia ambalo hakuna mwingine amewahi kufanya.'], ['Stay with that one for a moment.', 'Kaeni na hilo kwa muda.']],
];

/** Only when both people have turned spicy questions on. Flirty, never explicit. */
const SPICY: PromptItem[] = [
  forTwo('couple-cx-1', 'know_me', 'kati', ['Which gets your attention fastest?', 'Ni lipi hukuvutia haraka zaidi?'],
    [['A certain look', 'Mtazamo fulani'], ['A good scent', 'Harufu nzuri'], ['A low voice', 'Sauti ya chini'], ['A slow touch', 'Mguso wa polepole']],
    ['Partner, take note of that one.', 'Mwenzi, kumbuka hilo.'], true),
  forTwo('couple-cx-2', 'know_me', 'kati', ['Where do you most like to be kissed?', 'Unapenda kubusiwa wapi zaidi?'],
    [['Lips', 'Midomoni'], ['Neck', 'Shingoni'], ['Forehead', 'Kwenye paji la uso'], ['Hands', 'Mikononi']],
    ['No need to discuss. You may simply check.', 'Hakuna haja ya mjadala. Hakikisheni tu.'], true),
  forTwo('couple-cx-3', 'know_me', 'kati', ['What sets the mood best?', 'Ni nini huleta hisia vizuri zaidi?'],
    [['Slow music', 'Muziki wa polepole'], ['Low light', 'Mwanga hafifu'], ['A long talk', 'Mazungumzo marefu'], ['Dancing close', 'Kucheza densi karibu']],
    ['You could have two of these tonight.', 'Mnaweza kupata mawili kati ya haya leo.'], true),
  forTwo('couple-cx-4', 'know_me', 'ngumu', ['Which would you like more often?', 'Ni lipi ungependa mara nyingi zaidi?'],
    [['Flirty messages by day', 'Jumbe za mahaba mchana'], ['Longer kisses', 'Busu ndefu'], ['A massage', 'Masaji'], ['Being told I am wanted', 'Kuambiwa nahitajika']],
    ['Asking is allowed. So is saying "not yet".', 'Kuomba kunaruhusiwa. Kusema "bado" pia.'], true),
  forTwo('couple-cx-5', 'most_likely', 'kati', ['Who is the bigger flirt?', 'Nani hujua kutongoza zaidi?'], [], ['Prove it in one sentence.', 'Thibitisha kwa sentensi moja.'], true),
  forTwo('couple-cx-6', 'most_likely', 'kati', ['Who made the first move?', 'Nani alichukua hatua ya kwanza?'], [], ['And who was hoping they would?', 'Na nani alikuwa akitumaini?'], true),
  forTwo('couple-cx-7', 'couple_match', 'kati', ['The perfect night away together starts with what?', 'Usiku bora mkiwa mbali pamoja unaanza na nini?'],
    [['Dinner and wine', 'Chakula na divai'], ['A swim at night', 'Kuogelea usiku'], ['A shared bath', 'Kuoga pamoja'], ['Going straight to bed', 'Kwenda moja kwa moja kitandani']],
    ['Whose turn is it to book?', 'Ni zamu ya nani kuweka nafasi?'], true),
  forTwo('couple-cx-8', 'would_you_rather', 'kati', ['Tease all evening, or say it plainly?', 'Kuchokozana jioni nzima, au kusema wazi?'],
    [['Tease all evening', 'Kuchokozana'], ['Say it plainly', 'Kusema wazi']],
    ['You now know what works on your partner.', 'Sasa unajua kinachomvutia mwenzi wako.'], true),
  forTwo('couple-cx-9', 'dare_story', 'kati', ['Whisper something to your partner that would make them blush.', 'Mnong’oneze mwenzi wako jambo litakalomfanya aone haya.'], DONE, ['Did it work? The cheeks do not lie.', 'Imefanikiwa? Mashavu hayadanganyi.'], true),
  forTwo('couple-cx-10', 'dare_story', 'kati', ['Give your partner a 30 second shoulder rub. They judge.', 'Mkande mwenzi wako mabega kwa sekunde 30. Yeye ndiye mwamuzi.'], DONE, ['A rematch can wait until after the game.', 'Marudiano yanaweza kusubiri mchezo uishe.'], true),
];

export const COUPLE_DECK: PromptItem[] = [
  ...GUESS_MY_ANSWER.map(([id, tier, ask, choices, talk]) => forTwo(id, 'know_me', tier, ask, choices, talk)),
  ...ME_OR_YOU.map(([id, tier, ask, talk]) => forTwo(id, 'most_likely', tier, ask, [], talk)),
  ...SAME_PAGE.map(([id, tier, ask, choices, talk]) => forTwo(id, 'couple_match', tier, ask, choices, talk)),
  ...THIS_OR_THAT.map(([id, tier, ask, choices, talk]) => forTwo(id, 'would_you_rather', tier, ask, choices, talk)),
  ...YOUR_TURN.map(([id, tier, ask, talk]) => forTwo(id, 'dare_story', tier, ask, DONE, talk)),
  ...SPICY,
];

/**
 * What fills the couple rounds of a game, in this order. Guessing each other's answers comes
 * round most often because it is the only kind where one of the two can pull ahead.
 */
export const COUPLE_ROUND_ORDER: IcebreakerSubType[][] = [
  ['know_me'],
  ['most_likely'],
  ['know_me'],
  ['dare_story'],
  ['know_me'],
  ['couple_match', 'would_you_rather'],
];

/** More than half of a couples game is about the two people playing. */
export function coupleRounds(totalRounds: number): number {
  return Math.round(totalRounds * 0.6);
}
