import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  MessageCircle,
  Pencil,
  RefreshCw,
  Share2,
  X,
} from './icons';
import { AvatarMark, preloadAvatars, renderAvatarOnCanvas } from './AvatarMark';
import { BRAND_NAME } from '../shared/brand';
import { drawLogo } from '../lib/drawLogo';
import { BrandLogo } from './BrandMark';
import { PodiumIllustration } from './art/PodiumIllustration';
import { podiumPlaces } from '../shared/podium';
import {
  buildWhatsAppChatHref,
  buildWinnerQuotes,
  formatWhatsAppSummaryText,
} from '../lib/whatsappShare';
import {
  normalizeLanguageMix,
  type LanguageMix,
  type PlayMode,
  type PlayerPublic,
} from '../shared/types';

interface RecapCardModalProps {
  open: boolean;
  onClose: () => void;
  roomCode: string;
  mode: PlayMode;
  players: PlayerPublic[];
  languageMix?: LanguageMix;
}

/** Three fit side by side on the TV. */
const MAX_AWARDS = 3;

export interface EarnedAward {
  key: 'rounds' | 'riddle' | 'sheng' | 'fastest' | 'partner';
  title: string;
  name: string;
  detail: string;
}

/**
 * Final standings and awards. An award appears only if someone actually earned it
 * (for example "Riddle Master" needs at least one riddle solved), and players tied on
 * points share a rank (600, 600, 400 is 1st, 1st, 3rd).
 */
export function computeAwards(players: PlayerPublic[]) {
  const sorted = [...players].sort((a, b) => b.score - a.score);
  const ranks = sorted.map((p) => 1 + sorted.filter((o) => o.score > p.score).length);
  const champions = sorted.filter((p) => p.score === sorted[0]?.score);
  const champion = sorted[0];

  const topRiddle = [...players].sort(
    (a, b) => b.stats.riddlesSolved - a.stats.riddlesSolved || b.score - a.score
  )[0];
  const riddleMaster = topRiddle && topRiddle.stats.riddlesSolved > 0 ? topRiddle : undefined;

  const topSheng = [...players].sort(
    (a, b) => b.stats.bluffsFooled - a.stats.bluffsFooled || b.stats.correctCount - a.stats.correctCount
  )[0];
  const shengBoss = topSheng && topSheng.stats.bluffsFooled > 0 ? topSheng : undefined;

  const fastest = [...players]
    .filter((p) => p.stats.fastestAnswerMs !== null)
    .sort((a, b) => (a.stats.fastestAnswerMs ?? 99999) - (b.stats.fastestAnswerMs ?? 99999))[0];

  const awards: EarnedAward[] = [];
  // Couples: how well each one knows the other comes before everything else.
  if (players.length === 2) {
    for (const [i, p] of players.entries()) {
      const tries = p.stats.partnerGuesses ?? 0;
      if (tries === 0) continue;
      awards.push({
        key: 'partner',
        title: `Knows ${players[1 - i].name}`,
        name: p.name,
        detail: `${p.stats.partnerRight ?? 0} of ${tries} ${tries === 1 ? 'answer' : 'answers'} guessed`,
      });
    }
  }
  // Couples games are played in rounds. Only a clear lead in rounds is worth a mention.
  const byRounds = [...players].sort((a, b) => (b.stats.roundsWon ?? 0) - (a.stats.roundsWon ?? 0));
  const mostRounds = byRounds[0]?.stats.roundsWon ?? 0;
  if (mostRounds > (byRounds[1]?.stats.roundsWon ?? 0)) {
    awards.push({
      key: 'rounds',
      title: 'Most rounds won',
      name: byRounds[0].name,
      detail: `${mostRounds} ${mostRounds === 1 ? 'round' : 'rounds'}`,
    });
  }
  if (riddleMaster) {
    awards.push({
      key: 'riddle',
      title: 'Riddle Master',
      name: riddleMaster.name,
      detail: `${riddleMaster.stats.riddlesSolved} ${riddleMaster.stats.riddlesSolved === 1 ? 'kitendawili' : 'vitendawili'} solved`,
    });
  }
  if (shengBoss) {
    awards.push({
      key: 'sheng',
      title: 'Sheng Boss',
      name: shengBoss.name,
      detail: `${shengBoss.stats.bluffsFooled} ${shengBoss.stats.bluffsFooled === 1 ? 'friend' : 'friends'} fooled`,
    });
  }
  if (fastest && fastest.stats.fastestAnswerMs) {
    awards.push({
      key: 'fastest',
      title: 'Fastest Finger',
      name: fastest.name,
      detail: `${(fastest.stats.fastestAnswerMs / 1000).toFixed(1)}s reaction`,
    });
  }

  return { champion, champions, riddleMaster, shengBoss, fastest, sorted, ranks, awards: awards.slice(0, MAX_AWARDS) };
}

