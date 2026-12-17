import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  MessageCircle,
  Pencil,
  RefreshCw,
  Share2,
  X,
} from 'lucide-react';
import { AvatarMark, renderAvatarOnCanvas } from './AvatarMark';
import { PodiumIllustration } from './art/PodiumIllustration';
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

export interface EarnedAward {
  key: 'riddle' | 'sheng' | 'fastest';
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

  return { champion, champions, riddleMaster, shengBoss, fastest, sorted, ranks, awards };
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
  ctx.fillStyle = '#13110F';
  ctx.fillRect(0, 0, 1080, 1920);

  // Subtle geometric confetti shapes across top banner
  const confetti = [
    { x: 140, y: 120, r: 10, c: '#E09F3E' },
    { x: 860, y: 110, r: 12, c: '#2D936C' },
    { x: 960, y: 210, r: 9, c: '#F26419' },
    { x: 760, y: 260, r: 8, c: '#1B9AAA' },
    { x: 940, y: 340, r: 11, c: '#E09F3E' },
  ];
  confetti.forEach((dot) => {
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
    ctx.fillStyle = dot.c;
    ctx.fill();
  });

  // Kitenge border accent bars top & bottom
  ctx.fillStyle = '#E09F3E';
  ctx.fillRect(64, 72, 952, 10);
  ctx.fillStyle = '#2D936C';
  ctx.fillRect(64, 84, 476, 6);
  ctx.fillStyle = '#F26419';
  ctx.fillRect(540, 84, 476, 6);
  ctx.fillStyle = '#E09F3E';
  ctx.fillRect(64, 1824, 952, 10);

  // Header
  ctx.fillStyle = '#E09F3E';
  ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('TOUCH GRASS · EAST AFRICAN GAME NIGHT', 64, 150);

  ctx.fillStyle = '#F6F2EA';
  ctx.font = '800 72px "Bricolage Grotesque", sans-serif';
  ctx.fillText(
    mode === 'couples'
      ? isSwahili
        ? 'Matokeo ya Wawili'
        : 'Couples Sync Recap'
      : isSwahili
      ? 'Muhtasari wa Meza'
      : 'Squad Night Recap',
    64,
    240
  );

  ctx.fillStyle = '#A89F91';
  ctx.font = '500 28px "JetBrains Mono", monospace';
  ctx.fillText(`ROOM ${roomCode} · ${players.length} PLAYERS`, 64, 294);

  // Illustrated 1st / 2nd / 3rd Podium + Winner Avatar
  ctx.fillStyle = '#1B1815';
  ctx.fillRect(64, 330, 952, 316);
  ctx.strokeStyle = 'rgba(224,159,62,0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(64, 330, 952, 316);

  const p1 = sorted[0];
  const p2 = sorted[1];
  const p3 = sorted[2];

  // 2nd place pedestal
  if (p2) {
    renderAvatarOnCanvas(ctx, p2.avatarId, 240, 424, 40);
    ctx.fillStyle = '#F6F2EA';
    ctx.font = '700 27px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p2.name.slice(0, 12), 240, 492);
  }
  ctx.fillStyle = '#1B9AAA';
  ctx.fillRect(140, 514, 200, 108);
  ctx.fillStyle = '#F6F2EA';
  ctx.font = '800 42px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('2', 240, 584);

  // 1st place pedestal + champion avatar
  if (p1) {
    renderAvatarOnCanvas(ctx, p1.avatarId, 540, 394, 52);
    ctx.fillStyle = '#E09F3E';
    ctx.font = '800 32px "Bricolage Grotesque", sans-serif';
    ctx.fillText(p1.name.slice(0, 14), 540, 470);
    ctx.fillStyle = '#2D936C';
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillText(`${p1.score} ${isSwahili ? 'ALAMA' : 'PTS'}`, 540, 500);
  }
  ctx.fillStyle = '#E09F3E';
  ctx.fillRect(420, 514, 240, 132);
  ctx.fillStyle = '#13110F';
  ctx.font = '800 50px "JetBrains Mono", monospace';
  ctx.fillText('1', 540, 594);

  // 3rd place pedestal
  if (p3) {
    renderAvatarOnCanvas(ctx, p3.avatarId, 840, 444, 36);
    ctx.fillStyle = '#F6F2EA';
    ctx.font = '700 25px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(p3.name.slice(0, 12), 840, 500);
  }
  ctx.fillStyle = '#F26419';
  ctx.fillRect(740, 540, 200, 82);
  ctx.fillStyle = '#13110F';
  ctx.font = '800 38px "JetBrains Mono", monospace';
  ctx.fillText('3', 840, 596);

