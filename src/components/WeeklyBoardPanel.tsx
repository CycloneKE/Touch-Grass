import { useState, type FormEvent } from 'react';
import type { Board, Weekly } from '../lib/weeklyBoard';
import { BEST_DAYS, betterThan, NICKNAME_MAX, NICKNAME_MIN, type WeeklyRow } from '../shared/weekly';

const PRIMARY =
  'min-h-[54px] px-5 rounded-xl bg-gold text-ink font-bold text-base hover:bg-gold-hi cursor-pointer disabled:opacity-40 disabled:cursor-default';
const SECOND = 'min-h-[48px] px-5 rounded-xl bg-raised text-fg font-bold text-base cursor-pointer disabled:opacity-40 disabled:cursor-default';
const QUIET = 'min-h-[44px] text-sm font-semibold text-muted hover:text-fg underline underline-offset-4 cursor-pointer';

const messageOf = (err: unknown) => (err instanceof Error ? err.message : 'Something went wrong. Try again.');

/** "You did better than 72% of today's 85 players." Needs no nickname, so it is there for everybody. */
export function DayCompared({ counts, right, isSwahili }: { counts?: number[]; right: number; isSwahili: boolean }) {
  const percent = betterThan(counts ?? [], right);
  if (!percent) return null;
  const players = counts!.reduce((sum, n) => sum + n, 0);
  return (
    <p className="text-base text-soft">
      {isSwahili
        ? `Umewashinda asilimia ${percent} ya wachezaji ${players} wa leo.`
        : `You did better than ${percent}% of today’s ${players} players.`}
    </p>
  );
}

interface WeeklyBoardPanelProps {
  weekly: Weekly;
  isSwahili: boolean;
  playedToday: boolean;
  onPlay: () => void;
}

export function WeeklyBoardPanel({ weekly, isSwahili: sw, playedToday, onPlay }: WeeklyBoardPanelProps) {
  const { board, error } = weekly;
  if (!board) {
    return (
      <p className={`text-base ${error ? 'text-bad' : 'text-muted'}`}>{error ?? (sw ? 'Inapakia orodha...' : 'Loading the board...')}</p>
    );
  }
  const closes = new Date(board.closesAt - 1).toLocaleString(sw ? 'sw-KE' : 'en-KE', {
    weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Nairobi',
  });
  return (
    <section className="space-y-6 max-w-2xl">
      <p className="text-base text-soft">
        {sw
          ? `Alama za maswali ya kila siku, siku zako ${BEST_DAYS} bora za wiki. Orodha inafungwa ${closes} saa sita usiku, kisha majina na alama zote zinafutwa.`
          : `Points from the daily quiz, your best ${BEST_DAYS} days of the week. The board closes on ${closes} at midnight, Kenyan time. Then every nickname and score is deleted.`}
      </p>
      {error && <p className="text-base text-bad">{error}</p>}

      {board.you ? <YourPlace key={board.you.id} board={board} weekly={weekly} sw={sw} /> : <JoinForm weekly={weekly} sw={sw} />}

      {!playedToday && !board.you?.removed && (
        <button type="button" className={board.you ? PRIMARY : SECOND} onClick={onPlay}>
          {sw ? 'Cheza maswali ya leo' : 'Play today’s quiz'}
        </button>
      )}

      <Standings board={board} weekly={weekly} sw={sw} />
    </section>
  );
}

function JoinForm({ weekly, sw }: { weekly: Weekly; sw: boolean }) {
  const [name, setName] = useState(weekly.lastName);
  const [adult, setAdult] = useState(false);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setSaid(null);
    try {
      await weekly.join(name);
    } catch (err) {
      setSaid(messageOf(err));
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} className="p-5 rounded-xl bg-panel space-y-4">
      <h2 className="text-xl font-bold">{sw ? 'Ingia kwenye orodha ya wiki hii' : 'Join this week’s board'}</h2>
      <div className="space-y-2">
        <label htmlFor="weekly-name" className="block text-base font-semibold">
          {sw ? 'Jina la utani' : 'Nickname'}
        </label>
        <input
          id="weekly-name"
          value={name}
          maxLength={NICKNAME_MAX}
          autoComplete="off"
          onChange={(e) => setName(e.target.value)}
          className="w-full min-h-[50px] px-4 rounded-xl bg-well border border-fg/20 text-lg text-fg focus:outline-none focus:border-accent"
        />
        <p className="text-sm text-muted">
          {sw
            ? 'Kila mtu ataliona. Usitumie jina lako kamili.'
            : 'Everyone can see it. Please do not use your full name.'}
        </p>
      </div>
      <label className="flex items-start gap-3 text-base cursor-pointer">
        <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} className="mt-1 w-5 h-5 accent-gold shrink-0" />
        <span>{sw ? 'Nina umri wa miaka 18 au zaidi.' : 'I am 18 or over.'}</span>
      </label>
      {said && <p role="alert" className="text-base text-bad">{said}</p>}
      <button type="submit" className={PRIMARY} disabled={busy || !adult || name.trim().length < NICKNAME_MIN}>
        {sw ? 'Ingia kwenye orodha' : 'Join the board'}
      </button>
      <p className="text-sm text-muted">
        {sw
          ? 'Hakuna akaunti. Alama zako za kila siku za wiki hii zitaingia zenyewe, na unaweza kujiondoa wakati wowote. Kama una chini ya miaka 18, bado unaweza kucheza maswali ya kila siku.'
          : 'No account needed. Your daily quiz points for this week are added by themselves, and you can leave at any time. Under 18? You can still play the daily quiz.'}
      </p>
    </form>
  );
}