/** "Amina Wins!" or, for a tie on top, "Amina and Otieno tie!" */
export function championHeadline(champions: PlayerPublic[], winSuffix = 'Wins!'): string {
  if (champions.length === 0) return 'Final Podium';
  if (champions.length === 1) return `${champions[0].name} ${winSuffix}`;
  const names = champions.map((c) => c.name);
  const last = names.pop();
  return `${names.join(', ')} and ${last} tie!`;
}

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let lineWords: string[] = [];

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const candidate = [...lineWords, word].join(' ');
    if (ctx.measureText(candidate).width <= maxWidth) {
      lineWords.push(word);
    } else if (lines.length < maxLines - 1) {
      if (lineWords.length > 0) lines.push(lineWords.join(' '));
      lineWords = [word];
    } else {
      let finalLine = [...lineWords, ...words.slice(i)].join(' ');
      while (ctx.measureText(finalLine).width > maxWidth && finalLine.length > 4) {
        finalLine = `${finalLine.slice(0, -4).trim()}...`;
      }
      lines.push(finalLine);
      return lines;
    }
  }
  if (lineWords.length > 0) {
    lines.push(lineWords.join(' '));
  }
  return lines;
}

function renderRecapCanvas({
  roomCode,
  mode,
  players,
  quote,
  languageMix,
}: {
  roomCode: string;
  mode: PlayMode;
  players: PlayerPublic[];
  quote: string;
  languageMix?: LanguageMix;
}): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const { sorted, ranks, awards: earnedAwards } = computeAwards(players);
  const isSwahili = normalizeLanguageMix(languageMix) === 'swahili';

  // Background
  ctx.fillStyle = '#0a1c30';
  ctx.fillRect(0, 0, 1080, 1920);

  // Header
  drawLogo(ctx, 64, 120, 64, 952);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 72px "Archivo", sans-serif';
  ctx.fillText(
    mode === 'couples'
      ? isSwahili
        ? 'Tunajuana kiasi gani'
        : 'How well we know us'
      : isSwahili
      ? 'Muhtasari wa Meza'
      : 'Squad Night Recap',
    64,
    240
  );

  ctx.fillStyle = '#b9c3d3';
  ctx.font = '500 28px "Archivo", sans-serif';
  ctx.fillText(`ROOM ${roomCode} · ${players.length} PLAYERS`, 64, 294);

  // Illustrated 1st / 2nd / 3rd Podium + Winner Avatar
  ctx.fillStyle = '#1f3049';
  ctx.fillRect(64, 330, 952, 316);

  const p1 = sorted[0];
  const p2 = sorted[1];
  const p3 = sorted[2];

  // 2nd place pedestal
  if (p2) {
    renderAvatarOnCanvas(ctx, p2.avatarId, 240, 424, 40);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 27px "Archivo", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p2.name.slice(0, 12), 240, 492);
  }
  // Silver and bronze, the same as the winners' screen.
  ctx.fillStyle = '#d5dbe6';
  ctx.fillRect(140, 514, 200, 132);
  ctx.fillStyle = '#1a1420';
  ctx.font = '800 42px "Archivo", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('2', 240, 584);

  // 1st place pedestal + champion avatar
  if (p1) {
    renderAvatarOnCanvas(ctx, p1.avatarId, 540, 394, 52);
    ctx.fillStyle = '#ff8247';
    ctx.font = '800 32px "Archivo", sans-serif';
    ctx.fillText(p1.name.slice(0, 14), 540, 470);
    ctx.fillStyle = '#86f2bd';
    ctx.font = '700 24px "Archivo", sans-serif';
    ctx.fillText(`${p1.score} ${isSwahili ? 'ALAMA' : 'PTS'}`, 540, 500);
  }
  ctx.fillStyle = '#ff8247';
  ctx.fillRect(420, 514, 240, 132);
  ctx.fillStyle = '#1a1420';
  ctx.font = '800 50px "Archivo", sans-serif';
  ctx.fillText('1', 540, 594);

  // 3rd place pedestal
  if (p3) {
    renderAvatarOnCanvas(ctx, p3.avatarId, 840, 444, 36);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 25px "Archivo", sans-serif';
    ctx.fillText(p3.name.slice(0, 12), 840, 500);
  }
  ctx.fillStyle = '#a9b4c9';
  ctx.fillRect(740, 540, 200, 106);
  ctx.fillStyle = '#1a1420';
  ctx.font = '800 38px "Archivo", sans-serif';
  ctx.fillText('3', 840, 596);

  ctx.textAlign = 'left';

  // Hilarious Winner Quote Panel
  const cleanQuote = quote.trim();
  let cursorY = 674;
  if (cleanQuote) {
    ctx.fillStyle = '#1f3049';
    ctx.fillRect(64, cursorY, 952, 152);

    ctx.fillStyle = '#86f2bd';
    ctx.font = '700 21px "Archivo", sans-serif';
    ctx.fillText(isSwahili ? 'KAULI YA MSHINDI' : 'WINNER QUOTE', 96, cursorY + 38);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 600 29px "Archivo", sans-serif';
    const quoteLines = wrapCanvasLines(ctx, `“${cleanQuote}”`, 884, 2);
    quoteLines.forEach((line, idx) => {
      ctx.fillText(line, 96, cursorY + 84 + idx * 40);
    });
    cursorY += 178;
  }

  // Awards
  earnedAwards.forEach((aw, i) => {
    const y = cursorY + i * 138;
    ctx.fillStyle = '#1f3049';
    ctx.fillRect(64, y, 952, 118);
    ctx.fillStyle = '#b9c3d3';
    ctx.font = '600 22px "Archivo", sans-serif';
    ctx.fillText(aw.title.toUpperCase(), 100, y + 42);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 38px "Archivo", sans-serif';
    ctx.fillText(aw.name, 100, y + 90);
    ctx.fillStyle = '#ff8247';
    ctx.font = '500 26px "Archivo", sans-serif';
    ctx.fillText(aw.detail, 540, y + 86);
  });

  // Top Leaderboard
  const standingsStartY = cursorY + earnedAwards.length * 138 + 38;
  ctx.fillStyle = '#b9c3d3';
  ctx.font = '600 24px "Archivo", sans-serif';
  ctx.fillText(isSwahili ? 'MSIMAMO WA MWISHO' : 'FINAL STANDINGS', 64, standingsStartY);

  sorted.slice(0, 5).forEach((p, idx) => {
    const y = standingsStartY + 54 + idx * 78;
    if (y > 1720) return;
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 34px "Archivo", sans-serif';
    ctx.fillText(`${ranks[idx]}. ${p.name}`, 64, y);
    ctx.fillStyle = '#ff8247';
    ctx.font = '700 34px "Archivo", sans-serif';
    ctx.fillText(`${p.score} ${isSwahili ? 'alama' : 'pts'}`, 780, y);
  });

  ctx.fillStyle = '#b9c3d3';
  ctx.font = '500 28px "Archivo", sans-serif';
  ctx.fillText(isSwahili ? 'Cheza kwenye TV na simu yoyote' : 'Play it on any TV and phone', 64, 1782);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 44px "Archivo", sans-serif';
  while (ctx.measureText(window.location.host).width > 952) {
    ctx.font = `800 ${parseInt(ctx.font.match(/(\d+)px/)![1], 10) - 2}px "Archivo", sans-serif`;
  }
  ctx.fillText(window.location.host, 64, 1840);

  return canvas;
}

