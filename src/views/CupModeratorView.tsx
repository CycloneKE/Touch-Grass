import { useEffect, useState, type ReactNode } from 'react';
import { BrandLogo } from '../components/BrandMark';
import { Share2 } from '../components/icons';
import { useCupPhone, type CupPhoneState } from '../lib/cupSocket';
import { useMood } from '../lib/mood';
import type { CupCommand, CupLiveMatch, CupMatchSummary, CupSnapshot } from '../shared/cupLink';

const BUTTON = 'min-h-[3.4rem] px-4 rounded-xl text-lg font-bold cursor-pointer disabled:opacity-40';

/** Keeps the phone from locking itself in the middle of a match, where the browser allows it. */
function useScreenAwake(on: boolean): void {
  useEffect(() => {
    if (!on || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let active = true;
    const request = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const next = await navigator.wakeLock.request('screen');
        if (active) lock = next;
        else void next.release();
      } catch {
        // Low battery or not allowed: the phone reconnects by itself when it is unlocked.
      }
    };
    void request();
    document.addEventListener('visibilitychange', request);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', request);
      void lock?.release();
    };
  }, [on]);
}

/** Needs a second tap, for steps that end a match. */
function ConfirmButton({
  children,
  confirm,
  onConfirm,
  disabled,
  className,
}: {
  children: ReactNode;
  confirm: string;
  onConfirm: () => void;
  disabled?: boolean;
  className: string;
}) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const timer = window.setTimeout(() => setArmed(false), 4000);
    return () => window.clearTimeout(timer);
  }, [armed]);
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        if (armed) onConfirm();
        setArmed(!armed);
      }}
      className={`${BUTTON} ${armed ? 'bg-tomato text-paper' : className}`}
    >
      {armed ? confirm : children}
    </button>
  );
}

function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="min-h-dvh max-w-md mx-auto text-fg px-5 py-10 flex flex-col justify-center gap-5 text-center">
      <div className="mx-auto"><BrandLogo size="sm" /></div>
      <h1 className="text-3xl font-display text-balance">{title}</h1>
      <div className="text-lg text-soft leading-snug space-y-4">{children}</div>
    </main>
  );
}

function BeforeControl({ state }: { state: CupPhoneState }) {
  const again = (
    <button type="button" onClick={() => window.location.reload()} className={`${BUTTON} w-full bg-gold text-ink`}>
      Try again
    </button>
  );
  if (state.step === 'number') {
    return (
      <Notice title="Your number">
        <p className="text-8xl font-extrabold font-mono-tabular text-accent">{state.number}</p>
        <p>Pick this number on the TV with the remote. Then this phone runs the cup.</p>
      </Notice>
    );
  }
  if (state.step === 'waiting') {
    return (
      <Notice title="Waiting for the TV">
        <p>Keep the pub cup open on the TV. If nothing happens, scan the code on the TV again.</p>
      </Notice>
    );
  }
  if (state.step === 'refused' && state.reason === 'ended') {
    return (
      <Notice title="This code is no longer in use">
        <p>To run the cup from this phone, scan the code that is on the TV now.</p>
      </Notice>
    );
  }
  if (state.step === 'refused' && state.reason === 'taken') {
    return (
      <Notice title="Another phone is running this cup">
        <p>To change phones, choose "Connect a different phone" on the TV and scan the new code.</p>
      </Notice>
    );
  }
  if (state.step === 'refused') {
    return (
      <Notice title="Too many phones are waiting">
        <p>Ask the others to close this page, or make a new code on the TV.</p>
        {again}
      </Notice>
    );
  }
  if (state.step === 'replaced') {
    return (
      <Notice title="The cup is open in another tab">
        <p>Only one tab on this phone can run it.</p>
        {again}
      </Notice>
    );
  }
  return <Notice title="Connecting">One moment.</Notice>;
}

interface PanelProps {
  snapshot: CupSnapshot;
  online: boolean;
  send: (command: CupCommand) => void;
}

