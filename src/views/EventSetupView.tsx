import { useEffect, useState } from 'react';
import { CategoryGrid } from '../components/CategoryGrid';
import { ArrowLeft, ArrowRight, Pencil, Save, Trash2 } from '../components/icons';
import { OwnQuestionsDialog } from '../components/OwnQuestionsDialog';
import { moodVars } from '../lib/mood';
import { newOwnLinkId, useOwnLink } from '../lib/ownLink';
import { createRoomRequest, SERVER_UNREACHABLE_MESSAGE } from '../lib/roomApi';
import { useSavedEvents, type StoredEvent } from '../lib/savedEvents';
import { useTvTextSize } from '../lib/useTvTextSize';
import {
  DEFAULT_ROUNDS,
  describeMix,
  EMPTY_EVENT,
  EVENT_CATEGORIES,
  EVENT_NAME_MAX,
  EVENT_TEMPLATES,
  normalizeEventName,
  playsInRounds,
  roundChoices,
  uniqueEventName,
  type EventSetup,
} from '../shared/events';
import { COUPLE_ROUND_CHOICES, COUPLE_ROUND_SIZE, coupleRoundCount } from '../shared/coupleRounds';
import type { OwnCategory } from '../shared/ownQuestions';
import { ROUND_PHOTOS } from '../shared/gamePhotos';
import { ROUND_MOOD } from '../shared/moods';
import type { QuestionCounts } from '../shared/onePhone';
import { DIFFICULTY_LABELS, formatLabel, type DifficultyPreference, type LanguageMix, type RoundFormat } from '../shared/types';
import { isRudeName, RUDE_NAME_MESSAGE } from '../shared/rudeWords';

interface EventSetupViewProps {
  /** Start with only this category chosen. */
  only?: RoundFormat;
  /** Everyone plays on their own phone, with no shared screen. */
  onPhones?: boolean;
  onHostCreated: (code: string, hostSecret: string) => void;
  onExitHome: () => void;
}

/** Stand for "any category you like" on the card that starts empty. */
const MIX_PICTURES: RoundFormat[] = ['guess_reference', 'football', 'movies'];

let questionCounts: QuestionCounts | null = null;

/** How many questions each category has. Null until the server has said. */
function useQuestionCounts(): QuestionCounts | null {
  const [counts, setCounts] = useState(questionCounts);
  useEffect(() => {
    if (questionCounts) return;
    fetch('/api/question-counts')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setCounts((questionCounts = data)))
      .catch(() => {});
  }, []);
  return counts;
}

/** How many questions the chosen categories hold. Easy games never deal the hard ones. */
function questionsIn(counts: QuestionCounts | null, formats: RoundFormat[], difficulty: DifficultyPreference): number {
  if (!counts) return Infinity;
  return formats.reduce((sum, f) => sum + (counts[f]?.[difficulty === 'easy' ? 'easy' : 'all'] ?? 0), 0);
}

function chipClass(on: boolean): string {
  return `min-h-[2.75rem] rounded-lg text-lg font-bold cursor-pointer ${
    on ? 'bg-fg text-ground' : 'bg-well text-soft hover:text-fg'
  }`;
}

interface GameCard {
  key: string;
  title: string;
  line: string;
  length?: string;
  pictures: RoundFormat[];
  primary?: boolean;
  onOpen: () => void;
}

function gameCard({ key, title, line, length, pictures, primary, onOpen }: GameCard) {
  return (
    <button
      key={key}
      type="button"
      data-tv-primary={primary ? '' : undefined}
      onClick={onOpen}
      className="p-2 rounded-xl bg-panel text-left cursor-pointer flex sm:block items-center gap-3"
    >
      <span
        className="mood-card flex justify-center w-24 sm:w-full h-20 sm:h-[5.4rem] shrink-0 rounded-lg overflow-hidden"
        style={moodVars(ROUND_MOOD[pictures[0]])}
      >
        {pictures.map((p, i) => (
          <img key={p} src={ROUND_PHOTOS[p].src} alt="" className={`cutout min-w-0 flex-1 sm:max-w-[9rem] h-full object-contain p-1.5 ${i > 0 ? 'hidden sm:block' : ''}`} />
        ))}
      </span>
      <span className="block flex-1 min-w-0 px-2 sm:pt-2 pb-1.5">
        <span className="flex flex-col sm:flex-row sm:flex-wrap sm:items-baseline sm:justify-between gap-x-3">
          <span className="text-xl sm:text-2xl font-display leading-tight">{title}</span>
          {length && <span className="text-base font-bold text-accent whitespace-nowrap">{length}</span>}
        </span>
        <span className="block text-base text-soft leading-snug mt-0.5">{line}</span>
      </span>
    </button>
  );
}

