import type { IcebreakerSubType, OccasionType, PlayMode, PromptItem } from './types';
import { NEEDS_SOURCE, WEB_CHECKED, question as hard } from './questionBuilder';

/**
 * Harder questions, plus extra group icebreakers.
 *
 * Writing rules for this file (test/difficulty.test.ts enforces the first two):
 *  1. The question never contains its own answer.
 *  2. The right option is never clearly longer than the wrong ones.
 *  3. Every wrong option is something a well-informed Kenyan could honestly pick.
 *
 * `reviewed` stays false until a person has checked each fact. The reviewer note says
 * whether a web source was already found ("Web-checked") or still has to be ("Needs source").
 */

const MODES: PlayMode[] = ['couples', 'squad', 'big_room'];
const OCCASIONS: OccasionType[] = ['couples', 'squad', 'family', 'icebreaker', 'pub'];

const WEB = WEB_CHECKED;
const TODO = NEEDS_SOURCE;

export const HARD_QUESTIONS: PromptItem[] = [
  // Are You Sure? The famous answer is on the list, and it is wrong.
  hard({
    id: 'hq-trap-1', format: 'una_uhakika',
    en: "Who won Kenya's first Olympic gold medal?",
    sw: 'Nani alishinda medali ya kwanza ya dhahabu ya Olimpiki kwa Kenya?',
    options: ['Naftali Temu', 'Kipchoge Keino', 'Wilson Kiprugut', 'Amos Biwott'],
    note: 'Temu won the 10,000m in Mexico City in 1968, days before Kipchoge Keino won the 1,500m. Kiprugut won our first medal of any colour, in 1964.',
    swNote: 'Temu alishinda mita 10,000 Mexico City mwaka 1968, siku chache kabla ya Kipchoge Keino kushinda mita 1,500.',
    check: `${WEB} olympics.com Kenya profile.`,
  }),
  hard({
    id: 'hq-trap-2', format: 'una_uhakika',
    en: 'Which sport gave Kenya its only Olympic gold outside athletics?',
    sw: 'Ni mchezo upi ulioipa Kenya dhahabu yake pekee ya Olimpiki nje ya riadha?',
    options: ['Boxing', 'Hockey', 'Swimming', 'Rugby sevens'],
    swOptions: ['Ndondi', 'Hoki', 'Kuogelea', 'Raga ya saba'],
    note: 'Robert Wangila won the welterweight title in Seoul in 1988.',
    swNote: 'Robert Wangila alishinda taji la uzani wa welter mjini Seoul mwaka 1988.',
    check: `${WEB} olympics.com and Wikipedia.`,
  }),
  hard({
    id: 'hq-trap-3', format: 'una_uhakika',
    en: 'Which county had the fewest people in the 2019 census?',
    sw: 'Ni kaunti ipi iliyokuwa na watu wachache zaidi katika sensa ya 2019?',
    options: ['Lamu', 'Isiolo', 'Marsabit', 'Samburu'],
    note: 'Lamu had about 144,000 people. Some Nairobi estates have more.',
    swNote: 'Lamu ilikuwa na watu takriban 144,000 pekee.',
    check: `${WEB} 2019 census, 143,920 people.`,
  }),
  hard({
    id: 'hq-trap-4', format: 'una_uhakika',
    en: 'Which is the smallest county by land area?',
    sw: 'Ni kaunti ipi ndogo zaidi kwa ukubwa wa ardhi?',
    options: ['Mombasa', 'Nairobi', 'Vihiga', 'Nyamira'],
    note: 'Mombasa is roughly 220 square km. Vihiga is next, and Nairobi is third.',
    swNote: 'Mombasa ina takriban kilomita za mraba 220. Vihiga ni ya pili na Nairobi ya tatu.',
    check: `${WEB} Sources give 212 to 220 sq km.`,
  }),
  hard({
    id: 'hq-trap-6', format: 'una_uhakika',
    en: 'The Portuguese built Fort Jesus. Where was the man who designed it from?',
    sw: 'Wareno walijenga Fort Jesus. Aliyeichora ramani yake alitoka wapi?',
    options: ['Italy', 'Portugal', 'Spain', 'Oman'],
    swOptions: ['Italia', 'Ureno', 'Uhispania', 'Oman'],
    note: 'Giovanni Battista Cairati drew the plans, and it seems he never set foot in Mombasa.',
    swNote: 'Giovanni Battista Cairati alichora ramani, na inaonekana hakuwahi kufika Mombasa.',
    check: `${WEB} UNESCO World Heritage listing 1295.`,
  }),
  hard({
    id: 'hq-trap-7', format: 'una_uhakika', tier: 'kati',
    en: "In which country was Lupita Nyong'o born?",
    sw: "Lupita Nyong'o alizaliwa katika nchi gani?",
    options: ['Mexico', 'Kenya', 'United States', 'United Kingdom'],
    swOptions: ['Mexico', 'Kenya', 'Marekani', 'Uingereza'],
    note: 'Her father was teaching in Mexico City. That is where the name Lupita comes from.',
    swNote: 'Baba yake alikuwa akifundisha Mexico City. Ndiko jina Lupita lilikotoka.',
    check: 'Web-checked December 2026: en.wikipedia.org/wiki/Lupita_Nyong%27o',
  }),
  hard({
    id: 'hq-trap-8', format: 'una_uhakika',
    en: "On Kenya's coat of arms, what is the cockerel holding?",
    sw: 'Kwenye nembo ya taifa la Kenya, jogoo ameshika nini?',
    options: ['An axe', 'A spear', 'A shield', 'A branch'],
    swOptions: ['Shoka', 'Mkuki', 'Ngao', 'Tawi'],
    note: 'You have carried it in your pocket for years. The lions hold the spears; the cockerel has an axe.',
    swNote: 'Umeibeba mfukoni kwa miaka. Simba wameshika mikuki; jogoo ameshika shoka.',
    check: 'Web-checked December 2026: en.wikipedia.org/wiki/Coat_of_arms_of_Kenya',
  }),
  hard({
    id: 'hq-guess-1', format: 'una_uhakika', twistKind: 'closest_guess', value: 1966, unit: 'year', scale: 30,
    en: 'Take a guess! In which year did Kenya start using its own shilling?',
    sw: 'Kadiria! Kenya ilianza kutumia shilingi yake mwaka gani?',
    options: ['1966', '1964', '1968', '1971'],
    note: 'Until then Kenya, Uganda and Tanzania shared the East African shilling.',
    swNote: 'Kabla ya hapo Kenya, Uganda na Tanzania zilitumia shilingi moja ya Afrika Mashariki.',
    check: 'Web-checked December 2026: centralbank.go.ke/?p=13680',
  }),
  hard({
    id: 'hq-guess-2', format: 'una_uhakika', twistKind: 'closest_guess', value: 1987, unit: 'year', scale: 30,
    en: 'Take a guess! In which year did Nairobi host the All-Africa Games at Kasarani?',
    sw: 'Kadiria! Nairobi iliandaa Michezo ya Afrika Kasarani mwaka gani?',
    options: ['1987', '1983', '1989', '1991'],
    note: 'The Kasarani stadium was built for those Games.',
    swNote: 'Uwanja wa Kasarani ulijengwa kwa ajili ya michezo hiyo.',
    check: 'Web-checked December 2026: en.wikipedia.org/wiki/1987_All-Africa_Games',
  }),
  hard({
    id: 'hq-guess-3', format: 'una_uhakika', twistKind: 'closest_guess', value: 117, unit: 'sq km',
    en: 'Take a guess! How big is Nairobi National Park, in square kilometres?',
    sw: 'Kadiria! Mbuga ya Kitaifa ya Nairobi ina ukubwa wa kilomita ngapi za mraba?',
    options: ['117 sq km', '96 sq km', '142 sq km', '180 sq km'],
    note: 'That is about one sixth of the whole of Nairobi County.',
    swNote: 'Hiyo ni takriban moja kwa sita ya Kaunti nzima ya Nairobi.',
    check: 'Web-checked December 2026: en.wikipedia.org/wiki/Nairobi_National_Park',
  }),

  // Back to School
  hard({
    id: 'hq-sch-1', format: 'kcpe_revenge',
    en: "The tune of Kenya's national anthem comes from a lullaby of which community?",
    sw: 'Wimbo wa taifa wa Kenya ulitokana na wimbo wa kubembeleza mtoto wa jamii gani?',
    options: ['Pokomo', 'Giriama', 'Taita', 'Kamba'],
    swOptions: ['Wapokomo', 'Wagiriama', 'Wataita', 'Wakamba'],
    note: 'Mothers along the Tana River sang it to their babies long before it was sung at State House.',
    swNote: 'Akina mama wa Mto Tana waliwaimbia watoto wao wimbo huu kabla haujafika Ikulu.',
    check: `${WEB} Nation and Google Arts & Culture.`,
  }),
  hard({
    id: 'hq-sch-2', format: 'kcpe_revenge',
    en: "Who was Kenya's second Vice President?",
    sw: 'Nani alikuwa Makamu wa Rais wa pili wa Kenya?',
    options: ['Joseph Murumbi', 'Daniel arap Moi', 'Tom Mboya', 'Mwai Kibaki'],
    note: 'Murumbi took over from Oginga Odinga in 1966 and left within months. Moi came third.',
    swNote: 'Murumbi alichukua nafasi ya Oginga Odinga mwaka 1966 na akaondoka baada ya miezi michache. Moi alikuwa wa tatu.',
    check: `${WEB} Kenya Yearbook and Standard.`,
  }),
  hard({
    id: 'hq-sch-3', format: 'kcpe_revenge',
    en: "Batian, Nelion and Lenana are peaks on Mount Kenya. Who were they?",
    sw: 'Batian, Nelion na Lenana ni vilele vya Mlima Kenya. Walikuwa nani?',
    options: ['Maasai spiritual leaders', 'Kikuyu clan founders', 'British mountain climbers', 'Meru freedom fighters'],
    swOptions: ['Viongozi wa kiroho wa Wamaasai', 'Waanzilishi wa koo za Wakikuyu', 'Wapanda milima wa Uingereza', 'Wapigania uhuru wa Wameru'],
    note: 'Batian was a great laibon, Nelion his brother and Lenana his son. The climber Halford Mackinder used the names in 1899.',
    swNote: 'Batian alikuwa laibon mkuu, Nelion ndugu yake na Lenana mwanawe.',
    check: `${WEB} Wikipedia list of names on Mount Kenya.`,
  }),
  hard({
    id: 'hq-sch-4', format: 'kcpe_revenge',
    en: "Who was the first woman to become a cabinet minister in Kenya?",
    sw: 'Nani alikuwa mwanamke wa kwanza kuwa waziri kamili nchini Kenya?',
    options: ['Nyiva Mwendwa', 'Charity Ngilu', 'Martha Karua', 'Grace Ogot'],
    note: 'She took over the Culture and Social Services ministry in the 1990s. Grace Ogot had been an assistant minister earlier.',
    swNote: 'Aliongoza wizara ya Utamaduni na Huduma za Jamii miaka ya 1990.',
    check: `${WEB} Most sources say 1995; Kenya Yearbook says 1992.`,
  }),
  hard({
    id: 'hq-sch-5', format: 'kcpe_revenge',
    en: 'Wangari Maathai is remembered for planting trees. What was her doctorate in?',
    sw: 'Wangari Maathai anakumbukwa kwa kupanda miti. Shahada yake ya uzamifu ilikuwa ya nini?',
    options: ['Veterinary anatomy', 'Forest management', 'Plant science', 'Environmental law'],
    swOptions: ['Anatomia ya mifugo', 'Usimamizi wa misitu', 'Sayansi ya mimea', 'Sheria ya mazingira'],
    note: 'She studied animals first. The Green Belt Movement came in 1977.',
    swNote: 'Alisomea wanyama kwanza. Green Belt Movement ilianza mwaka 1977.',
    check: 'Web-checked December 2026: nobelprize.org/prizes/peace/2004/maathai/biographical',
  }),
  hard({
    id: 'hq-sch-6', format: 'kcpe_revenge',
    en: "Which novel did Ngugi wa Thiong'o write on toilet paper in prison?",
    sw: "Ni riwaya ipi ambayo Ngugi wa Thiong'o aliiandika kwenye karatasi za choo akiwa gerezani?",
    options: ['Devil on the Cross', 'Petals of Blood', 'A Grain of Wheat', 'The River Between'],
    note: 'He wrote it at Kamiti in 1978, in Gikuyu. Its first title was Caitaani Mutharaba-ini.',
    swNote: 'Aliiandika Kamiti mwaka 1978 kwa Kikuyu, kwa jina Caitaani Mutharaba-ini.',
    check: 'Web-checked December 2026: nybooks.com/online/2017/04/12/kenya-in-another-tongue-ngugi-wa-thiongo/',
  }),
  hard({
    id: 'hq-sch-7', format: 'kcpe_revenge',
    en: 'Kiswahili borrowed the word "shule" from which language?',
    sw: 'Kiswahili kiliazima neno "shule" kutoka lugha gani?',
    options: ['German', 'English', 'Arabic', 'Portuguese'],
    swOptions: ['Kijerumani', 'Kiingereza', 'Kiarabu', 'Kireno'],
    note: 'It comes from "Schule", from the time Germany ruled Tanganyika.',
    swNote: 'Linatokana na "Schule", enzi za utawala wa Wajerumani Tanganyika.',
    check: `${WEB} Wikipedia, Swahili language.`,
  }),
  hard({
    id: 'hq-sch-8', format: 'kcpe_revenge',
    en: 'Kiswahili borrowed the word "gereza" (prison) from which language?',
    sw: 'Kiswahili kiliazima neno "gereza" kutoka lugha gani?',
    options: ['Portuguese', 'Arabic', 'Hindi', 'German'],
    swOptions: ['Kireno', 'Kiarabu', 'Kihindi', 'Kijerumani'],
    note: 'In Portuguese "igreja" is a church. The word stuck to the Portuguese fort at the coast, and later to prisons. "Leso" is another Portuguese word.',
    swNote: 'Kwa Kireno "igreja" ni kanisa. Neno hilo lilihusishwa na ngome ya Wareno Pwani, kisha na jela. "Leso" pia ni neno la Kireno.',
    check: 'Web-checked December 2026: wold.clld.org/vocabulary/1',
  }),
  hard({
    id: 'hq-sch-9', format: 'kcpe_revenge',
    en: 'Kenya went back to multi-party politics in December 1991 by removing which part of the constitution?',
    sw: 'Kenya ilirejea siasa za vyama vingi Desemba 1991 kwa kuondoa sehemu gani ya katiba?',
    options: ['Section 2A', 'Section 1B', 'Section 41', 'Section 5'],
    swOptions: ['Kifungu cha 2A', 'Kifungu cha 1B', 'Kifungu cha 41', 'Kifungu cha 5'],
    note: 'It was added in 1982 and made KANU the only legal party.',
    swNote: 'Kiliongezwa mwaka 1982 na kuifanya KANU chama pekee halali.',
    check: 'Web-checked December 2026: hrw.org/reports/1992/WR92/AFW-03.htm',
  }),

  // On the Road
  hard({
    id: 'hq-road-1', format: 'matatu_madness',
    en: 'The word "matatu" is usually traced back to an old fare. How much was it?',
    sw: 'Neno "matatu" husemekana lilitokana na nauli ya zamani. Ilikuwa pesa ngapi?',
    options: ['30 cents', '50 cents', '1 shilling', '3 shillings'],
    swOptions: ['Senti 30', 'Senti 50', 'Shilingi 1', 'Shilingi 3'],
    note: 'Three ten-cent coins: "mapeni matatu". Try paying that today.',
    swNote: 'Sarafu tatu za senti kumi: "mapeni matatu".',
    check: `${WEB} Most common account; other origins have been proposed.`,
  }),
  hard({
    id: 'hq-road-2', format: 'matatu_madness',
    en: 'The man-eating lions of Tsavo stopped railway work in 1898. Which city has them in a museum today?',
    sw: 'Simba walaji watu wa Tsavo walisimamisha ujenzi wa reli mwaka 1898. Leo wako katika makumbusho ya jiji gani?',
    options: ['Chicago', 'London', 'Nairobi', 'Mombasa'],
    note: 'John Patterson shot them, used the skins as rugs, then sold them to the Field Museum.',
    swNote: 'John Patterson aliwaua, akatumia ngozi zao kama mazulia, kisha akaziuza kwa Field Museum.',
    check: 'Web-checked December 2026: fieldmuseum.org/blog/tsavo-lions',
  }),
  hard({
    id: 'hq-road-3', format: 'matatu_madness',
    en: 'The first Safari Rally, in 1953, was held to celebrate what?',
    sw: 'Safari Rally ya kwanza mwaka 1953 iliandaliwa kusherehekea nini?',
    options: ['A new queen in Britain', 'A new Nairobi highway', 'The end of a war', 'The first Kenyan-built car'],
    swOptions: ['Malkia mpya wa Uingereza', 'Barabara mpya ya Nairobi', 'Mwisho wa vita', 'Gari la kwanza la Kenya'],
    note: 'It was called the East African Coronation Safari and ran through Kenya, Uganda and Tanganyika.',
    swNote: 'Iliitwa East African Coronation Safari, ikipitia Kenya, Uganda na Tanganyika.',
    check: `${WEB} Wikipedia and Google Arts & Culture.`,
  }),
  hard({
    id: 'hq-road-4', format: 'matatu_madness',
    en: 'Who built the tiny church beside the old escarpment road near Mai Mahiu?',
    sw: 'Nani walijenga kanisa dogo kando ya barabara ya zamani ya bonde karibu na Mai Mahiu?',
    options: ['Italian prisoners of war', 'Scottish missionaries', 'Indian railway workers', 'German settlers'],
    swOptions: ['Wafungwa wa vita wa Italia', 'Wamisionari wa Scotland', 'Wajenzi wa reli wa India', 'Walowezi wa Ujerumani'],
    note: 'They were building the road itself in the 1940s. It is one of the smallest churches in Kenya.',
    swNote: 'Walikuwa wakijenga barabara hiyo miaka ya 1940. Ni mojawapo ya makanisa madogo zaidi Kenya.',
    check: 'Web-checked December 2026: businessdailyafrica.com/bd/lifestyle/society/the-little-italian-church-built-by-prisoners-of-war--2096668',
  }),
  hard({
    id: 'hq-road-5', format: 'matatu_madness',
    en: 'Wilson Airport in Nairobi is named after whom?',
    sw: 'Uwanja wa ndege wa Wilson, Nairobi, ulipewa jina la nani?',
    options: ['A businesswoman', 'A governor of the colony', 'A pilot killed in the war', 'A president of America'],
    swOptions: ['Mwanamke mfanyabiashara', 'Gavana wa enzi za ukoloni', 'Rubani aliyefariki vitani', 'Rais wa Marekani'],
    note: 'Florence Kerr Wilson started Wilson Airways in 1929.',
    swNote: 'Florence Kerr Wilson alianzisha Wilson Airways mwaka 1929.',
    check: 'Web-checked December 2026: en.wikipedia.org/wiki/Florence_Kerr_Wilson',
  }),

  // Food & Kitchen
  hard({
    id: 'hq-food-1', format: 'mama_mboga',
    en: 'If you want omena in Uganda, what do you ask for?',
    sw: 'Ukitaka omena nchini Uganda, unaitisha nini?',
    options: ['Mukene', 'Dagaa', 'Nsenene', 'Ngege'],
    note: 'Dagaa works in Tanzania. Nsenene will get you grasshoppers.',
    swNote: 'Dagaa ni jina la Tanzania. Nsenene ni senene (panzi).',
    check: `${WEB} Wikipedia, silver cyprinid.`,
  }),
  hard({
    id: 'hq-food-2', format: 'mama_mboga',
    en: 'What is managu called in English?',
    sw: 'Managu huitwaje kwa Kiingereza?',
    options: ['Black nightshade', 'Amaranth', 'Spider plant', 'Jute mallow'],
    note: 'Amaranth is terere, spider plant is saga, and jute mallow is mrenda.',
    swNote: 'Amaranth ni terere, spider plant ni saga, na jute mallow ni mrenda.',
    check: 'Web-checked December 2026: alliancebioversityciat.org/stories/traditional-vegetables-recognized-unesco-kenya',
  }),
  hard({
    id: 'hq-food-3', format: 'mama_mboga',
    en: 'Where was tea first planted in Kenya, in 1903?',
    sw: 'Majani chai yalipandwa wapi kwa mara ya kwanza Kenya, mwaka 1903?',
    options: ['Limuru', 'Kericho', 'Nandi Hills', 'Nyeri'],
    note: 'Kericho became famous later, when the big estates arrived in the 1920s.',
    swNote: 'Kericho ilipata umaarufu baadaye, mashamba makubwa yalipoanza miaka ya 1920.',
    check: 'Web-checked December 2026: the-star.co.ke/news/2024-02-28-gachoki-tea-value-building-lessons-from-the-past',
  }),
  hard({
    id: 'hq-food-4', format: 'mama_mboga',
    en: 'Which Lake Victoria fish was brought in by people in the 1950s?',
    sw: 'Ni samaki yupi wa Ziwa Victoria aliyeletwa na binadamu miaka ya 1950?',
    options: ['Nile perch', 'Lungfish', 'Omena', 'Catfish'],
    swOptions: ['Mbuta', 'Kamongo', 'Omena', 'Kambare'],
    note: 'Mbuta made the export factories rich and wiped out many of the small native fish.',
    swNote: 'Mbuta alileta utajiri wa viwanda lakini akamaliza samaki wengi wadogo wa asili.',
    check: 'Web-checked December 2026: amnh.org/learn-teach/curriculum-collections/biodiversity-crisis/the-biodiversity-crisis-lake-victoria',
  }),
  hard({
    id: 'hq-food-5', format: 'mama_mboga', tier: 'kati',
    en: 'Mabuyu sweets are made from the seeds of which tree?',
    sw: 'Peremende za mabuyu hutengenezwa kwa mbegu za mti gani?',
    options: ['Baobab', 'Tamarind', 'Cashew', 'Jackfruit'],
    swOptions: ['Mbuyu', 'Mkwaju', 'Mkorosho', 'Mfenesi'],
    note: 'The red colour is added at the coast. The seeds themselves are covered in white powder.',
    swNote: 'Rangi nyekundu huongezwa. Mbegu zenyewe zina unga mweupe.',
    check: 'Web-checked December 2026: nation.africa/kenya/business/seeds-of-gold/mighty-baobab-spins-thriving-businesses-177006',
  }),

  // Throwback: sport and screen
  hard({
    id: 'hq-pub-1', format: 'pub_nostalgia', category: 'Kenyan Sports',
    en: "In which sport did Kenya's first Winter Olympian, Philip Boit, compete?",
    sw: 'Philip Boit, Mkenya wa kwanza kwenye Olimpiki ya Majira ya Baridi, alishiriki mchezo gani?',
    options: ['Cross-country skiing', 'Downhill skiing', 'Speed skating', 'Bobsleigh'],
    swOptions: ['Kuteleza masafa marefu', 'Kuteleza mlimani', 'Mbio za barafuni', 'Bobsleigh'],
    note: 'In Nagano in 1998 the winner, Bjorn Daehlie, waited at the line to hug him. Boit named a son Daehlie.',
    swNote: 'Nagano 1998, mshindi Bjorn Daehlie alimsubiri kumkumbatia. Boit alimwita mwanawe Daehlie.',
    check: `${WEB} olympics.com.`,
  }),
  hard({
    id: 'hq-pub-2', format: 'pub_nostalgia', category: 'Kenyan Sports',
    en: 'Who captained Kenya to the 2003 Cricket World Cup semi-final?',
    sw: 'Nani alikuwa nahodha wa Kenya ilipofika nusu fainali ya Kombe la Dunia la Kriketi 2003?',
    options: ['Steve Tikolo', 'Maurice Odumbe', 'Collins Obuya', 'Thomas Odoyo'],
    note: 'Kenya beat Sri Lanka on the way and remains the only non-Test team to get that far.',
    swNote: 'Kenya iliifunga Sri Lanka njiani kuelekea nusu fainali.',
    check: 'Web-checked December 2026: en.wikipedia.org/wiki/Kenya_at_the_Cricket_World_Cup',
  }),
  hard({
    id: 'hq-pub-3', format: 'pub_nostalgia', category: 'Kenyan Sports',
    en: 'Who was the first Kenyan woman to win an Olympic gold medal?',
    sw: 'Nani alikuwa mwanamke wa kwanza Mkenya kushinda dhahabu ya Olimpiki?',
    options: ['Pamela Jelimo', 'Catherine Ndereba', 'Tegla Loroupe', 'Vivian Cheruiyot'],
    note: 'She won the 800m in Beijing in 2008, aged 18.',
    swNote: 'Alishinda mita 800 Beijing mwaka 2008 akiwa na miaka 18.',
    check: 'Web-checked December 2026: en.wikipedia.org/wiki/Pamela_Jelimo',
  }),
  hard({
    id: 'hq-pub-4', format: 'pub_nostalgia', category: 'Kenyan Sports',
    en: 'In 1994, who became the first African woman to win the New York City Marathon?',
    sw: 'Mwaka 1994, nani alikuwa mwanamke wa kwanza Mwafrika kushinda New York City Marathon?',
    options: ['Tegla Loroupe', 'Catherine Ndereba', 'Joyce Chepchumba', 'Lornah Kiplagat'],
    note: 'She won it again in 1995 and later led the Refugee Olympic Team.',
    swNote: 'Alishinda tena 1995 na baadaye akaongoza Timu ya Olimpiki ya Wakimbizi.',
    check: 'Web-checked December 2026: en.wikipedia.org/wiki/Tegla_Loroupe',
  }),
  hard({
    id: 'hq-pub-5', format: 'pub_nostalgia', category: 'Film',
    en: 'How many Oscars did "Out of Africa", the 1985 film set in Kenya, win?',
    sw: 'Filamu ya 1985 "Out of Africa", iliyohusu Kenya, ilishinda tuzo ngapi za Oscar?',
    options: ['7', '3', '5', '11'],
    note: 'Best Picture was one of them. Karen, the Nairobi suburb, sits on the farm from the story.',
    swNote: 'Moja ilikuwa ya Filamu Bora. Mtaa wa Karen uko kwenye shamba la hadithi hiyo.',
    check: 'Web-checked December 2026: oscars.org/node/53011',
  }),
];

