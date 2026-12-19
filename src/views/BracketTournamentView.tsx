import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Crown,
  Dices,
  Play,
  RotateCcw,
  Share2,
  Trophy,
  Users,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandMark';
import { CelebrationConfetti } from '../components/CelebrationConfetti';
import { KitengeBackdrop, KitengeBorderStrip } from '../components/art/EastAfricanPatterns';
import { generateEastAfricanNickname } from '../lib/nicknameGenerator';
import { soundFx } from '../lib/soundFx';
import {
  CURATED_DECK,
  formatPromptAnswer,
  formatPromptText,
} from '../shared/decks';
import { PUB_NOSTALGIA_DECK } from '../shared/pubNostalgiaDeck';
import { SPORTS_CLASSICS_DECK } from '../shared/sportsDeck';
import {
  TILE_REVEAL_INITIAL_OPEN,
  buildTileRevealOrder,
} from '../shared/pubNostalgiaArt';
import type { LanguageMix, PromptItem } from '../shared/types';

const TileRevealBoard = lazy(() =>
  import('../components/art/TileRevealBoard').then((m) => ({ default: m.TileRevealBoard }))
);

interface BracketTournamentViewProps {
  onBack: () => void;
}

interface BracketMatch {
  id: string;
  roundIdx: number; // 0 = opener, 1 = semis (if 8) or final (if 4), 2 = final (if 8)
  slotIdx: number;
  teamA: string | null;
  teamB: string | null;
  scoreA: number;
  scoreB: number;
  winner: string | null;
}

interface SavedBracket {
  size: 4 | 8;
  teams: string[];
  matches: BracketMatch[];
  champion: string | null;
}

const STORAGE_KEY = 'tg_bracket_v1';

function buildInitialMatches(teams: string[]): BracketMatch[] {
  const matches: BracketMatch[] = [];
  if (teams.length === 4) {
    matches.push(
      { id: 'r0-0', roundIdx: 0, slotIdx: 0, teamA: teams[0], teamB: teams[1], scoreA: 0, scoreB: 0, winner: null },
      { id: 'r0-1', roundIdx: 0, slotIdx: 1, teamA: teams[2], teamB: teams[3], scoreA: 0, scoreB: 0, winner: null },
      { id: 'r1-0', roundIdx: 1, slotIdx: 0, teamA: null, teamB: null, scoreA: 0, scoreB: 0, winner: null }
    );
  } else {
    for (let i = 0; i < 4; i++) {
      matches.push({
        id: `r0-${i}`,
        roundIdx: 0,
        slotIdx: i,
        teamA: teams[i * 2],
        teamB: teams[i * 2 + 1],
        scoreA: 0,
        scoreB: 0,
        winner: null,
      });
    }
    matches.push(
      { id: 'r1-0', roundIdx: 1, slotIdx: 0, teamA: null, teamB: null, scoreA: 0, scoreB: 0, winner: null },
      { id: 'r1-1', roundIdx: 1, slotIdx: 1, teamA: null, teamB: null, scoreA: 0, scoreB: 0, winner: null },
      { id: 'r2-0', roundIdx: 2, slotIdx: 0, teamA: null, teamB: null, scoreA: 0, scoreB: 0, winner: null }
    );
  }
  return matches;
}

function defaultTeamNames(count: 4 | 8): string[] {
  const used: string[] = [];
  return Array.from({ length: count }, () => {
    const name = generateEastAfricanNickname({ exclude: used });
    used.push(name);
    return name;
  });
}

function loadSavedBracket(): SavedBracket | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedBracket;
    if ((parsed.size === 4 || parsed.size === 8) && Array.isArray(parsed.matches) && parsed.matches.length >= 3) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function buildFaceOffQuestions(): PromptItem[] {
  const pool = [
    ...SPORTS_CLASSICS_DECK,
    ...PUB_NOSTALGIA_DECK.filter((p) => p.tileReveal),
    ...CURATED_DECK.filter((p) => p.format === 'sheng_bluff' || p.format === 'kcpe_revenge'),
  ];
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 3);
}