function LiveMatch({ match, online, send }: Omit<PanelProps, 'snapshot'> & { match: CupLiveMatch }) {
  const at = { matchId: match.id, questionNumber: match.questionNumber };
  const tied = match.scoreA === match.scoreB;
  const sides = [
    { side: 'A', name: match.teamA, score: match.scoreA, colour: 'bg-gold text-ink' },
    { side: 'B', name: match.teamB, score: match.scoreB, colour: 'bg-sky text-paper' },
  ] as const;

  return (
    <>
      <section className="p-4 rounded-2xl bg-panel space-y-3">
        <p className="text-base font-bold text-accent">
          {match.label} ·{' '}
          {match.isTiebreak ? 'Sudden death' : `Question ${match.questionNumber} of ${match.questionCount}`}
        </p>
        <p className="text-xl font-question leading-snug">{match.question}</p>
        <div className="p-3 rounded-xl bg-well border border-good/55">
          <p className="text-sm font-bold text-good">
            {match.answerShown ? 'Answer, now on the TV' : 'Answer, only you can see this'}
          </p>
          <p className="text-2xl font-bold break-words">{match.answer}</p>
          {match.note && <p className="mt-1 text-base text-soft leading-snug">{match.note}</p>}
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3">
        {sides.map(({ side, name, score, colour }) => (
          <div key={side} className="p-3 rounded-2xl bg-panel space-y-2 min-w-0">
            <p className="text-lg font-bold leading-tight break-words min-h-[2.8rem]">{name}</p>
            <p className="text-5xl font-extrabold font-mono-tabular">{score}</p>
            <button
              type="button"
              disabled={!online}
              aria-label={`Give a point to ${name}`}
              onClick={() => send({ kind: 'score', matchId: match.id, side, delta: 1 })}
              className={`${BUTTON} w-full min-h-[4.2rem] text-2xl ${colour}`}
            >
              +1
            </button>
            <button
              type="button"
              disabled={!online || score === 0}
              aria-label={`Take a point from ${name}`}
              onClick={() => send({ kind: 'score', matchId: match.id, side, delta: -1 })}
              className={`${BUTTON} w-full bg-raised`}
            >
              −1
            </button>
          </div>
        ))}
      </section>

      <section className="grid gap-3">
        <button
          type="button"
          disabled={!online || match.answerShown}
          onClick={() => send({ kind: 'reveal', ...at })}
          className={`${BUTTON} bg-raised`}
        >
          {match.answerShown ? 'Answer is on the TV' : 'Show the answer on the TV'}
        </button>
        {!match.onLastQuestion ? (
          <button
            type="button"
            disabled={!online}
            onClick={() => send({ kind: 'next', ...at })}
            className={`${BUTTON} bg-gold text-ink`}
          >
            Next question
          </button>
        ) : (
          <div className="p-4 rounded-2xl bg-panel grid gap-3">
            <p className="text-lg font-bold">
              {tied ? `It is a draw, ${match.scoreA} each` : 'Last question. Who won?'}
            </p>
            {tied && (
              <button
                type="button"
                disabled={!online}
                onClick={() => send({ kind: 'tiebreaker', ...at })}
                className={`${BUTTON} bg-gold text-ink`}
              >
                Ask a sudden-death question
              </button>
            )}
            {sides.map(({ side, name, colour }) => (
              <ConfirmButton
                key={side}
                disabled={!online}
                confirm={`Tap again: ${name} wins ${match.scoreA}-${match.scoreB}`}
                onConfirm={() => send({ kind: 'winner', matchId: match.id, side, walkover: false })}
                className={tied ? 'bg-raised' : colour}
              >
                {name} won
              </ConfirmButton>
            ))}
          </div>
        )}
      </section>

      <details className="rounded-2xl bg-panel p-4">
        <summary className="text-base font-bold cursor-pointer">A team left, or wrong match</summary>
        <div className="mt-3 grid gap-3">
          {sides.map(({ side, name }) => (
            <ConfirmButton
              key={side}
              disabled={!online}
              confirm={`Tap again: ${name} goes through`}
              onConfirm={() => send({ kind: 'winner', matchId: match.id, side, walkover: true })}
              className="bg-raised"
            >
              {name} wins by walkover
            </ConfirmButton>
          ))}
          <ConfirmButton
            disabled={!online}
            confirm="Tap again to leave this match"
            onConfirm={() => send({ kind: 'close_match', matchId: match.id })}
            className="bg-raised"
          >
            Leave this match
          </ConfirmButton>
          <p className="text-base text-soft leading-snug">
            Leaving keeps the score. New questions are drawn when the match is opened again.
          </p>
        </div>
      </details>
    </>
  );
}

function MatchRow({ match, children }: { match: CupMatchSummary; children: ReactNode }) {
  return (
    <li className="p-4 rounded-2xl bg-panel space-y-3">
      <div>
        <p className="text-sm font-bold text-accent">{match.label}</p>
        <p className="text-lg font-bold leading-snug break-words">
          {match.teamA} {match.status === 'pending' ? 'v' : `${match.scoreA}-${match.scoreB}`} {match.teamB}
        </p>
      </div>
      {children}
    </li>
  );
}

