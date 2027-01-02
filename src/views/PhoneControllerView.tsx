import { BRAND_NAME, BRAND_TAGLINE } from '../shared/brand';
import { ENERGY_LABELS, MODE_LABELS, isBluffFormat, tierLabel } from '../shared/types';
import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Crown, Dices, Flag, Heart, PlusCircle, Send, Share2, UserCircle2, WifiOff, X } from '../components/icons';
import { AgeGateModal } from '../components/AgeGateModal';
import { AnswerOptionTile } from '../components/AnswerOptionTile';
import { AvatarMark } from '../components/AvatarMark';
import { BrandLogo, BrandSymbol } from '../components/BrandMark';
import { NewTitles } from '../components/NewTitles';
import { ScoreMoments } from '../components/ScoreMoments';
import { scoreMoments, scoreMomentText } from '../lib/scoreMoments';
import { NumberPlate } from '../components/kit/NumberPlate';
import { PartnerGuessChoices } from '../components/PartnerGuessChoices';
import { PartnerReveals } from '../components/PartnerReveals';
import { IcebreakerRuleCard } from '../components/IcebreakerRuleCard';
import { RankedNightNote } from '../components/RankedNight';
import { PhoneHostControls } from '../components/PhoneHostControls';
import { PhonePodium } from '../components/PhonePodium';
import { carryingOnLine, gamesTogetherLine } from '../shared/playAgain';
import { PhoneRoomInvite } from '../components/PhoneRoomInvite';
import { PhoneRoundResults } from '../components/PhoneRoundResults';
import { ReportQuestionModal } from '../components/ReportQuestionModal';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { matchCountyLandmark } from '../components/art/CountyClashArt';
import { CountyLandmarkMedia } from '../components/art/CountyLandmarkMedia';
import { RoomEnded } from '../components/RoomEnded';
import { RecapCardModal } from '../components/RecapCardModal';
import { useAuth } from '../lib/authContext';
import { hostAuthHeaders } from '../lib/hostAccount';
import { generateEastAfricanNickname } from '../lib/nicknameGenerator';
import { checkRoom, SERVER_UNREACHABLE_MESSAGE, type RoomCheckResult } from '../lib/roomApi';

const MusicGenreArt = lazy(() =>
  import('../components/art/MusicGenreArt').then((m) => ({ default: m.MusicGenreArt }))
);
const RoundFormatIllustration = lazy(() =>
  import('../components/art/RoundFormatCards').then((m) => ({ default: m.RoundFormatIllustration }))
);
const ReferencePhoto = lazy(() =>
  import('../components/art/ReferencePhoto').then((m) => ({ default: m.ReferencePhoto }))
);
import {
  getOrCreateDeviceId,
  hasConfirmed18Plus,
  mark18PlusConfirmed,
} from '../lib/deviceConsent';
import { soundFx } from '../lib/soundFx';
import { recordTopicAnswer, roomTopicAnswer } from '../lib/topicTitles';
import { getUiCopy, type UiCopy } from '../lib/uiCopy';
import { rankByScore } from '../lib/tvControls';
import {
  myRoundOutcome,
  secondsLeft,
  standingsWindow,
  timerFraction,
  coupleRoundEnding,
  coupleRoundProgress,
} from '../lib/phoneHelpers';
import { loadChosenEmblem, saveChosenEmblem } from '../lib/emblem';
import { loadSeat } from '../lib/roomSeat';
import { useRememberShown } from '../lib/recentPrompts';
import { useRoomSocket } from '../lib/useRoomSocket';
import { useScreenAwake } from '../lib/useScreenAwake';
import { gameMood, useMood } from '../lib/mood';
import { canVoteForSelf, coupleRoundName, guessesPartner, icebreakerPoints, verdictLabels } from '../shared/icebreakerRules';
import { parseGuess } from '../shared/twistScoring';
import type { PlayerPublic } from '../shared/types';
import {
  AVATAR_OPTIONS,
  FORMAT_META,
  RIDDLE_ORIGIN_OPTIONS,
  TIER_POINTS,
} from '../shared/types';
import { isRudeName, RUDE_NAME_MESSAGE } from '../shared/rudeWords';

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
      <div className="flex-1 h-2 rounded-full bg-fg/10 overflow-hidden">
        <div
          className={`h-full rounded-full ${urgent ? 'bg-tomato' : 'bg-gold'}`}
          style={{ width: `${timerFraction(endsAt, durationMs, now) * 100}%` }}
        />
      </div>
      <span
        className={`w-10 text-right font-mono-tabular text-base font-extrabold ${
          urgent ? 'text-bad' : 'text-accent'
        }`}
      >
        {left}s
      </span>
    </div>
  );
}

/** How long the phones let the TV go first with the winner. */
const RESULT_AFTER_TV_MS = 1500;

/** Shown between the tap and the moment the game says it has the answer. */
function SendingCard({ pick, offline, copy }: { pick: string | null; offline: boolean; copy: UiCopy }) {
  return (
    <div role="status" className="my-auto p-6 rounded-2xl bg-panel border-3 border-transparent text-center space-y-2">
      <Send className="w-7 h-7 text-accent mx-auto" />
      <p className="font-semibold text-lg">{copy.sendingTitle}</p>
      {pick && <p className="text-base font-bold text-fg">{pick}</p>}
      {offline && <p className="text-sm text-muted">{copy.sendingOffline}</p>}
    </div>
  );
}