  ctx.textAlign = 'left';

  // Hilarious Winner Quote Panel
  const cleanQuote = quote.trim();
  let cursorY = 674;
  if (cleanQuote) {
    ctx.fillStyle = '#201D1A';
    ctx.fillRect(64, cursorY, 952, 152);
    ctx.strokeStyle = 'rgba(45,147,108,0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(64, cursorY, 952, 152);

    ctx.fillStyle = '#2D936C';
    ctx.font = '700 21px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(isSwahili ? 'KAULI YA MSHINDI' : 'WINNER QUOTE', 96, cursorY + 38);

    ctx.fillStyle = '#F6F2EA';
    ctx.font = 'italic 600 29px "Plus Jakarta Sans", sans-serif';
    const quoteLines = wrapCanvasLines(ctx, `“${cleanQuote}”`, 884, 2);
    quoteLines.forEach((line, idx) => {
      ctx.fillText(line, 96, cursorY + 84 + idx * 40);
    });
    cursorY += 178;
  }

  // Awards
  earnedAwards.forEach((aw, i) => {
    const y = cursorY + i * 138;
    ctx.fillStyle = '#201D1A';
    ctx.fillRect(64, y, 952, 118);
    ctx.fillStyle = '#A89F91';
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(aw.title.toUpperCase(), 100, y + 42);
    ctx.fillStyle = '#F6F2EA';
    ctx.font = '700 38px "Bricolage Grotesque", sans-serif';
    ctx.fillText(aw.name, 100, y + 90);
    ctx.fillStyle = '#E09F3E';
    ctx.font = '500 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(aw.detail, 540, y + 86);
  });

  // Top Leaderboard
  const standingsStartY = cursorY + earnedAwards.length * 138 + 38;
  ctx.fillStyle = '#A89F91';
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(isSwahili ? 'MSIMAMO WA MWISHO' : 'FINAL STANDINGS', 64, standingsStartY);

  sorted.slice(0, 5).forEach((p, idx) => {
    const y = standingsStartY + 54 + idx * 78;
    if (y > 1720) return;
    ctx.fillStyle = '#F6F2EA';
    ctx.font = '600 34px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`${ranks[idx]}. ${p.name}`, 64, y);
    ctx.fillStyle = '#E09F3E';
    ctx.font = '700 34px "JetBrains Mono", monospace';
    ctx.fillText(`${p.score} ${isSwahili ? 'alama' : 'pts'}`, 780, y);
  });