function MatchList({ snapshot, online, send }: PanelProps) {
  const open = snapshot.matches.filter((m) => m.status !== 'completed');
  const done = snapshot.matches.filter((m) => m.status === 'completed');
  return (
    <>
      {snapshot.stage === 'finished' && (
        <section className="p-5 rounded-2xl bg-panel border border-accent text-center space-y-4">
          <p className="text-base font-bold text-accent">Champion</p>
          <p className="text-3xl font-display break-words">{snapshot.champion}</p>
          <div className="grid gap-3">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(snapshot.shareText ?? '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className={`${BUTTON} bg-gold text-ink inline-flex items-center justify-center gap-2`}
            >
              <Share2 className="w-5 h-5" />
              Share on WhatsApp
            </a>
            <ConfirmButton
              disabled={!online}
              confirm="Tap again to clear this cup"
              onConfirm={() => send({ kind: 'rematch' })}
              className="bg-raised"
            >
              Play again with the same teams
            </ConfirmButton>
          </div>
        </section>
      )}
      {open.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold">Ready to play</h2>
          <ul className="space-y-3">
            {open.map((match) => (
              <MatchRow key={match.id} match={match}>
                <button
                  type="button"
                  disabled={!online}
                  onClick={() => send({ kind: 'open_match', matchId: match.id })}
                  className={`${BUTTON} w-full bg-gold text-ink`}
                >
                  {match.status === 'live' ? 'Continue match' : 'Start match'}
                </button>
              </MatchRow>
            ))}
          </ul>
        </section>
      )}
      {done.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold">Played</h2>
          <ul className="space-y-3">
            {done.map((match) => (
              <MatchRow key={match.id} match={match}>
                <ConfirmButton
                  disabled={!online}
                  confirm="Tap again to undo this result"
                  onConfirm={() => send({ kind: 'reopen_match', matchId: match.id })}
                  className="w-full bg-raised"
                >
                  Correct this result
                </ConfirmButton>
              </MatchRow>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

const SCREENS = [
  ['match', 'Question'],
  ['bracket', 'Bracket'],
  ['standings', 'Standings'],
] as const;

/** The moderator's phone during a pub cup. The TV holds the cup; this page only asks it to act. */
export function CupModeratorView({ linkId }: { linkId: string }) {
  useMood('rush');
  const { state, snapshot, send } = useCupPhone(linkId);
  // A dropped connection keeps the last picture on screen, so the answer stays readable.
  const lost = state.step === 'connecting' || state.step === 'waiting';
  const showControls = snapshot !== null && (state.step === 'connected' || lost);
  const online = state.step === 'connected' && state.tvOnline;
  useScreenAwake(showControls);

  // A new question or the list of matches starts at the top, not where the last one was left.
  const place = `${snapshot?.live?.id}:${snapshot?.live?.questionNumber}`;
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [place]);

  if (!showControls) {
    if (state.step === 'connected') {
      return (
        <Notice title={state.tvOnline ? 'Connected' : 'Waiting for the TV'}>
          <p>{state.tvOnline ? 'Loading the cup.' : 'Open the pub cup on the TV to go on.'}</p>
        </Notice>
      );
    }
    return <BeforeControl state={state} />;
  }

  if (snapshot.stage === 'setup') {
    return (
      <Notice title="Set up the cup on the TV">
        <p>Enter the teams there and start it. This phone takes over when the bracket is ready.</p>
      </Notice>
    );
  }

  return (
    <main className="min-h-dvh max-w-md mx-auto text-fg px-4 pb-10 space-y-4">
      <header className="sticky top-0 z-10 -mx-4 px-4 py-3 bg-bar space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-lg font-bold min-w-0 truncate">{snapshot.title}</h1>
          <span role="status" className={`shrink-0 text-base font-bold ${online ? 'text-good' : 'text-bad'}`}>
            {online ? 'Connected' : lost ? 'Reconnecting' : 'TV not connected'}
          </span>
        </div>
        <div role="group" aria-label="What the TV shows" className="space-y-1">
          <p className="text-sm font-bold text-soft">On the TV</p>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-well">
          {SCREENS.map(([screen, label]) => (
            <button
              key={screen}
              type="button"
              aria-pressed={snapshot.tvScreen === screen}
              disabled={!online || (screen === 'match' && !snapshot.live)}
              onClick={() => send({ kind: 'show', screen })}
              className={`flex-1 min-h-[2.9rem] rounded-lg text-base font-bold cursor-pointer disabled:opacity-40 ${
                snapshot.tvScreen === screen ? 'bg-gold text-ink' : ''
              }`}
            >
              {label}
            </button>
          ))}
          </div>
        </div>
      </header>
      {snapshot.message && (
        <p role="status" className="text-base font-bold text-accent">{snapshot.message}</p>
      )}
      {snapshot.live ? (
        <LiveMatch
          key={`${snapshot.live.id}:${snapshot.live.questionNumber}`}
          match={snapshot.live}
          online={online}
          send={send}
        />
      ) : (
        <MatchList snapshot={snapshot} online={online} send={send} />
      )}
    </main>
  );
}
