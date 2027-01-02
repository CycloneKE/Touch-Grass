import { useState } from 'react';
import { CategoryGrid } from './CategoryGrid';
import { questionsIn, useQuestionCounts } from '../lib/questionCounts';
import { COUPLE_ROUND_SIZE } from '../shared/coupleRounds';
import { getCuratedPackMeta } from '../shared/packList';
import { describeMix, EVENT_TEMPLATES, playsInRounds, roundChoices, type GameChange } from '../shared/events';
import type { PublicRoomState, RoundFormat } from '../shared/types';

interface ChangeGameDialogProps {
  room: PublicRoomState;
  onSave: (change: GameChange) => void;
  onClose: () => void;
}

const sameSet = (a: RoundFormat[], b: RoundFormat[]) => a.length === b.length && a.every((f) => b.includes(f));
const chip = (on: boolean) => `min-h-[2.75rem] px-4 rounded-lg text-base font-bold cursor-pointer ${on ? 'bg-fg text-ground' : 'bg-well text-soft'}`;

/** Another theme, other categories or another length for the next game in an open room. */
export function ChangeGameDialog({ room, onSave, onClose }: ChangeGameDialogProps) {
  const [theme, setTheme] = useState<string | undefined>();
  const [formats, setFormats] = useState<RoundFormat[]>(room.formats ?? getCuratedPackMeta(room.packId).formats);
  const [length, setLength] = useState(room.gameLength);
  const counts = useQuestionCounts();

  const template = EVENT_TEMPLATES.find((t) => t.id === theme);
  const themes = EVENT_TEMPLATES.filter((t) => t.mode !== 'couples' || room.players.filter((p) => p.connected).length <= 2);
  const inRounds = playsInRounds(template?.mode ?? room.mode, formats);
  const available = questionsIn(counts, formats, template?.difficulty ?? room.difficulty);
  const buttons = (primary: boolean) => (
    <>
      <button type="button" data-tv-close={primary || undefined} onClick={onClose} className="min-h-[3.25rem] px-6 rounded-xl bg-raised text-lg font-bold cursor-pointer">
        Cancel
      </button>
      <button
        type="button"
        data-tv-primary={primary || undefined}
        autoFocus={primary}
        disabled={formats.length === 0}
        onClick={() => onSave({ event: theme, formats, totalRounds: length })}
        className="flex-1 min-h-[3.25rem] px-8 rounded-xl bg-gold text-ink text-lg font-bold cursor-pointer disabled:opacity-40 whitespace-nowrap"
      >
        Use these
      </button>
    </>
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-game-title"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
      className="fixed inset-0 z-50 overflow-y-auto mood-curtain tv-safe-zone text-fg"
    >
      <div className="max-w-[72rem] mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <h2 id="change-game-title" className="text-3xl sm:text-4xl font-display">Change the game</h2>
            <p aria-live="polite" className="text-lg text-soft">
              {describeMix(length, formats.length, room.ownCategory?.count, inRounds, available)}
            </p>
          </div>
          <div className="hidden sm:flex gap-3">{buttons(true)}</div>
        </div>
        <section aria-label="Themes" className="space-y-2">
          <h3 className="text-lg font-display">Start from a theme</h3>
          <div className="flex flex-wrap gap-2">
            {themes.map((t, i) => (
              <button
                key={t.id}
                type="button"
                // A game of only the host's own questions has nothing to save yet, so start here.
                autoFocus={i === 0 && formats.length === 0}
                aria-pressed={(!theme || theme === t.id) && sameSet(formats, t.formats)}
                onClick={() => {
                  setTheme(t.id);
                  setFormats(t.formats);
                  setLength(t.totalRounds);
                }}
                className={chip((!theme || theme === t.id) && sameSet(formats, t.formats))}
              >
                {t.name}
              </button>
            ))}
          </div>
        </section>
        <section aria-label={inRounds ? 'How many rounds' : 'How many questions'} className="space-y-2">
          <h3 className="text-lg font-display">{inRounds ? 'How many rounds' : 'How many questions'}</h3>
          <div className="flex flex-wrap gap-2">
            {roundChoices(length, inRounds).map((n) => (
              <button key={n} type="button" aria-pressed={n === length} onClick={() => setLength(n)} className={`${chip(n === length)} tabular-nums`}>
                {inRounds ? Math.ceil(n / COUPLE_ROUND_SIZE) : n}
              </button>
            ))}
          </div>
        </section>
        <CategoryGrid chosen={formats} onChange={setFormats} languageMix={room.languageMix} forTwo={(template?.mode ?? room.mode) === 'couples'} />
        {/* On a phone the buttons stay in view while the host scrolls the categories. */}
        <div className="sm:hidden h-20" />
      </div>
      <div className="sm:hidden fixed inset-x-0 bottom-0 flex gap-3 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] bg-ground border-t border-white/10">{buttons(false)}</div>
    </div>
  );
}