/** Host setup: pick an event, change its categories if wanted, open the room. */
export function EventSetupView({ only, onPhones = false, onHostCreated, onExitHome }: EventSetupViewProps) {
  useTvTextSize();
  const { events: saved, save, remove } = useSavedEvents();
  /** The event being set up, or null on the first screen. */
  const [draft, setDraft] = useState<EventSetup | null>(() =>
    only ? { ...EMPTY_EVENT, name: formatLabel(only), formats: [only] } : null
  );
  const counts = useQuestionCounts();
  const [languageMix, setLanguageMix] = useState<LanguageMix>('english');
  /** The name is only asked for once the host wants to keep the setup. */
  const [naming, setNaming] = useState(false);
  /** Set once the draft is a saved event, so saving again updates it. */
  const [savedId, setSavedId] = useState<string | null>(null);
  /** Kept from when the event was opened, so its own length stays on offer after a change. */
  const [openedLength, setOpenedLength] = useState(DEFAULT_ROUNDS);
  const [notice, setNotice] = useState<{ text: string; isError?: boolean } | null>(null);
  const [deleteArmed, setDeleteArmed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [opening, setOpening] = useState(false);
  const [writing, setWriting] = useState(false);
  /** Set once the QR code has been shown for this event. The phone can send from then on. */
  const [linkId, setLinkId] = useState<string | null>(null);
  const tellPhone = useOwnLink(linkId, (own) => change({ own }));

  useEffect(() => {
    if (!deleteArmed) return;
    const id = window.setTimeout(() => setDeleteArmed(false), 3000);
    return () => window.clearTimeout(id);
  }, [deleteArmed]);

  const openDraft = (event: EventSetup, id: string | null) => {
    const { name, formats, difficulty, mode, occasion, energy, own = null } = event;
    // Older saved couples events were not a whole number of rounds.
    const totalRounds = playsInRounds(mode, formats)
      ? Math.max(coupleRoundCount(event.totalRounds), COUPLE_ROUND_CHOICES[0]) * COUPLE_ROUND_SIZE
      : event.totalRounds;
    setDraft({ name, formats, totalRounds, difficulty, mode, occasion, energy, own });
    setOpenedLength(totalRounds);
    setLinkId(null);
    setWriting(false);
    setNaming(false);
    setSavedId(id);
    setNotice(null);
    setDeleteArmed(false);
    window.scrollTo({ top: 0 });
  };
  const change = (patch: Partial<EventSetup>) => {
    setDraft((d) => (d ? { ...d, ...patch } : d));
    setNotice(null);
  };

  const inRounds = draft !== null && playsInRounds(draft.mode, draft.formats);
  const lengths = roundChoices(openedLength, inRounds);

  if (!draft) {
    return (
      <main className="tv-root min-h-dvh text-fg tv-safe-zone flex flex-col gap-5">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onExitHome}
            className="min-h-[3rem] px-4 rounded-lg bg-raised text-lg font-bold flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
            Home
          </button>
          <div className="min-w-0">
            <h1 className="text-3xl sm:text-[2.2rem] font-display leading-tight">Pick a game to host</h1>
            <p className="text-lg text-soft leading-snug">You can change the categories on the next screen.</p>
          </div>
        </div>

        {saved.length > 0 && (
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-lg text-soft mr-1">Your saved games</h2>
            {saved.map((e: StoredEvent) => (
              <button
                key={e.id}
                type="button"
                onClick={() => openDraft(e, e.id)}
                className="min-h-[3rem] px-5 rounded-lg bg-raised text-lg font-bold cursor-pointer"
              >
                {e.name}
              </button>
            ))}
          </div>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {EVENT_TEMPLATES.map((t, i) =>
            gameCard({
              key: t.id,
              title: t.name,
              line: t.line,
              length: `${t.totalRounds} questions`,
              pictures: [t.picture],
              primary: i === 0,
              onOpen: () => openDraft(t, null),
            })
          )}
          {gameCard({
            key: 'own-mix',
            title: 'Choose your own',
            line: `Pick from all ${EVENT_CATEGORIES.length} categories`,
            pictures: MIX_PICTURES,
            onOpen: () => openDraft(EMPTY_EVENT, null),
          })}
        </div>
      </main>
    );
  }

  const savedEvent = saved.find((e) => e.id === savedId);
  const own = draft.own ?? null;
  const empty = draft.formats.length === 0 && !own;
  const name = normalizeEventName(draft.name) || EMPTY_EVENT.name;

  const openWriting = () => {
    const id = linkId ?? newOwnLinkId();
    if (!linkId) {
      setLinkId(id);
      if (own) void tellPhone(id, own);
    }
    setWriting(true);
  };
  const changeOwn = (next: OwnCategory | null) => {
    change({ own: next });
    if (linkId) void tellPhone(linkId, next);
  };

  const handleSave = async () => {
    if (isRudeName(name)) {
      setNotice({ text: RUDE_NAME_MESSAGE, isError: true });
      return;
    }
    setSaving(true);
    const others = saved.filter((e) => e.id !== savedId).map((e) => e.name);
    const event = {
      ...draft,
      id: savedId ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
      name: uniqueEventName(name, others),
      savedAt: Date.now(),
    };
    const result = await save(event);
    setSaving(false);
    if ('error' in result) {
      setNotice({ text: result.error, isError: true });
      return;
    }
    setSavedId(event.id);
    setNaming(false);
    setDraft((d) => (d ? { ...d, name: event.name } : d));
    setNotice({
      text:
        result.where === 'account'
          ? 'Saved to your account. Find it on any screen where you sign in.'
          : 'Saved on this device.',
    });
  };

  const handleDelete = async () => {
    if (!savedEvent) return;
    if (!deleteArmed) {
      setDeleteArmed(true);
      return;
    }
    if (await remove(savedEvent)) setDraft(null);
    else setNotice({ text: 'Could not delete it. Check the connection and try again.', isError: true });
  };

  const handleOpen = async () => {
    setOpening(true);
    setNotice(null);
    try {
      const room = await createRoomRequest({
        ...draft,
        name: undefined,
        eventName: name,
        languageMix,
        onPhones,
      });
      onHostCreated(room.code, room.hostSecret);
    } catch (err) {
      setNotice({ text: err instanceof Error ? err.message : SERVER_UNREACHABLE_MESSAGE, isError: true });
      setOpening(false);
    }
  };

  const openButton = (className: string) => (
    <button
      type="button"
      data-tv-primary
      disabled={empty || opening}
      onClick={handleOpen}
      className={`w-full min-h-[3.9rem] rounded-xl bg-gold text-ink text-2xl font-bold cursor-pointer disabled:opacity-40 items-center justify-center gap-2.5 ${className}`}
    >
      {opening ? 'Getting the code...' : 'Get the room code'}
      {!opening && <ArrowRight className="w-6 h-6" />}
    </button>
  );

  return (
    <main className="tv-root min-h-dvh text-fg tv-safe-zone grid lg:grid-cols-[minmax(0,1fr)_21rem] gap-6 items-start">
      <div className="space-y-4 min-w-0">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => {
              setDraft(null);
              setLinkId(null);
            }}
            className="min-h-[3rem] px-4 rounded-lg bg-raised text-lg font-bold flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
            Back
          </button>
          <h1 className="text-2xl sm:text-3xl font-display leading-tight min-w-0 break-words">{name}</h1>
        </div>
        <CategoryGrid
          chosen={draft.formats}
          onChange={(formats) => change({ formats })}
          languageMix={languageMix}
          forTwo={draft.mode === 'couples'}
        />
      </div>

      <section aria-label="Game settings" className="bg-panel rounded-xl p-5 flex flex-col gap-4 lg:sticky lg:top-[clamp(1rem,3vw,2.75rem)]">
        <fieldset>
          <legend className="text-lg font-bold mb-2">{inRounds ? 'How many rounds' : 'How many questions'}</legend>
          <div className={`grid gap-2 ${lengths.length > 4 ? 'grid-cols-3' : 'grid-cols-4'}`}>
            {lengths.map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={draft.totalRounds === n}
                onClick={() => change({ totalRounds: n })}
                className={chipClass(draft.totalRounds === n)}
              >
                {inRounds ? n / COUPLE_ROUND_SIZE : n}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-lg font-bold mb-2">How hard</legend>
          <div className="grid grid-cols-3 gap-2">
            {(['easy', 'mixed', 'hard'] as const).map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={draft.difficulty === d}
                onClick={() => change({ difficulty: d })}
                className={chipClass(draft.difficulty === d)}
              >
                {DIFFICULTY_LABELS[d]}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-lg font-bold mb-2">Language</legend>
          <div className="grid grid-cols-2 gap-2">
            {(['english', 'swahili'] as const).map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={languageMix === l}
                onClick={() => setLanguageMix(l)}
                className={chipClass(languageMix === l)}
              >
                {l === 'english' ? 'English' : 'Kiswahili'}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="space-y-2 pt-4 border-t border-fg/10">
          <button
            type="button"
            onClick={openWriting}
            className="w-full min-h-[2.75rem] px-3 rounded-lg bg-raised text-lg font-bold flex items-center gap-2.5 cursor-pointer text-left"
          >
            <Pencil className="w-5 h-5 shrink-0" />
            <span className="min-w-0 break-words">
              {own ? `${own.name} (${own.questions.length})` : 'Add your own questions'}
            </span>
          </button>
          {naming ? (
            <label className="block text-lg font-bold">
              Name it
              <input
                type="text"
                autoFocus
                value={draft.name}
                maxLength={EVENT_NAME_MAX}
                autoComplete="off"
                onChange={(e) => change({ name: e.target.value })}
                className="mt-1 w-full min-h-[2.75rem] px-3 rounded-lg bg-well border-2 border-muted text-lg font-medium"
              />
            </label>
          ) : null}
          <div className="flex gap-2">
            <button
              type="button"
              disabled={empty || saving}
              onClick={() => (naming ? void handleSave() : setNaming(true))}
              className="flex-1 min-h-[2.75rem] px-3 rounded-lg bg-raised text-lg font-bold flex items-center gap-2.5 cursor-pointer disabled:opacity-40"
            >
              <Save className="w-5 h-5 shrink-0" />
              {naming ? 'Save' : savedEvent ? 'Save changes' : 'Save for next time'}
            </button>
            {savedEvent && (
              <button
                type="button"
                onClick={handleDelete}
                aria-label={deleteArmed ? 'Press again to delete this game' : 'Delete this game'}
                className={`min-h-[2.75rem] px-4 rounded-lg text-lg font-bold flex items-center gap-2 cursor-pointer ${
                  deleteArmed ? 'bg-tomato text-paper' : 'bg-raised text-bad'
                }`}
              >
                <Trash2 className="w-5 h-5" />
                {deleteArmed && 'Sure?'}
              </button>
            )}
          </div>
          {notice && (
            <p role={notice.isError ? 'alert' : 'status'} className={`text-base font-bold ${notice.isError ? 'text-bad' : 'text-good'}`}>
              {notice.text}
            </p>
          )}
        </div>

        <p aria-live="polite" className="text-lg leading-snug">
          {describeMix(draft.totalRounds, draft.formats.length, own?.questions.length, inRounds, questionsIn(counts, draft.formats, draft.difficulty))}
        </p>
        {openButton('hidden lg:flex')}
      </section>
      {/* On a phone the button stays in view while the host scrolls the categories. */}
      <div className="lg:hidden h-20" />
      <div className="lg:hidden fixed inset-x-4 bottom-4 z-10">{openButton('flex')}</div>
      {writing && linkId && (
        <OwnQuestionsDialog
          linkId={linkId}
          value={own}
          onChange={changeOwn}
          onClose={() => setWriting(false)}
        />
      )}
    </main>
  );
}