/** Top few players plus the viewer, so everyone can find themselves on a small screen. */
function StandingsList({
  players,
  meId,
  youLabel = 'you',
}: {
  players: PlayerPublic[];
  meId: string;
  youLabel?: string;
}) {
  const { top, me } = standingsWindow(players, meId, 5);
  const row = (r: { player: PlayerPublic; rank: number }) => {
    const mine = r.player.id === meId;
    const isLeader = r.rank === 1 && r.player.score > 0;
    return (
      <li
        key={r.player.id}
        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border transition-all ${
          isLeader
            ? 'bg-panel border-transparent winner-golden-aura'
            : 'bg-panel border-transparent'
        }`}
      >
        <span className="w-6 text-center font-mono-tabular font-extrabold text-accent">
          {r.rank === 1 ? (
            <Crown className="w-5 h-5 mx-auto" aria-label="Leader" />
          ) : (
            r.rank
          )}
        </span>
        <AvatarMark avatarId={r.player.avatarId} size={28} />
        <span className="flex-1 min-w-0 truncate text-base font-semibold">
          {r.player.name}
          {mine ? ` (${youLabel})` : ''}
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
          <li aria-hidden="true" className="text-center text-muted leading-none">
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

  const { activeUser, firebaseUser, openAuthModal } = useAuth();
  const [nickname, setNickname] = useState(savedName);
  const [avatarId, setAvatarId] = useState<string | null>(loadChosenEmblem);
  /** Set when this phone made the room, for a game without a TV. */
  const [madeHere] = useState(() => window.sessionStorage.getItem(`tg_host_secret_${roomCode.toUpperCase()}`));
  const [nameRefused, setNameRefused] = useState(false);
  const [hasSubmittedJoin, setHasSubmittedJoin] = useState(() => {
    return Boolean(loadSeat(roomCode));
  });

  useEffect(() => {
    if (!hasSubmittedJoin && activeUser) {
      setNickname((prev) => prev || activeUser.displayName.slice(0, 18));
      // An account that never chose an animal reports the lion, so ask this browser about that one.
      setAvatarId((prev) => (activeUser.avatarId === 'simba' ? loadChosenEmblem() ?? prev : activeUser.avatarId));
    }
  }, [activeUser, hasSubmittedJoin]);

  const [bluffInput, setBluffInput] = useState('');
  const [guessInput, setGuessInput] = useState('');
  const [guessError, setGuessError] = useState<string | null>(null);
  const [recapOpen, setRecapOpen] = useState(false);
  /** The question being reported. Kept here so the form stays put when the game moves on. */
  const [reporting, setReporting] = useState<{ id: string; format: string; prompt: string } | null>(null);
  const [reportedIds, setReportedIds] = useState<string[]>([]);
  // What this player picked or typed this round, so the locked-in and reveal screens can echo it back.
  const [myPick, setMyPick] = useState<string | null>(null);
  /** Guess my answer: the player's own choice, held here until they have guessed their partner's. */
  const [ownChoice, setOwnChoice] = useState<number | null>(null);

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

  const {
    roomState,
    playerId,
    connectionStatus,
    errorMsg,
    nameMatch,
    clearError,
    claimSeatOnJoin,
    resumeHere,
    leaveSeat,
    sendMessage,
    submitAnswer,
    delivery,
  } = useRoomSocket({
    roomCode,
    role: 'player',
    hostSecret: madeHere ?? undefined,
    playerName: nickname.trim() || 'Guest',
    avatarId: avatarId ?? undefined,
    autoJoin: hasSubmittedJoin,
  });

  const me = roomState?.players.find((p) => p.id === playerId) ?? null;

  // This player should not meet the same question again in another room.
  const shown = me ? roomState?.currentPrompt : null;
  useRememberShown(shown && !shown.ownCategory && !shown.isAiGenerated ? shown.id : null, roomState?.partnerPrompt?.id);

  // What this player knows counts towards the titles kept on their own phone.
  const answered = roomTopicAnswer(roomState, me?.id);
  useEffect(() => {
    if (answered) recordTopicAnswer(answered);
    // The same answer comes back as a new object with every message from the room.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answered?.questionId, answered?.right]);

  // The room turned this join down, so the next press of the button must try again.
  useEffect(() => {
    if (errorMsg && !me) setHasSubmittedJoin(false);
  }, [errorMsg, me]);

  const scored =
    me && roomState?.phase === 'ROUND_REVEAL'
      ? myRoundOutcome(roomState.reveal, me.id, me.lastPointsDelta).kind === 'scored'
      : null;
  useMood(
    scored === null
      ? gameMood(roomState?.phase, roomState?.currentPrompt?.format)
      : scored
        ? 'right'
        : 'wrong'
  );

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
    setOwnChoice(null);
  }, [pickScope]);

  // Everyone watches the TV for the winner, so the phones follow a moment after it.
  const over = roomState?.phase === 'GAME_OVER';
  const sawGameRef = useRef(false);
  const [resultOpen, setResultOpen] = useState(false);
  const loaded = Boolean(roomState && me);
  const noTv = roomState?.onPhones ?? false;
  useEffect(() => {
    if (!loaded) return;
    if (!over) {
      sawGameRef.current = true;
      setResultOpen(false);
      return;
    }
    const id = window.setTimeout(() => setResultOpen(true), noTv || !sawGameRef.current ? 0 : RESULT_AFTER_TV_MS);
    return () => window.clearTimeout(id);
  }, [loaded, over, noTv]);
  /** The TV is naming the winner right now. */
  const waitingForTv = over && !noTv && !resultOpen;

  const lastPhaseCueRef = useRef<string | null>(null);
  useEffect(() => {
    if (!roomState || !me || waitingForTv) return;
    const key = `${roomState.roundIndex}:${roomState.phase}:${roomState.podium?.shown.length ?? ''}`;
    if (lastPhaseCueRef.current === key) return;
    const prev = lastPhaseCueRef.current;
    lastPhaseCueRef.current = key;
    if (!prev && roomState.phase === 'LOBBY') return;

    if (
      roomState.phase === 'TEGA_RITUAL' ||
      roomState.phase === 'BLUFF_WRITE' ||
      roomState.phase === 'QUESTION_ACTIVE' ||
      roomState.phase === 'SCOREBOARD'
    ) {
      soundFx.playTransition();
    } else if (roomState.phase === 'ROUND_REVEAL') {
      const roundResult = myRoundOutcome(roomState.reveal, me.id, me.lastPointsDelta);
      if (roundResult.kind === 'scored') {
        soundFx.playCorrect();
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate([25, 45, 25]);
        }
      } else {
        soundFx.playWrong();
      }
    } else if (roomState.phase === 'PODIUM') {
      if (roomState.onPhones) soundFx.playScoreboardFanfare();
    } else if (roomState.phase === 'GAME_OVER') {
      const rank = rankByScore(roomState.players).find((r) => r.player.id === me.id)?.rank ?? 2;
      if (rank === 1) {
        soundFx.playVictory();
      } else {
        soundFx.playScoreboardFanfare();
      }
    }
  }, [roomState, me, waitingForTv]);

  const onPhones = roomState?.onPhones ?? false;
  const copy = getUiCopy(roomState?.languageMix, onPhones);
  // With no TV, a phone that locks itself stops showing the game.
  useScreenAwake(onPhones && me !== null);

  const submit = (kind: 'answer' | 'bluff', choice: Record<string, unknown>) => {
    const promptId = roomState?.currentPrompt?.id;
    if (!me || !promptId) return;
    submitAnswer({ kind, promptId, payload: { type: `player:submit_${kind}`, playerId: me.id, ...choice } });
  };
  /** Tapped here, but the game has not said that it has it. */
  const sending =
    delivery?.status === 'sending' &&
    delivery.promptId === roomState?.currentPrompt?.id &&
    delivery.kind === (roomState?.phase === 'BLUFF_WRITE' ? 'bluff' : 'answer');

  const handleSubmitGuess = (e: React.FormEvent) => {
    e.preventDefault();
    if (!me) return;
    const parsed = parseGuess(guessInput);
    if (parsed === null) {
      setGuessError(copy.closestGuessError);
      return;
    }
    setGuessError(null);
    tap();
    setMyPick(`${guessInput.trim()}${roomState?.currentPrompt?.unit ? ` ${roomState.currentPrompt.unit}` : ''}`);
    submit('answer', { numericGuess: parsed });
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = nickname.trim();
    if (!clean) return;
    if (isRudeName(clean)) {
      setNameRefused(true);
      return;
    }
    window.localStorage.setItem('tg_nickname', clean);
    if (avatarId) saveChosenEmblem(avatarId);
    tap();
    clearError();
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
        headers: { 'Content-Type': 'application/json', ...(await hostAuthHeaders(firebaseUser)) },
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

  if (connectionStatus === 'ended') {
    return <RoomEnded players={roomState?.players ?? []} sw={copy.lang === 'swahili'} onExitHome={onExitHome} />;
  }

  if (connectionStatus === 'moved') {
    return (
      <div className="min-h-dvh text-fg flex flex-col justify-center gap-6 p-5 max-w-md mx-auto text-center">
        <div className="space-y-2">
          <h1 className="text-3xl font-display">{copy.movedTitle}</h1>
          <p className="text-sm text-muted">{copy.movedDesc}</p>
        </div>
        <button
          onClick={resumeHere}
          className="w-full min-h-[46px] rounded-xl bg-gold text-ink font-bold text-base"
        >
          {copy.movedPlayHere}
        </button>
      </div>
    );
  }

  // Pre-Join Nickname + Avatar Picker (Zero PII, < 10s entry)
  if (!hasSubmittedJoin || !me) {
    if (roomCheck === 'missing' || roomCheck === 'invalid') {
      return (
        <div className="min-h-dvh text-fg flex flex-col justify-center gap-6 p-5 max-w-md mx-auto text-center">
          <div className="space-y-2">
            <p className="text-xs font-medium text-accent">Room not found</p>
            <h1 className="text-3xl font-display">
              {roomCheck === 'invalid' ? 'That is not a room code' : `No room "${roomCode.toUpperCase()}"`}
            </h1>
            <p className="text-sm text-muted">
              Check the code with whoever is hosting. The room may also have closed.
            </p>
          </div>
          <button
            onClick={onExitHome}
            className="w-full min-h-[46px] rounded-xl bg-gold text-ink font-bold text-base"
          >
            Back to home
          </button>
        </div>
      );
    }
    if (hasSubmittedJoin && !errorMsg && roomCheck !== 'unreachable') {
      return (
        <div className="min-h-dvh flex items-center justify-center p-5 text-center" role="status">
          <p className="text-sm text-muted">Taking you into room {roomCode.toUpperCase()}...</p>
        </div>
      );
    }
    if (nameMatch?.status === 'dropped') {
      return (
        <div className="min-h-dvh text-fg flex flex-col justify-center gap-6 p-5 max-w-md mx-auto text-center">
          <div className="flex flex-col items-center gap-3">
            <AvatarMark avatarId={nameMatch.avatarId} size={96} />
            <h1 className="text-3xl font-display break-words">Are you the same {nameMatch.name}?</h1>
            <p className="text-sm text-muted">
              {nameMatch.name} was playing here and dropped out with {nameMatch.score} points.
            </p>
          </div>
          <div className="space-y-3">
            <button
              onClick={() => {
                tap();
                claimSeatOnJoin();
                clearError();
                setHasSubmittedJoin(true);
              }}
              className="w-full min-h-[46px] rounded-xl bg-gold text-ink font-bold text-base"
            >
              Yes, carry on with my points
            </button>
            <button
              onClick={() => {
                tap();
                clearError();
                setNickname('');
              }}
              className="w-full min-h-[46px] rounded-xl bg-panel text-fg font-semibold text-base"
            >
              No, choose another name
            </button>
          </div>
        </div>
      );
    }
    return (
      <div className="min-h-dvh text-fg flex flex-col justify-between p-5 max-w-md mx-auto">
        <header className="screen-head screen-head-padded flex items-center justify-between h-14">
          <button
            onClick={onExitHome}
            className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center text-muted hover:text-fg"
            aria-label="Back to home"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <BrandSymbol className="size-9" label={BRAND_NAME} />
          <NumberPlate code={roomCode} className="text-base" />
        </header>

        <form onSubmit={handleJoinSubmit} className="my-auto space-y-3.5 py-2">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-accent">{madeHere ? 'You are hosting, and playing too' : 'Join the game'}</p>
            <h1 className="text-2xl font-display">Pick your nickname</h1>
            <p className="text-sm text-muted">
              Play as a guest anytime, or sign in with Google or social media to sync your emblem.
            </p>
          </div>

          <button
            type="button"
            onClick={openAuthModal}
            className="w-full min-h-[46px] px-3.5 rounded-xl bg-panel flex items-center justify-between gap-3 text-left hover:border-accent/60 transition-colors"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              {activeUser ? (
                <AvatarMark avatarId={activeUser.avatarId} size={26} />
              ) : (
                <UserCircle2 className="w-5 h-5 text-accent shrink-0" />
              )}
              <span className="text-xs font-semibold text-fg truncate">
                {activeUser
                  ? `Signed in with ${activeUser.providerLabel} · ${activeUser.displayName}`
                  : 'Quick fill with Google, Discord, Twitch or GitHub'}
              </span>
            </span>
            <span className="text-xs font-semibold text-accent shrink-0">
              {activeUser ? 'Edit' : 'Sign in'}
            </span>
          </button>

          <div className="space-y-1.5">
            <label htmlFor="nickname-input" className="block text-xs text-muted">
                Your name in the game
            </label>
            <div className="flex items-stretch gap-2">
              <input
                id="nickname-input"
                type="text"
                required
                maxLength={18}
                value={nickname}
                onChange={(e) => {
                  setNickname(e.target.value);
                  setNameRefused(false);
                }}
                placeholder="Your name"
                className="flex-1 min-w-0 min-h-[46px] px-4 rounded-xl bg-panel text-base text-fg focus:outline-none focus:border-accent"
              />
              <button
                type="button"
                onClick={() => {
                  tap();
                  setNickname((prev) => generateEastAfricanNickname({ exclude: [prev] }));
                  setNameRefused(false);
                }}
                title="Pick a random name"
                aria-label="Pick a random name"
                className="min-h-[46px] px-3.5 rounded-xl bg-panel text-xs font-semibold text-accent hover:bg-raised flex items-center justify-center gap-1.5 shrink-0 active:scale-[0.97] transition-all whitespace-nowrap"
              >
                <Dices className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Random name</span>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs text-muted">Choose your emblem, or we will pick one for you</span>
            <div className="grid grid-cols-4 gap-2.5">
              {AVATAR_OPTIONS.map((av) => (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => setAvatarId(av.id)}
                  aria-pressed={avatarId === av.id}
                  className={`p-1.5 rounded-xl flex flex-col items-center justify-center gap-1 ${
                    avatarId === av.id ? 'bg-gold text-ink' : 'text-fg hover:bg-raised'
                  }`}
                >
                  <AvatarMark avatarId={av.id} size={48} />
                  <span className="text-sm font-semibold">{av.label}</span>
                </button>
              ))}
            </div>
          </div>

          {roomCheck === 'unreachable' && (
            <p
              role="alert"
              className="p-3 rounded-xl bg-tomato/15 border border-bad/50 text-sm text-fg font-medium"
            >
              {SERVER_UNREACHABLE_MESSAGE}
            </p>
          )}

          {(nameRefused || errorMsg) && (
            <p
              role="alert"
              className="p-3 rounded-xl bg-tomato/15 border border-bad/50 text-sm text-fg font-medium"
            >
              {nameRefused
                ? RUDE_NAME_MESSAGE
                : nameMatch
                  ? `${nameMatch.name} is already playing. Add a letter or two so everyone can tell you apart. If that is you on another page, close that page and try again in a few seconds.`
                : errorMsg}
            </p>
          )}

          <button
            type="submit"
            className="w-full min-h-[46px] rounded-xl bg-gold text-ink font-bold text-base active:scale-[0.98] transition-transform"
          >
              {madeHere ? 'Open the room' : `Enter Room ${roomCode}`}
          </button>
        </form>

        <div className="flex flex-col items-center gap-2.5 text-center text-xs text-muted pb-2">
          <PWAInstallButton compact />
          <span>{BRAND_NAME} · {BRAND_TAGLINE}</span>
        </div>
      </div>
    );
  }

  /** Comparing points on two phones would give the winner away. */
  const scoresHidden = roomState?.phase === 'PODIUM' || waitingForTv;
  const prompt = roomState?.currentPrompt;
  const formatMeta = prompt ? FORMAT_META[prompt.format] : null;
  const isClosestGuess = prompt?.format === 'una_uhakika' && prompt.twistKind === 'closest_guess';
  const myRank = rankByScore(roomState?.players ?? []).find((r) => r.player.id === me.id)?.rank ?? 1;
  const outcome = myRoundOutcome(roomState?.reveal, me.id, me.lastPointsDelta);
  const myMoment = scoreMoments(roomState?.reveal, roomState?.players ?? []).find((m) => m.playerId === me.id);
  /** The game has this player's answer to the question on screen, so a lost connection cannot cost it. */
  const answerReceived = Boolean(
    (roomState?.phase === 'QUESTION_ACTIVE' && roomState.received?.answer) ||
      (roomState?.phase === 'BLUFF_WRITE' && roomState.received?.bluff)
  );
  const performer = roomState?.players.find((p) => p.id === roomState.currentPrompt?.performerId);
  const iAmPerforming = performer?.id === me.id;
  const twoSteps = guessesPartner(prompt?.icebreakerSubType, roomState?.mode === 'couples');
  const partnerName = roomState?.players.find((p) => p.id !== me.id && p.connected)?.name ?? '';
  /** Step two, when the partner had another question: that question is on screen now. */
  const guessingPartner = twoSteps && ownChoice !== null && Boolean(roomState?.partnerPrompt);
  const roundEnding = roomState ? coupleRoundEnding(roomState, copy.lang === 'swahili') : null;
  const countyLandmark =
    prompt?.format === 'county_clash'
      ? matchCountyLandmark(prompt.countyName ?? roomState?.reveal?.countyName, prompt.id)
      : null;

    // Whoever made the room would lose the controls with their place.
    const notYou = roomState?.ownerId === me.id ? null : (
      <button
        type="button"
        onClick={() => {
          tap();
          leaveSeat();
          setNickname('');
          setHasSubmittedJoin(false);
        }}
        className="min-h-[44px] text-sm font-semibold text-accent text-left"
      >
        {copy.notYou(me.name)}
      </button>
    );

  /** A question or its result: the round's colour on top, with a sheet to read and press. */
  const stage =
    roomState?.phase === 'QUESTION_ACTIVE' || roomState?.phase === 'BLUFF_WRITE' || roomState?.phase === 'ROUND_REVEAL';
  const timed = roomState?.phase === 'QUESTION_ACTIVE' || roomState?.phase === 'BLUFF_WRITE';
  const sw = copy.lang === 'swahili';

  return (
    <div className={`min-h-dvh text-fg flex flex-col justify-between max-w-md mx-auto ${stage ? 'stage' : ''}`}>
      {/* Compact Sticky Mobile Top Bar (<= 15% viewport height) */}
      {stage && roomState ? (
        <header className="on-mood stage-bar sticky top-0 z-30 px-4 pt-2 pb-2.5 space-y-2">
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
            <button
              onClick={onExitHome}
              className="size-11 rounded-xl bg-raised flex items-center justify-center cursor-pointer"
              aria-label="Leave room"
            >
              <X className="w-5 h-5" />
            </button>
            <span className="h-9 px-3 rounded-full bg-raised flex items-center gap-1.5 text-sm font-extrabold whitespace-nowrap">
              <BrandSymbol className="size-5" label={BRAND_NAME} />
              {roomState.roundIndex + 1} {sw ? 'kati ya' : 'of'} {roomState.totalRounds}
            </span>
            <div className="flex items-center justify-end gap-2 min-w-0">
              <span className="text-xs text-muted">{roomCode}</span>
              <span className="h-9 pl-1 pr-2.5 rounded-full bg-raised flex items-center gap-1.5 text-sm font-extrabold whitespace-nowrap">
                <AvatarMark avatarId={me.avatarId} size={28} />
                <span className="sr-only">{me.name}</span>
                {!scoresHidden && (
                  <span className="font-mono-tabular">
                    {me.score} <span className="sr-only">{copy.ptsUnit}</span>
                  </span>
                )}
              </span>
            </div>
          </div>
          {timed &&
            (roomState.isPaused ? (
              <div role="status" className="py-1.5 px-3 rounded-xl bg-gold text-ink text-center">
                <p className="text-lg font-bold">{copy.pausedTitle}</p>
                <p className="text-sm font-medium">
                  {roomState.controllerId === me.id
                    ? copy.pausedYou
                    : copy.pausedOther(roomState.players.find((p) => p.id === roomState.controllerId)?.name)}
                </p>
              </div>
            ) : (
              <PhoneTimer endsAt={roomState.timerEndsAt} durationMs={roomState.timerDurationMs} />
            ))}
        </header>
      ) : (
      <header className="screen-head sticky top-0 z-30 h-14 px-4 flex items-center justify-between gap-3">
        <div className="flex flex-1 items-center gap-2 min-w-0">
          <button
            onClick={onExitHome}
            className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center text-muted"
            aria-label="Leave room"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <AvatarMark avatarId={me.avatarId} size={28} />
          <span className="text-sm font-semibold truncate">{me.name}</span>
        </div>

        <BrandSymbol className="size-7" label={BRAND_NAME} />

        <div className="flex flex-1 items-center justify-end gap-3">
          <span className="text-xs text-muted">{roomCode}</span>
          {!scoresHidden && (
            <span className="font-mono-tabular text-sm font-bold text-accent">
              {me.score} {copy.ptsUnit}
            </span>
          )}
        </div>
      </header>
      )}

      {connectionStatus === 'reconnecting' && (
        <div
          role="status"
          className="reconnect-note fixed inset-x-0 top-[6.75rem] z-40 px-4 pointer-events-none flex justify-center"
        >
          <p className="px-4 py-2.5 rounded-xl bg-fg text-ground text-base font-bold text-center flex items-center gap-2">
            <WifiOff className="w-5 h-5 shrink-0" aria-hidden="true" />
            {answerReceived ? copy.reconnectingSafe : sending ? copy.reconnectingSaved : copy.reconnecting}
          </p>
        </div>
      )}
      {roomState?.phase === 'ROUND_REVEAL' && myMoment && (
        <ScoreMoments key={roomState.roundIndex}>
          <p className="px-6 py-2.5 rounded-2xl bg-gold text-ink font-display text-2xl score-pop-anim">
            {scoreMomentText(myMoment, copy.lang === 'swahili')}
          </p>
        </ScoreMoments>
      )}

      {/* Main Controller Body + Bottom Thumb Zone */}
      <main className={stage ? 'flex-1 flex flex-col' : 'flex-1 flex flex-col justify-between p-4 pb-6 gap-5'}>
        {roomState?.phase === 'ROUND_REVEAL' && (
          <div className="on-mood px-4 pt-1 pb-4 text-center space-y-3">
            <div
              className={`mx-auto size-32 [@media(max-height:700px)]:size-24 rounded-full border-[0.6rem] flex flex-col items-center justify-center ${
                outcome.kind === 'scored' ? 'border-gold' : 'border-fg/20'
              }`}
            >
              <span className="text-4xl font-extrabold font-mono-tabular leading-none">
                {outcome.kind === 'scored' ? `+${outcome.points}` : '0'}
              </span>
              <span className="text-xs text-soft">{copy.ptsUnit}</span>
            </div>
            <p className={`text-lg font-display leading-tight ${outcome.kind === 'scored' ? 'text-good' : ''}`}>
              {outcome.kind === 'scored' ? outcome.reason || copy.niceOneFallback : copy.noPointsFallback}
            </p>
            <dl className={`grid ${scoresHidden ? 'grid-cols-2' : 'grid-cols-3'} divide-x divide-fg/20 rounded-2xl bg-ground/30 py-2`}>
              {[
                [copy.rankLabel, `#${myRank}`],
                [copy.streakLabel, `${me.streak}`],
                ...(scoresHidden ? [] : [[sw ? 'Jumla' : 'Total', `${me.score}`]]),
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs font-extrabold uppercase tracking-wide text-muted">{label}</dt>
                  <dd className="text-lg font-extrabold font-mono-tabular leading-tight">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        <div className={stage ? 'sheet flex-1 flex flex-col justify-between p-4 pb-6 gap-4' : 'contents'}>
        {!roomState && (
          <div className="my-auto text-center text-sm text-muted">{copy.syncing}</div>
        )}

        {/* Team Mode Banner */}
        {roomState?.teamMode?.enabled && (() => {
          const myTeam = roomState.teamMode.assignments[me.id] ?? 'A';
          const myTeamName = myTeam === 'B' ? roomState.teamMode.names.B : roomState.teamMode.names.A;
          const myTeamScore = myTeam === 'B' ? roomState.teamMode.scores.B : roomState.teamMode.scores.A;
          return (
            <div
              className={`${stage ? 'rounded-xl' : '-mx-4 -mt-5 border-b'} px-4 py-1.5 flex items-center justify-between text-xs font-semibold ${
                myTeam === 'B'
                  ? 'bg-sky/15 border-info/35 text-info'
                  : 'bg-pick border-accent/35 text-accent'
              }`}
            >
              <span>{myTeamName}</span>
              {!scoresHidden && <span className="font-mono-tabular text-fg">{myTeamScore} pts</span>}
            </div>
          );
        })()}

        {/* LOBBY */}
        {roomState?.phase === 'LOBBY' && (
          <>
            <div className="space-y-4 pt-2">
              {onPhones ? (
                <>
                  <PhoneRoomInvite code={roomState.code} sw={copy.lang === 'swahili'} />
                  <p className="text-base leading-snug">
                    {roomState.controllerId === me.id ? copy.youRunTheGame : copy.waitingForHost}
                  </p>
                </>
              ) : (
                <div className="p-5 rounded-2xl bg-panel space-y-3">
                  <div className="flex items-center gap-3">
                    <AvatarMark avatarId={me.avatarId} size={48} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-accent">{copy.youInTitle}</p>
                      <h1 className="text-2xl font-display truncate">{me.name}</h1>
                    </div>
                  </div>
                  <p className="text-base text-fg leading-relaxed">
                    {roomState.controllerId === me.id ? copy.youRunTheGame : copy.waitingForHost}
                  </p>
                  {notYou}
                </div>
              )}

              <div className="space-y-2.5">
                <p className="text-sm text-muted">
                  {copy.playersInRoom(roomState.players.length)}
                  {!onPhones && ` · ${MODE_LABELS[roomState.mode]} · ${ENERGY_LABELS[roomState.energy]}`}
                </p>
                {roomState.gamesInScores > 0 && (
                  <p className="text-base font-semibold text-accent">
                    {carryingOnLine(roomState.gamesInScores, copy.lang === 'swahili')}
                  </p>
                )}
                <ul className="flex flex-wrap gap-2">
                  {roomState.players.map((p) => (
                    <li
                      key={p.id}
                      className={`flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-full border text-sm font-medium ${
                        p.id === me.id ? 'bg-panel border-transparent' : 'bg-raised border-transparent'
                      }`}
                    >
                      <AvatarMark avatarId={p.avatarId} size={24} />
                      <span className="max-w-[8rem] truncate">{p.name}</span>
                      {roomState.gamesInScores > 0 && <span className="font-bold tabular-nums">{p.score}</span>}
                    </li>
                  ))}
                </ul>
                {onPhones && notYou}
              </div>

              {me.isAudience && (
                <div className="p-4 rounded-xl bg-panel text-xs text-accent">
                  {copy.audienceBanner}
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
                  className={`w-full min-h-[46px] px-4 rounded-xl border font-semibold text-sm flex items-center justify-between transition-colors ${
                    me.spiceOptIn
                      ? 'bg-pick border-accent text-fg'
                      : 'bg-panel border-fg/15 text-muted'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Heart className="w-4 h-4 text-accent" />
                    {copy.spiceToggleTitle}
                  </span>
                  <span>{me.spiceOptIn ? copy.spiceOptedIn : copy.spiceTapToOptIn}</span>
                </button>
              )}

              {!onPhones && (
                <button
                  onClick={() => {
                    if (!newAuthor) setNewAuthor(me.name || nickname || '');
                    setShowRiddleForm(true);
                  }}
                  className="w-full min-h-[48px] px-4 rounded-xl bg-panel text-sm font-semibold text-fg flex items-center justify-center gap-2"
                >
                  <PlusCircle className="w-4 h-4 text-accent" />
                  {copy.submitRiddleBtn}
                </button>
              )}
            </div>
          </>
        )}

        {/* TEGA RITUAL */}
        {roomState?.phase === 'TEGA_RITUAL' && (
          <div className="flex-1 flex flex-col justify-between py-4">
            <div className="space-y-2 text-center mt-8">
              <p className="text-xs font-semibold text-accent">{copy.tegaKicker}</p>
              <h2 className="text-3xl font-display">{copy.tegaHeadline}</h2>
              <p className="text-sm text-muted">{copy.tegaDesc}</p>
            </div>

            <button
              onClick={() => {
                tap();
                sendMessage({ type: 'player:tega_ready', playerId: me.id });
              }}
              disabled={roomState.tegaReadyIds.includes(me.id)}
              className={`w-full min-h-[84px] rounded-2xl font-display text-2xl active:scale-[0.98] transition-transform ${
                roomState.tegaReadyIds.includes(me.id)
                  ? 'bg-leaf text-paper'
                  : 'bg-gold text-ink'
              }`}
            >
              {roomState.tegaReadyIds.includes(me.id) ? copy.tegaReady : copy.tegaButton}
            </button>
          </div>
        )}

        {/* BLUFF WRITE */}
        {roomState?.phase === 'BLUFF_WRITE' && prompt && (
          <div className="flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-2 pt-2 question-card">
              <div className="flex items-center justify-between">
                <p className="text-sm text-accent font-semibold">{copy.bluffKicker}</p>
                {prompt.isAiGenerated && (
                  <span className="text-xs text-muted">{copy.aiGeneratedTag}</span>
                )}
              </div>
              <h2 className="text-xl font-question">{prompt.prompt}</h2>
            </div>

            {me.isAudience ? (
              <div className="my-auto p-6 rounded-2xl bg-panel text-center space-y-2">
                <p className="font-semibold text-lg">{copy.bluffAudienceTitle}</p>
                <p className="text-sm text-muted">{copy.bluffAudienceLine}</p>
              </div>
            ) : sending ? (
              <SendingCard pick={myPick} offline={connectionStatus !== 'connected'} copy={copy} />
            ) : me.hasResponded ? (
              <div className="my-auto p-6 rounded-2xl bg-panel border-3 border-good text-center space-y-2">
                <Check className="w-7 h-7 text-good mx-auto" />
                <p className="font-semibold text-lg">{copy.bluffSubmittedTitle}</p>
                {myPick && <p className="text-sm text-fg">“{myPick}”</p>}
                <p className="text-sm text-muted">{copy.bluffWaiting}</p>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!bluffInput.trim()) return;
                  tap();
                  setMyPick(bluffInput.trim());
                  submit('bluff', { text: bluffInput.trim() });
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
                    placeholder={copy.bluffPlaceholder}
                    className="w-full p-4 rounded-xl bg-panel text-base text-fg focus:outline-none focus:border-accent"
                  />
                  <div className="text-right text-xs font-mono-tabular text-muted">
                    {bluffInput.length}/80
                  </div>
                </div>
                {errorMsg && <p role="alert" className="text-base text-bad font-medium">{errorMsg}</p>}
                <button
                  type="submit"
                  className="w-full min-h-[46px] rounded-xl bg-gold text-ink font-bold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
                >
                  <Send className="w-4 h-4" />
                  {copy.bluffSendBtn}
                </button>
              </form>
            )}
          </div>
        )}

        {/* QUESTION ACTIVE */}
        {roomState?.phase === 'QUESTION_ACTIVE' && prompt && (
          <div className="flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-2 question-card">
              {roomState.coupleRound && (
                <p className="text-sm font-semibold text-soft">
                  {coupleRoundProgress(roomState.coupleRound, copy.lang === 'swahili')}
                </p>
              )}
              {/* County questions with no photo of their own get the round's picture. */}
              {!countyLandmark &&
                prompt.format !== 'name_the_jam' &&
                // Two steps of choices need the room on a small screen.
                !twoSteps &&
                !prompt.pictureId && (
                  <Suspense fallback={null}>
                    {/* As tall as the screen allows, so the answers still fit below it. */}
                    <div className="[@media(max-height:480px)]:hidden w-full" style={{ height: 'clamp(4.5rem, 100dvh - 40rem, 11rem)' }}>
                      <RoundFormatIllustration format={prompt.format} className="!aspect-auto h-full !rounded-2xl [&_img]:!py-2" />
                    </div>
                  </Suspense>
                )}

              {prompt.pictureId && (
                <Suspense fallback={null}>
                  <div className="mx-auto w-full" style={{ maxWidth: '48dvh' }}>
                    <ReferencePhoto photoId={prompt.pictureId} languageMix={roomState.languageMix} />
                  </div>
                </Suspense>
              )}

              {(prompt.format === 'county_clash' || prompt.format === 'name_the_jam') && (
                <Suspense fallback={null}>
                  {prompt.format === 'county_clash' && countyLandmark && (
                    <div className="mx-auto w-full" style={{ maxWidth: '50dvh' }}>
                      <CountyLandmarkMedia landmarkId={countyLandmark.id} alt={countyLandmark.label} />
                    </div>
                  )}
                  {prompt.format === 'name_the_jam' && (
                    <div className="w-56 [@media(max-height:700px)]:w-36 max-w-full rounded-xl overflow-hidden">
                      <MusicGenreArt theme={prompt.musicTheme ?? prompt.category} era={prompt.musicEra} />
                    </div>
                  )}
                </Suspense>
              )}

              <div className="flex items-start justify-between gap-3 pt-1 text-xs font-extrabold uppercase tracking-wide text-muted">
                <span className="text-accent min-w-0">
                  {prompt?.ownCategory ??
                    (roomState.mode === 'couples' && prompt.icebreakerSubType
                      ? coupleRoundName(prompt.icebreakerSubType, copy.lang === 'swahili')
                      : formatMeta?.label)}
                  {prompt.category ? ` · ${prompt.category}` : ''}
                  {prompt.isAiGenerated && (
                    <span className="ml-2 text-xs font-normal text-muted">· {copy.aiGeneratedTag}</span>
                  )}
                </span>
                <span className="shrink-0 whitespace-nowrap">
                  {prompt.format !== 'icebreaker' && `${tierLabel(prompt.tier, roomState.languageMix)} · `}
                  {(isBluffFormat(prompt.format) && roomState.bluffChoices.length > 0
                    ? 300
                    : prompt.icebreakerSubType
                    ? icebreakerPoints(prompt.icebreakerSubType, TIER_POINTS[prompt.tier], roomState.mode === 'couples')
                    : TIER_POINTS[prompt.tier]) * (roomState.isDoublePoints ? 2 : 1)}{' '}
                  {copy.ptsUnit}
                </span>
              </div>

              {roomState.partnerPrompt && (
                <p className="text-sm font-semibold text-soft">
                  {guessingPartner ? copy.couplePartnerQuestion(partnerName) : copy.coupleYourQuestion}
                </p>
              )}
              <h2 aria-live="polite" className="text-xl font-question leading-snug">
                {guessingPartner ? roomState.partnerPrompt!.prompt : prompt.prompt}
              </h2>
              {prompt.format === 'icebreaker' && prompt.icebreakerSubType && !iAmPerforming && (
                <IcebreakerRuleCard
                  kind={prompt.icebreakerSubType}
                  tier={prompt.tier}
                  multiplier={roomState.isDoublePoints ? 2 : 1}
                  languageMix={roomState.languageMix}
                  performerName={performer?.name}
                  forTwo={roomState.mode === 'couples'}
                />
              )}
              {errorMsg && <p className="text-xs text-bad font-medium">{errorMsg}</p>}
            </div>

            {iAmPerforming ? (
              <div className="mt-auto space-y-2.5">
                <div className="p-6 rounded-2xl bg-gold text-ink text-center space-y-2">
                  <p className="font-display text-2xl">{copy.onTheSpotTitle}</p>
                  <p className="text-base">{copy.onTheSpotDesc}</p>
                </div>
                <button
                  onClick={() => {
                    tap();
                    submit('answer', { skipped: true });
                  }}
                  className="w-full min-h-[44px] rounded-xl text-sm font-semibold text-muted hover:text-fg"
                >
                  {copy.passDareBtn}
                </button>
              </div>
            ) : sending ? (
              <SendingCard pick={myPick} offline={connectionStatus !== 'connected'} copy={copy} />
            ) : me.hasResponded ? (
              <div className="my-auto p-6 rounded-2xl bg-panel border-3 border-good text-center space-y-2">
                <Check className="w-7 h-7 text-good mx-auto" />
                <p className="font-semibold text-lg">{copy.lockedTitle}</p>
                {myPick && (
                  <p className="text-base text-fg">
                    {copy.lockedChosePrefix} <span className="font-bold">{myPick}</span>
                  </p>
                )}
                <p className="text-sm text-muted">{copy.lockedLookUp}</p>
              </div>
            ) : (
              <div className="mt-auto space-y-2.5">
                {/* Una Uhakika? closest guess: type a number, nearest wins */}
                {isClosestGuess ? (
                  <form onSubmit={handleSubmitGuess} className="space-y-2.5">
                    <label htmlFor="closest-guess" className="block text-sm text-muted">
                      {copy.closestGuessLabel}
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
                        placeholder={copy.closestGuessPlaceholder}
                        className="flex-1 min-w-0 min-h-[46px] px-4 rounded-xl bg-panel text-xl font-bold font-mono-tabular text-fg placeholder:text-muted/60 focus:outline-none focus:border-accent"
                      />
                      {prompt.unit && (
                        <span className="flex items-center text-sm font-semibold text-accent shrink-0 max-w-[110px] leading-tight">
                          {prompt.unit}
                        </span>
                      )}
                    </div>
                    {guessError && <p className="text-xs text-bad font-medium">{guessError}</p>}
                    <button
                      type="submit"
                      disabled={!guessInput.trim()}
                      className="w-full min-h-[46px] rounded-xl bg-gold text-ink font-bold flex items-center justify-center gap-2 disabled:opacity-45 active:scale-[0.98] transition-transform"
                    >
                      <Send className="w-4 h-4" /> {copy.closestGuessSubmit}
                    </button>
                  </form>
                ) : isBluffFormat(prompt.format) && roomState.bluffChoices.length > 0 ? (
                  <>
                    {roomState.bluffChoices.map((b, idx) => (
                      <AnswerOptionTile
                        key={b.id}
                        text={b.text}
                        disabled={Boolean(b.isOwn)}
                        badgeText={b.isOwn ? copy.bluffYourOwnBadge : undefined}
                        onClick={() => {
                          if (b.isOwn) return;
                          tap();
                          setMyPick(b.text);
                          submit('answer', { bluffOptionId: b.id });
                        }}
                      />
                    ))}
                  </>
                ) : twoSteps ? (
                  <PartnerGuessChoices
                    options={prompt.options ?? []}
                    partnerOptions={roomState.partnerPrompt?.options}
                    partnerName={partnerName}
                    ownChoice={ownChoice}
                    onOwnChoice={(idx) => {
                      tap();
                      setOwnChoice(idx);
                    }}
                    onGuess={(guess, partner) => {
                      if (ownChoice === null) return;
                      tap();
                      const options = prompt.options ?? [];
                      setMyPick(copy.couplePick(options[ownChoice], partner, (roomState.partnerPrompt?.options ?? options)[guess]));
                      submit('answer', { optionIndex: ownChoice, partnerGuess: guess });
                    }}
                    languageMix={roomState.languageMix}
                  />
                ) : prompt.format === 'icebreaker' && prompt.icebreakerSubType === 'most_likely' ? (
                  <div className="grid grid-cols-2 gap-2.5">
                    {roomState.players
                      .filter((p) => p.id !== me.id || canVoteForSelf(roomState.players.filter((x) => x.connected).length))
                      .map((p) => (
                      <button
                        key={p.id}
                        onClick={() => {
                          tap();
                          setMyPick(p.name);
                          submit('answer', { targetPlayerId: p.id });
                        }}
                        className="min-h-[46px] px-3 py-2.5 rounded-xl bg-panel flex items-center gap-2.5 active:scale-[0.98] transition-transform hover:border-accent"
                      >
                        <AvatarMark avatarId={p.avatarId} size={28} />
                        <span className="text-base font-semibold truncate">{p.name}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  (prompt.icebreakerSubType === 'dare_story'
                    ? verdictLabels(roomState.languageMix === 'swahili')
                    : prompt.options ?? []
                  ).map((opt, idx) => (
                    <AnswerOptionTile
                      key={idx}
                      text={opt}
                      onClick={() => {
                        tap();
                        setMyPick(opt);
                        submit('answer', { optionIndex: idx });
                      }}
                    />
                  ))
                )}

                {/* Zero-penalty skip for icebreakers */}
                {prompt.format === 'icebreaker' && (
                  <button
                    onClick={() => {
                      tap();
                      setMyPick(copy.skippedLabel);
                      submit('answer', { skipped: true });
                    }}
                    className="w-full min-h-[44px] rounded-xl text-sm font-semibold text-muted hover:text-fg"
                  >
                    {copy.skipPromptZeroPenalty}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* ROUND REVEAL: what happened to me, and the answer */}
        {roomState?.phase === 'ROUND_REVEAL' && (
          <div className="space-y-3">
            {roomState.reveal?.category && (
              <p className="text-xs font-extrabold uppercase tracking-wide text-accent">
                {roomState.reveal.countyName ? `${roomState.reveal.countyName} · ` : ''}
                {roomState.reveal.category}
              </p>
            )}

            {(roomState.reveal?.correctAnswer || myPick) && (
              <div className="p-3 rounded-2xl bg-panel space-y-2.5">
                {prompt?.format === 'county_clash' && countyLandmark && (
                  <Suspense fallback={null}>
                    <div className="mx-auto w-full" style={{ maxWidth: '46dvh' }}>
                      <CountyLandmarkMedia landmarkId={countyLandmark.id} alt={countyLandmark.label} />
                    </div>
                  </Suspense>
                )}
                {prompt?.pictureId && (
                  <Suspense fallback={null}>
                    <div className="mx-auto w-full" style={{ maxWidth: '40dvh' }}>
                      <ReferencePhoto photoId={prompt.pictureId} languageMix={roomState.languageMix} />
                    </div>
                  </Suspense>
                )}
                {roomState.reveal?.correctAnswer && (
                  <div className="flex items-center gap-3">
                    <span className="size-10 shrink-0 rounded-xl bg-leaf text-paper flex items-center justify-center">
                      <Check className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-muted">
                        {prompt?.format === 'icebreaker' ? (roomState.mode === 'couples' ? copy.coupleResultLabel : copy.theResultLabel) : copy.theAnswerLabel}
                      </p>
                      <p className="text-lg font-display leading-snug break-words">{roomState.reveal.correctAnswer}</p>
                    </div>
                  </div>
                )}
                {myPick && (
                  <p className="text-sm text-muted">
                    {copy.youChoseRevealLabel}{' '}
                    <span className="text-fg font-semibold">{myPick}</span>
                    {!roomState.received?.answer && (
                      <span className="block mt-1 font-semibold text-bad">{copy.answerMissed}</span>
                    )}
                  </p>
                )}
              </div>
            )}

            {onPhones && roomState.reveal && (
              <PhoneRoundResults
                reveal={roomState.reveal}
                players={roomState.players}
                meId={me.id}
                sw={copy.lang === 'swahili'}
                guesses={isClosestGuess}
              />
            )}

            {roomState.reveal?.partners && (
              <PartnerReveals partners={roomState.reveal.partners} languageMix={roomState.languageMix} />
            )}

            {!roomState.reveal?.partners && roomState.reveal?.culturalNote && (
              <p className="text-sm text-muted leading-relaxed px-1">{roomState.reveal.culturalNote}</p>
            )}

            {!scoresHidden && (
              <section className="space-y-2">
                <h3 className="text-sm font-display">{sw ? 'Msimamo' : 'Standings'}</h3>
                <StandingsList players={roomState.players} meId={me.id} youLabel={sw ? 'wewe' : 'you'} />
              </section>
            )}

            {/* Reports go to the game's makers, who have no business reading a host's own questions. */}
            {onPhones && prompt && !prompt.ownCategory && (
              <button
                type="button"
                disabled={reportedIds.includes(prompt.id)}
                onClick={() => setReporting({ id: prompt.id, format: prompt.format, prompt: prompt.prompt })}
                className="w-full min-h-[44px] flex items-center justify-center gap-2 text-sm font-semibold text-muted"
              >
                <Flag className="w-4 h-4" />
                {reportedIds.includes(prompt.id) ? copy.reportedLabel : copy.reportLabel}
              </button>
            )}
          </div>
        )}

        {/* SCOREBOARD: where I stand */}
        {roomState?.phase === 'SCOREBOARD' && (
          <div className="my-auto space-y-4">
            <div className="text-center space-y-1">
              <p className="text-sm font-semibold text-accent">{roundEnding?.result ?? copy.liveStandingsTitle}</p>
              <h2 className="text-3xl font-display">{copy.youAreRank(myRank)}</h2>
              <p className="text-sm text-muted">
                {me.score} {copy.ptsUnit}
                {!roundEnding && outcome.kind === 'scored' ? ` · ${copy.thisRoundPts(outcome.points)}` : ''}
              </p>
            </div>
            <StandingsList
              players={roomState.players}
              meId={me.id}
              youLabel={copy.lang === 'swahili' ? 'wewe' : 'you'}
            />
            <p className="text-center text-sm text-muted">{roundEnding?.next ?? copy.nextRoundScreenHint}</p>
          </div>
        )}

        {/* PODIUM, and the moment in which the TV names the winner */}
        {roomState && scoresHidden && (
          <PhonePodium podium={roomState.podium} meId={me.id} onPhones={onPhones} sw={copy.lang === 'swahili'} ptsUnit={copy.ptsUnit} />
        )}

        {/* GAME OVER */}
        {roomState?.phase === 'GAME_OVER' && !waitingForTv && (
          <div className="flex-1 flex flex-col justify-between gap-4 py-2">
            <div
              className={`p-5 rounded-2xl border text-center space-y-2 ${
                myRank === 1
                  ? 'bg-panel border-accent winner-golden-aura'
                  : 'bg-panel border-accent/40'
              }`}
            >
              {myRank === 1 && (
                <Crown className="w-8 h-8 text-accent mx-auto" aria-hidden="true" />
              )}
              <p className="text-sm font-semibold text-accent">
                {myRank === 1 ? copy.finalStandingWon : copy.finalStandingLabel}
              </p>
              <h2 className="text-5xl font-display">{copy.rankHash(myRank)}</h2>
              <p className="text-2xl font-mono-tabular font-bold text-good">
                {me.score} {copy.ptsUnit}
              </p>
              {roomState.gamesInScores > 0 && (
                <p className="text-sm text-muted">{gamesTogetherLine(roomState.gamesInScores, copy.lang === 'swahili')}</p>
              )}
            </div>

            <NewTitles lang={roomState.languageMix} />

            {roomState.ranked && (
              <RankedNightNote ranked={roomState.ranked} sw={copy.lang === 'swahili'} withLink className="p-4 rounded-2xl bg-panel text-base text-center" />
            )}

            <StandingsList
              players={roomState.players}
              meId={me.id}
              youLabel={copy.lang === 'swahili' ? 'wewe' : 'you'}
            />

            <button
              onClick={() => setRecapOpen(true)}
              className="w-full min-h-[46px] rounded-xl bg-leaf text-paper font-semibold text-base flex items-center justify-center gap-2"
            >
              <Share2 className="w-4 h-4" />
              {copy.saveRecapBtn}
            </button>

            {/* People keep screenshots of this screen, so it says what the game is and where to find it. */}
            <div className="flex flex-col items-center gap-1.5 pb-1">
              <BrandLogo size="md" />
              <p className="text-sm font-semibold text-soft">{window.location.host}</p>
            </div>

            <RecapCardModal
              open={recapOpen}
              onClose={() => setRecapOpen(false)}
              roomCode={roomState.code}
              mode={roomState.mode}
              players={roomState.players}
              languageMix={roomState.languageMix}
            />
          </div>
        )}
        {roomState && !waitingForTv && <PhoneHostControls room={roomState} me={me} sendMessage={sendMessage} />}
        </div>
      </main>

      {/* Bottom Sheet for Submitting Community Riddle */}
      {showRiddleForm && !activeUser && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-md flex items-end sm:items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="riddle-sign-in-title"
        >
          <div className="w-full max-w-md bg-panel rounded-t-3xl sm:rounded-2xl p-6 space-y-3.5 border-t border-fg/15">
            <div className="w-10 h-1.5 bg-fg/20 rounded-full mx-auto sm:hidden" />
            <div className="flex items-center justify-between">
              <h3 id="riddle-sign-in-title" className="text-lg font-display">Sign in to send a riddle</h3>
              <button
                type="button"
                onClick={() => setShowRiddleForm(false)}
                className="text-xs text-muted min-h-[44px] px-2"
              >
                Close
              </button>
            </div>
            <p className="text-sm text-muted">
              You need an account to send a riddle. You stay in this game while you sign in.
            </p>
            <button
              type="button"
              onClick={openAuthModal}
              className="w-full min-h-[48px] rounded-xl bg-gold text-ink font-bold text-sm"
            >
              Sign in
            </button>
          </div>
        </div>
      )}
      {showRiddleForm && activeUser && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-md flex items-end sm:items-center justify-center"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSubmitRiddle}
            className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-panel rounded-t-3xl sm:rounded-2xl p-6 space-y-3.5 border-t border-fg/15"
          >
            <div className="w-10 h-1.5 bg-fg/20 rounded-full mx-auto sm:hidden" />
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-display">Submit a Community Kitendawili</h3>
              <button
                type="button"
                onClick={() => setShowRiddleForm(false)}
                className="text-xs text-muted min-h-[44px] px-2"
              >
                Close
              </button>
            </div>
            <p className="text-xs text-muted">
              Riddles are reviewed before going live (max 3 per account per day).
            </p>

            <input
              type="text"
              required
              value={newRiddle}
              onChange={(e) => setNewRiddle(e.target.value)}
              placeholder="Write the riddle in any language"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-well border border-fg/15 text-sm"
            />
            <input
              type="text"
              required
              value={newAnswer}
              onChange={(e) => setNewAnswer(e.target.value)}
              placeholder="Its answer"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-well border border-fg/15 text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                value={newAuthor}
                onChange={(e) => setNewAuthor(e.target.value)}
                placeholder="Your Name"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-well border border-fg/15 text-sm"
              />
              <input
                type="text"
                required
                value={newCounty}
                onChange={(e) => setNewCounty(e.target.value)}
                placeholder="County (e.g. Kisumu)"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-well border border-fg/15 text-sm"
              />
            </div>

            <div>
              <input
                type="text"
                required
                value={newContact}
                onChange={(e) => setNewContact(e.target.value)}
                placeholder="Private verification: +254712345678 or email"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-well border border-fg/15 text-sm"
              />
              <span className="text-xs text-muted mt-1 block">
                Required for verification only — never shown publicly.
              </span>
            </div>

            <select
              value={newOrigin}
              onChange={(e) => setNewOrigin(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-well border border-fg/15 text-sm text-fg"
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
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-well border border-fg/15 text-sm"
            />

            <label className="flex items-start gap-2.5 text-xs text-muted cursor-pointer select-none">
              <input
                type="checkbox"
                required
                checked={newConsentConfirmed}
                onChange={(e) => setNewConsentConfirmed(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-fg/30 accent-gold"
              />
              <span>
                I confirm this riddle is traditional or my own, and I agree my name and county may
                be shown with it.
              </span>
            </label>

            {riddleStatus && (
              <p className={`text-xs ${riddleIsError ? 'text-bad' : 'text-good'}`}>
                {riddleStatus}
              </p>
            )}
            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-gold text-ink font-bold text-sm"
            >
              Submit for Review
            </button>
          </form>
        </div>
      )}

      {reporting && (
        <ReportQuestionModal
          open
          questionId={reporting.id}
          format={reporting.format}
          promptText={reporting.prompt}
          source="phone"
          roomCode={roomState?.code}
          onClose={() => setReporting(null)}
          onReported={() => setReportedIds((ids) => [...ids, reporting.id])}
        />
      )}

      <AgeGateModal
        open={ageGateOpen}
        contextLabel="Spicy questions"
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
