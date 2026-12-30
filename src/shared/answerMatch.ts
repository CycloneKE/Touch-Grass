/**
 * Decides whether two typed answers say the same thing in other words, so that a player
 * cannot write the real answer as a "fake" one. "To become rich" is "To get rich", and
 * "500 bob" is "KES 500", but "KES 200" is not.
 *
 * It works on words, not meaning: small words are dropped, endings are trimmed and words
 * in SAME_MEANING count as one. When a new bluff answer has common other names, add them there.
 */

/** Words that carry no meaning of their own in a short answer, in English and Kiswahili. */
const SMALL_WORDS = new Set(
  (
    'a an the to of for in on at with and or by from your you my me i we us our his her he she him it its their they them this that these those ' +
    'is are am was were be being been become becoming becomes became get getting gets got gotten do does did doing have has had having ' +
    'very really so too just quite someone somebody something person people guy man woman when who which thing ' +
    'ni na ya wa la cha za vya kwa kuwa kuwa kuna sana mtu watu kitu yako yangu yake wake wao tu'
  ).split(' ')
);

/** Extra words that do not turn a one-word answer into a different one: "to run away quickly". */
const PADDING = new Set(
  'away fast quick quickly big small good bad great nice real true total lot always now up down out more full only suddenly'
    .split(' ')
    .map(stem)
);

const SAME_MEANING: string[] = [
  'rich, wealthy, make money, lots money, have money, tajiri, tajirika, kutajirika, millionaire, kuwa na pesa',
  'broke, penniless, no money, without money, kukosa pesa, hana pesa, sina pesa',
  'money, cash, pesa, dough',
  'run, sprint, flee, kukimbia, kimbia',
  'arrive, reach, turn up, show up, kufika, fika',
  'come, kuja, kuja hapa, come here',
  'lie, untruth, falsehood, uongo',
  'fake, counterfeit, not real, not genuine, bandia, feki',
  'nonsense, rubbish, garbage, upuuzi, ujinga',
  'bribe, kickback, hongo, rushwa',
  'thief, robber, burglar, mwizi',
  'police, police officer, policeman, policewoman, cop, polisi, askari polisi',
  'alcohol, booze, liquor, beer, pombe',
  'car, vehicle, motorcar, gari',
  'house, home, nyumba, nyumbani',
  'mother, mum, mom, mama, mother figure',
  'song, tune, wimbo',
  'dance, kucheza densi, kucheza ngoma, kudensi',
  'hat, cap, kofia',
  'work, job, hustle, kazi',
  'hunger, hungry, starving, njaa',
  'trouble, problem, matata, shida',
  'plan, mpango',
  'style, fashion, swag, mtindo',
  'boss, chief, big man, mkubwa',
  'crew, gang, squad, group friend, kundi',
  'friend, buddy, pal, mate, rafiki',
  'close friend, best friend, good friend, bestie, bff, rafiki karibu',
  'eat, kula',
  'talk, speak, chat, ongea, kuongea, zungumza',
  'angry, mad, annoyed, furious, kukasirika, hasira',
  'trick, con, fool, deceive, dupe, kumdanganya, kudanganya',
  'ignore, snub, kumpuuza, kupuuza, puuza',
  'snitch, rat out, report others, tell on, kusengenya',
  'show off, brag, boast, kujionyesha',
  'sneak away, sneak off, sneak out, slip away, kutoroka',
  'sharpen, kuchongoa',
  'mistake, blunder, error, kosa, kosa kubwa',
  'fail, flop, umeshindwa, kushindwa',
  'all good, all well, fine, okay, ok, alright, everything good, everything fine, everything okay, kila shwari, shwari',
  'follow, understand, unanielewa, umeelewa, kuelewa',
  'lose nerve, scared, afraid, lose courage, panic, chicken out, kuingiwa woga, kuogopa, ogopa',
  'dependable, solid, reliable, trustworthy, kutegemewa',
  'tough, hard, mkali',
  'old, ancient, kuukuu, mzee',
  'upcountry, rural area, village, countryside, mashambani, kijijini, ushago',
  'rice, wali, mchele',
  'trouser, pant, suruali',
  'shock, disbelief, mshangao',
  'chaotic, chaos, messy, vurugu',
  'amazing, awesome, fantastic, wonderful, inapendeza, linapendeza',
  'secret, hidden, siri',
  'path, route, way, njia',
  'bodyguard, security guard, walinzi',
  'beehive, bee hive, mizinga nyuki, mzinga nyuki',
  'rug, carpet, mat, mazulia, zulia',
  'monkey, tumbili, nyani',
  'tortoise, turtle, kobe',
  'oryx, choroa',
  'cow, cattle, ng ombe, ngombe',
  'salt, chumvi',
  'oxygen, oksijeni',
  'roundabout, traffic circle, mzunguko barabara, kiplefti',
  'anthem, wimbo taifa',
  'mount, mt, mlima',
  'county officer, county askari, kanjo, askari kaunti',
];

