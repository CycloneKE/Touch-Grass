import { useEffect, useState } from 'react';
import { CategoryGrid } from '../components/CategoryGrid';
import { ArrowLeft, Pencil, Save, Trash2 } from '../components/icons';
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
import {
  DIFFICULTY_LABELS,
  type LanguageMix,
  type MusicEraFilter,
  type MusicThemeFilter,
} from '../shared/types';

interface EventSetupViewProps {
  languageMix: LanguageMix;
  musicTheme: MusicThemeFilter;
  musicEra: MusicEraFilter;
  onHostCreated: (code: string, hostSecret: string) => void;
  onExitHome: () => void;
}

function chipClass(on: boolean): string {
  return `min-h-[3.1rem] rounded-lg text-lg font-bold cursor-pointer ${
    on ? 'bg-fg text-ground' : 'bg-well text-soft hover:text-fg'
  }`;
}

/** Host setup: pick an event, change its categories if wanted, open the room. */
export function EventSetupView({
  languageMix,
  musicTheme,
  musicEra,
  onHostCreated,
  onExitHome,
}: EventSetupViewProps) {
  useTvTextSize();
  const { events: saved, save, remove } = useSavedEvents();
  /** The event being set up, or null on the first screen. */
  const [draft, setDraft] = useState<EventSetup | null>(null);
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
      <main className="tv-root min-h-dvh text-fg tv-safe-zone flex flex-col gap-6">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onExitHome}
            className="min-h-[3rem] px-4 rounded-lg bg-raised text-lg font-bold flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
            Home
          </button>
          <h1 className="text-3xl sm:text-[2.6rem] font-display leading-tight">What is the event?</h1>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {EVENT_TEMPLATES.map((t, i) => {
            const photo = ROUND_PHOTOS[t.picture];
            return (
              <button
                key={t.id}
                type="button"
                data-tv-primary={i === 0 ? '' : undefined}
                onClick={() => openDraft(t, null)}
                className="p-2 rounded-xl bg-panel text-left cursor-pointer flex sm:block items-center gap-3"
              >
                <span
                  className="mood-card block w-24 sm:w-full h-20 sm:h-[8.2rem] shrink-0 rounded-lg overflow-hidden"
                  style={moodVars(ROUND_MOOD[t.picture])}
                >
                  <img src={photo.src} alt="" className="cutout w-full h-full object-contain p-1.5" />
                </span>
                <span className="block px-2 sm:pt-2.5 pb-2">
                  <span className="block text-xl sm:text-2xl font-display leading-tight">{t.name}</span>
                  <span className="block text-base text-soft leading-snug mt-1">{t.line}</span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-3">
          {saved.length > 0 && <h2 className="text-lg text-soft mr-1">Saved events</h2>}
          {saved.map((e: StoredEvent) => (
            <button
              key={e.id}
              type="button"
              onClick={() => openDraft(e, e.id)}
              className="min-h-[3.25rem] px-5 rounded-lg bg-raised text-lg font-bold cursor-pointer"
            >
              {e.name}
            </button>
          ))}
          <button
            type="button"
            onClick={() => openDraft(EMPTY_EVENT, null)}
            className="min-h-[3.25rem] px-5 rounded-lg border-2 border-muted text-lg font-bold cursor-pointer sm:ml-auto"
          >
            Start with nothing chosen
          </button>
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
        musicTheme,
        musicEra,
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
      className={`w-full min-h-[4.2rem] rounded-xl bg-gold text-ink text-2xl font-bold cursor-pointer disabled:opacity-40 ${className}`}
    >
      {opening ? 'Opening...' : 'Open the room'}
    </button>
  );

  return (
    <main className="tv-root min-h-dvh text-fg tv-safe-zone grid lg:grid-cols-[minmax(0,1fr)_21rem] gap-6 items-start lg:items-stretch">
      <div className="space-y-5 min-w-0">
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
            Events
          </button>
          <h1 className="text-2xl sm:text-3xl font-display leading-tight min-w-0 break-words">{name}</h1>
        </div>
        <CategoryGrid
          chosen={draft.formats}
          onChange={(formats) => change({ formats })}
          languageMix={languageMix}
          forTwo={draft.mode === 'couples'}
          lead={
            <button
              type="button"
              onClick={openWriting}
              className={`p-1.5 rounded-xl flex flex-col cursor-pointer ${own ? 'bg-pick ring-4 ring-gold' : 'bg-raised'}`}
            >
              <span className="w-full h-[4.6rem] rounded-lg bg-well flex items-center justify-center">
                <Pencil className="w-9 h-9 text-accent" />
              </span>
              <span className="flex-1 w-full min-h-[2.4rem] px-1 flex items-center justify-center text-center text-base font-bold leading-tight break-words">
                {own ? `${own.name} (${own.questions.length})` : 'Write your own'}
              </span>
            </button>
          }
        />
      </div>

      <section aria-label="Event settings" className="bg-panel rounded-xl p-5 flex flex-col gap-5">
        <fieldset className="space-y-2">
          <legend className="text-lg font-bold mb-2">Rounds</legend>
          <div className="grid grid-flow-col auto-cols-fr gap-2">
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
          <legend className="text-lg font-bold mb-2">Questions</legend>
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
        <p aria-live="polite" className="text-lg leading-snug">
          {describeMix(draft.totalRounds, draft.formats.length, own?.questions.length, playsInRounds(draft.mode, draft.formats))}
        </p>

        <div className="mt-auto space-y-3">
          <label className="block text-lg font-bold">
            Event name
            <input
              type="text"
              value={draft.name}
              maxLength={EVENT_NAME_MAX}
              autoComplete="off"
              onChange={(e) => change({ name: e.target.value })}
              className="mt-1.5 w-full min-h-[3.1rem] px-3 rounded-lg bg-well border-2 border-muted text-lg font-medium"
            />
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={empty || saving}
              onClick={handleSave}
              className="flex-1 min-h-[3.1rem] px-3 rounded-lg bg-raised text-lg font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
            >
              <Save className="w-5 h-5" />
              {savedEvent ? 'Save changes' : 'Save for next time'}
            </button>
            {savedEvent && (
              <button
                type="button"
                onClick={handleDelete}
                aria-label={deleteArmed ? 'Press again to delete this event' : 'Delete this event'}
                className={`min-h-[3.1rem] px-4 rounded-lg text-lg font-bold flex items-center gap-2 cursor-pointer ${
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
          {openButton('hidden lg:block')}
        </div>
      </section>
      {/* On a phone the button stays in view while the host scrolls the categories. */}
      <div className="lg:hidden h-20" />
      <div className="lg:hidden fixed inset-x-4 bottom-4 z-10">{openButton('')}</div>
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
