import { useMemo, useState } from 'react';
import { Crown, Play, RotateCcw, Trophy } from 'lucide-react';
import {
  getRoundLabel,
  getRoundLabelSw,
  getTotalRounds,
  type BracketMatch,
  type SavedBracketTournament,
} from '../../shared/bracketEngine';
import type { DisplayLocaleMode } from '../../shared/curatedPacks';

interface BracketTreeProps {
  tournament: SavedBracketTournament;
  localeMode: DisplayLocaleMode;
  onSelectMatch: (match: BracketMatch) => void;
  onReopenMatch: (matchId: string) => void;
}

interface MatchCardProps {
  match: BracketMatch;
  isFinal: boolean;
  localeMode: DisplayLocaleMode;
  onSelectMatch: (match: BracketMatch) => void;
  onReopenMatch: (matchId: string) => void;
}

function MatchNodeCard({
  match,
  isFinal,
  localeMode,
  onSelectMatch,
  onReopenMatch,
}: MatchCardProps) {
  const isReady = Boolean(
    match.teamA && match.teamB && (match.status === 'pending' || match.status === 'live')
  );
  const isLive = match.status === 'live';
  const isBye = match.status === 'bye';
  const isCompleted = match.status === 'completed';

  const isTeamAWinner = Boolean(match.winnerId && match.teamA?.id === match.winnerId);
  const isTeamBWinner = Boolean(match.winnerId && match.teamB?.id === match.winnerId);

  const isUpset = Boolean(
    isCompleted &&
      match.teamA &&
      match.teamB &&
      ((isTeamAWinner && match.teamA.seed > match.teamB.seed) ||
        (isTeamBWinner && match.teamB.seed > match.teamA.seed))
  );

  const actionText = isLive
    ? localeMode === 'swahili'
      ? 'Endelea live'
      : localeMode === 'x-sheng'
        ? 'Endelea match'
        : 'Resume live'
    : localeMode === 'swahili'
      ? 'Cheza sasa'
      : localeMode === 'x-sheng'
        ? 'Anza face-off'
        : 'Play face-off';

  const reopenText =
    localeMode === 'swahili' ? 'Fungua tena' : localeMode === 'x-sheng' ? 'Edit result' : 'Re-open';

  const statusText = isLive
    ? 'Live'
    : isBye
      ? 'Bye'
      : isCompleted
        ? match.winMethod === 'tiebreaker'
          ? 'Sudden death'
          : match.winMethod === 'walkover'
            ? 'Walkover'
            : isUpset
              ? 'Upset'
              : localeMode === 'swahili'
                ? 'Imekamilika'
                : 'Final'
        : isReady
          ? localeMode === 'swahili'
            ? 'Tayari'
            : 'Ready'
          : localeMode === 'swahili'
            ? 'Inasubiri'
            : 'Waiting';

  return (
    <div
      className={`rounded-2xl border transition-colors ${
        isLive
          ? 'bg-[#2a241c] border-[#e09f3e]'
          : isReady
            ? 'bg-[#201d1a] border-[#e09f3e]/55 hover:border-[#e09f3e]'
            : isFinal && isCompleted
              ? 'bg-[#252019] border-[#e09f3e]/70'
              : isBye
                ? 'bg-[#1a1714] border-[#f6f2ea]/8 opacity-75'
                : 'bg-[#201d1a]/85 border-[#f6f2ea]/10'
      }`}
    >
      {/* Quiet metadata line */}
      <div className="px-3.5 pt-2.5 pb-1 flex items-center justify-between gap-2 text-[11px] text-[#a89f91]">
        <span className="font-mono-tabular whitespace-nowrap">
          {match.isThirdPlace ? '3rd Place' : `M${match.roundIdx + 1}.${match.slotIdx + 1}`}
        </span>
        <span
          className={`font-semibold whitespace-nowrap ${
            isLive
              ? 'text-[#e09f3e]'
              : isUpset
                ? 'text-[#e09f3e]'
                : isCompleted
                  ? 'text-[#2d936c]'
                  : isReady
                    ? 'text-[#e09f3e]'
                    : 'text-[#a89f91]'
          }`}
        >
          {statusText}
        </span>
      </div>

      {/* Team Rows */}
      <button
        type="button"
        disabled={!isReady}
        onClick={() => onSelectMatch(match)}
        className={`w-full text-left px-3.5 pb-2.5 space-y-1.5 ${
          isReady ? 'cursor-pointer' : 'cursor-default'
        }`}
      >
        <div className="flex items-center justify-between gap-2 min-h-[26px]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-5 text-[11px] font-mono-tabular text-[#a89f91] shrink-0">
              {match.teamA ? `#${match.teamA.seed}` : '–'}
            </span>
            <span
              className={`text-sm font-semibold truncate ${
                isTeamAWinner
                  ? 'text-[#e09f3e]'
                  : match.teamA
                    ? 'text-[#f6f2ea]'
                    : 'text-[#a89f91]/60'
              }`}
            >
              {match.teamA ? match.teamA.name : isBye ? 'BYE' : 'TBD'}
            </span>
            {isFinal && isTeamAWinner && (
              <Crown className="w-3.5 h-3.5 text-[#e09f3e] shrink-0" aria-hidden="true" />
            )}
          </div>
          <span
            className={`font-mono-tabular text-sm font-bold shrink-0 ${
              isTeamAWinner ? 'text-[#e09f3e]' : 'text-[#a89f91]'
            }`}
          >
            {isCompleted || isLive ? match.scoreA : ''}
          </span>
        </div>

        <div className="h-px bg-[#f6f2ea]/8" />

        <div className="flex items-center justify-between gap-2 min-h-[26px]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-5 text-[11px] font-mono-tabular text-[#a89f91] shrink-0">
              {match.teamB ? `#${match.teamB.seed}` : '–'}
            </span>
            <span
              className={`text-sm font-semibold truncate ${
                isTeamBWinner
                  ? 'text-[#e09f3e]'
                  : match.teamB
                    ? 'text-[#f6f2ea]'
                    : 'text-[#a89f91]/60'
              }`}
            >
              {match.teamB ? match.teamB.name : isBye ? 'BYE' : 'TBD'}
            </span>
            {isFinal && isTeamBWinner && (
              <Crown className="w-3.5 h-3.5 text-[#e09f3e] shrink-0" aria-hidden="true" />
            )}
          </div>
          <span
            className={`font-mono-tabular text-sm font-bold shrink-0 ${
              isTeamBWinner ? 'text-[#e09f3e]' : 'text-[#a89f91]'
            }`}
          >
            {isCompleted || isLive ? match.scoreB : ''}
          </span>
        </div>
      </button>

      {/* Bottom Action Footer (only when interactive) */}
      {(isReady || isCompleted) && (
        <div className="px-3.5 pb-2.5 pt-1 border-t border-[#f6f2ea]/8 flex items-center justify-between gap-2">
          {isReady ? (
            <button
              type="button"
              onClick={() => onSelectMatch(match)}
              className="w-full min-h-[40px] rounded-xl bg-[#e09f3e]/15 hover:bg-[#e09f3e] text-[#e09f3e] hover:text-[#13110f] text-xs font-bold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {actionText}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onReopenMatch(match.id)}
              className="ml-auto min-h-[36px] px-2.5 rounded-lg text-[11px] font-medium text-[#a89f91] hover:text-[#f6f2ea] flex items-center gap-1 whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              {reopenText}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function BracketTree({
  tournament,
  localeMode,
  onSelectMatch,
  onReopenMatch,
}: BracketTreeProps) {
  const totalRounds = getTotalRounds(tournament.bracketSlots);
  const [mobileRoundIdx, setMobileRoundIdx] = useState<number>(0);

  const rounds = useMemo(() => {
    return Array.from({ length: totalRounds }, (_, rIdx) => {
      const label =
        localeMode === 'swahili'
          ? getRoundLabelSw(rIdx, tournament.bracketSlots)
          : getRoundLabel(rIdx, tournament.bracketSlots);
      const matches = tournament.matches
        .filter((m) => !m.isThirdPlace && m.roundIdx === rIdx)
        .sort((a, b) => a.slotIdx - b.slotIdx);
      return { rIdx, label, matches };
    });
  }, [localeMode, totalRounds, tournament.bracketSlots, tournament.matches]);

  const thirdPlaceMatch = useMemo(
    () => tournament.matches.find((m) => m.isThirdPlace) ?? null,
    [tournament.matches]
  );

  const safeMobileIdx = Math.min(mobileRoundIdx, rounds.length - 1);

  return (
    <div className="space-y-4">
      {/* Mobile Round Switcher */}
      <div className="flex md:hidden items-center gap-1 p-1 rounded-xl bg-[#201d1a] overflow-x-auto">
        {rounds.map((round) => (
          <button
            key={round.rIdx}
            type="button"
            onClick={() => setMobileRoundIdx(round.rIdx)}
            className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 flex-1 transition-colors ${
              safeMobileIdx === round.rIdx
                ? 'bg-[#e09f3e] text-[#13110f]'
                : 'text-[#a89f91] hover:text-[#f6f2ea]'
            }`}
          >
            {round.label}
          </button>
        ))}
      </div>

      {/* Mobile Focused Round View */}
      <div className="md:hidden space-y-3">
        {rounds[safeMobileIdx]?.matches.map((match) => (
          <MatchNodeCard
            key={match.id}
            match={match}
            isFinal={safeMobileIdx === totalRounds - 1}
            localeMode={localeMode}
            onSelectMatch={onSelectMatch}
            onReopenMatch={onReopenMatch}
          />
        ))}
        {thirdPlaceMatch && safeMobileIdx === totalRounds - 1 && (
          <div className="pt-3 space-y-2">
            <p className="text-xs font-semibold text-[#a89f91]">
              {localeMode === 'swahili' ? 'Mshindi wa 3' : '3rd-Place Playoff'}
            </p>
            <MatchNodeCard
              match={thirdPlaceMatch}
              isFinal={false}
              localeMode={localeMode}
              onSelectMatch={onSelectMatch}
              onReopenMatch={onReopenMatch}
            />
          </div>
        )}
      </div>

      {/* Desktop / Tablet Connected Bracket Tree */}
      <div className="hidden md:block overflow-x-auto pb-2">
        <div
          className="grid gap-0 items-stretch"
          style={{
            gridTemplateColumns: `repeat(${totalRounds}, minmax(248px, 1fr))`,
            minWidth: `${totalRounds * 256}px`,
          }}
        >
          {rounds.map((round) => {
            const isLast = round.rIdx === totalRounds - 1;
            const completedCount = round.matches.filter(
              (m) => m.status === 'completed' || m.status === 'bye'
            ).length;

            return (
              <div key={round.rIdx} className="flex flex-col">
                {/* Round Header */}
                <div className="px-3 pb-3 flex items-baseline justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#f6f2ea] whitespace-nowrap">
                    {round.label}
                  </h3>
                  <span className="text-xs font-mono-tabular text-[#a89f91] whitespace-nowrap">
                    {completedCount}/{round.matches.length}
                  </span>
                </div>

                {/* Vertically Centered Match Nodes with Hairline Tree Connectors */}
                <div className="flex-1 flex flex-col justify-around relative">
                  {round.matches.map((match) => {
                    const isTopOfPair = match.slotIdx % 2 === 0;
                    const hasNext = !isLast;
                    const hasPrev = round.rIdx > 0;
                    return (
                      <div
                        key={match.id}
                        className="relative flex items-center py-3 px-4 flex-1"
                      >
                        {/* Left incoming connector from previous round */}
                        {hasPrev && (
                          <span
                            aria-hidden="true"
                            className="absolute left-0 top-1/2 w-4 h-px bg-[#f6f2ea]/18"
                          />
                        )}

                        <div className="w-full relative z-10">
                          <MatchNodeCard
                            match={match}
                            isFinal={isLast}
                            localeMode={localeMode}
                            onSelectMatch={onSelectMatch}
                            onReopenMatch={onReopenMatch}
                          />
                        </div>

                        {/* Right outgoing connector joining pairs */}
                        {hasNext && (
                          <>
                            <span
                              aria-hidden="true"
                              className="absolute right-0 top-1/2 w-4 h-px bg-[#f6f2ea]/18"
                            />
                            <span
                              aria-hidden="true"
                              className={`absolute right-0 w-px bg-[#f6f2ea]/18 ${
                                isTopOfPair ? 'top-1/2 bottom-0' : 'top-0 bottom-1/2'
                              }`}
                            />
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Separate 3rd-Place Playoff below Grand Final */}
        {thirdPlaceMatch && (
          <div className="mt-4 pt-4 border-t border-[#f6f2ea]/10 flex justify-end px-4">
            <div className="w-full max-w-[260px] space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#a89f91]">
                <Trophy className="w-3.5 h-3.5 text-[#e09f3e]" aria-hidden="true" />
                <span>{localeMode === 'swahili' ? 'Mshindi wa 3' : '3rd-Place Playoff'}</span>
              </div>
              <MatchNodeCard
                match={thirdPlaceMatch}
                isFinal={false}
                localeMode={localeMode}
                onSelectMatch={onSelectMatch}
                onReopenMatch={onReopenMatch}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
