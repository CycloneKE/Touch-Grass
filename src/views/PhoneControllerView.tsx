import { Suspense, lazy, useEffect, useState } from 'react';
import { ArrowLeft, Check, Crown, Heart, PlusCircle, Send, Share2 } from 'lucide-react';
import { AgeGateModal } from '../components/AgeGateModal';
import { AvatarMark } from '../components/AvatarMark';
import { KitengeBorderStrip } from '../components/art/EastAfricanPatterns';
import { CountyCategoryIcon, matchCountyLandmark } from '../components/art/CountyClashArt';
import { CountyLandmarkMedia } from '../components/art/CountyLandmarkMedia';
import { RecapCardModal } from '../components/RecapCardModal';
import { checkRoom, SERVER_UNREACHABLE_MESSAGE, type RoomCheckResult } from '../lib/roomApi';

const MusicGenreArt = lazy(() =>
  import('../components/art/MusicGenreArt').then((m) => ({ default: m.MusicGenreArt }))
);
const RoundFormatIllustration = lazy(() =>
  import('../components/art/RoundFormatCards').then((m) => ({ default: m.RoundFormatIllustration }))
);
const RiddleAnswerArt = lazy(() =>
  import('../components/art/RiddleAnswerArt').then((m) => ({ default: m.RiddleAnswerArt }))
);
import {
  getOrCreateDeviceId,
  hasConfirmed18Plus,
  mark18PlusConfirmed,
} from '../lib/deviceConsent';
import { soundFx } from '../lib/soundFx';
import { OPTION_STYLES } from '../lib/optionStyles';
import { rankByScore } from '../lib/tvControls';
import {
  myRoundOutcome,
  optionLetter,
  secondsLeft,
  standingsWindow,
  timerFraction,
} from '../lib/phoneHelpers';
import { useRoomSocket } from '../lib/useRoomSocket';
import { parseGuess } from '../shared/twistScoring';
import type { PlayerPublic } from '../shared/types';
import {
  AVATAR_OPTIONS,
  FORMAT_META,
  RIDDLE_ORIGIN_OPTIONS,
  TIER_POINTS,
} from '../shared/types';

/** A tap sound plus a short buzz on phones that support it, so a press always feels registered. */
function tap() {
  soundFx.playTap();
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate(12);
  }
}

/** Countdown for the current question: seconds left and a bar that shrinks, red for the last five seconds. */
function PhoneTimer({ endsAt, durationMs }: { endsAt: number | null; durationMs: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!endsAt) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [endsAt]);
  if (!endsAt) return null;
  const left = secondsLeft(endsAt, now);
  const urgent = left <= 5;
  return (
    <div className="flex items-center gap-3" role="timer" aria-label={`${left} seconds left`}>
      <div className="flex-1 h-2 rounded-full bg-[#f6f2ea]/10 overflow-hidden">
        <div
          className={`h-full rounded-full ${urgent ? 'bg-[#c83e37]' : 'bg-[#e09f3e]'}`}
          style={{ width: `${timerFraction(endsAt, durationMs, now) * 100}%` }}
        />
      </div>
      <span
        className={`w-10 text-right font-mono-tabular text-base font-extrabold ${
          urgent ? 'text-[#c83e37]' : 'text-[#e09f3e]'
        }`}
      >
        {left}s
      </span>
    </div>
  );
}

