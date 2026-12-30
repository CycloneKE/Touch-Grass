import { outcomeText, RANKED_MIN_PLAYERS, RANKED_ROUNDS, type RankedRoom } from '../shared/groups';
import { normalizeLanguageMix, type LanguageMix } from '../shared/types';

/** How the group did, shown with the final scores. */
export function RankedNightNote({
  ranked,
  sw,
  withLink = false,
  className = '',
}: {
  ranked: RankedRoom;
  sw: boolean;
  withLink?: boolean;
  className?: string;
}) {
  if (!ranked.outcome) return null;
  return (
    <div role="status" className={className}>
      <p className="font-semibold text-fg">
        {ranked.name}: {outcomeText(ranked.outcome, sw)}
      </p>
      {withLink && ranked.outcome.status !== 'gone' && (
        <a href={`/groups/${ranked.groupId}`} className="inline-flex items-center min-h-[44px] font-semibold text-accent underline underline-offset-4">
          {sw ? 'Tazama ubao wa kikundi' : "See the group's board"}
        </a>
      )}
    </div>
  );
}

/** In place of the usual lobby settings: a Ranked night is the same for every group. */
export function RankedNightSettings({ languageMix, onLanguage }: { languageMix: LanguageMix; onLanguage: (l: LanguageMix) => void }) {
  return (
    <>
      <p className="text-base text-soft">
        Ranked night: {RANKED_ROUNDS} questions, the same kind of game for every group. It counts when at least{' '}
        {RANKED_MIN_PLAYERS} people play on their own phones.
      </p>
      <div className="grid sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-center gap-1.5 sm:gap-3">
        <span className="text-base text-muted">Language</span>
        <div className="grid grid-cols-2 gap-2">
          {([['english', 'English'], ['swahili', 'Kiswahili']] as const).map(([id, label]) => {
            const chosen = normalizeLanguageMix(languageMix) === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={chosen}
                onClick={() => onLanguage(id)}
                className={`min-h-[2.75rem] px-3 rounded-lg text-sm font-semibold ${chosen ? 'bg-fg text-ground' : 'bg-well text-soft hover:text-fg'}`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
