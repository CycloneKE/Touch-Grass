import { BRAND_NAME } from '../shared/brand';
import { normalizeLanguageMix, type LanguageMix, type PlayMode, type PlayerPublic } from '../shared/types';
import { championHeadline, computeAwards } from '../components/RecapCardModal';

export interface WinnerQuoteContext {
  champions: PlayerPublic[];
  runnerUp?: PlayerPublic;
  mode: PlayMode;
  languageMix?: LanguageMix;
  hasShengBoss?: boolean;
  shengBossName?: string;
  hasRiddleMaster?: boolean;
  riddleMasterName?: string;
}

function fillName(template: string, name: string): string {
  return template.replace(/\{name\}/g, name);
}

/**
 * Curated hilarious Kenyan/East African winner quotes tailored to how the game ended
 * (runaway victory, photo finish, tie, couples sync, or bluffing mastery).
 */
export function buildWinnerQuotes(ctx: WinnerQuoteContext): string[] {
  const lang = normalizeLanguageMix(ctx.languageMix);
  const { champions, runnerUp, mode, hasShengBoss, shengBossName, hasRiddleMaster, riddleMasterName } = ctx;

  if (champions.length === 0) {
    return lang === 'swahili'
      ? ['Hakuna mshindi wa kudumu—mechi ya marudiano ianze sasa hivi!']
      : ['No permanent winners here—immediate rematch demanded!'];
  }

  const isTie = champions.length > 1;
  const topScore = champions[0].score;
  const runnerScore = runnerUp?.score ?? 0;
  const lead = topScore - runnerScore;
  const winnerLabel = isTie
    ? champions.map((c) => c.name).join(' & ')
    : champions[0].name;

  if (lang === 'swahili') {
    const quotes: string[] = [];
    if (isTie) {
      quotes.push(
        fillName('{name} wamekataa kushindana—bili ya meza igawanywe sawa!', winnerLabel),
        fillName('Sare ya mabingwa! {name} wapewe marudiano juu ya nyama choma.', winnerLabel)
      );
    } else if (mode === 'couples') {
      quotes.push(
        fillName('{name} amekuwa makini muda wote. Mwenzake achukue notes!', winnerLabel),
        fillName('Ushindi mtamu kwa {name}. Leo mtu analipa chapo bila malalamiko.', winnerLabel)
      );
    } else if (lead >= 400) {
      quotes.push(
        fillName('{name} hakuja kucheza—alikuja kukusanya kodi na kikombe chote!', winnerLabel),
        fillName('Angalieni simu ya {name}, huenda alikuwa na marking scheme ya KNEC.', winnerLabel),
        fillName('Kwa ushindi huu, {name} anastahili chai na mandazi ya bure wiki nzima.', winnerLabel)
      );
    } else {
      quotes.push(
        fillName('{name} amenusurika kwa bahati ya mtende na bao la dakika ya mwisho!', winnerLabel),
        fillName('Ushindi wa nusu samosa! {name} achukue taji kabla kura hazijahesabiwa tena.', winnerLabel)
      );
    }

    if (hasShengBoss && shengBossName) {
      quotes.push(
        fillName('{name} alidanganya kwa Sheng laini hadi mwalimu mwenyewe akakubali.', shengBossName)
      );
    }
    if (hasRiddleMaster && riddleMasterName) {
      quotes.push(
        fillName('Mtaalamu wa vitendawili {name} alifungua kila fumbo kama M-Pesa PIN.', riddleMasterName)
      );
    }
    quotes.push(
      fillName('{name} amesema msitafute visingizio kwenye group chat—mechi ya marudiano iko wazi!', winnerLabel)
    );
    return quotes;
  }

  const quotes: string[] = [];
  if (isTie) {
    quotes.push(
      fillName('{name} refused to let each other lose. Split the bill equally!', winnerLabel),
      fillName('Deadlock at the top! {name} owe the table a nyama choma rematch.', winnerLabel)
    );
  } else if (mode === 'couples') {
    quotes.push(
      fillName('{name} was paying attention all along. Take notes!', winnerLabel),
      fillName('Official bragging rights go to {name}. Winner picks tonight’s takeout.', winnerLabel)
    );
  } else if (lead >= 400) {
    quotes.push(
      fillName('{name} didn’t come to play—came to collect rent and the whole trophy!', winnerLabel),
      fillName('{name} was answering questions like they leaked the KNEC marking scheme.', winnerLabel),
      fillName('Someone check {name}’s phone, they clearly had Wikipedia inside an M-Pesa tab.', winnerLabel),
      fillName('At this point {name} deserves free chapo and smoky for a whole week.', winnerLabel)
    );
  } else if (topScore === 0) {
    quotes.push(
      fillName('Zero points across the board—everyone strictly came for vibes and drinks!', winnerLabel)
    );
  } else {
    quotes.push(
      fillName('Photo finish! {name} stole the crown by half a samosa.', winnerLabel),
      fillName('{name} survived strictly on vibes and a last-second comeback—recount demanded!', winnerLabel)
    );
  }

  if (hasShengBoss && shengBossName) {
    quotes.push(
      fillName('{name} bluffed so smoothly in Sheng that even the dictionary apologized.', shengBossName)
    );
  }
  if (hasRiddleMaster && riddleMasterName) {
    quotes.push(
      fillName('Kitendawili menace {name} unlocked every riddle before anyone finished shouting Tega!', riddleMasterName)
    );
  }

  quotes.push(
    fillName('No excuses in the WhatsApp group tonight—{name} brought receipts!', winnerLabel)
  );
  return quotes;
}

