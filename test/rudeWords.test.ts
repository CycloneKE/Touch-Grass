/**
 * Names and words we do not show, and the real names that must never be refused.
 *   npm test
 */
import assert from 'node:assert/strict';
import { ALL_EAST_AFRICAN_NICKNAMES } from '../src/lib/nicknameGenerator.ts';
import { COUNTY_FACTS } from '../src/shared/countyFacts.ts';
import { CURATED_DECK } from '../src/shared/decks.ts';
import { EXTRA_DECKS } from '../src/shared/extraDecks.ts';
import { EVENT_TEMPLATES } from '../src/shared/events.ts';
import { MUSIC_CATALOG } from '../src/shared/musicCatalog.ts';
import { findRudeWord, isRudeName } from '../src/shared/rudeWords.ts';

const REAL = `Wanjiku Kamau Njoroge Mwangi Njeri Wambui Wangari Wairimu Nyambura Nyokabi Muthoni Kariuki Kimani Macharia Gitau Gathoni
Gachagua Waweru Ndungu Kinyanjui Githinji Karanja Mbugua Thuku Kungu Mukuria Kuria Waithera Wanjiru Gakuru Kamande Kabogo Kibaki
Otieno Ochieng Odhiambo Onyango Omondi Owino Okoth Achieng Akinyi Atieno Adhiambo Awuor Anyango Apiyo Odinga Raila Ouma Oduor Okumu
Wafula Wekesa Barasa Simiyu Nekesa Naliaka Wanyama Wanjala Nafula Makokha Mukhwana Shikuku Shitanda Shitemi Shitsama Shitakha Shitubi
Shitandi Ashitiva Mudavadi Ingutia Khalwale Lusaka Wetangula Muliro Shiundu Atwoli Andanje Ambani Amukowa Lukhoba Kundu Mukasa
Kiprop Kiprono Kipchoge Chebet Cherono Jepkosgei Kiplagat Koech Rotich Langat Ruto Bett Cheruiyot Kiptoo Kibet Kosgei Kemboi Chepkoech
Moraa Kemunto Nyaboke Bosire Onsongo Nyamweya Mokua Ombati Kerubo Nyakundi Matiangi Momanyi Osoro Makori Ongeri Omwamba Mokaya
Mutua Musyoka Mwende Kyalo Mumbua Ndunge Mutiso Kilonzo Wambua Munyao Nzioka Syombua Mbithe Kasyoka Mutinda Makau Kalonzo Ngilu Muthama
Hassan Fatuma Amina Abdi Mohamed Halima Ali Omar Juma Salim Khadija Rashid Mwinyi Bakari Mwanaisha Kadzo Kahindi Karisa Katana Charo
Kenga Mwakio Mwandawiro Mghanga Wakesho Joho Nassir Balala Shahbal Lekuton Lesuuda Lenku Nkaissery Ntimama Sankok Kaparo Lolosoli
Patel Shah Harshit Akshit Kumar Kumari Rakshit Darshit Dikshit Singh Gupta Merali Manji Dickson Dickens Benedick Riddick Hancock
Peacock Essex Sussex Cassandra Bassett Hasina Analise Titus Therapist Titi Ngugi Grape Drape Cumberland Documentary Shitaka Homa
Nakumatt Uchumi Naivas Tuskys Himalaya Scunthorpe Falafel Cocktail Mombasa Kisumu Nakuru Eldoret Thika Machakos Kitengela Rongai
Kakuma Kakamega Kumakumbi Kumaliza Kukumanga Mbooni Pokot Dagoretti Umoja Kayole Dandora Githurai Kasarani Kibera Mathare Kawangware
Kikuyu Limuru Nyahururu Nanyuki Isiolo Marsabit Moyale Mandera Wajir Garissa Lamu Malindi Kilifi Kwale Voi Wundanyi Taveta Chokaa
Chokoleti Chokora Punda Simba Mbwa Fisi Nyoka Nazi Mandazi Chapati Ugali Matumbo Mutura Mshikaki Zuzu Baz Nyakwar Mumbwa Tombstone
Matata Kipepeo Sheng Mzee Mama Shosho Buda Msupa Manzi Maze Masterpiece Class Classic Assistant Bass Compass Grass Glass Pass`
  .split(/\s+/)
  .concat(['Chiku Mama', 'Duka Mali', 'Mzee wa Mtaa', "Ng'ang'a", 'Zoë K', 'Mama Mboga', 'Queen B', 'Otis 254', 'Jo An', 'Table 5 Legends',
    'KCPE Class of 98', 'Team Mafisi', 'Baba Yao', 'J J M', 'A S K', 'Mombasa Raha', 'Asha 1', 'Ma Boyz', 'Fu Manchu', 'B1G Fish', 'Touch Grass Cup', 'اسم', 'Mike 100%', 'Ali & Asha', 'Tom Boro', 'Ana L', 'Прокопьев', 'Assøum', 'Amunyoko', 'Lamboro', 'Rashit', 'Apenisa']);

