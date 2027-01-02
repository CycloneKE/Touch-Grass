import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { BrandLogo } from '../components/BrandMark';
import { ArrowLeft, Copy, Crown, MessageCircle, Share2, Smartphone, Trophy, Tv } from '../components/icons';
import {
  createGroup,
  deleteGroup,
  forgetGroup,
  groupUrl,
  GroupError,
  keepGroup,
  keeperUrl,
  keptGroups,
  keyFromAddress,
  readBoard,
  readGroup,
  reportGroup,
  setGroupPublic,
  type GroupBoard,
  type KeptGroup,
} from '../lib/groupBoards';
import { championLine, shareGroupYear, yearFacts, yearTitle } from '../lib/groupYearCard';
import { createRoomRequest } from '../lib/roomApi';
import { buildWhatsAppChatHref } from '../lib/whatsappShare';
import { BRAND_NAME } from '../shared/brand';
import {
  BEST_NIGHTS,
  GROUP_NAME_MAX,
  QUIET_GROUP_DAYS,
  RANKED_MIN_PLAYERS,
  RANKED_ROUNDS,
  type GroupListing,
  type GroupView,
  type GroupYear,
  type HallOfFameMonth,
  type PastSeason,
} from '../shared/groups';

const PRIMARY =
  'min-h-[54px] px-5 rounded-xl bg-gold text-ink font-bold text-base hover:bg-gold-hi flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-default';
const SECOND =
  'min-h-[50px] px-5 rounded-xl bg-raised text-fg font-bold text-base flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40';
const QUIET = 'min-h-[44px] text-sm font-semibold text-muted hover:text-fg underline underline-offset-4 cursor-pointer text-left';