export function BracketTournamentView({ onBack }: BracketTournamentViewProps) {
  const [languageMix, setLanguageMix] = useState<LanguageMix>('english');
  const [saved, setSaved] = useState<SavedBracket | null>(() => loadSavedBracket());
  const [size, setSize] = useState<4 | 8>(saved?.size ?? 4);
  const [draftTeams, setDraftTeams] = useState<string[]>(() => saved?.teams ?? defaultTeamNames(4));

  const [activeMatchId, setActiveMatchId] = useState<string | null>(null);
  const [faceOffQuestions, setFaceOffQuestions] = useState<PromptItem[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [answerShown, setAnswerShown] = useState(false);
  const [scoreA, setScoreA] = useState(0);
  const [scoreB, setScoreB] = useState(0);
  const [revealedTiles, setRevealedTiles] = useState<number[]>([]);

  useEffect(() => {
    try {
      if (saved) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
      else window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage quota errors
    }
  }, [saved]);

  const activeMatch = useMemo(
    () => saved?.matches.find((m) => m.id === activeMatchId) ?? null,
    [saved, activeMatchId]
  );
  const currentPrompt = faceOffQuestions[qIdx] ?? null;
  const isTileReveal = Boolean(currentPrompt?.tileReveal && currentPrompt?.nostalgiaArtId);
  const tileOrder = useMemo(
    () => (currentPrompt && isTileReveal ? buildTileRevealOrder(`br-${activeMatchId}-${currentPrompt.id}`) : []),
    [activeMatchId, currentPrompt, isTileReveal]
  );

  useEffect(() => {
    if (!currentPrompt || !isTileReveal) {
      setRevealedTiles([]);
      return;
    }
    setRevealedTiles(tileOrder.slice(0, TILE_REVEAL_INITIAL_OPEN));
  }, [currentPrompt, isTileReveal, tileOrder]);

  const handleResize = (nextSize: 4 | 8) => {
    setSize(nextSize);
    setDraftTeams((prev) => {
      if (prev.length === nextSize) return prev;
      if (prev.length > nextSize) return prev.slice(0, nextSize);
      const extras: string[] = [...prev];
      while (extras.length < nextSize) {
        extras.push(generateEastAfricanNickname({ exclude: extras }));
      }
      return extras;
    });
    soundFx.playTap();
  };

  const handleStartBracket = () => {
    const cleanTeams = draftTeams.map((t, i) => t.trim().slice(0, 18) || `Team ${i + 1}`);
    const next: SavedBracket = {
      size,
      teams: cleanTeams,
      matches: buildInitialMatches(cleanTeams),
      champion: null,
    };
    setSaved(next);
    soundFx.playHornHype();
  };

  const handleResetBracket = () => {
    setSaved(null);
    setActiveMatchId(null);
    setDraftTeams(defaultTeamNames(size));
    soundFx.playTap();
  };

  const openMatch = (match: BracketMatch) => {
    if (!match.teamA || !match.teamB || match.winner) return;
    setActiveMatchId(match.id);
    setFaceOffQuestions(buildFaceOffQuestions());
    setQIdx(0);
    setAnswerShown(false);
    setScoreA(0);
    setScoreB(0);
    soundFx.playTransition();
  };

  const crownMatchWinner = (winnerName: string) => {
    if (!saved || !activeMatch) return;
    const totalRounds = saved.size === 4 ? 2 : 3;
    const updatedMatches = saved.matches.map((m) => ({ ...m }));
    const target = updatedMatches.find((m) => m.id === activeMatch.id);
    if (!target) return;
    target.scoreA = scoreA;
    target.scoreB = scoreB;
    target.winner = winnerName;

    let champion: string | null = saved.champion;
    if (target.roundIdx + 1 >= totalRounds) {
      champion = winnerName;
      soundFx.playCrowdCheer();
    } else {
      const nextRoundIdx = target.roundIdx + 1;
      const nextSlotIdx = Math.floor(target.slotIdx / 2);
      const nextMatch = updatedMatches.find(
        (m) => m.roundIdx === nextRoundIdx && m.slotIdx === nextSlotIdx
      );
      if (nextMatch) {
        if (target.slotIdx % 2 === 0) nextMatch.teamA = winnerName;
        else nextMatch.teamB = winnerName;
      }
      soundFx.playScoreboardFanfare();
    }

    setSaved({ ...saved, matches: updatedMatches, champion });
    setActiveMatchId(null);
  };

  const roundLabels =
    saved?.size === 8 ? ['Quarterfinals', 'Semifinals', 'Grand Final'] : ['Semifinals', 'Grand Final'];

  const waBracketText = saved?.champion
    ? [
        `🏆 *TOUCH GRASS · PUB NIGHT BRACKET*`,
        `Champion: *${saved.champion}*`,
        `Format: ${saved.size}-Team Knockout`,
        ``,
        `Run your own pub tournament: ${window.location.origin}/brackets`,
      ].join('\n')
    : '';

  return (
    <div className="min-h-screen bg-[#13110f] text-[#f6f2ea] relative flex flex-col">
      <div className="fixed inset-0 pointer-events-none z-0">
        <KitengeBackdrop opacity={0.045} />
      </div>

      <header className="relative z-10 sticky top-0 bg-[#13110f]/90 backdrop-blur-md border-b border-[#f6f2ea]/10">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#201d1a] border border-[#f6f2ea]/10 text-[#a89f91] hover:text-[#f6f2ea]"
              aria-label="Back to home"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <BrandLogo size="sm" />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLanguageMix((l) => (l === 'english' ? 'swahili' : 'english'))}
              className="min-h-[40px] px-3 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/15 text-xs font-semibold text-[#e09f3e]"
            >
              {languageMix === 'english' ? 'SW' : 'EN'}
            </button>
            {saved && (
              <button
                type="button"
                onClick={handleResetBracket}
                className="min-h-[40px] px-3 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/15 text-xs font-semibold text-[#a89f91] hover:text-[#f6f2ea] flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                New
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-4 py-6 sm:py-8 space-y-6">
        {!saved && (
          <div className="max-w-2xl mx-auto space-y-6">
            <KitengeBorderStrip className="rounded-full overflow-hidden" />
            <div className="text-center space-y-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.2em] text-[#e09f3e]">
                <Trophy className="w-3.5 h-3.5" />
                Pub Night Tournament
              </p>
              <h1 className="text-3xl sm:text-5xl font-extrabold font-display tracking-tight">
                Team Knockout Bracket
              </h1>
              <p className="text-sm sm:text-base text-[#a89f91]">
                Set up 4 or 8 tables, face off head-to-head on 3 rapid questions per match, and crown the pub champion.
              </p>
            </div>

            <div className="p-5 sm:p-6 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 space-y-5">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex gap-2">
                  {([4, 8] as const).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => handleResize(n)}
                      className={`min-h-[44px] px-5 rounded-xl border text-sm font-bold flex items-center gap-2 ${
                        size === n
                          ? 'bg-[#e09f3e] text-[#13110f] border-[#e09f3e]'
                          : 'bg-[#13110f] text-[#a89f91] border-[#f6f2ea]/15 hover:text-[#f6f2ea]'
                      }`}
                    >
                      <Users className="w-4 h-4" />
                      {n} Teams
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playTap();
                    setDraftTeams(defaultTeamNames(size));
                  }}
                  className="min-h-[44px] px-3.5 rounded-xl bg-[#13110f] border border-[#e09f3e]/40 text-xs font-semibold text-[#e09f3e] flex items-center gap-1.5"
                >
                  <Dices className="w-4 h-4" />
                  Shuffle Names
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                {draftTeams.map((team, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="w-6 text-xs font-mono-tabular text-[#a89f91] text-right">
                      #{idx + 1}
                    </span>
                    <input
                      type="text"
                      maxLength={18}
                      value={team}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraftTeams((prev) => prev.map((x, i) => (i === idx ? val : x)));
                      }}
                      className="flex-1 min-h-[46px] px-3.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-sm font-semibold text-[#f6f2ea] focus:outline-none focus:border-[#e09f3e]"
                    />
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={handleStartBracket}
                className="w-full min-h-[54px] rounded-xl bg-[#e09f3e] text-[#13110f] font-bold text-base hover:bg-[#ebb156] flex items-center justify-center gap-2"
              >
                <Play className="w-5 h-5 fill-current" />
                Launch {size}-Team Bracket
              </button>
            </div>
          </div>
        )}

        {saved && !activeMatch && (
          <div className="space-y-6">
            {saved.champion && (
              <>
                <CelebrationConfetti variant="victory" triggerKey={`champ-${saved.champion}`} />
                <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-b from-[#e09f3e]/18 via-[#201d1a] to-[#201d1a] border border-[#e09f3e] text-center space-y-3 winner-golden-aura">
                  <Crown className="w-10 h-10 text-[#e09f3e] mx-auto crown-float-anim" aria-hidden="true" />
                  <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#e09f3e]">
                    Pub Night Champion
                  </p>
                  <h1 className="text-3xl sm:text-5xl font-extrabold font-display">{saved.champion}</h1>
                  <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(waBracketText)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[48px] px-6 rounded-xl bg-[#25D366] text-[#0b1f13] font-bold text-sm inline-flex items-center gap-2"
                    >
                      <Share2 className="w-4 h-4" />
                      Share Champion
                    </a>
                    <button
                      type="button"
                      onClick={handleResetBracket}
                      className="min-h-[48px] px-6 rounded-xl bg-[#13110f] border border-[#f6f2ea]/20 text-sm font-semibold text-[#f6f2ea]"
                    >
                      Run Rematch Night
                    </button>
                  </div>
                </div>
              </>
            )}

            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl sm:text-3xl font-extrabold font-display">
                  {saved.size}-Team Knockout
                </h2>
                <p className="text-sm text-[#a89f91]">
                  Tap any ready match to launch a quick 3-question face-off.
                </p>
              </div>
            </div>

            <div className={`grid gap-5 ${saved.size === 8 ? 'lg:grid-cols-3' : 'md:grid-cols-2'}`}>
              {roundLabels.map((label, rIdx) => {
                const roundMatches = saved.matches.filter((m) => m.roundIdx === rIdx);
                return (
                  <div key={label} className="space-y-3">
                    <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#e09f3e]">
                      {label}
                    </p>
                    <div className="space-y-3">
                      {roundMatches.map((m) => {
                        const ready = Boolean(m.teamA && m.teamB && !m.winner);
                        return (
                          <button
                            key={m.id}
                            type="button"
                            disabled={!ready}
                            onClick={() => openMatch(m)}
                            className={`w-full text-left p-4 rounded-2xl border transition-all ${
                              ready
                                ? 'bg-[#201d1a] border-[#e09f3e]/60 hover:bg-[#2a2622]'
                                : 'bg-[#201d1a]/70 border-[#f6f2ea]/10 opacity-85 cursor-default'
                            }`}
                          >
                            <div className="space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`text-sm font-bold truncate ${
                                    m.winner && m.winner === m.teamA
                                      ? 'text-[#e09f3e]'
                                      : m.teamA
                                        ? 'text-[#f6f2ea]'
                                        : 'text-[#a89f91]/50'
                                  }`}
                                >
                                  {m.teamA ?? 'TBD'}
                                </span>
                                <span className="font-mono-tabular text-sm font-bold text-[#a89f91]">
                                  {m.winner ? m.scoreA : ''}
                                </span>
                              </div>
                              <div className="h-px bg-[#f6f2ea]/10" />
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`text-sm font-bold truncate ${
                                    m.winner && m.winner === m.teamB
                                      ? 'text-[#e09f3e]'
                                      : m.teamB
                                        ? 'text-[#f6f2ea]'
                                        : 'text-[#a89f91]/50'
                                  }`}
                                >
                                  {m.teamB ?? 'TBD'}
                                </span>
                                <span className="font-mono-tabular text-sm font-bold text-[#a89f91]">
                                  {m.winner ? m.scoreB : ''}
                                </span>
                              </div>
                            </div>
                            {ready && (
                              <p className="text-[11px] font-mono uppercase tracking-wider text-[#e09f3e] mt-3">
                                Tap to play face-off →
                              </p>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {saved && activeMatch && (
          <div className="max-w-3xl mx-auto space-y-5">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setActiveMatchId(null)}
                className="min-h-[42px] px-3 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/10 text-xs text-[#a89f91] hover:text-[#f6f2ea]"
              >
                ← Back to Bracket
              </button>
              <span className="text-xs font-mono uppercase tracking-wider text-[#e09f3e]">
                Question {Math.min(qIdx + 1, faceOffQuestions.length)}/{faceOffQuestions.length}
              </span>
            </div>

            {/* Live Match Scoreboard */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-2xl bg-[#e09f3e]/14 border border-[#e09f3e]/50 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm sm:text-base text-[#e09f3e] truncate">
                    {activeMatch.teamA}
                  </span>
                  <span className="font-mono-tabular text-2xl font-extrabold text-[#f6f2ea]">{scoreA}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playCorrect();
                    setScoreA((s) => s + 1);
                  }}
                  className="min-h-[44px] rounded-xl bg-[#e09f3e] text-[#13110f] text-xs font-bold"
                >
                  +1 Point
                </button>
              </div>
              <div className="p-4 rounded-2xl bg-[#1b9aaa]/16 border border-[#1b9aaa]/50 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm sm:text-base text-[#5bd1df] truncate">
                    {activeMatch.teamB}
                  </span>
                  <span className="font-mono-tabular text-2xl font-extrabold text-[#f6f2ea]">{scoreB}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playCorrect();
                    setScoreB((s) => s + 1);
                  }}
                  className="min-h-[44px] rounded-xl bg-[#1b9aaa] text-[#f6f2ea] text-xs font-bold"
                >
                  +1 Point
                </button>
              </div>
            </div>

            {currentPrompt && (
              <div className="p-5 sm:p-6 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/12 space-y-5">
                {isTileReveal && currentPrompt.nostalgiaArtId && (
                  <div className="max-w-md mx-auto">
                    <Suspense fallback={null}>
                      <TileRevealBoard
                        artId={currentPrompt.nostalgiaArtId}
                        revealedIndices={revealedTiles}
                        revealAll={answerShown}
                        interactive={!answerShown}
                        languageMix={languageMix}
                        onRevealTile={(tileIdx) => {
                          if (revealedTiles.includes(tileIdx)) return;
                          setRevealedTiles((prev) => [...prev, tileIdx]);
                        }}
                      />
                    </Suspense>
                  </div>
                )}

                <h2 className="text-xl sm:text-3xl font-bold font-display leading-snug text-[#f6f2ea]">
                  {formatPromptText(currentPrompt, languageMix)}
                </h2>

                {answerShown ? (
                  <div className="p-4 rounded-xl bg-[#13110f] border border-[#2d936c]/60 space-y-1">
                    <p className="text-xs font-mono uppercase tracking-wider text-[#2d936c]">Answer</p>
                    <p className="text-lg font-bold text-[#f6f2ea]">
                      {formatPromptAnswer(currentPrompt, languageMix)}
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playReveal();
                      setAnswerShown(true);
                    }}
                    className="w-full min-h-[48px] rounded-xl bg-[#13110f] border border-[#e09f3e]/50 text-[#e09f3e] font-bold text-sm"
                  >
                    Reveal Answer
                  </button>
                )}

                {qIdx + 1 < faceOffQuestions.length ? (
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playTap();
                      setQIdx((i) => i + 1);
                      setAnswerShown(false);
                    }}
                    className="w-full min-h-[48px] rounded-xl bg-[#2a2622] text-[#f6f2ea] font-semibold text-sm"
                  >
                    Next Face-Off Question →
                  </button>
                ) : (
                  <div className="pt-2 border-t border-[#f6f2ea]/10 space-y-2">
                    <p className="text-xs text-[#a89f91] text-center">Advance match winner:</p>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => crownMatchWinner(activeMatch.teamA!)}
                        className="min-h-[48px] rounded-xl bg-[#e09f3e] text-[#13110f] font-bold text-sm truncate px-3"
                      >
                        {activeMatch.teamA} Wins
                      </button>
                      <button
                        type="button"
                        onClick={() => crownMatchWinner(activeMatch.teamB!)}
                        className="min-h-[48px] rounded-xl bg-[#1b9aaa] text-[#f6f2ea] font-bold text-sm truncate px-3"
                      >
                        {activeMatch.teamB} Wins
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