export function RecapCardModal({
  open,
  onClose,
  roomCode,
  mode,
  players,
  languageMix,
}: RecapCardModalProps) {
  const { champion, champions, riddleMaster, shengBoss, sorted, ranks, awards: earnedAwards } =
    useMemo(() => computeAwards(players), [players]);

  const quotes = useMemo(
    () =>
      buildWinnerQuotes({
        champions,
        runnerUp: sorted.find((p) => p.score < (champions[0]?.score ?? 0)),
        mode,
        languageMix,
        hasShengBoss: Boolean(shengBoss),
        shengBossName: shengBoss?.name,
        hasRiddleMaster: Boolean(riddleMaster),
        riddleMasterName: riddleMaster?.name,
      }),
    [champions, sorted, mode, languageMix, shengBoss, riddleMaster]
  );

  const [quoteIdx, setQuoteIdx] = useState(0);
  const [customQuote, setCustomQuote] = useState<string | null>(null);
  const [editingQuote, setEditingQuote] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sharingImage, setSharingImage] = useState(false);
  const [shareHint, setShareHint] = useState<string | null>(null);

  useEffect(() => {
    if (open) void preloadAvatars(players.map((p) => p.avatarId));
  }, [open, players]);

  if (!open) return null;

  const isSwahili = normalizeLanguageMix(languageMix) === 'swahili';
  const activeQuote = (customQuote ?? quotes[quoteIdx % quotes.length] ?? '').trim();
  const shareOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const summaryText = formatWhatsAppSummaryText({
    roomCode,
    mode,
    players,
    quote: activeQuote,
    languageMix,
    shareUrl: shareOrigin || undefined,
  });
  const whatsappHref = buildWhatsAppChatHref(summaryText);

  const canUseNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleShuffleQuote = () => {
    setCustomQuote(null);
    setEditingQuote(false);
    setQuoteIdx((prev) => (prev + 1) % Math.max(1, quotes.length));
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      setShareHint(null);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setShareHint(
        isSwahili
          ? 'Imeshindwa kunakili kiotomatiki—tumia kitufe cha WhatsApp hapa juu.'
          : 'Could not copy automatically—use the WhatsApp button above.'
      );
    }
  };

  const handleDownloadPng = () => {
    const canvas = renderRecapCanvas({
      roomCode,
      mode,
      players,
      quote: activeQuote,
      languageMix,
    });
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `touch-grass-recap-${roomCode}.png`;
    link.href = url;
    link.click();
  };

  const handleShareImageCard = async () => {
    const canvas = renderRecapCanvas({
      roomCode,
      mode,
      players,
      quote: activeQuote,
      languageMix,
    });
    if (!canvas) return;

    setSharingImage(true);
    setShareHint(null);
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
      if (!blob) throw new Error('Image export unavailable.');
      const file = new File([blob], `touch-grass-recap-${roomCode}.png`, {
        type: 'image/png',
      });

      const navWithShare = navigator as Navigator & {
        canShare?: (data: ShareData) => boolean;
      };

      if (navWithShare.canShare && navWithShare.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `${BRAND_NAME} · ${champion?.name ?? 'Game'} results`,
          text: summaryText,
        });
      } else if (typeof navigator.share === 'function') {
        await navigator.share({
          title: `${BRAND_NAME} · ${champion?.name ?? 'Game'} results`,
          text: summaryText,
        });
      } else {
        handleDownloadPng();
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      handleDownloadPng();
      setShareHint(
        isSwahili
          ? 'Picha imepakuliwa—itume moja kwa moja kwenye kundi lenu la WhatsApp.'
          : 'Card PNG saved—drop it right into your WhatsApp group chat!'
      );
    } finally {
      setSharingImage(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Share Game Recap & Winner Quote"
    >
      <div className="w-full max-w-md max-h-[92dvh] flex flex-col bg-panel rounded-2xl">
        {/* Stays put while the rest scrolls, so the way out is always on screen. */}
        <div className="shrink-0 flex items-center justify-between px-5 py-4 border-b border-fg/10">
          <h3 className="text-lg font-bold text-fg">
            {isSwahili ? 'Shiriki Matokeo WhatsApp' : 'Share Score Card & Quote'}
          </h3>
          <button
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-muted hover:text-fg hover:bg-raised transition-colors"
            aria-label="Close recap"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="min-h-0 overflow-y-auto p-5 space-y-5">
          <PodiumIllustration places={podiumPlaces(players)} sw={isSwahili} />

          {/* Score Summary Card Preview */}
          <div className="bg-well border border-accent/30 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between text-xs text-muted">
              <BrandLogo size="sm" />
              <span className="font-mono-tabular">
                {isSwahili ? `Chumba ${roomCode}` : `Room ${roomCode}`} · {players.length}{' '}
                {isSwahili ? 'wachezaji' : 'players'}
              </span>
            </div>

            {champion && (
              <div className="flex items-center gap-3.5">
                <AvatarMark avatarId={champion.avatarId} size={48} />
                <div className="min-w-0">
                  <p className="text-xs text-accent font-semibold">
                    {isSwahili ? 'Bingwa wa Meza' : 'Crowned Champion'}
                  </p>
                  <p className="text-2xl font-display text-fg truncate">
                    {championHeadline(
                      champions,
                      isSwahili ? 'ameshinda taji!' : 'takes the crown!'
                    )}
                  </p>
                  <p className="text-sm font-mono-tabular text-good font-semibold">
                    {champion.score.toLocaleString()} {isSwahili ? 'alama' : 'pts'}
                  </p>
                </div>
              </div>
            )}

            {/* Hilarious Winner Quote Picker & Inline Editor */}
            <div className="pt-3 border-t border-fg/10 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-good">
                  {isSwahili ? 'Kauli ya Mshindi' : 'Winner Quote for the Group'}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleShuffleQuote}
                    className="min-h-[34px] px-2.5 rounded-lg bg-panel text-xs font-medium text-muted hover:text-fg flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <RefreshCw className="w-3 h-3 text-accent" />
                    {isSwahili ? 'Nyingine' : 'Next Quote'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!editingQuote && customQuote === null) {
                        setCustomQuote(activeQuote);
                      }
                      setEditingQuote((e) => !e);
                    }}
                    className="min-h-[34px] px-2.5 rounded-lg bg-panel text-xs font-medium text-muted hover:text-fg flex items-center gap-1 whitespace-nowrap"
                  >
                    {editingQuote ? (
                      <>
                        <Check className="w-3 h-3 text-good" />
                        {isSwahili ? 'Sawa' : 'Done'}
                      </>
                    ) : (
                      <>
                        <Pencil className="w-3 h-3 text-accent" />
                        {isSwahili ? 'Hariri' : 'Edit'}
                      </>
                    )}
                  </button>
                </div>
              </div>

              {editingQuote ? (
                <textarea
                  rows={2}
                  maxLength={140}
                  value={customQuote ?? activeQuote}
                  onChange={(e) => setCustomQuote(e.target.value)}
                  placeholder={
                    isSwahili
                      ? 'Andika utani wa mshindi hapa...'
                      : 'Write your own hilarious winner quote...'
                  }
                  className="w-full p-2.5 rounded-lg bg-panel text-sm text-fg focus:outline-none focus:border-accent"
                />
              ) : (
                <p className="text-sm italic text-fg leading-relaxed">
                  “{activeQuote}”
                </p>
              )}
            </div>


            {/* Compact Standings Preview */}
            <div className="space-y-1.5 text-sm">
              {sorted.slice(0, 4).map((p, idx) => (
                <div key={p.id} className="flex items-center justify-between gap-2">
                  <span className="text-fg truncate">
                    <span className="font-mono-tabular text-accent mr-2">#{ranks[idx]}</span>
                    {p.name}
                  </span>
                  <span className="font-mono-tabular font-semibold text-muted shrink-0">
                    {p.score.toLocaleString()} {isSwahili ? 'alama' : 'pts'}
                  </span>
                </div>
              ))}
            </div>

            {earnedAwards.length > 0 && (
              <div className="pt-2 border-t border-fg/10 grid grid-cols-1 gap-1.5 text-xs">
                {earnedAwards.map((aw) => (
                  <div key={aw.key} className="flex items-center justify-between gap-2">
                    <span className="text-muted">{aw.title}</span>
                    <span className="font-semibold text-fg truncate">{aw.name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Direct WhatsApp Group Chat Actions */}
          <div className="space-y-2.5">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-leaf text-paper font-semibold text-sm flex items-center justify-center gap-2 hover:bg-leaf-deep transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              {isSwahili ? 'Tuma kwa Kundi la WhatsApp' : 'Send Score & Quote to WhatsApp'}
            </a>

            {canUseNativeShare && (
              <button
                type="button"
                onClick={handleShareImageCard}
                disabled={sharingImage}
                className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-gold text-ink font-semibold text-sm flex items-center justify-center gap-2 hover:bg-gold-hi transition-colors whitespace-nowrap disabled:opacity-60"
              >
                <Share2 className="w-4 h-4 shrink-0" />
                {sharingImage
                  ? isSwahili
                    ? 'Inatayarisha Picha...'
                    : 'Preparing Image Card...'
                  : isSwahili
                  ? 'Shiriki Kadi ya Picha (WhatsApp)'
                  : 'Share Visual Card to WhatsApp'}
              </button>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleCopySummary}
                className="min-h-[44px] px-3 py-2.5 rounded-xl bg-well border border-fg/15 text-xs font-semibold text-fg hover:border-accent/50 flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-good" />
                    {isSwahili ? 'Imenakiliwa!' : 'Copied!'}
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-accent" />
                    {isSwahili ? 'Nakili Ujumbe' : 'Copy Summary'}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadPng}
                className="min-h-[44px] px-3 py-2.5 rounded-xl bg-well border border-fg/15 text-xs font-semibold text-fg hover:border-accent/50 flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-accent" />
                {isSwahili ? 'Pakua Picha PNG' : 'Save Card PNG'}
              </button>
            </div>

            {shareHint && <p className="text-xs text-accent text-center">{shareHint}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