const CURRENCY = new Set(['kes', 'ksh', 'kshs', 'sh', 'shs', 'bob', 'shilling', 'shilingi', 'note', 'noti', 'coin', 'sarafu'].map(stem));

const NUMBER_WORDS: Record<string, number> = Object.fromEntries([
  ...'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'
    .split(' ')
    .map((w, n) => [w, n]),
  ...'moja mbili tatu nne tano sita saba nane tisa kumi'.split(' ').map((w, n) => [w, n + 1]),
  ...'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ').map((w, n) => [w, (n + 2) * 10]),
  ...'ishirini thelathini arobaini hamsini sitini sabini themanini tisini'.split(' ').map((w, n) => [w, (n + 2) * 10]),
]);

/** Trims English endings, roughly: running, runs and run all become "run". */
function stem(word: string): string {
  if (/^\d/.test(word) || word.length < 4) return word;
  let w = word.replace(/(?<=..)ies$/, 'y').replace(/(?<=[^su])s$/, '');
  w = w.replace(/(?<=...)(ing|ed)$/, '');
  if (w !== word && /([^aeiouls])\1$/.test(w)) w = w.slice(0, -1);
  return w.replace(/(?<=...)e$/, '');
}

/** "five hundred" and "mia tano" become 500; digits are kept as they are. */
function readNumbers(words: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const swScale = w === 'mia' ? 100 : w === 'elfu' ? 1000 : 0;
    if (swScale) {
      const times = NUMBER_WORDS[words[i + 1]];
      if (times) i++;
      out.push(String(swScale * (times ?? 1)));
      continue;
    }
    const enScale = w === 'hundred' ? 100 : w === 'thousand' ? 1000 : 0;
    const last = out[out.length - 1];
    if (enScale) {
      if (/^\d+$/.test(last ?? '')) out[out.length - 1] = String(Number(last) * enScale);
      else out.push(String(enScale));
      continue;
    }
    out.push(w in NUMBER_WORDS ? String(NUMBER_WORDS[w]) : w);
  }
  return out;
}

function plainWords(text: string): string[] {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/(\d)[,\s](?=\d{3}\b)/g, '$1')
    .replace(/(\p{L})['’](?=\p{L})/gu, '$1')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
}

function reduce(text: string): string[] {
  const words = readNumbers(plainWords(text));
  const hasNumber = words.some((w) => /^\d+$/.test(w));
  return words
    .filter((w) => !SMALL_WORDS.has(w))
    .map(stem)
    .filter((w) => !(hasNumber && CURRENCY.has(w)));
}

const PHRASES = SAME_MEANING.flatMap((line, group) =>
  line.split(', ').map((phrase) => ({ words: reduce(phrase), group: `=${group}` }))
)
  .filter((p) => p.words.length > 0)
  .sort((a, b) => b.words.length - a.words.length);

/** The words that matter in an answer, with words of the same meaning made equal. */
function meaningOf(text: string): Set<string> {
  const words = reduce(text);
  const found = new Set<string>();
  for (let i = 0; i < words.length; ) {
    const phrase = PHRASES.find((p) => p.words.every((w, j) => sameWord(words[i + j], w)));
    found.add(phrase ? phrase.group : words[i]);
    i += phrase ? phrase.words.length : 1;
  }
  return found;
}

/** Equal, or one slip of the finger apart in a long word. */
function sameWord(a: string | undefined, b: string): boolean {
  if (a === undefined) return false;
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 6 || Math.abs(a.length - b.length) > 1 || /\d/.test(a + b)) return false;
  let start = 0;
  while (start < a.length && a[start] === b[start]) start++;
  let end = 0;
  while (end < Math.min(a.length, b.length) - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;
  const restA = a.length - start - end;
  const restB = b.length - start - end;
  // One letter w can turn a Kiswahili word around: "umeshinda" has won, "umeshindwa" has lost.
  if ((restA === 0 && b[start] === 'w') || (restB === 0 && a[start] === 'w')) return false;
  if (Math.max(restA, restB) <= 1) return true;
  // Two neighbouring letters swapped.
  return restA === 2 && restB === 2 && a[start] === b[start + 1] && a[start + 1] === b[start];
}

/** True when both texts are the same answer, even in other words. */
export function sameAnswer(a: string, b: string): boolean {
  const joinedA = plainWords(a).join('');
  const joinedB = plainWords(b).join('');
  if (!joinedA || !joinedB) return false;
  if (joinedA === joinedB) return true;

  const [small, large] = [meaningOf(a), meaningOf(b)].sort((x, y) => x.size - y.size);
  if (small.size === 0) return false;
  const extra = [...large].filter((w) => ![...small].some((s) => sameWord(s, w)));
  const shared = large.size - extra.length;
  if (shared < small.size) return false;
  if (extra.length === 0) return true;
  // The same answer with a word added or left out: "hard work" for "hard work and hustle".
  if (small.size >= 2) return shared / large.size >= 0.6;
  return extra.every((w) => PADDING.has(w));
}