const monthName = (month: string) =>
  new Date(`${month}-15T12:00:00Z`).toLocaleDateString('en-KE', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const lastDay = (month: string) => {
  const [year, m] = month.split('-').map(Number);
  return new Date(Date.UTC(year, m, 0)).toLocaleDateString('en-KE', { day: 'numeric', month: 'long', timeZone: 'UTC' });
};
const nightsText = (n: number) => (n === 1 ? '1 night' : `${n} nights`);
const dayName = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('en-KE', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const messageOf = (err: unknown) => (err instanceof Error ? err.message : 'Something went wrong. Try again.');

interface GroupsViewProps {
  /** From a group's link. Without one, this is the public board. */
  id?: string;
  onOpenGroup: (id: string) => void;
  onOpenBoard: () => void;
  onRoom: (where: 'screen' | 'phones', code: string, hostSecret: string) => void;
  onExitHome: () => void;
}

export function GroupsView({ id, onOpenGroup, onOpenBoard, onRoom, onExitHome }: GroupsViewProps) {
  return (
    <div className="min-h-dvh text-fg flex flex-col">
      <header className="screen-head max-w-3xl w-full mx-auto px-4 h-16 flex items-center gap-3">
        <button
          type="button"
          onClick={id ? onOpenBoard : onExitHome}
          aria-label={id ? 'All groups' : 'Back to home'}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-panel text-muted hover:text-fg"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <BrandLogo size="sm" />
      </header>
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 pt-4 pb-12 space-y-10">
        {id ? (
          <GroupPage key={id} id={id} onOpenBoard={onOpenBoard} onRoom={onRoom} />
        ) : (
          <BoardPage onOpenGroup={onOpenGroup} />
        )}
      </main>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-2xl font-display">{title}</h2>
      {children}
    </section>
  );
}

function HowItCounts() {
  return (
    <Section title="How points work">
      <ul className="list-disc pl-5 space-y-1.5 text-base text-soft leading-relaxed">
        <li>
          A Ranked night is {RANKED_ROUNDS} questions, one from each of {RANKED_ROUNDS} categories. Every group plays the same
          kind of game, at the same level.
        </li>
        <li>The points are the share of right answers from everyone in the room. All right is 100.</li>
        <li>
          At least {RANKED_MIN_PLAYERS} people must play, each on their own phone. Only the first Ranked night of a day counts.
        </li>
        <li>Your best {BEST_NIGHTS} nights of the month are added up, so the most a group can have is {BEST_NIGHTS * 100}.</li>
        <li>
          Every month is a season. The group at the top of the public board when the month ends is its champion and enters the
          Hall of Fame. Groups with the same points and nights share it.
        </li>
        <li>It is for fun. There are no prizes.</li>
      </ul>
    </Section>
  );
}

function BoardPage({ onOpenGroup }: { onOpenGroup: (id: string) => void }) {
  const [mine] = useState(keptGroups);
  const [board, setBoard] = useState<GroupBoard | null>(null);
  const [boardError, setBoardError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    readBoard().then(setBoard, (err) => setBoardError(messageOf(err)));
  }, []);

  const create = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const made = await createGroup(name);
      keepGroup({ ...made, name: name.replace(/\s+/g, ' ').trim() });
      onOpenGroup(made.id);
    } catch (err) {
      setError(messageOf(err));
      setBusy(false);
    }
  };

  return (
    <>
      <div className="space-y-2">
        <h1 className="text-4xl sm:text-5xl font-display leading-tight">Group boards</h1>
        <p className="text-lg text-soft leading-relaxed">
          Your chama, your office or your WhatsApp group against the others. Play a Ranked night together and see where you stand.
        </p>
      </div>

      {mine.length > 0 && (
        <Section title="Your groups">
          <div className="grid sm:grid-cols-2 gap-3">
            {mine.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => onOpenGroup(g.id)}
                className="p-4 rounded-xl bg-panel text-left text-xl font-display break-words cursor-pointer hover:brightness-110"
              >
                {g.name}
              </button>
            ))}
          </div>
        </Section>
      )}

      <Section title={mine.length > 0 ? 'Start another group' : 'Start a group'}>
        <form onSubmit={create} className="space-y-3">
          <label htmlFor="group-name" className="block text-base text-soft">
            Name of the group. Please do not use a person's full name.
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              id="group-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={GROUP_NAME_MAX}
              autoComplete="off"
              placeholder="Table 5 Legends"
              className="flex-1 min-w-0 min-h-[54px] px-4 rounded-xl bg-well border border-fg/15 text-lg text-fg placeholder:text-muted focus:outline-none focus:border-accent"
            />
            <button type="submit" disabled={busy || name.trim().length < 3} className={PRIMARY}>
              {busy ? 'Starting...' : 'Start the group'}
            </button>
          </div>
          {error && <p role="alert" className="text-base text-bad">{error}</p>}
          <p className="text-sm text-muted">
            No account needed. We save the group's name and results, never who is in it. Only people with the link can see it,
            unless you ask for the public board.
          </p>
        </form>
      </Section>

      <Section title={board ? `Public board, ${monthName(board.month)}` : 'Public board'}>
        {boardError && <p className="text-base text-bad">{boardError}</p>}
        {!board && !boardError && <p className="text-base text-muted">Loading the board...</p>}
        {board && <p className="text-base text-soft">The season ends on {lastDay(board.month)}. Then the points start again from nothing.</p>}
        {board?.rows.length === 0 && (
          <p className="p-5 rounded-xl bg-panel text-base text-soft">No public group has played this month. Yours could be first.</p>
        )}
        {board && board.rows.length > 0 && (
          <ol className="rounded-xl bg-panel divide-y divide-fg/10 overflow-hidden">
            {board.rows.map((g) => (
              <li key={g.id}>
                <button
                  type="button"
                  onClick={() => onOpenGroup(g.id)}
                  className="w-full px-4 py-3 flex items-center gap-4 text-left cursor-pointer hover:brightness-110"
                >
                  <span className="w-7 text-right tabular-nums text-lg font-bold text-muted">{g.place}</span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-lg font-semibold break-words">{g.name}</span>
                    <span className="block text-sm text-muted">{nightsText(g.nights)}</span>
                  </span>
                  <span className="tabular-nums text-xl font-bold">{g.points}</span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </Section>

      {board && board.hall.length > 0 && <HallOfFame hall={board.hall} onOpenGroup={onOpenGroup} />}

      <HowItCounts />
    </>
  );
}

const HALL_SHOWN = 12;

function HallOfFame({ hall, onOpenGroup }: { hall: HallOfFameMonth[]; onOpenGroup: (id: string) => void }) {
  const [all, setAll] = useState(false);
  return (
    <Section title="Hall of Fame">
      <ol className="rounded-xl bg-panel divide-y divide-fg/10 overflow-hidden">
        {(all ? hall : hall.slice(0, HALL_SHOWN)).flatMap(({ month, winners }) =>
          winners.map((g) => (
            <li key={month + g.id}>
              <button
                type="button"
                onClick={() => onOpenGroup(g.id)}
                className="w-full px-4 py-3 flex items-center gap-4 text-left cursor-pointer hover:brightness-110"
              >
                <Crown className="w-6 h-6 shrink-0 text-accent" />
                <span className="flex-1 min-w-0">
                  <span className="block text-sm text-muted">
                    {winners.length > 1 ? 'Joint champions' : 'Champions'} of {monthName(month)}
                  </span>
                  <span className="block text-lg font-semibold break-words">{g.name}</span>
                </span>
                <span className="tabular-nums text-xl font-bold">{g.points}</span>
              </button>
            </li>
          ))
        )}
      </ol>
      {!all && hall.length > HALL_SHOWN && (
        <button type="button" className={QUIET} onClick={() => setAll(true)}>Show earlier champions</button>
      )}
    </Section>
  );
}

const LISTING_TEXT: Record<GroupListing, string> = {
  private: 'Only people with the link can see this group.',
  asked: 'You asked to join the public board. We check every name first, so this can take a day or two.',
  listed: 'This group is on the public board.',
  refused: 'This name was not accepted for the public board. The group still works for everybody with the link.',
};

function GroupPage({ id, onOpenBoard, onRoom }: { id: string; onOpenBoard: () => void; onRoom: GroupsViewProps['onRoom'] }) {
  // Read once: the keeper's key is taken out of the address straight away, so it is not shared by accident.
  const [key] = useState(() => keyFromAddress() ?? keptGroups().find((g) => g.id === id)?.key);
  const [group, setGroup] = useState<GroupView | null>(null);
  const [error, setError] = useState<{ text: string; gone: boolean } | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const view = await readGroup(id, key);
      if (key && view.listing) keepGroup({ id, key, name: view.name });
      setGroup(view);
    } catch (err) {
      setError({ text: messageOf(err), gone: err instanceof GroupError && err.status === 404 });
    }
  }, [id, key]);

  useEffect(() => {
    if (window.location.hash) window.history.replaceState(window.history.state, '', `/groups/${id}`);
    void load();
  }, [id, load]);

  if (error) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-display">{error.gone ? 'Group not found' : 'No connection'}</h1>
        <p className="text-lg text-soft">{error.text}</p>
        <div className="flex flex-wrap gap-3">
          {!error.gone && <button type="button" onClick={() => void load()} className={PRIMARY}>Try again</button>}
          {error.gone && key && (
            <button type="button" onClick={() => { forgetGroup(id); onOpenBoard(); }} className={SECOND}>
              Take it off my list
            </button>
          )}
          <button type="button" onClick={onOpenBoard} className={SECOND}>All groups</button>
        </div>
      </div>
    );
  }
  if (!group) return <p className="text-lg text-muted">Loading the group...</p>;

  const invite = `${group.name} on ${BRAND_NAME}: ${group.points} points this month. See our nights: ${groupUrl(id)}`;
  return (
    <>
      <div className="space-y-4">
        <h1 className="text-4xl sm:text-5xl font-display leading-tight break-words">{group.name}</h1>
        <div className="p-5 rounded-2xl bg-panel flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-base text-muted">{monthName(group.month)}</p>
            <p className="text-5xl font-display tabular-nums">
              {group.points} <span className="text-xl text-soft">of {BEST_NIGHTS * 100} points</span>
            </p>
          </div>
          {group.place !== null && (
            <p className="text-lg font-semibold flex items-center gap-2">
              <Trophy className="w-5 h-5 text-accent" />
              Number {group.place} on the public board
            </p>
          )}
        </div>
        <a href={buildWhatsAppChatHref(invite)} target="_blank" rel="noreferrer" className={`${SECOND} w-full`}>
          <MessageCircle className="w-5 h-5" />
          Share this board on WhatsApp
        </a>
      </div>

      {group.year && <YearRecap name={group.name} year={group.year} />}

      {key && group.listing && <KeeperTools group={group} keptKey={key} onChange={setGroup} onDeleted={onOpenBoard} onRoom={onRoom} />}

      <Section title="Latest nights">
        {group.nights.length === 0 ? (
          <p className="p-5 rounded-xl bg-panel text-base text-soft">No Ranked night yet.</p>
        ) : (
          <ul className="rounded-xl bg-panel divide-y divide-fg/10">
            {group.nights.map((n) => (
              <li key={n.day} className="px-4 py-3 flex items-center justify-between gap-4">
                <span>
                  <span className="block text-lg font-semibold">{dayName(n.day)}</span>
                  <span className="block text-sm text-muted">{n.players} players</span>
                </span>
                <span className="tabular-nums text-xl font-bold">{n.points}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {group.past.length > 0 && <PastSeasons past={group.past} />}

      <HowItCounts />
      {group.listed && !group.listing && <ReportName id={id} />}
    </>
  );
}

function YearRecap({ name, year }: { name: string; year: GroupYear }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const champions = championLine(year);

  const share = async () => {
    setBusy(true);
    setNote(null);
    try {
      if ((await shareGroupYear(name, year)) === 'saved') setNote('The picture is saved on this device. You can post it from there.');
    } catch (err) {
      setNote(messageOf(err));
    }
    setBusy(false);
  };

  return (
    <Section title={yearTitle(year)}>
      <div className="p-5 rounded-2xl bg-panel space-y-5">
        <div>
          <p className="text-4xl font-display">{year.nights} quiz nights</p>
          {champions && (
            <p className="mt-1 text-lg font-semibold flex items-center gap-2">
              <Crown className="w-5 h-5 shrink-0 text-accent" />
              {champions}
            </p>
          )}
        </div>
        <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-4">
          {yearFacts(year).map((f) => (
            <div key={f.label}>
              <dt className="text-sm text-muted">{f.label}</dt>
              <dd className="text-xl font-bold">{f.value}</dd>
              <dd className="text-base text-soft">{f.detail}</dd>
            </div>
          ))}
        </dl>
        <button type="button" disabled={busy} onClick={() => void share()} className={`${SECOND} w-full`}>
          <Share2 className="w-5 h-5" />
          {busy ? 'Making the picture...' : 'Share as a picture'}
        </button>
        {note && <p role="status" className="text-base text-soft">{note}</p>}
      </div>
    </Section>
  );
}

function PastSeasons({ past }: { past: PastSeason[] }) {
  return (
    <Section title="Past seasons">
      <ul className="rounded-xl bg-panel divide-y divide-fg/10">
        {past.map((s) => (
          <li key={s.month} className="px-4 py-3 flex items-center justify-between gap-4">
            <span>
              <span className="block text-lg font-semibold">{monthName(s.month)}</span>
              <span className="block text-sm text-muted">{nightsText(s.nights)}</span>
            </span>
            <span className="flex items-center gap-4">
              {s.won && (
                <span className="flex items-center gap-1.5 text-base font-semibold">
                  <Crown className="w-5 h-5 text-accent" />
                  Champions
                </span>
              )}
              <span className="tabular-nums text-xl font-bold">{s.points}</span>
            </span>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function ReportName({ id }: { id: string }) {
  const [said, setSaid] = useState<string | null>(null);
  if (said) return <p role="status" className="text-base text-soft">{said}</p>;
  return (
    <button
      type="button"
      className={QUIET}
      onClick={() => reportGroup(id).then(() => setSaid('Thank you. We will look at this name.'), (err) => setSaid(messageOf(err)))}
    >
      Report this name
    </button>
  );
}

function KeeperTools({
  group,
  keptKey,
  onChange,
  onDeleted,
  onRoom,
}: {
  group: GroupView;
  keptKey: string;
  onChange: (group: GroupView) => void;
  onDeleted: () => void;
  onRoom: GroupsViewProps['onRoom'];
}) {
  const kept: KeptGroup = { id: group.id, name: group.name, key: keptKey };
  const listing = group.listing!;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [deleting, setDeleting] = useState(false);

  /** One thing at a time, with its error shown here. */
  const run = async (job: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await job();
    } catch (err) {
      setError(messageOf(err));
    }
    setBusy(false);
  };

  const start = (where: 'screen' | 'phones') =>
    run(async () => {
      const room = await createRoomRequest({ group: { id: group.id, key: keptKey }, onPhones: where === 'phones' });
      onRoom(where, room.code, room.hostSecret);
    });

  return (
    <>
      <Section title="Play a Ranked night">
        <div className="grid sm:grid-cols-2 gap-3">
          <button type="button" disabled={busy} onClick={() => void start('phones')} className={PRIMARY}>
            <Smartphone className="w-5 h-5" />
            On our phones
          </button>
          <button type="button" disabled={busy} onClick={() => void start('screen')} className={PRIMARY}>
            <Tv className="w-5 h-5" />
            On this screen
          </button>
        </div>
        <p className="text-base text-soft">
          For a TV or laptop, open the group there first with the private link below, then press "On this screen".
        </p>
        {error && <p role="alert" className="text-base text-bad">{error}</p>}
      </Section>

      <Section title="Look after this group">
        <div className="p-5 rounded-xl bg-panel space-y-5">
          <div className="space-y-3">
            <p className="text-base text-soft">
              This device can start Ranked nights and delete the group. To do that from another device, open the private link there.
              Keep a copy: it cannot be sent again. Do not post it in the group, because anyone with it can do the same.
            </p>
            <button
              type="button"
              className={SECOND}
              onClick={() =>
                navigator.clipboard.writeText(keeperUrl(kept)).then(
                  () => setCopied(true),
                  () => setError('This browser did not allow copying. Try another browser.')
                )
              }
            >
              <Copy className="w-4 h-4" />
              {copied ? 'Private link copied' : 'Copy the private link'}
            </button>
          </div>

          <div className="pt-5 border-t border-fg/10 space-y-3">
            <p className="text-base text-soft">{LISTING_TEXT[listing]}</p>
            {listing !== 'refused' && (
              <button
                type="button"
                disabled={busy}
                className={SECOND}
                onClick={() => void run(async () => onChange(await setGroupPublic(group.id, keptKey, listing === 'private')))}
              >
                {listing === 'private' ? 'Ask to join the public board' : listing === 'asked' ? 'Cancel the request' : 'Leave the public board'}
              </button>
            )}
          </div>

          <div className="pt-5 border-t border-fg/10">
            {deleting ? (
              <div className="space-y-3">
                <p className="text-base font-semibold">Delete {group.name} and all its nights? This cannot be undone.</p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    className={`${SECOND} !text-bad`}
                    onClick={() =>
                      void run(async () => {
                        await deleteGroup(group.id, keptKey);
                        forgetGroup(group.id);
                        onDeleted();
                      })
                    }
                  >
                    Delete for good
                  </button>
                  <button type="button" className={SECOND} onClick={() => setDeleting(false)}>Keep it</button>
                </div>
              </div>
            ) : (
              <button type="button" className={QUIET} onClick={() => setDeleting(true)}>Delete this group</button>
            )}
            <p className="mt-2 text-sm text-muted">A group is deleted by itself after {QUIET_GROUP_DAYS} days without a Ranked night. A champion on the public board is kept.</p>
          </div>
        </div>
      </Section>
    </>
  );
}