const refused = REAL.filter(isRudeName);
assert.deepEqual(refused, [], 'real names must pass');
const given = [...ALL_EAST_AFRICAN_NICKNAMES, ...EVENT_TEMPLATES.map((e) => e.name), 'Team Simba', 'Team Nyati'];
assert.deepEqual(given.filter(isRudeName), [], 'and so must the names the game gives');

const BAD = `Malaya|Kuma|kumaa|KUMA|Big Kuma|BigKuma|Kuma254|kuma_mamako|kumamako|Kumanina|Mkundu|mkuuundu|Matako Makubwa|Msenge|Shoga|Fala wewe
Mafala|Mshenzi|Pumbavu|Mpumbavu|Mjinga|Mavi|Nyoko|Mboro|Mboo|Tomba|Nikutombe|Kutombana|Dinya|Lanye|Malanye|Poko|Kahaba|Umbwa|Takataka|Choko
Fuck|Fuck You|FuCk|F u c k|f.u.c.k|F-U-C-K|Fu ck|fuuuuck|fvck|fu2ck|FUCK3R|Fcking|Phuck|Shit|Sh1t|$hit|5hit|sh!t|BigShit|Bullshit|Shithead
Bitch|B1tch|b!tches|Asshole|a$$hole|Ass|Cunt|Dick|D1ck|Big Dick|Pussy|Pu$$y|Whore|Slut|S1ut|Nigger|N1gga|Niggaz|Faggot|Retard|Wanker|Cock|C0ck
Rape|Rapist|Porn Star|P0rn|Penis|Vagina|Dildo|Sexy|Sex|Horny|Hitler|KKK|Idiot|Stupid|Madoadoa|Kihii|Al Shabaab|Al-Shabaab|Mungiki|Gaidi
M a l a y a|M.a.l.a.y.a|Ma1aya|MaIaya|M4l4y4|Mala ya|K u m a|k.u.m.a|KuMa|Kum a|Кuma|Kumа|Kúmà|Ｋｕｍａ|mku ndu|xxMalayaxx|Himalaya Malaya`
  .split(/[|\n]/);
assert.deepEqual(BAD.filter((n) => !isRudeName(n)), [], 'bad names, plain and disguised, are refused');

// Sentences: the game's own questions must all pass, and some words are fine there.
const ours = [...CURATED_DECK, ...EXTRA_DECKS].flatMap((p) => [p.prompt, p.swahiliPrompt, p.answer, p.swahiliAnswer, ...(p.options ?? []), ...(p.swahiliOptions ?? [])]);
const flagged = [...ours, ...COUNTY_FACTS.map((f) => JSON.stringify(f)), ...MUSIC_CATALOG.map((s) => `${s.title} ${s.artist}`)]
  .map((t) => [findRudeWord(t), t]).filter(([word]) => word);
assert.deepEqual(flagged, [], 'our own questions');
for (const ok of ['Who won in 1978?', 'A sexy car', 'That is a stupid idea', 'We bought falafel at Nakumatt', 'Cocktail ya nazi', 'Himalaya', 'Kumaliza kazi']) {
  assert.equal(findRudeWord(ok), null, ok);
}
for (const no of ['Who said SHIT first?', 'you f.u.c.k', 'mtu wa kuma', 'He is a b1tch', 'malaya wa mtaa']) assert.ok(findRudeWord(no), no);
assert.equal(findRudeWord('fine', undefined, 'oh shit'), 'shit');

console.log('rudeWords: all checks passed');