interface BreakerInput {
  id: string;
  type: IcebreakerSubType;
  en: string;
  sw: string;
  options?: [string, string];
  swOptions?: [string, string];
  note: string;
  swNote: string;
}

const DARE: [string, string] = ['Done it (+150 pts)', 'Skip (no penalty)'];
const DARE_SW: [string, string] = ['Nimefanya (+150 pts)', 'Ruka (Bila Adhabu)'];

function breaker(b: BreakerInput): PromptItem {
  const options = b.type === 'dare_story' ? DARE : b.options;
  const swOptions = b.type === 'dare_story' ? DARE_SW : b.swOptions;
  const vote = b.type === 'most_likely';
  return {
    id: b.id,
    format: 'icebreaker',
    icebreakerSubType: b.type,
    tier: 'kati',
    modes: ['squad', 'big_room'],
    occasions: ['squad', 'icebreaker', 'pub', 'family'],
    energies: ['chill', 'lit', 'savage'],
    prompt: b.en,
    englishPrompt: b.en,
    swahiliPrompt: b.sw,
    options: options ? [...options] : undefined,
    swahiliOptions: swOptions ? [...swOptions] : undefined,
    answer: vote ? 'Majority vote wins!' : b.type === 'dare_story' ? 'Give them a cheer!' : 'Defend your choice!',
    swahiliAnswer: vote ? 'Kura nyingi hushinda!' : b.type === 'dare_story' ? 'Wapigie makofi!' : 'Tetea chaguo lako!',
    culturalNote: b.note,
    swahiliCulturalNote: b.swNote,
    reviewed: false,
    reviewerNote: 'Check tone with a real group.',
  };
}

