/**
 * Ways a list of choices can give the right answer away before anybody thinks.
 *
 * Many players know both English and Kiswahili, so "Cloves (Karafuu)" next to a bare "Cardamom"
 * both marks the odd one out and lets them cross out the cloves.
 */
const BRACKETS = /\s*[([][^)\]]*[)\]]/g;
const hasBrackets = (s: string) => /[([]/.test(s);

const words = (s: string) =>
  s.toLowerCase().replace(/[’']s\b/g, '').split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3);

/** Asks for a meaning or a name in another language, so a translated choice answers it. */
const ASKS_TRANSLATION =
  /english name|in english|in kiswahili|in swahili|kiswahili name|kwa kiingereza|la kiingereza|kwa kiswahili|la kiswahili|\bmeans?\b|\bmaana\b/i;

/** Lists each giveaway found; empty when the right choice does not stand out. */
export function findAnswerHints(question: string, options: string[], correctIndex: number): string[] {
  const right = options[correctIndex];
  const wrong = options.filter((_, i) => i !== correctIndex);
  const found: string[] = [];

  const bracketed = options.filter(hasBrackets).length;
  if (bracketed > 0 && bracketed < options.length) found.push('only some choices have brackets');
  else if (bracketed > 0 && ASKS_TRANSLATION.test(question)) found.push('a translation question shows translations');

  if (right.includes(' / ') && !wrong.some((o) => o.includes(' / '))) found.push('only the right answer offers two names');
  if (/ ft\. /.test(right) && !wrong.every((o) => / ft\. /.test(o))) found.push('only the right answer credits a guest');

  const asked = new Set(words(question));
  const elsewhere = new Set(wrong.flatMap(words));
  const repeated = words(right).filter((w) => asked.has(w) && !elsewhere.has(w));
  if (repeated.length > 0) found.push(`only the right answer repeats "${repeated.join(', ')}" from the question`);

  const longest = Math.max(...wrong.map((o) => o.length));
  if (right.length > longest * 1.6 && right.length > longest + 12) found.push('the right answer is far longer');
  return found;
}

/** Drops bracketed notes when only some choices carry them. */
export function evenBrackets(options: string[]): string[] {
  const count = options.filter(hasBrackets).length;
  if (count === 0 || count === options.length) return options;
  const bare = options.map((o) => o.replace(BRACKETS, '').trim());
  const distinct = new Set(bare.map((o) => o.toLowerCase())).size === options.length;
  return distinct && bare.every(Boolean) ? bare : options;
}