  ctx.fillStyle = '#A89F91';
  ctx.font = '500 25px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Play live on TV & phone browsers — Touch Grass', 64, 1775);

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
          title: `Touch Grass · ${champion?.name ?? 'Game Night'} Recap`,
          text: summaryText,
        });
      } else if (typeof navigator.share === 'function') {
        await navigator.share({
          title: `Touch Grass · ${champion?.name ?? 'Game Night'} Recap`,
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Share Game Recap & Winner Quote"
    >
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto bg-[#201d1a] border border-[#f6f2ea]/15 rounded-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#f6f2ea]/10">
          <h3 className="text-lg font-bold text-[#f6f2ea]">
            {isSwahili ? 'Shiriki Matokeo WhatsApp' : 'Share Score Card & Quote'}
          </h3>
          <button
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#a89f91] hover:text-[#f6f2ea] hover:bg-[#2a2622] transition-colors"
            aria-label="Close recap"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <PodiumIllustration players={players} />

          {/* Score Summary Card Preview */}
          <div className="bg-[#13110f] border border-[#e09f3e]/30 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between text-xs text-[#a89f91]">
              <span>Touch Grass</span>
              <span className="font-mono-tabular">
                {isSwahili ? `Chumba ${roomCode}` : `Room ${roomCode}`} · {players.length}{' '}
                {isSwahili ? 'wachezaji' : 'players'}
              </span>
            </div>

            {champion && (
              <div className="flex items-center gap-3.5">
                <AvatarMark avatarId={champion.avatarId} size={48} />
                <div className="min-w-0">
                  <p className="text-xs text-[#e09f3e] font-semibold">
                    {isSwahili ? 'Bingwa wa Meza' : 'Crowned Champion'}
                  </p>
                  <p className="text-2xl font-bold font-display text-[#f6f2ea] truncate">
                    {championHeadline(
                      champions,
                      isSwahili ? 'ameshinda taji!' : 'takes the crown!'
                    )}
                  </p>
                  <p className="text-sm font-mono-tabular text-[#2d936c] font-semibold">
                    {champion.score.toLocaleString()} {isSwahili ? 'alama' : 'pts'}
                  </p>
                </div>
              </div>
            )}

            {/* Hilarious Winner Quote Picker & Inline Editor */}
            <div className="pt-3 border-t border-[#f6f2ea]/10 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#2d936c]">
                  {isSwahili ? 'Kauli ya Mshindi' : 'Winner Quote for the Group'}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleShuffleQuote}
                    className="min-h-[34px] px-2.5 rounded-lg bg-[#201d1a] border border-[#f6f2ea]/10 text-xs font-medium text-[#a89f91] hover:text-[#f6f2ea] flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <RefreshCw className="w-3 h-3 text-[#e09f3e]" />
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
                    className="min-h-[34px] px-2.5 rounded-lg bg-[#201d1a] border border-[#f6f2ea]/10 text-xs font-medium text-[#a89f91] hover:text-[#f6f2ea] flex items-center gap-1 whitespace-nowrap"
                  >
                    {editingQuote ? (
                      <>
                        <Check className="w-3 h-3 text-[#2d936c]" />
                        {isSwahili ? 'Sawa' : 'Done'}
                      </>
                    ) : (
                      <>
                        <Pencil className="w-3 h-3 text-[#e09f3e]" />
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
                  className="w-full p-2.5 rounded-lg bg-[#201d1a] border border-[#e09f3e]/50 text-sm text-[#f6f2ea] focus:outline-none focus:border-[#e09f3e]"
                />
              ) : (
                <p className="text-sm italic text-[#f6f2ea] leading-relaxed">
                  “{activeQuote}”
                </p>
              )}
            </div>

            <div className="kanga-divider" />

            {/* Compact Standings Preview */}
            <div className="space-y-1.5 text-sm">
              {sorted.slice(0, 4).map((p, idx) => (
                <div key={p.id} className="flex items-center justify-between gap-2">
                  <span className="text-[#f6f2ea] truncate">
                    <span className="font-mono-tabular text-[#e09f3e] mr-2">#{ranks[idx]}</span>
                    {p.name}
                  </span>
                  <span className="font-mono-tabular font-semibold text-[#a89f91] shrink-0">
                    {p.score.toLocaleString()} {isSwahili ? 'alama' : 'pts'}
                  </span>
                </div>
              ))}
            </div>

            {earnedAwards.length > 0 && (
              <div className="pt-2 border-t border-[#f6f2ea]/10 grid grid-cols-1 gap-1.5 text-xs">
                {earnedAwards.map((aw) => (
                  <div key={aw.key} className="flex items-center justify-between gap-2">
                    <span className="text-[#a89f91]">{aw.title}</span>
                    <span className="font-semibold text-[#f6f2ea] truncate">{aw.name}</span>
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
              className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#2d936c] text-[#f6f2ea] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#36a87d] transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              {isSwahili ? 'Tuma kwa Kundi la WhatsApp' : 'Send Score & Quote to WhatsApp'}
            </a>

            {canUseNativeShare && (
              <button
                type="button"
                onClick={handleShareImageCard}
                disabled={sharingImage}
                className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#e09f3e] text-[#13110f] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#ebb156] transition-colors whitespace-nowrap disabled:opacity-60"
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
                className="min-h-[44px] px-3 py-2.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs font-semibold text-[#f6f2ea] hover:border-[#e09f3e]/50 flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#2d936c]" />
                    {isSwahili ? 'Imenakiliwa!' : 'Copied!'}
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#e09f3e]" />
                    {isSwahili ? 'Nakili Ujumbe' : 'Copy Summary'}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadPng}
                className="min-h-[44px] px-3 py-2.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs font-semibold text-[#f6f2ea] hover:border-[#e09f3e]/50 flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-[#e09f3e]" />
                {isSwahili ? 'Pakua Picha PNG' : 'Save Card PNG'}
              </button>
            </div>

            {shareHint && <p className="text-xs text-[#e09f3e] text-center">{shareHint}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