/** Groups had only five icebreakers to share, so the same ones came round every few games. */
export const GROUP_ICEBREAKERS: PromptItem[] = [
  breaker({ id: 'ib-g1', type: 'most_likely',
    en: 'Who is most likely to say "niko njiani" while still in bed?',
    sw: 'Nani anaweza kusema "niko njiani" akiwa bado kitandani?',
    note: 'If they won, check what time they arrived today.', swNote: 'Akishinda, muulize alifika saa ngapi leo.' }),
  breaker({ id: 'ib-g2', type: 'most_likely',
    en: 'Who is most likely to vanish when the bill arrives?',
    sw: 'Nani anaweza kutoweka bili ikifika?',
    note: 'Suddenly there is a very important phone call.', swNote: 'Ghafla ana simu ya muhimu sana.' }),
  breaker({ id: 'ib-g3', type: 'most_likely',
    en: 'Who is most likely to start a side hustle this week and quit it by Friday?',
    sw: 'Nani anaweza kuanzisha biashara wiki hii na kuiacha kufikia Ijumaa?',
    note: 'The logo was ready before the business was.', swNote: 'Nembo ilikuwa tayari kabla ya biashara.' }),
  breaker({ id: 'ib-g4', type: 'most_likely',
    en: 'Who is most likely to argue with the conductor over ten bob?',
    sw: 'Nani anaweza kugombana na makanga kwa sababu ya shilingi kumi?',
    note: 'It was never about the ten bob.', swNote: 'Haikuwa kuhusu shilingi kumi.' }),
  breaker({ id: 'ib-g5', type: 'most_likely',
    en: 'Who is most likely to screenshot this group chat and send it to the wrong person?',
    sw: 'Nani anaweza kupiga screenshot ya group hii na kuituma kwa mtu asiyefaa?',
    note: '"This message was deleted" fools nobody.', swNote: '"This message was deleted" haimdanganyi mtu.' }),
  breaker({ id: 'ib-g6', type: 'most_likely',
    en: 'Who is most likely to become an MP and stop picking our calls?',
    sw: 'Nani anaweza kuwa mbunge na kuacha kushika simu zetu?',
    note: 'Ask them for their manifesto now, while they still answer.', swNote: 'Muulize manifesto yake sasa, bado anashika simu.' }),
  breaker({ id: 'ib-g7', type: 'would_you_rather',
    en: 'Would you rather your boss read your WhatsApp chats or your mother read them?',
    sw: 'Ungependa nani asome WhatsApp yako: bosi wako au mama yako?',
    options: ['My boss', 'My mother'], swOptions: ['Bosi wangu', 'Mama yangu'],
    note: 'Whatever you picked, explain yourself.', swNote: 'Chochote ulichochagua, jieleze.' }),
  breaker({ id: 'ib-g8', type: 'would_you_rather',
    en: 'Would you rather give up nyama choma for a year or your phone for a month?',
    sw: 'Ungeacha nini: nyama choma kwa mwaka au simu yako kwa mwezi?',
    options: ['Nyama choma for a year', 'My phone for a month'], swOptions: ['Nyama choma kwa mwaka', 'Simu yangu kwa mwezi'],
    note: 'Some of you answered very fast.', swNote: 'Wengine wenu mmejibu haraka sana.' }),
  breaker({ id: 'ib-g9', type: 'would_you_rather',
    en: 'Would you rather know the day you get rich or the person you will marry?',
    sw: 'Ungependa kujua siku utakayotajirika au mtu utakayemuoa au kuolewa naye?',
    options: ['The day I get rich', 'The person I marry'], swOptions: ['Siku ya utajiri', 'Mtu wa ndoa'],
    note: 'Married players may want to answer carefully.', swNote: 'Walio kwenye ndoa, jibuni kwa makini.' }),
  breaker({ id: 'ib-g10', type: 'dare_story',
    en: 'Dare: sell the nearest object to the room like a hawker in traffic. You have 20 seconds.',
    sw: 'Changamoto: uza kitu kilicho karibu nawe kama mchuuzi wa barabarani. Una sekunde 20.',
    note: 'If somebody offered money, you win at life.', swNote: 'Kama mtu alitoa pesa, umeshinda maisha.' }),
  breaker({ id: 'ib-g11', type: 'dare_story',
    en: 'Dare: read your last sent message aloud like a news anchor.',
    sw: 'Changamoto: soma ujumbe wako wa mwisho kwa sauti kama mtangazaji wa habari.',
    note: 'You can skip with no penalty. Everyone will wonder why.', swNote: 'Unaweza kuruka bila adhabu. Watu watajiuliza kwa nini.' }),
  breaker({ id: 'ib-g12', type: 'dare_story',
    en: 'Dare: do your best impression of someone in this room. The others guess who.',
    sw: 'Changamoto: igiza mtu mmoja aliye chumbani. Wengine wakisie ni nani.',
    note: 'Choose somebody who can take a joke.', swNote: 'Chagua mtu anayeweza kuvumilia utani.' }),
];