function YourPlace({ board, weekly, sw }: { board: Board; weekly: Weekly; sw: boolean }) {
  const you = board.you!;
  const [armed, setArmed] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  if (you.removed) {
    return (
      <p className="p-5 rounded-xl bg-panel text-base">
        {sw
          ? `Jina “${you.name}” limeondolewa kwenye orodha. Unaweza kuingia tena wiki ijayo kwa jina lingine.`
          : `The nickname “${you.name}” was taken off the board. You can join again next week with another one.`}
      </p>
    );
  }
  return (
    <div className="p-5 rounded-xl bg-panel space-y-3">
      <p className="text-2xl font-bold break-words">{you.name}</p>
      <p className="text-lg">
        {you.days === 0
          ? sw ? 'Bado huna alama wiki hii.' : 'No points yet this week.'
          : sw
          ? `Nafasi ya ${you.place}, alama ${you.points.toLocaleString()}${board.leagues > 1 ? `, ligi ya ${you.league}` : ''}`
          : `Place ${you.place} with ${you.points.toLocaleString()} points${board.leagues > 1 ? `, in league ${you.league}` : ''}`}
      </p>
      {said && <p role="alert" className="text-base text-bad">{said}</p>}
      <button
        type="button"
        className={QUIET}
        onClick={() => (armed ? weekly.leave().catch((err) => setSaid(messageOf(err))) : setArmed(true))}
      >
        {armed
          ? sw ? 'Bonyeza tena kufuta jina na alama' : 'Press again to delete your nickname and points'
          : sw ? 'Niondoe kwenye orodha' : 'Take me off the board'}
      </button>
    </div>
  );
}

function Standings({ board, weekly, sw }: { board: Board; weekly: Weekly; sw: boolean }) {
  const [reporting, setReporting] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const report = (row: WeeklyRow) =>
    weekly.report(row.id).then(
      () => setSaid(sw ? 'Asante. Tutaliangalia jina hilo.' : 'Thank you. We will look at that nickname.'),
      (err) => setSaid(messageOf(err))
    );
  return (
    <div className="space-y-3">
      <h2 className="text-xl font-bold">
        {board.leagues > 1
          ? sw ? `Ligi ya ${board.league} kati ya ${board.leagues}` : `League ${board.league} of ${board.leagues}`
          : sw ? 'Wachezaji' : 'Players'}
      </h2>
      {board.leagues > 1 && (
        <>
          <p className="text-sm text-muted">
            {sw
              ? 'Wachezaji wamegawanywa kwa ligi ndogo bila kuchagua. Wachezaji wapya wakiongezeka, unaweza kuhamishwa pamoja na alama zako.'
              : 'Players are put into small leagues by chance. When many more join, you may be moved, and your points move with you.'}
          </p>
          <div className="flex gap-3">
            <button type="button" className={SECOND} disabled={board.league <= 1} onClick={() => weekly.show(board.league - 1)}>
              {sw ? 'Iliyotangulia' : 'Previous'}
            </button>
            <button type="button" className={SECOND} disabled={board.league >= board.leagues} onClick={() => weekly.show(board.league + 1)}>
              {sw ? 'Inayofuata' : 'Next'}
            </button>
          </div>
        </>
      )}
      {board.rows.length === 0 ? (
        <p className="p-5 rounded-xl bg-panel text-base text-soft">
          {sw ? 'Hakuna aliyeingia wiki hii. Unaweza kuwa wa kwanza.' : 'Nobody has joined this week. You could be first.'}
        </p>
      ) : (
        <>
          <ol className="rounded-xl bg-panel divide-y divide-fg/10 overflow-hidden">
            {board.rows.map((r) => (
              <li key={r.id} className={`px-4 py-3 flex items-center gap-4 ${r.id === board.you?.id ? 'bg-pick' : ''}`}>
                <span className="w-7 text-right tabular-nums text-lg font-bold text-muted">{r.place}</span>
                <span className="flex-1 min-w-0">
                  <span className={`block text-lg break-words ${r.name ? 'font-semibold' : 'italic text-muted'}`}>
                    {r.name ?? (sw ? 'Jina linakaguliwa' : 'Nickname being checked')}
                  </span>
                  <span className="block text-sm text-muted">
                    {sw ? `Siku ${r.days}` : r.days === 1 ? '1 day' : `${r.days} days`}
                  </span>
                </span>
                {reporting && r.name && r.id !== board.you?.id ? (
                  <button type="button" className={QUIET} onClick={() => void report(r)}>
                    {sw ? 'Ripoti' : 'Report'}
                  </button>
                ) : (
                  <span className="tabular-nums text-xl font-bold">{r.points.toLocaleString()}</span>
                )}
              </li>
            ))}
          </ol>
          {said && <p role="status" className="text-base text-soft">{said}</p>}
          <button type="button" className={QUIET} onClick={() => setReporting(!reporting)}>
            {reporting ? (sw ? 'Maliza' : 'Done') : sw ? 'Ripoti jina baya' : 'Report a nickname'}
          </button>
        </>
      )}
    </div>
  );
}
