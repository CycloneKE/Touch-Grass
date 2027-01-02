import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChangeGameDialog } from './ChangeGameDialog';
import { Eye, Pause, Play, Timer } from './icons';
import { phoneMainAction } from '../lib/phoneHelpers';
import { changeGameLabel, nextGameLine, offersScoreChoice, startFreshLabel } from '../shared/playAgain';
import {
  DIFFICULTY_LABELS,
  normalizeLanguageMix,
  type PhoneAction,
  type PlayerPublic,
  type PublicRoomState,
} from '../shared/types';

interface PhoneHostControlsProps {
  room: PublicRoomState;
  me: PlayerPublic;
  sendMessage: (payload: Record<string, unknown>) => boolean;
}

const SMALL = 'min-h-[48px] px-3 rounded-xl bg-well text-sm font-semibold text-fg disabled:opacity-40';
/** While a question is up the host's tools stay out of the way of the answers. */
const QUIET = 'min-h-[48px] px-1 rounded-xl text-xs font-bold text-muted flex items-center justify-center gap-1.5 leading-tight';

/**
 * Runs the game from a player's phone, for TVs whose remote only slides a cursor.
 * Shown to the phone in control. The others see it only if that phone drops out.
 */
export function PhoneHostControls({ room, me, sendMessage }: PhoneHostControlsProps) {
  const sw = normalizeLanguageMix(room.languageMix) === 'swahili';
  const podiumShown = room.podium?.shown.length;
  const step = `${room.phase}:${room.roundIndex}:${podiumShown ?? ''}`;
  // The podium is tapped through on one button: a double tap must not skip a place or start a new game.
  const guarded = room.phase === 'PODIUM' || room.phase === 'GAME_OVER';
  const [settledStep, setSettledStep] = useState<string | null>(null);
  useEffect(() => {
    if (!guarded) return;
    const id = window.setTimeout(() => setSettledStep(step), 1200);
    return () => window.clearTimeout(id);
  }, [guarded, step]);
  const [armedStep, setArmedStep] = useState<string | null>(null);
  const [handingOver, setHandingOver] = useState(false);
  const [changing, setChanging] = useState(false);
  const armed = armedStep === step;

  useEffect(() => {
    if (!armedStep) return;
    const id = window.setTimeout(() => setArmedStep(null), 3000);
    return () => window.clearTimeout(id);
  }, [armedStep]);

  const holder = room.players.find((p) => p.id === room.controllerId);
  const takeControl = () => sendMessage({ type: 'player:take_control', playerId: me.id });

  if (room.controllerId !== me.id) {
    // Mirrors the server's rule: only when the phone in control has gone.
    if (room.ownerId === me.id) {
      return (
        <button type="button" onClick={takeControl} className="w-full min-h-[52px] px-4 rounded-xl bg-panel text-sm font-semibold text-accent">
          {sw ? 'Ongoza mchezo tena kwa simu hii' : 'Run the game from this phone again'}
        </button>
      );
    }
    if (!holder || holder.connected || (room.occasion === 'pub' && !room.onPhones) || me.isAudience) return null;
    return (
      <button
        type="button"
        onClick={takeControl}
        className="w-full min-h-[52px] px-4 rounded-xl bg-panel text-sm font-semibold text-accent"
      >
        {sw
          ? `${holder.name} ametoka. Ongoza mchezo kwa simu hii`
          : `${holder.name} has left. Run the game from this phone`}
      </button>
    );
  }

  const send = (action: PhoneAction, extra: Record<string, unknown> = {}) =>
    sendMessage({
      type: 'player:control',
      playerId: me.id,
      action,
      phase: room.phase,
      roundIndex: room.roundIndex,
      podiumShown,
      ...extra,
    });

  const main = phoneMainAction(room, sw);
  const timed = room.phase === 'QUESTION_ACTIVE' || room.phase === 'BLUFF_WRITE';
  const others = room.players.filter((p) => p.connected && p.id !== me.id);
  /** Without a TV somebody else has to be here before the game can start. */
  const alone = room.onPhones && room.phase === 'LOBBY' && others.length === 0;

  if (timed) {
    // The answers are on this screen too, so ending the question takes two taps.
    return (
      <section aria-label={sw ? 'Ongoza mchezo' : 'Run the game'} className="pt-2 border-t border-fg/10 grid grid-cols-3 gap-1">
        <button type="button" onClick={() => send('pause_timer')} className={QUIET}>
          {room.isPaused ? <Play className="w-4 h-4 shrink-0" /> : <Pause className="w-4 h-4 shrink-0" />}
          {room.isPaused ? (sw ? 'Endelea' : 'Resume') : sw ? 'Simamisha' : 'Pause'}
        </button>
        <button type="button" onClick={() => send('extend_timer')} className={QUIET}>
          <Timer className="w-4 h-4 shrink-0" />
          {sw ? 'Sekunde +10' : '+10 sec'}
        </button>
        <button
          type="button"
          onClick={() => {
            if (!armed) {
              setArmedStep(step);
              return;
            }
            setArmedStep(null);
            send(main.action);
          }}
          className={armed ? `${QUIET} !bg-gold !text-ink` : QUIET}
        >
          <Eye className="w-4 h-4 shrink-0" />
          {armed ? (sw ? 'Gusa tena' : 'Tap again') : main.label}
        </button>
      </section>
    );
  }

  const canChange = !room.ranked && (room.phase === 'LOBBY' || room.phase === 'GAME_OVER');
  const changeButton = (
    <button type="button" onClick={() => setChanging(true)} className={`${SMALL} w-full`}>
      {changeGameLabel(sw)}
    </button>
  );

  return (
    <section
      aria-label={sw ? 'Ongoza mchezo' : 'Run the game'}
      className="sticky bottom-0 z-20 -mx-4 -mb-6 px-4 pt-3 pb-6 bg-bar border-t border-fg/10 space-y-3"
    >
      {/* Outside this bar, which would otherwise hold it below the top of the page. */}
      {changing && canChange && createPortal(
        <ChangeGameDialog
          room={room}
          onSave={(change) => {
            send('update_config', { ...change });
            setChanging(false);
          }}
          onClose={() => setChanging(false)}
        />,
        document.body
      )}
      {canChange && <p className="text-sm text-center text-muted">{nextGameLine(room, sw)}</p>}
      {room.phase === 'LOBBY' && (
        <>
          <div className="flex gap-2">
            {canChange && changeButton}
            {room.gamesInScores > 0 && (
              <button type="button" onClick={() => send('clear_scores')} className={`${SMALL} w-full`}>
                {startFreshLabel(sw)}
              </button>
            )}
          </div>
          {room.onPhones && !room.ranked && others.length <= 1 && (
            <div className="grid grid-cols-2 gap-2" role="group" aria-label={sw ? 'Mchezo wa wawili' : 'Game for two'}>
              {([
                ['couples', sw ? 'Wapenzi' : 'Couples', sw ? 'Mnajuana kiasi gani?' : 'How well do you know each other?'],
                ['quiz', sw ? 'Maswali' : 'Quiz', sw ? 'Shindaneni kwa maswali' : 'Play against each other'],
              ] as const).map(([id, label, line]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={room.pairGame === id}
                  onClick={() => send('update_config', { pairGame: id })}
                  className={`${SMALL} py-2 text-left ${room.pairGame === id ? '!bg-fg !text-ground' : ''}`}
                >
                  <span className="block text-base font-bold">{label}</span>
                  <span className="block text-xs font-medium leading-snug">{line}</span>
                </button>
              ))}
            </div>
          )}
          {/* On phones the host chose these a moment ago, and the names need the room. */}
          {!room.onPhones && (
            <>
              {!room.ranked && <div className="grid grid-cols-3 gap-2" role="group" aria-label={sw ? 'Ugumu' : 'Difficulty'}>
                {(['easy', 'mixed', 'hard'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={room.difficulty === d}
                    onClick={() => send('update_config', { difficulty: d })}
                    className={room.difficulty === d ? `${SMALL} !bg-fg !text-ground` : SMALL}
                  >
                    {DIFFICULTY_LABELS[d]}
                  </button>
                ))}
              </div>}
              <div className="grid grid-cols-2 gap-2" role="group" aria-label={sw ? 'Lugha' : 'Language'}>
                {([['english', 'English'], ['swahili', 'Kiswahili']] as const).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={normalizeLanguageMix(room.languageMix) === id}
                    onClick={() => send('update_config', { languageMix: id })}
                    className={normalizeLanguageMix(room.languageMix) === id ? `${SMALL} !bg-fg !text-ground` : SMALL}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}
      <button
        type="button"
        disabled={alone || (guarded && settledStep !== step)}
        onClick={() => send(main.action, main.action === 'play_again' ? { keepScores: offersScoreChoice(room) } : {})}
        className="w-full min-h-[56px] rounded-xl bg-gold text-ink font-bold text-lg active:scale-[0.98] transition-transform disabled:opacity-60"
      >
        {alone ? (sw ? 'Subiri mtu mmoja zaidi' : 'Waiting for one more person') : main.label}
      </button>
      {room.phase === 'GAME_OVER' && (
        <div className="flex gap-2">
          {canChange && changeButton}
          {offersScoreChoice(room) && (
            <button
              type="button"
              disabled={settledStep !== step}
              onClick={() => send('play_again', { keepScores: false })}
              className={`${SMALL} w-full`}
            >
              {startFreshLabel(sw)}
            </button>
          )}
        </div>
      )}
      {room.phase === 'LOBBY' && others.length > 0 && !handingOver && (
        <button
          type="button"
          onClick={() => setHandingOver(true)}
          className="w-full min-h-[44px] text-sm font-semibold text-muted"
        >
          {sw ? 'Mpe mwingine aongoze' : 'Let someone else run it'}
        </button>
      )}
      {room.phase === 'LOBBY' && handingOver && (
        <div className="grid grid-cols-2 gap-2">
          {others.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setHandingOver(false);
                send('set_controller', { targetPlayerId: p.id });
              }}
              className={`${SMALL} truncate`}
            >
              {p.name}
            </button>
          ))}
          <button type="button" onClick={() => setHandingOver(false)} className={`${SMALL} text-muted`}>
            {sw ? 'Ghairi' : 'Cancel'}
          </button>
        </div>
      )}
    </section>
  );
}