/** Warmer turns: players bring their own language, home and family into the room. */
export const HOME_ICEBREAKERS: PromptItem[] = [
  breaker({ id: 'ib-h1', type: 'dare_story',
    en: 'Teach the room to say "I am hungry" in your mother tongue. Everybody must repeat it.',
    sw: 'Fundisha kila mtu kusema "nina njaa" kwa lugha yako ya mama. Wote warudie.',
    note: 'No mother tongue? Call somebody who has one.', swNote: 'Huijui? Mpigie anayeijua.' }),
  breaker({ id: 'ib-h2', type: 'dare_story',
    en: 'Tell the room who you were named after, or how your name was chosen.',
    sw: 'Eleza uliitwa jina la nani, au jina lako lilichaguliwaje.',
    note: 'Many names here hold a grandparent, a season or a story.', swNote: 'Majina mengi hapa hubeba babu, bibi, msimu au hadithi.' }),
  breaker({ id: 'ib-h3', type: 'dare_story',
    en: 'Act out how your parent reacted when you brought home bad results. No words allowed.',
    sw: 'Igiza jinsi mzazi wako alivyofanya ulipoleta matokeo mabaya. Bila maneno.',
    note: 'Some of you are still recovering.', swNote: 'Wengine bado mnapona.' }),
  breaker({ id: 'ib-h4', type: 'dare_story',
    en: 'Tell us one thing an elder in your family said that you still live by.',
    sw: 'Tuambie jambo moja mzee wa familia yako alisema ambalo bado unalifuata.',
    note: 'Send them a message tonight if you can.', swNote: 'Mtumie ujumbe leo usiku ukiweza.' }),
  breaker({ id: 'ib-h5', type: 'most_likely',
    en: 'Who is most likely to cry at a wedding where they barely know the couple?',
    sw: 'Nani anaweza kulia kwenye harusi ya watu asiowajua vizuri?',
    note: 'Somebody pass the tissue already.', swNote: 'Mtu ampe tishu sasa hivi.' }),
  breaker({ id: 'ib-h6', type: 'would_you_rather',
    en: 'Would you rather hear one more story from a grandparent or read one letter from your future grandchild?',
    sw: 'Ungependa kusikia hadithi moja zaidi ya babu au bibi, au kusoma barua ya mjukuu wako wa baadaye?',
    options: ["A grandparent's story", "A grandchild's letter"], swOptions: ['Hadithi ya babu au bibi', 'Barua ya mjukuu'],
    note: 'Tell the room what you would want to hear.', swNote: 'Waambie wenzako ungependa kusikia nini.' }),
];

export const HARD_DECK: PromptItem[] = [...HARD_QUESTIONS, ...GROUP_ICEBREAKERS, ...HOME_ICEBREAKERS];
