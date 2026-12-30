/**
 * The words we do not show, in English, Kiswahili and Sheng.
 *
 * Names are checked harder than sentences: a name is short, public, and where people try to hide
 * a word with digits, dots, spaces or repeated letters. Both must let real names pass. When adding
 * a word, run test/rudeWords.test.ts, which holds hundreds of real Kenyan names and places.
 */

/** Rude wherever they appear, also inside a longer word. */
const ANYWHERE = [
  // English
  'fuck', 'fvck', 'phuck', 'fxck', 'fck', 'motherf', 'bullshit', 'shithead', 'shitface', 'shithole', 'shitty', 'bitch', 'biatch',
  'asshole', 'arsehole', 'asswipe', 'dumbass', 'bastard', 'cunt', 'pussy', 'pussies', 'whore', 'slut', 'nigger', 'nigga', 'faggot',
  'retard', 'wanker', 'dickhead', 'bigdick', 'mydick', 'suckdick', 'cocksuck', 'blowjob', 'handjob', 'penis', 'vagina', 'dildo',
  'clitoris', 'porn', 'pornhub', 'rapist', 'pedophile', 'paedophile', 'hitler', 'swastika',
  // Kiswahili and Sheng
  'kumanina', 'kumamako', 'kumamake', 'kumamayo', 'kumanyo', 'kumayak', 'kumazenu', 'nyoko', 'mboro', 'mkundu', 'mikundu', 'malaya',
  'kahaba', 'msenge', 'wasenge', 'matako', 'takataka', 'kutomb', 'tombana', 'nitombe', 'kudinya', 'dinyana', 'kunyandu', 'nyandua',
  'mashoga', 'malanye', 'mshenzi', 'washenzi', 'pumbavu',
  // Hatred and violence
  'madoadoa', 'kihii', 'alshabaab', 'alshabab', 'alqaeda', 'mungiki',
];

/** Rude only as a whole word: they are inside too many ordinary words and names. */
const ALONE = [
  // English
  'shit', 'shits', 'dick', 'dicks', 'cock', 'cocks', 'ass', 'arse', 'fuk', 'fuc', 'fuq', 'wank', 'cum', 'tits', 'titties', 'boobs',
  'anal', 'anus', 'rape', 'whores', 'fag', 'fags', 'coon', 'paki', 'kys', 'kkk', 'kaffir', 'kafiri', 'thot',
  // Kiswahili and Sheng
  'kuma', 'mavi', 'fala', 'mafala', 'umbwa', 'shoga', 'choko', 'hanisi', 'tomba', 'dinya', 'nyege', 'manyege', 'mboo', 'uume', 'matiti',
  'kisimi', 'lanye', 'poko', 'shenzi', 'kwekwe', 'gaidi', 'magaidi',
];

/** Fine in a question or a joke answer, but not as somebody's name. */
const NOT_A_NAME = ['hoe', 'hoes', 'homo', 'sex', 'sexy', 'nude', 'nudes', 'naked', 'horny', 'idiot', 'stupid', 'moron', 'mjinga', 'wajinga', 'nyash', 'terrorist'];

/** Real names and words that contain one from the first list. */
const INNOCENT = ['himalaya', 'therapist', 'scunthorpe', 'snigger', 'epenisa', 'apenisa', 'pennisi', 'amunyoko', 'lamboro', 'simboro', 'gretard'];
/** "Harshit" and "Akshit" are names. Any other word that ends that way is not. */
const ENDS_IN_SHIT = /^(?!(?:har|a|jam|jem|xhem|ra|re|ru|ak|rak|lak|dar|ni|dik|par|u|ma?n)shit$).+shit$/;

/** Each letter may be repeated: "kuuuma". "As" is still not "ass". */
const loose = (word: string) => word.replace(/(.)\1*/g, (run, c: string) => (run.length === 1 ? `${c}+` : `${c}{${run.length},}`));
const oneOf = (words: string[]) => words.map(loose).join('|');
const RUDE_PART = new RegExp(oneOf(ANYWHERE));
/** In a sentence "kuuma" (to bite) is a word of its own, so only three or more of a letter count as one. */
const RUDE_WORDS = new Set(ALONE);
const isRudeWord = (word: string) => RUDE_WORDS.has(word) || RUDE_WORDS.has(word.replace(/(.)\1{2,}/g, '$1'));
const RUDE_NAME = new RegExp(`^(?:${oneOf([...ALONE, ...NOT_A_NAME])})$`);
/** Long enough that they do not turn up by chance where two words of a name meet. */
const RUDE_ACROSS = new RegExp(oneOf(ANYWHERE.filter((w) => w.length >= 6)));
const INNOCENT_PART = new RegExp(INNOCENT.join('|'), 'g');

/** Letters of other alphabets that look like ours. */
const TWINS: Record<string, string> = { а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', у: 'y', х: 'x', і: 'i', к: 'k', м: 'm', т: 't', в: 'b', н: 'h', α: 'a', ο: 'o', υ: 'u', κ: 'k', ı: 'i' };

/** Any other letter becomes ~, so that it still stands between its neighbours. */
const plain = (text: string) =>
  text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\x00-\x7f]/g, (c) => TWINS[c] ?? '~');

/** What a word may stand for: digits and signs read as letters, or put in to break it up. */
function readings(text: string): string[] {
  const letters = (one: string) =>
    text
      .replace(/[@4]/g, 'a').replace(/3/g, 'e').replace(/0/g, 'o').replace(/[$5]/g, 's').replace(/7/g, 't').replace(/8/g, 'b')
      .replace(/[1!|]/g, one);
  return [...new Set([letters('i'), letters('l'), text])].map((t) =>
    t.replace(/[^a-z~\s]/g, '').replace(INNOCENT_PART, ' ')
  );
}

const isRudePart = (word: string) => RUDE_PART.test(word) || ENDS_IN_SHIT.test(word);

/** For names of players, teams, groups and events. */
export function isRudeName(name: string): boolean {
  // "BigKuma" is two words, and so is "Big_Kuma". "K.u.m.a" is one.
  const versions = [name, name.replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2'), name.replace(/[^\p{L}\p{N}@$!|]+/gu, ' '), name.replace(/(?<=\p{Ll})I(?=\p{Ll})/gu, 'l')];
  return [...new Set(versions.map(plain))].some((version) =>
    readings(version).some((text) => {
      const words = text.split(/\s+/).filter(Boolean);
      // "M a l a y a" is one word, but "Chiku Mama" is two.
      const spelledOut = words.map((w) => (w.length <= 2 ? w : ` ${w} `)).join('').split(' ').filter(Boolean);
      // "Ana L" is a name and an initial.
      const joined = words.join('');
      return [...words, ...spelledOut].some((w) => RUDE_NAME.test(w) || isRudePart(w)) || (RUDE_NAME.test(joined) && joined !== 'anal') || RUDE_ACROSS.test(joined);
    })
  );
}

/** The first rude word in sentences such as questions, riddles and made-up answers, or null. */
export function findRudeWord(...texts: Array<string | undefined>): string | null {
  for (const raw of plain(texts.join(' ')).split(/\s+/)) {
    for (const word of readings(raw).flatMap((r) => r.split(' '))) if (isRudeWord(word) || isRudePart(word)) return word;
  }
  return null;
}

export const RUDE_NAME_MESSAGE = 'That name contains a word we do not allow. Choose another one.';
export const RUDE_NAME_MESSAGE_SW = 'Jina hilo lina neno lisiloruhusiwa. Chagua lingine.';