/** Top few players plus the viewer, so everyone can find themselves on a small screen. */
function StandingsList({ players, meId }: { players: PlayerPublic[]; meId: string }) {
  const { top, me } = standingsWindow(players, meId, 5);
  const row = (r: { player: PlayerPublic; rank: number }) => {
    const mine = r.player.id === meId;
    return (
      <li
        key={r.player.id}
        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border ${
          mine ? 'bg-[#e09f3e]/15 border-[#e09f3e]/60' : 'bg-[#201d1a] border-[#f6f2ea]/10'
        }`}
      >
        <span className="w-6 text-center font-mono-tabular font-extrabold text-[#e09f3e]">
          {r.rank === 1 ? <Crown className="w-5 h-5 mx-auto" aria-label="Leader" /> : r.rank}
        </span>
        <AvatarMark avatarId={r.player.avatarId} size={28} />
        <span className="flex-1 min-w-0 truncate text-base font-semibold">
          {r.player.name}
          {mine ? ' (you)' : ''}
        </span>
        <span className="font-mono-tabular font-bold text-base">{r.player.score}</span>
      </li>
    );
  };
  return (
    <ul className="space-y-2">
      {top.map(row)}
      {me && (
        <>
          <li aria-hidden="true" className="text-center text-[#a89f91] leading-none">
            ···
          </li>
          {row(me)}
        </>
      )}
    </ul>
  );
}

interface PhoneControllerViewProps {
  roomCode: string;
  onExitHome: () => void;
}

export function PhoneControllerView({ roomCode, onExitHome }: PhoneControllerViewProps) {
  const savedName =
    typeof window !== 'undefined' ? window.localStorage.getItem('tg_nickname') ?? '' : '';
  const savedAvatar =
    typeof window !== 'undefined' ? window.localStorage.getItem('tg_avatar') ?? 'simba' : 'simba';

  const [nickname, setNickname] = useState(savedName);
  const [avatarId, setAvatarId] = useState(savedAvatar);
  const [hasSubmittedJoin, setHasSubmittedJoin] = useState(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(window.sessionStorage.getItem(`tg_player_${roomCode.toUpperCase()}`));
  });

  const [bluffInput, setBluffInput] = useState('');
  const [guessInput, setGuessInput] = useState('');
  const [guessError, setGuessError] = useState<string | null>(null);
  const [recapOpen, setRecapOpen] = useState(false);
  // What this player picked or typed this round, so the locked-in and reveal screens can echo it back.
  const [myPick, setMyPick] = useState<string | null>(null);

  // Community riddle modal state & 18+ spice gate
  const [showRiddleForm, setShowRiddleForm] = useState(false);
  const [newRiddle, setNewRiddle] = useState('');
  const [newAnswer, setNewAnswer] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [newCounty, setNewCounty] = useState('');
  const [newContact, setNewContact] = useState('');
  const [newOrigin, setNewOrigin] = useState('');
  const [newSourceTeacher, setNewSourceTeacher] = useState('');
  const [newConsentConfirmed, setNewConsentConfirmed] = useState(false);
  const [riddleStatus, setRiddleStatus] = useState<string | null>(null);
  const [riddleIsError, setRiddleIsError] = useState(false);
  const [ageGateOpen, setAgeGateOpen] = useState(false);

  const { roomState, playerId, connectionStatus, errorMsg, sendMessage } = useRoomSocket({
    roomCode,
    role: 'player',
    playerName: nickname.trim() || 'Guest',
    avatarId,
    autoJoin: hasSubmittedJoin,
  });

  const me = roomState?.players.find((p) => p.id === playerId) ?? null;

  // Ask the server whether this room exists before the player types a nickname.
  const [roomCheck, setRoomCheck] = useState<RoomCheckResult | 'checking'>('checking');
  useEffect(() => {
    let cancelled = false;
    setRoomCheck('checking');
    checkRoom(roomCode).then((result) => {
      if (!cancelled) setRoomCheck(result);
    });
    return () => {
      cancelled = true;
    };
  }, [roomCode]);

  useEffect(() => {
    setBluffInput('');
    setGuessInput('');
    setGuessError(null);
  }, [roomState?.roundIndex, roomState?.phase]);

  // The pick lives from the moment it is made until the next round (or, in a bluff round,
  // until the voting step begins), so it is still there on the reveal screen.
  const pickScope = `${roomState?.roundIndex ?? -1}:${roomState?.phase === 'BLUFF_WRITE' ? 'write' : 'answer'}`;
  useEffect(() => {
    setMyPick(null);
  }, [pickScope]);

  const handleSubmitGuess = (e: React.FormEvent) => {
    e.preventDefault();
    if (!me) return;
    const parsed = parseGuess(guessInput);
    if (parsed === null) {
      setGuessError('Type a number only, for example 1,250 or 47.6');
      return;
    }
    setGuessError(null);
    tap();
    setMyPick(`${guessInput.trim()}${roomState?.currentPrompt?.unit ? ` ${roomState.currentPrompt.unit}` : ''}`);
    sendMessage({ type: 'player:submit_answer', playerId: me.id, numericGuess: parsed });
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = nickname.trim();
    if (!clean) return;
    window.localStorage.setItem('tg_nickname', clean);
    window.localStorage.setItem('tg_avatar', avatarId);
    tap();
    // useRoomSocket performs the join once autoJoin turns true; sending it here
    // as well would register the same phone as two players.
    setHasSubmittedJoin(true);
  };

  const handleSubmitRiddle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRiddle.trim() || !newAnswer.trim()) return;
    if (!newContact.trim()) {
      setRiddleIsError(true);
      setRiddleStatus('Enter a +254 Kenyan phone number or email for private verification.');
      return;
    }
    if (!newConsentConfirmed) {
      setRiddleIsError(true);
      setRiddleStatus('Tick the consent checkbox before submitting.');
      return;
    }
    setRiddleStatus('Sending...');
    setRiddleIsError(false);
    try {
      const res = await fetch('/api/community-riddles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          riddle: newRiddle.trim(),
          answer: newAnswer.trim(),
          authorName: newAuthor.trim() || me?.name || nickname || 'Guest',
          county: newCounty.trim() || 'Kenya',
          contact: newContact.trim(),
          originCommunity: newOrigin || undefined,
          sourceTeacher: newSourceTeacher.trim() || undefined,
          consentConfirmed: newConsentConfirmed,
          deviceId: getOrCreateDeviceId(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Could not save riddle.');
      }
      setNewRiddle('');
      setNewAnswer('');
      setNewSourceTeacher('');
      setNewConsentConfirmed(false);
      setRiddleIsError(false);
      setRiddleStatus('Submitted for review! Approved riddles go live in future games.');
      setTimeout(() => {
        setShowRiddleForm(false);
        setRiddleStatus(null);
      }, 1500);
    } catch (err) {
      setRiddleIsError(true);
      setRiddleStatus(err instanceof Error ? err.message : 'Could not save riddle.');
    }
  };

  // Pre-Join Nickname + Avatar Picker (Zero PII, < 10s entry)
  if (!hasSubmittedJoin || !me) {
    if (roomCheck === 'missing' || roomCheck === 'invalid') {
      return (
        <div className="min-h-dvh bg-[#13110f] text-[#f6f2ea] flex flex-col justify-center gap-6 p-5 max-w-md mx-auto text-center">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#e09f3e]">Room not found</p>
            <h1 className="text-3xl font-extrabold font-display">
              {roomCheck === 'invalid' ? 'That is not a room code' : `No room "${roomCode.toUpperCase()}"`}
            </h1>
            <p className="text-sm text-[#a89f91]">
              Check the code on the TV or laptop. The host may also have closed the room.
            </p>
          </div>
          <button
            onClick={onExitHome}
            className="w-full min-h-[52px] rounded-xl bg-[#e09f3e] text-[#13110f] font-bold text-base"
          >
            Back to home
          </button>
        </div>
      );
    }
    return (
      <div className="min-h-dvh bg-[#13110f] text-[#f6f2ea] flex flex-col justify-between p-5 max-w-md mx-auto">
        <header className="flex items-center justify-between h-12">
          <button
            onClick={onExitHome}
            className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center text-[#a89f91] hover:text-[#f6f2ea]"
            aria-label="Back to home"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <span className="font-mono-tabular text-sm font-bold text-[#e09f3e]">
            ROOM {roomCode}
          </span>
          <span className="w-8" />
        </header>

        <form onSubmit={handleJoinSubmit} className="my-auto space-y-6 py-4">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[#e09f3e]">Join Game Night</p>
            <h1 className="text-3xl font-extrabold font-display">Pick your nickname</h1>
            <p className="text-sm text-[#a89f91]">
              Nickname only—no email, no phone number, zero app install.
            </p>
          </div>

          <div>
            <label htmlFor="nickname-input" className="block text-xs text-[#a89f91] mb-1.5">
              Your Name on the TV
            </label>
            <input
              id="nickname-input"
              type="text"
              required
              maxLength={18}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="e.g. Otieno or Wanjiku"
              className="w-full min-h-[52px] px-4 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/15 text-base text-[#f6f2ea] focus:outline-none focus:border-[#e09f3e]"
            />
          </div>

          <div className="space-y-2">
            <span className="block text-xs text-[#a89f91]">Choose Your Emblem</span>
            <div className="grid grid-cols-4 gap-2.5">
              {AVATAR_OPTIONS.map((av) => (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => setAvatarId(av.id)}
                  className={`min-h-[58px] p-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-colors ${
                    avatarId === av.id
                      ? 'bg-[#2a2622] border-[#e09f3e]'
                      : 'bg-[#201d1a] border-[#f6f2ea]/10'
                  }`}
                >
                  <AvatarMark avatarId={av.id} size={30} />
                  <span className="text-[11px] text-[#a89f91]">{av.label}</span>
                </button>
              ))}
            </div>
          </div>

          {roomCheck === 'unreachable' && (
            <p
              role="alert"
              className="p-3 rounded-xl bg-[#c83e37]/15 border border-[#c83e37]/50 text-sm text-[#f6f2ea] font-medium"
            >
              {SERVER_UNREACHABLE_MESSAGE}
            </p>
          )}

          {errorMsg && (
            <p
              role="alert"
              className="p-3 rounded-xl bg-[#c83e37]/15 border border-[#c83e37]/50 text-sm text-[#f6f2ea] font-medium"
            >
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            className="w-full min-h-[52px] rounded-xl bg-[#e09f3e] text-[#13110f] font-bold text-base active:scale-[0.98] transition-transform"
          >
            Enter Room {roomCode}
          </button>
        </form>

        <div className="text-center text-xs text-[#a89f91] pb-2">
          Touch Grass · Ultra-light mobile controller
        </div>
      </div>
    );
  }

  const prompt = roomState?.currentPrompt;
  const formatMeta = prompt ? FORMAT_META[prompt.format] : null;
  const isClosestGuess = prompt?.format === 'una_uhakika' && prompt.twistKind === 'closest_guess';
  const myRank = rankByScore(roomState?.players ?? []).find((r) => r.player.id === me.id)?.rank ?? 1;
  const outcome = myRoundOutcome(roomState?.reveal, me.id, me.lastPointsDelta);
  const countyLandmark =
    prompt?.format === 'county_clash'
      ? matchCountyLandmark(prompt.countyName ?? roomState?.reveal?.countyName, prompt.id)
      : null;

  return (
    <div className="min-h-dvh bg-[#13110f] text-[#f6f2ea] flex flex-col justify-between max-w-md mx-auto">
      {/* Compact Sticky Mobile Top Bar (<= 15% viewport height) */}
      <header className="sticky top-0 z-30 h-14 px-4 bg-[#13110f]/95 backdrop-blur-md border-b border-[#f6f2ea]/10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={onExitHome}
            className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center text-[#a89f91]"
            aria-label="Leave room"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <AvatarMark avatarId={me.avatarId} size={30} />
          <span className="text-sm font-semibold truncate">{me.name}</span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="text-xs text-[#a89f91]">
            {connectionStatus === 'connected' ? `Room ${roomCode}` : 'Reconnecting...'}
          </span>
          <span className="font-mono-tabular text-sm font-bold text-[#e09f3e]">
            {me.score} pts
          </span>
        </div>
      </header>

      {/* Main Controller Body + Bottom Thumb Zone */}
      <main className="flex-1 flex flex-col justify-between p-4 pb-6 gap-5">
        {!roomState && (
          <div className="my-auto text-center text-sm text-[#a89f91]">Syncing room state...</div>
        )}

        {/* Countdown, pinned under the top bar so it stays in view if the page scrolls */}
        {(roomState?.phase === 'QUESTION_ACTIVE' || roomState?.phase === 'BLUFF_WRITE') && (
          <div className="sticky top-14 z-20 -mx-4 -mt-4 mb-1 px-4 py-2.5 bg-[#13110f]/95 backdrop-blur-md">
            <PhoneTimer endsAt={roomState.timerEndsAt} durationMs={roomState.timerDurationMs} />
          </div>
        )}

        {/* LOBBY */}
        {roomState?.phase === 'LOBBY' && (
          <>
            <div className="space-y-4 pt-2">
              <div className="p-5 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 space-y-3">
                <KitengeBorderStrip className="rounded-full overflow-hidden" />
                <div className="flex items-center gap-3">
                  <AvatarMark avatarId={me.avatarId} size={48} />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#e09f3e]">You are in!</p>
                    <h1 className="text-2xl font-bold font-display truncate">{me.name}</h1>
                  </div>
                </div>
                <p className="flex items-start gap-2.5 text-base text-[#f6f2ea]">
                  <span className="mt-2 w-2.5 h-2.5 shrink-0 rounded-full bg-[#e09f3e] animate-pulse" aria-hidden="true" />
                  Waiting for the host to start. Eyes on the shared screen.
                </p>
              </div>

              <div className="space-y-2.5">
                <p className="text-sm text-[#a89f91]">
                  {roomState.players.length} player{roomState.players.length === 1 ? '' : 's'} in the room ·{' '}
                  <span className="capitalize">{roomState.mode.replace('_', ' ')}</span> ·{' '}
                  <span className="capitalize">{roomState.energy}</span>
                </p>
                <ul className="flex flex-wrap gap-2">
                  {roomState.players.map((p) => (
                    <li
                      key={p.id}
                      className={`flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-full border text-sm font-medium ${
                        p.id === me.id
                          ? 'bg-[#e09f3e]/15 border-[#e09f3e]/60'
                          : 'bg-[#201d1a] border-[#f6f2ea]/10'
                      }`}
                    >
                      <AvatarMark avatarId={p.avatarId} size={24} />
                      <span className="max-w-[8rem] truncate">{p.name}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {me.isAudience && (
                <div className="p-4 rounded-xl bg-[#201d1a] border border-[#e09f3e]/40 text-xs text-[#e09f3e]">
                  Audience Mode active: you can vote and answer along with the Big Room crowd!
                </div>
              )}
            </div>

            {/* Bottom Thumb Zone Actions */}
            <div className="space-y-3 mt-auto">
              {roomState.mode === 'couples' && (
                <button
                  onClick={() => {
                    if (!me.spiceOptIn && !hasConfirmed18Plus()) {
                      setAgeGateOpen(true);
                      return;
                    }
                    tap();
                    sendMessage({ type: 'player:toggle_spice', playerId: me.id });
                  }}
                  className={`w-full min-h-[52px] px-4 rounded-xl border font-semibold text-sm flex items-center justify-between transition-colors ${
                    me.spiceOptIn
                      ? 'bg-[#e09f3e]/20 border-[#e09f3e] text-[#f6f2ea]'
                      : 'bg-[#201d1a] border-[#f6f2ea]/15 text-[#a89f91]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Heart className="w-4 h-4 text-[#e09f3e]" />
                    Couples Spice Dial
                  </span>
                  <span>{me.spiceOptIn ? 'Opted In' : 'Tap to Opt In'}</span>
                </button>
              )}

              <button
                onClick={() => {
                  if (!newAuthor) setNewAuthor(me.name || nickname || '');
                  setShowRiddleForm(true);
                }}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/15 text-sm font-semibold text-[#f6f2ea] flex items-center justify-center gap-2"
              >
                <PlusCircle className="w-4 h-4 text-[#e09f3e]" />
                Submit a Community Riddle
              </button>
            </div>
          </>
        )}

        {/* TEGA RITUAL */}
        {roomState?.phase === 'TEGA_RITUAL' && (
          <div className="flex-1 flex flex-col justify-between py-4">
            <div className="space-y-2 text-center mt-8">
              <p className="text-xs font-semibold text-[#e09f3e]">Kitendawili Call &amp; Response</p>
              <h2 className="text-3xl font-extrabold font-display">“Kitendawili!”</h2>
              <p className="text-sm text-[#a89f91]">
                Shout “Tega!” in the room and tap below to unlock the riddle.
              </p>
            </div>

            <button
              onClick={() => {
                tap();
                sendMessage({ type: 'player:tega_ready', playerId: me.id });
              }}
              disabled={roomState.tegaReadyIds.includes(me.id)}
              className={`w-full min-h-[84px] rounded-2xl font-extrabold font-display text-2xl active:scale-[0.98] transition-transform ${
                roomState.tegaReadyIds.includes(me.id)
                  ? 'bg-[#2d936c] text-[#f6f2ea]'
                  : 'bg-[#e09f3e] text-[#13110f]'
              }`}
            >
              {roomState.tegaReadyIds.includes(me.id) ? 'TEGA! Ready ✓' : 'TEGA!'}
            </button>
          </div>
        )}

        {/* BLUFF WRITE */}
        {roomState?.phase === 'BLUFF_WRITE' && prompt && (
          <div className="flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <p className="text-sm text-[#e09f3e] font-semibold">Sheng Dictionary Bluff</p>
                {prompt.isAiGenerated && (
                  <span className="text-[11px] text-[#a89f91]">AI generated</span>
                )}
              </div>
              <h2 className="text-xl font-bold font-display">{prompt.prompt}</h2>
            </div>

            {me.hasResponded ? (
              <div className="my-auto p-6 rounded-2xl bg-[#201d1a] border border-[#2d936c]/50 text-center space-y-2">
                <Check className="w-7 h-7 text-[#2d936c] mx-auto" />
                <p className="font-semibold text-lg">Bluff submitted!</p>
                {myPick && <p className="text-sm text-[#f6f2ea]">“{myPick}”</p>}
                <p className="text-sm text-[#a89f91]">Waiting for the rest of the room...</p>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!bluffInput.trim()) return;
                  tap();
                  setMyPick(bluffInput.trim());
                  sendMessage({
                    type: 'player:submit_bluff',
                    playerId: me.id,
                    text: bluffInput.trim(),
                  });
                }}
                className="mt-auto space-y-3"
              >
                <div className="space-y-1.5">
                  <textarea
                    rows={3}
                    maxLength={80}
                    required
                    value={bluffInput}
                    onChange={(e) => setBluffInput(e.target.value)}
                    placeholder="Write a fake but believable meaning (max 80 chars)..."
                    className="w-full p-4 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/15 text-base text-[#f6f2ea] focus:outline-none focus:border-[#e09f3e]"
                  />
                  <div className="text-right text-[11px] font-mono-tabular text-[#a89f91]">
                    {bluffInput.length}/80
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full min-h-[52px] rounded-xl bg-[#e09f3e] text-[#13110f] font-bold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
                >
                  <Send className="w-4 h-4" />
                  Send Fake Meaning
                </button>
              </form>
            )}
          </div>
        )}

        {/* QUESTION ACTIVE */}
        {roomState?.phase === 'QUESTION_ACTIVE' && prompt && (
          <div className="flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-3 text-sm text-[#a89f91]">
                <span className="text-[#e09f3e] font-semibold min-w-0">
                  {formatMeta?.label}
                  {prompt.category ? ` · ${prompt.category}` : ''}
                  {prompt.isAiGenerated && (
                    <span className="ml-2 text-xs font-normal text-[#a89f91]">· AI generated</span>
                  )}
                </span>
                <span className="capitalize shrink-0 whitespace-nowrap">
                  {prompt.tier} ·{' '}
                  {(prompt.format === 'sheng_bluff' && roomState.bluffChoices.length > 0
                    ? 300
                    : TIER_POINTS[prompt.tier]) * (roomState.isDoublePoints ? 2 : 1)}{' '}
                  pts
                </span>
              </div>

              {prompt.format !== 'county_clash' && prompt.format !== 'name_the_jam' && (
                <Suspense fallback={null}>
                  <div className="hidden [@media(min-height:700px)]:block w-44 max-w-full mx-auto">
                    <RoundFormatIllustration format={prompt.format} />
                  </div>
                </Suspense>
              )}

              {(prompt.format === 'county_clash' || prompt.format === 'name_the_jam') && (
                <Suspense fallback={null}>
                  {prompt.format === 'county_clash' && countyLandmark && (
                    <div className="mx-auto w-full" style={{ maxWidth: '34dvh' }}>
                      <CountyLandmarkMedia landmarkId={countyLandmark.id} alt={countyLandmark.label} />
                    </div>
                  )}
                  {prompt.format === 'county_clash' && !countyLandmark && prompt.category && (
                    <div className="flex items-center gap-2.5">
                      <CountyCategoryIcon category={prompt.category} size={34} />
                      <span className="text-sm text-[#a89f91]">{prompt.category} Question</span>
                    </div>
                  )}
                  {prompt.format === 'name_the_jam' && (
                    <div className="w-56 [@media(max-height:700px)]:w-36 max-w-full rounded-xl overflow-hidden">
                      <MusicGenreArt theme={prompt.musicTheme ?? prompt.category} era={prompt.musicEra} />
                    </div>
                  )}
                </Suspense>
              )}

              <h2 className="text-xl font-bold font-display leading-snug">{prompt.prompt}</h2>
              {errorMsg && <p className="text-xs text-[#c83e37] font-medium">{errorMsg}</p>}
            </div>

            {me.hasResponded ? (
              <div className="my-auto p-6 rounded-2xl bg-[#201d1a] border border-[#2d936c]/50 text-center space-y-2">
                <Check className="w-7 h-7 text-[#2d936c] mx-auto" />
                <p className="font-semibold text-lg">Answer locked in!</p>
                {myPick && (
                  <p className="text-base text-[#f6f2ea]">
                    You chose <span className="font-bold">{myPick}</span>
                  </p>
                )}
                <p className="text-sm text-[#a89f91]">Look up at the shared screen for the reveal.</p>
              </div>
            ) : (
              <div className="mt-auto space-y-2.5">
                {/* Una Uhakika? closest guess: type a number, nearest wins */}
                {isClosestGuess ? (
                  <form onSubmit={handleSubmitGuess} className="space-y-2.5">
                    <label htmlFor="closest-guess" className="block text-sm text-[#a89f91]">
                      Closest guess wins. Near misses still earn points.
                    </label>
                    <div className="flex items-stretch gap-2">
                      <input
                        id="closest-guess"
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        autoFocus
                        value={guessInput}
                        onChange={(e) => setGuessInput(e.target.value.slice(0, 14))}
                        placeholder="Your guess"
                        className="flex-1 min-w-0 min-h-[56px] px-4 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/20 text-xl font-bold font-mono-tabular text-[#f6f2ea] placeholder:text-[#a89f91]/60 focus:outline-none focus:border-[#e09f3e]"
                      />
                      {prompt.unit && (
                        <span className="flex items-center text-sm font-semibold text-[#e09f3e] shrink-0 max-w-[110px] leading-tight">
                          {prompt.unit}
                        </span>
                      )}
                    </div>
                    {guessError && <p className="text-xs text-[#c83e37] font-medium">{guessError}</p>}
                    <button
                      type="submit"
                      disabled={!guessInput.trim()}
                      className="w-full min-h-[56px] rounded-xl bg-[#e09f3e] text-[#13110f] font-bold flex items-center justify-center gap-2 disabled:opacity-45 active:scale-[0.98] transition-transform"
                    >
                      <Send className="w-4 h-4" /> Lock in my guess
                    </button>
                  </form>
                ) : prompt.format === 'sheng_bluff' && roomState.bluffChoices.length > 0 ? (
                  <>
                    {roomState.bluffChoices.map((b, idx) => (
                      <button
                        key={b.id}
                        disabled={Boolean(b.isOwn)}
                        onClick={() => {
                          if (b.isOwn) return;
                          tap();
                          setMyPick(`${optionLetter(idx)}. ${b.text}`);
                          sendMessage({
                            type: 'player:submit_answer',
                            playerId: me.id,
                            bluffOptionId: b.id,
                          });
                        }}
                        className={`w-full min-h-[60px] p-3 rounded-xl border text-left flex items-start justify-between gap-3 transition-transform ${
                          b.isOwn
                            ? 'bg-[#1a1714] border-[#f6f2ea]/10 opacity-55 cursor-not-allowed'
                            : 'bg-[#201d1a] border-[#f6f2ea]/15 active:scale-[0.98] hover:border-[#e09f3e]'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <span
                            className={`w-9 h-9 rounded-lg flex items-center justify-center font-mono-tabular font-extrabold text-base shrink-0 ${
                              b.isOwn ? 'bg-[#f6f2ea]/15 text-[#a89f91]' : OPTION_STYLES[idx % OPTION_STYLES.length].chip
                            }`}
                          >
                            {optionLetter(idx)}
                          </span>
                          <span className="text-base font-medium pt-1">{b.text}</span>
                        </div>
                        {b.isOwn && (
                          <span className="text-xs text-[#a89f91] shrink-0 pt-1.5">Your bluff</span>
                        )}
                      </button>
                    ))}
                  </>
                ) : prompt.format === 'icebreaker' && prompt.icebreakerSubType === 'most_likely' ? (
                  <div className="grid grid-cols-2 gap-2.5">
                    {roomState.players.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => {
                          tap();
                          setMyPick(p.name);
                          sendMessage({
                            type: 'player:submit_answer',
                            playerId: me.id,
                            targetPlayerId: p.id,
                          });
                        }}
                        className="min-h-[54px] px-3 py-2.5 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/15 flex items-center gap-2.5 active:scale-[0.98] transition-transform hover:border-[#e09f3e]"
                      >
                        <AvatarMark avatarId={p.avatarId} size={28} />
                        <span className="text-base font-semibold truncate">{p.name}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  (prompt.options && prompt.options.length > 0
                    ? prompt.options
                    : ['Completed (+150 pts)', 'Skip (Zero Penalty)']
                  ).map((opt, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        tap();
                        setMyPick(`${optionLetter(idx)}. ${opt}`);
                        sendMessage({
                          type: 'player:submit_answer',
                          playerId: me.id,
                          optionIndex: idx,
                        });
                      }}
                      className={`w-full min-h-[60px] p-3 rounded-xl bg-[#201d1a] border ${
                        OPTION_STYLES[idx % OPTION_STYLES.length].ring
                      } text-left flex items-center gap-3 active:scale-[0.98] transition-transform`}
                    >
                      <span
                        className={`w-9 h-9 rounded-lg flex items-center justify-center font-mono-tabular font-extrabold text-base shrink-0 ${
                          OPTION_STYLES[idx % OPTION_STYLES.length].chip
                        }`}
                      >
                        {optionLetter(idx)}
                      </span>
                      <span className="text-base font-medium">{opt}</span>
                    </button>
                  ))
                )}

                {/* Zero-penalty skip for icebreakers */}
                {prompt.format === 'icebreaker' && (
                  <button
                    onClick={() => {
                      tap();
                      setMyPick('Skipped');
                      sendMessage({
                        type: 'player:submit_answer',
                        playerId: me.id,
                        skipped: true,
                      });
                    }}
                    className="w-full min-h-[44px] rounded-xl text-sm font-semibold text-[#a89f91] hover:text-[#f6f2ea]"
                  >
                    Skip This Prompt (Zero Penalty)
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* ROUND REVEAL: what happened to me, and the answer */}
        {roomState?.phase === 'ROUND_REVEAL' && (
          <div className="my-auto space-y-4">
            <div
              className={`p-5 rounded-2xl border text-center space-y-1.5 ${
                outcome.kind === 'scored'
                  ? 'bg-[#2d936c]/15 border-[#2d936c]/60'
                  : 'bg-[#201d1a] border-[#f6f2ea]/10'
              }`}
            >
              <p className="text-sm font-semibold text-[#e09f3e]">
                {roomState.reveal?.category
                  ? `${roomState.reveal.countyName ? `${roomState.reveal.countyName} · ` : ''}${roomState.reveal.category}`
                  : 'Round Update'}
              </p>
              <p
                className={`text-lg font-bold ${
                  outcome.kind === 'scored' ? 'text-[#2d936c]' : 'text-[#a89f91]'
                }`}
              >
                {outcome.kind === 'scored' ? outcome.reason || 'Nice one!' : 'No points this time'}
              </p>
              <p className="text-5xl font-extrabold font-mono-tabular text-[#f6f2ea]">
                {outcome.kind === 'scored' ? `+${outcome.points}` : '0'}
                <span className="text-xl font-bold text-[#a89f91]"> pts</span>
              </p>
              <p className="text-sm text-[#a89f91]">
                Rank <span className="text-[#f6f2ea] font-bold">#{myRank}</span> · Streak{' '}
                <span className="text-[#f6f2ea] font-bold">{me.streak}</span>
              </p>
            </div>

            {(roomState.reveal?.correctAnswer || myPick) && (
              <div className="p-4 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 space-y-2.5">
                {prompt?.format === 'kitendawili' && roomState.reveal?.correctAnswer && (
                  <div className="flex justify-center">
                    <Suspense fallback={null}>
                      <RiddleAnswerArt answer={roomState.reveal.correctAnswer} size={96} />
                    </Suspense>
                  </div>
                )}
                {prompt?.format === 'county_clash' && countyLandmark && (
                  <Suspense fallback={null}>
                    <div className="mx-auto w-full" style={{ maxWidth: '30dvh' }}>
                      <CountyLandmarkMedia landmarkId={countyLandmark.id} alt={countyLandmark.label} />
                    </div>
                  </Suspense>
                )}
                {roomState.reveal?.correctAnswer && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#a89f91]">The answer</p>
                    <p className="text-xl font-bold font-display leading-snug">{roomState.reveal.correctAnswer}</p>
                  </div>
                )}
                {myPick && (
                  <p className="text-sm text-[#a89f91]">
                    You chose: <span className="text-[#f6f2ea] font-semibold">{myPick}</span>
                  </p>
                )}
              </div>
            )}

            {roomState.reveal?.culturalNote && (
              <p className="text-sm text-[#a89f91] leading-relaxed px-1">{roomState.reveal.culturalNote}</p>
            )}
          </div>
        )}

        {/* SCOREBOARD: where I stand */}
        {roomState?.phase === 'SCOREBOARD' && (
          <div className="my-auto space-y-4">
            <div className="text-center space-y-1">
              <p className="text-sm font-semibold text-[#e09f3e]">Live Standings</p>
              <h2 className="text-3xl font-extrabold font-display">You are #{myRank}</h2>
              <p className="text-sm text-[#a89f91]">
                {me.score} pts
                {outcome.kind === 'scored' ? ` · +${outcome.points} this round` : ''}
              </p>
            </div>
            <StandingsList players={roomState.players} meId={me.id} />
            <p className="text-center text-sm text-[#a89f91]">The next round starts on the shared screen.</p>
          </div>
        )}

        {/* GAME OVER */}
        {roomState?.phase === 'GAME_OVER' && (
          <div className="flex-1 flex flex-col justify-between gap-4 py-2">
            <div className="p-5 rounded-2xl bg-[#201d1a] border border-[#e09f3e]/40 text-center space-y-2">
              <p className="text-sm font-semibold text-[#e09f3e]">
                {myRank === 1 ? 'You won! Mshindi!' : 'Final Standing'}
              </p>
              <h2 className="text-5xl font-extrabold font-display">Rank #{myRank}</h2>
              <p className="text-2xl font-mono-tabular font-bold text-[#2d936c]">{me.score} pts</p>
            </div>

            <StandingsList players={roomState.players} meId={me.id} />

            <button
              onClick={() => setRecapOpen(true)}
              className="w-full min-h-[52px] rounded-xl bg-[#2d936c] text-[#f6f2ea] font-semibold text-base flex items-center justify-center gap-2"
            >
              <Share2 className="w-4 h-4" />
              Save WhatsApp Recap Card
            </button>

            <RecapCardModal
              open={recapOpen}
              onClose={() => setRecapOpen(false)}
              roomCode={roomState.code}
              mode={roomState.mode}
              players={roomState.players}
            />
          </div>
        )}
      </main>

      {/* Bottom Sheet for Submitting Community Riddle */}
      {showRiddleForm && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSubmitRiddle}
            className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-[#201d1a] rounded-t-3xl sm:rounded-2xl p-6 space-y-3.5 border-t border-[#f6f2ea]/15"
          >
            <div className="w-10 h-1.5 bg-[#f6f2ea]/20 rounded-full mx-auto sm:hidden" />
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold font-display">Submit a Community Kitendawili</h3>
              <button
                type="button"
                onClick={() => setShowRiddleForm(false)}
                className="text-xs text-[#a89f91] min-h-[44px] px-2"
              >
                Close
              </button>
            </div>
            <p className="text-xs text-[#a89f91]">
              Riddles are reviewed before going live (max 3 per device per day).
            </p>

            <input
              type="text"
              required
              value={newRiddle}
              onChange={(e) => setNewRiddle(e.target.value)}
              placeholder='Riddle e.g. "Nikitembea ananifuata..."'
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-sm"
            />
            <input
              type="text"
              required
              value={newAnswer}
              onChange={(e) => setNewAnswer(e.target.value)}
              placeholder="Answer (e.g. Kivuli / Shadow)"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                value={newAuthor}
                onChange={(e) => setNewAuthor(e.target.value)}
                placeholder="Your Name"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-sm"
              />
              <input
                type="text"
                required
                value={newCounty}
                onChange={(e) => setNewCounty(e.target.value)}
                placeholder="County (e.g. Kisumu)"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-sm"
              />
            </div>

            <div>
              <input
                type="text"
                required
                value={newContact}
                onChange={(e) => setNewContact(e.target.value)}
                placeholder="Private verification: +254712345678 or email"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-sm"
              />
              <span className="text-[11px] text-[#a89f91] mt-1 block">
                Required for verification only — never shown publicly.
              </span>
            </div>

            <select
              value={newOrigin}
              onChange={(e) => setNewOrigin(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-sm text-[#f6f2ea]"
            >
              <option value="">Community / Language of origin (optional)</option>
              {RIDDLE_ORIGIN_OPTIONS.map((origin) => (
                <option key={origin} value={origin}>
                  {origin}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={newSourceTeacher}
              onChange={(e) => setNewSourceTeacher(e.target.value)}
              placeholder="Who taught you this riddle / source (optional)"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-sm"
            />

            <label className="flex items-start gap-2.5 text-xs text-[#a89f91] cursor-pointer select-none">
              <input
                type="checkbox"
                required
                checked={newConsentConfirmed}
                onChange={(e) => setNewConsentConfirmed(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[#f6f2ea]/30 accent-[#e09f3e]"
              />
              <span>
                I confirm this riddle is traditional or my own, and I agree my name and county may
                be shown with it.
              </span>
            </label>

            {riddleStatus && (
              <p className={`text-xs ${riddleIsError ? 'text-[#c83e37]' : 'text-[#2d936c]'}`}>
                {riddleStatus}
              </p>
            )}
            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-[#e09f3e] text-[#13110f] font-bold text-sm"
            >
              Submit for Review
            </button>
          </form>
        </div>
      )}

      <AgeGateModal
        open={ageGateOpen}
        contextLabel="Couples Spice Dial"
        onCancel={() => setAgeGateOpen(false)}
        onConfirm={() => {
          mark18PlusConfirmed();
          setAgeGateOpen(false);
          if (me) {
            tap();
            sendMessage({ type: 'player:toggle_spice', playerId: me.id });
          }
        }}
      />
    </div>
  );
}