export interface WhatsAppSummaryOptions {
  roomCode: string;
  mode: PlayMode;
  players: PlayerPublic[];
  quote: string;
  languageMix?: LanguageMix;
  shareUrl?: string;
}

/**
 * Formats a WhatsApp-ready score summary + winner quote with bold/italic WhatsApp markdown.
 */
export function formatWhatsAppSummaryText({
  roomCode,
  mode,
  players,
  quote,
  languageMix,
  shareUrl,
}: WhatsAppSummaryOptions): string {
  const lang = normalizeLanguageMix(languageMix);
  const { champions, sorted, ranks, awards } = computeAwards(players);

  const modeLabel =
    mode === 'couples'
      ? lang === 'swahili'
        ? 'Usiku wa Wawili'
        : 'Couples Night'
      : mode === 'big_room'
      ? lang === 'swahili'
        ? 'Ukumbi Mkubwa'
        : 'Big Room Night'
      : lang === 'swahili'
      ? 'Marafiki'
      : 'Squad Night';

  const headline = championHeadline(
    champions,
    lang === 'swahili' ? 'ameshinda taji!' : 'takes the crown!'
  );
  const ptsUnit = lang === 'swahili' ? 'alama' : 'pts';

  const lines: string[] = [
    `*${BRAND_NAME.toUpperCase()} · ${modeLabel.toUpperCase()}*`,
    `${lang === 'swahili' ? 'Chumba' : 'Room'} ${roomCode} · ${players.length} ${
      lang === 'swahili' ? 'wachezaji' : 'players'
    }`,
    '',
    `🏆 *${headline}*`,
  ];

  const cleanQuote = quote.trim();
  if (cleanQuote) {
    lines.push(`_"${cleanQuote}"_`);
  }

  lines.push('', `*${lang === 'swahili' ? 'MSIMAMO WA MWISHO' : 'FINAL STANDINGS'}*`);
  sorted.slice(0, 8).forEach((p, idx) => {
    const medal = ranks[idx] === 1 ? '🥇' : ranks[idx] === 2 ? '🥈' : ranks[idx] === 3 ? '🥉' : `${ranks[idx]}.`;
    lines.push(`${medal} ${p.name} — ${p.score.toLocaleString()} ${ptsUnit}`);
  });

  if (awards.length > 0) {
    lines.push('', `*${lang === 'swahili' ? 'TUZO MAALUM' : 'SPECIAL AWARDS'}*`);
    awards.forEach((aw) => {
      lines.push(`• ${aw.title}: ${aw.name} (${aw.detail})`);
    });
  }

  if (shareUrl) {
    lines.push(
      '',
      `${lang === 'swahili' ? 'Cheza nasi:' : 'Challenge the group:'} ${shareUrl}`
    );
  }

  return lines.join('\n');
}

export function buildWhatsAppChatHref(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}
