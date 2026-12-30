import { Suspense, lazy, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowLeft, Award, Check, Copy, Dices, Globe2, RotateCcw, Search, Share2, Swords, Users, WifiOff, X } from '../components/icons';
import { AnswerOptionTile } from '../components/AnswerOptionTile';
import { AvatarMark } from '../components/AvatarMark';
import { BrandLogo } from '../components/BrandMark';
import { CelebrationConfetti } from '../components/CelebrationConfetti';
import { DuelHourCard } from '../components/DuelHourCard';
import { NewTitles } from '../components/NewTitles';
import { useAuth } from '../lib/authContext';
import {
  buildDuelResultUrl,
  decodeDuelResult,
  duelResultHeadline,
  formatDuelInvite,
  formatDuelResultText,
  type DuelResultPayload,
} from '../lib/duelResult';
import { useBusyInDuel, useDuelFriends, type DuelFriend } from '../lib/duelFriends';
import { moodVars, useMood } from '../lib/mood';
import { generateEastAfricanNickname } from '../lib/nicknameGenerator';
import { soundFx } from '../lib/soundFx';
import { useDuel, type DuelClosed, type DuelMe, type LiveDuel } from '../lib/useDuel';
import { useOnlineStatus } from '../lib/useOnlineStatus';
import { useScreenAwake } from '../lib/useScreenAwake';
import { recordTopicAnswer } from '../lib/topicTitles';
import { buildWhatsAppChatHref } from '../lib/whatsappShare';
import {
  DEFAULT_DUEL_LENGTH,
  describeDuelMix,
  DUEL_CATEGORIES,
  DUEL_LENGTHS,
  DUEL_NAME_MAX,
  DUEL_PIN,
  duelCategoryLabel,
  ONLINE_DUEL_LENGTH,
  type DuelCategory,
  type DuelPlayer,
  type DuelState,
} from '../shared/duel';
import { ROUND_PHOTOS } from '../shared/gamePhotos';
import { ROUND_MOOD, type Mood } from '../shared/moods';
import { AVATAR_OPTIONS, type LanguageMix } from '../shared/types';
import { isRudeName, RUDE_NAME_MESSAGE, RUDE_NAME_MESSAGE_SW } from '../shared/rudeWords';

const ReferencePhoto = lazy(() =>
  import('../components/art/ReferencePhoto').then((m) => ({ default: m.ReferencePhoto }))
);

const PRIMARY =
  'w-full min-h-[54px] px-5 rounded-xl bg-gold text-ink font-bold text-base hover:bg-gold-hi flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-default';
const SECOND =
  'w-full min-h-[50px] px-5 rounded-xl bg-raised text-fg font-bold text-base flex items-center justify-center gap-2 cursor-pointer';
const WHATSAPP =
  'min-h-[54px] px-5 rounded-xl bg-[#25D366] text-[#0b1f13] font-bold flex items-center justify-center gap-2 hover:brightness-105';

const roundOf = (category: DuelCategory) => (category === 'sports' ? 'football' : category);
const right = (marks: number[]) => marks.filter(Boolean).length;
const squares = (marks: number[]) => marks.map((ok) => (ok ? '🟩' : '🟥')).join('');

/** The words for this phone's language. */
type Say = (en: string, sw: string) => string;

interface FriendDuelViewProps {
  /** From a duel link. Without one, the person here is starting a duel. */
  initialCode?: string;
  /** Start on "Anyone online" instead of "A friend". */
  anyone?: boolean;
  /** A friend to call straight away. */
  invite?: DuelFriend;
  onBack: () => void;
}

export function FriendDuelView({ initialCode, anyone = false, invite, onBack }: FriendDuelViewProps) {
  const [languageMix, setLanguageMix] = useState<LanguageMix>('english');
  const [code, setCode] = useState<string | null>(initialCode ?? null);
  const [visit, setVisit] = useState(0);
  const [callFirst, setCallFirst] = useState(invite);
  const [way, setWay] = useState<Way>(anyone ? 'online' : 'friend');
  const showCode = (next: string | null) => {
    window.history.replaceState(window.history.state, '', next ? `/duel/${next}` : '/duel');
    setCode(next);
  };

  return (
    <div className="min-h-dvh text-fg flex flex-col">
      <header className="z-10 sticky top-0 bg-bar border-b border-fg/10">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-panel text-muted hover:text-fg"
              aria-label="Back to home"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <BrandLogo size="sm" />
          </div>
          <button
            type="button"
            onClick={() => setLanguageMix((l) => (l === 'english' ? 'swahili' : 'english'))}
            className="min-h-[44px] px-3 rounded-xl bg-panel text-sm font-semibold text-accent"
          >
            {languageMix === 'english' ? 'Kiswahili' : 'English'}
          </button>
        </div>
      </header>
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-6 sm:py-8 flex flex-col">
        <DuelVisit
          key={visit}
          code={code}
          onCode={showCode}
          languageMix={languageMix}
          way={way}
          onWay={setWay}
          callFirst={callFirst}
          onNew={() => {
            setCallFirst(undefined);
            showCode(null);
            setVisit((v) => v + 1);
          }}
        />
      </main>
    </div>
  );
}

/** Who to play: somebody they know, or anybody who is online. */
type Way = 'friend' | 'online';

function moodOf(state: DuelState | null): Mood {
  if (state?.phase === 'final') return 'win';
  return state?.question ? ROUND_MOOD[roundOf(state.question.category)] : 'rush';
}

function DuelVisit({
  code,
  onCode,
  onNew,
  languageMix,
  way,
  onWay,
  callFirst,
}: {
  code: string | null;
  onCode: (code: string | null) => void;
  onNew: () => void;
  languageMix: LanguageMix;
  way: Way;
  onWay: (way: Way) => void;
  callFirst?: DuelFriend;
}) {
  const say: Say = (en, sw) => (languageMix === 'swahili' ? sw : en);
  const duel = useDuel(code, onCode);
  const { state, invite, closed } = duel;
  useMood(moodOf(state));
  useScreenAwake((state !== null || duel.waiting !== null) && !closed);
  useDuelSounds(state);
  useSaveResult(state, languageMix);
  useRememberFriend(state);
  useBusyInDuel(!closed && (duel.waiting !== null || (state !== null && state.phase !== 'final')));
  useCountForTitles(state);

  if (closed) return <Closed reason={closed} say={say} onNew={onNew} />;
  if (state) {
    const shared = { duel, state, say, languageMix };
    return (
      <>
        {!duel.connected && (
          <p role="status" className="mb-4 p-3 rounded-xl bg-raised font-bold flex items-center gap-2">
            <WifiOff className="w-5 h-5 text-accent" />
            {say('Connection lost. Trying again...', 'Mtandao umekatika. Tunajaribu tena...')}
          </p>
        )}
        {state.phase === 'lobby' && <Lobby {...shared} />}
        {state.phase === 'countdown' && <Countdown {...shared} />}
        {(state.phase === 'question' || state.phase === 'reveal') && <Question {...shared} />}
        {state.phase === 'paused' && <Paused {...shared} />}
        {state.phase === 'final' && <Final {...shared} />}
      </>
    );
  }
  if (duel.waiting) {
    return (
      <Waiting
        duel={duel}
        me={duel.waiting}
        say={say}
        onFriend={() => {
          onWay('friend');
          onNew();
        }}
      />
    );
  }
  if (code && !invite) {
    return <p className="my-auto text-center text-xl font-bold">{say('Finding the duel...', 'Tunatafuta pambano...')}</p>;
  }
  // Whoever opened a friend's invitation has only that to answer.
  if (way === 'online' && !invite) return <OnlineSetup duel={duel} say={say} onWay={onWay} />;
  return <Setup duel={duel} say={say} languageMix={languageMix} onWay={onWay} onCode={onCode} callFirst={callFirst} />;
}

/** The name this phone last played under, shared with the party game. */
const NAME_STORE = 'tg_nickname';

function savedName(): string {
  try {
    return (window.localStorage.getItem(NAME_STORE) ?? '').slice(0, DUEL_NAME_MAX);
  } catch {
    return '';
  }
}

function saveName(name: string): void {
  try {
    window.localStorage.setItem(NAME_STORE, name);
  } catch {
    // Storage is blocked: they type it again next time.
  }
}

// ---- Before the duel ----------------------------------------------------------

function WayPicker({ way, onWay, say }: { way: Way; onWay: (way: Way) => void; say: Say }) {
  return (
    <div className="space-y-5">
      <h1 className="text-3xl sm:text-5xl font-display text-center text-balance">
        {say('Who do you want to duel?', 'Unataka kupambana na nani?')}
      </h1>
      <div className="grid grid-cols-2 gap-2.5">
        {(['friend', 'online'] as const).map((w) => (
          <button
            key={w}
            type="button"
            aria-pressed={way === w}
            onClick={() => onWay(w)}
            className={`min-h-[60px] px-2 rounded-xl text-lg font-bold flex items-center justify-center gap-2 cursor-pointer ${
              way === w ? 'bg-pick ring-3 ring-gold' : 'bg-panel'
            }`}
          >
            {w === 'friend' ? <Users className="w-6 h-6" /> : <Globe2 className="w-6 h-6" />}
            {w === 'friend' ? say('A friend', 'Rafiki') : say('Anyone online', 'Yeyote mtandaoni')}
          </button>
        ))}
      </div>
    </div>
  );
}

function AnimalPicker({ avatar, onAvatar, say }: { avatar: string; onAvatar: (id: string) => void; say: Say }) {
  return (
    <div className="grid grid-cols-4 sm:grid-cols-8 gap-2" role="group" aria-label={say('Your animal', 'Mnyama wako')}>
      {AVATAR_OPTIONS.map((a) => (
        <button
          key={a.id}
          type="button"
          aria-label={a.label}
          aria-pressed={avatar === a.id}
          onClick={() => onAvatar(a.id)}
          className={`p-1.5 rounded-xl flex justify-center ${avatar === a.id ? 'bg-pick ring-3 ring-gold' : 'bg-well'}`}
        >
          <AvatarMark avatarId={a.id} size={48} />
        </button>
      ))}
    </div>
  );
}

function randomAnimal(not?: string): string {
  const free = AVATAR_OPTIONS.filter((a) => a.id !== not);
  return free[Math.floor(Math.random() * free.length)].id;
}

/** Playing a stranger. Nothing the player types is ever shown to one, so there is nothing to type here. */
function OnlineSetup({ duel, say, onWay }: { duel: LiveDuel; say: Say; onWay: (way: Way) => void }) {
  const [name, setName] = useState(() => generateEastAfricanNickname());
  const [avatar, setAvatar] = useState(randomAnimal);
  const [sent, setSent] = useState(false);
  const online = useOnlineStatus();
  return (
    <div className="space-y-6 my-auto">
      <WayPicker way="online" onWay={onWay} say={say} />
      <p className="text-base text-muted max-w-md mx-auto text-center">
        {say(
          `We find somebody else who wants to play now. ${ONLINE_DUEL_LENGTH} questions, everything mixed.`,
          `Tunatafuta mtu mwingine anayetaka kucheza sasa. Maswali ${ONLINE_DUEL_LENGTH}, mchanganyiko wa kila kitu.`
        )}
      </p>
      <DuelHourCard say={say} />
      <section className="p-5 rounded-2xl bg-panel space-y-5">
        <div className="space-y-2">
          <h2 className="text-base font-bold">{say('What they will see', 'Watakachoona')}</h2>
          <div className="flex items-center gap-3">
            <AvatarMark avatarId={avatar} size={56} />
            <p className="flex-1 min-w-0 text-xl font-bold">{name}</p>
            <button
              type="button"
              onClick={() => setName(generateEastAfricanNickname({ exclude: [name] }))}
              className="min-h-[48px] px-4 rounded-xl bg-raised font-bold flex items-center gap-2 cursor-pointer"
            >
              <Dices className="w-5 h-5" />
              {say('Another', 'Jingine')}
            </button>
          </div>
        </div>
        <AnimalPicker avatar={avatar} onAvatar={setAvatar} say={say} />
        <p className="text-base text-soft">
          {say(
            'Only this name and animal. Your own name is never shown, and there is no chat.',
            'Jina hili na mnyama tu. Jina lako halisi halionyeshwi, na hakuna kuandikiana.'
          )}
        </p>
      </section>
      <button
        type="button"
        disabled={sent || !online}
        onClick={() => {
          setSent(true);
          soundFx.playTap();
          duel.find({ name, avatar });
        }}
        className={`${PRIMARY} min-h-[60px] text-lg sticky bottom-4 z-10`}
      >
        <Search className="w-5 h-5" />
        {!online
          ? say('A duel needs the internet', 'Pambano linahitaji mtandao')
          : sent
            ? say('One moment...', 'Subiri kidogo...')
            : say('Find somebody to play', 'Nitafutie mpinzani')}
      </button>
    </div>
  );
}

/** Nobody else is looking for a game right now. Says so, and offers something to do meanwhile. */
function Waiting({
  duel,
  me,
  say,
  onFriend,
}: {
  duel: LiveDuel;
  me: DuelMe;
  say: Say;
  onFriend: () => void;
}) {
  return (
    <div className="my-auto space-y-6 text-center">
      <Search className="w-14 h-14 mx-auto text-accent" />
      <h1 aria-live="polite" className="text-3xl sm:text-5xl font-display text-balance">
        {say('Nobody else is waiting yet', 'Hakuna mwingine anayesubiri bado')}
      </h1>
      <p className="text-lg max-w-md mx-auto">
        {say(
          'Keep this page open and the duel starts by itself when somebody comes. Or play the computer: we will tell you if a real person turns up.',
          'Acha ukurasa huu wazi na pambano litaanza lenyewe mtu akija. Au cheza na kompyuta: tutakuambia mtu halisi akifika.'
        )}
      </p>
      {!duel.connected && (
        <p role="status" className="p-3 rounded-xl bg-raised font-bold flex items-center justify-center gap-2">
          <WifiOff className="w-5 h-5 text-accent" />
          {say('Connection lost. Trying again...', 'Mtandao umekatika. Tunajaribu tena...')}
        </p>
      )}
      <div className="space-y-3">
        <button type="button" onClick={() => duel.playComputer(me)} className={`${PRIMARY} min-h-[60px] text-lg`}>
          <Swords className="w-5 h-5" />
          {say('Play the computer meanwhile', 'Cheza na kompyuta kwa sasa')}
        </button>
        <button type="button" onClick={onFriend} className={SECOND}>
          {say('Invite a friend instead', 'Mwalike rafiki badala yake')}
        </button>
      </div>
      <DuelHourCard say={say} />
    </div>
  );
}

/** For a friend who was told the short code instead of being sent the link. */
function CodeEntry({ onCode, say }: { onCode: (code: string) => void; say: Say }) {
  const [typed, setTyped] = useState('');
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (DUEL_PIN.test(typed)) onCode(typed);
      }}
      className="p-5 rounded-2xl bg-panel space-y-2"
    >
      <label htmlFor="duel-code" className="block text-base font-bold">
        {say('Did a friend give you a code?', 'Rafiki amekupa nambari?')}
      </label>
      <div className="flex gap-2">
        <input
          id="duel-code"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={typed}
          onChange={(e) => setTyped(e.target.value.replace(/\D/g, '').slice(0, 6))}
          placeholder={say('6 numbers', 'Tarakimu 6')}
          className="flex-1 min-w-0 min-h-[48px] px-4 rounded-xl bg-well border border-fg/15 text-fg text-lg font-mono-tabular placeholder:text-muted/60 focus:outline-none focus:border-accent"
        />
        <button
          type="submit"
          disabled={!DUEL_PIN.test(typed)}
          className="min-h-[48px] px-6 rounded-xl bg-raised font-bold cursor-pointer disabled:opacity-40 disabled:cursor-default"
        >
          {say('Join', 'Ingia')}
        </button>
      </div>
    </form>
  );
}

function EarlierFriends({
  disabled,
  onPlay,
  say,
}: {
  disabled: boolean;
  onPlay: (friend: DuelFriend) => void;
  say: Say;
}) {
  const { friends, here, forget, hidden, setHidden } = useDuelFriends();
  if (friends.length === 0) return null;
  const free = (f: DuelFriend) => here.has(f.pair);
  return (
    <section className="p-5 rounded-2xl bg-panel space-y-4">
      <h2 className="text-base font-bold">{say('Your friends', 'Rafiki zako')}</h2>
      <ul className="space-y-3">
        {[...friends.filter(free), ...friends.filter((f) => !free(f))].map((f) => (
          <li key={f.pair} className="flex items-center gap-3">
            <AvatarMark avatarId={f.avatar} size={44} />
            <div className="flex-1 min-w-0">
              <p className="truncate text-lg font-bold leading-tight">{f.name}</p>
              {!hidden && (
                <p className="text-sm text-soft flex items-center gap-1.5">
                  {free(f) && <span className="w-2.5 h-2.5 rounded-full bg-good" />}
                  {free(f) ? say('Here now', 'Yupo sasa') : say('Not here now', 'Hayupo sasa')}
                </p>
              )}
            </div>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onPlay(f)}
              aria-label={say(`Invite ${f.name}`, `Mwalike ${f.name}`)}
              className={`min-h-[48px] px-5 rounded-xl font-bold cursor-pointer disabled:opacity-40 ${
                free(f) ? 'bg-gold text-ink' : 'bg-raised'
              }`}
            >
              {say('Invite', 'Mwalike')}
            </button>
            <button
              type="button"
              onClick={() => forget(f.pair)}
              aria-label={say(`Remove ${f.name}`, `Ondoa ${f.name}`)}
              className="min-h-[48px] min-w-[44px] flex items-center justify-center rounded-xl text-muted cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </li>
        ))}
      </ul>
      <label className="flex items-start gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={!hidden}
          onChange={(e) => setHidden(!e.target.checked)}
          className="mt-1 w-5 h-5 shrink-0 accent-gold"
        />
        <span className="text-base">
          <span className="block font-bold">{say('Show friends when I am here', 'Waonyeshe rafiki nikiwa hapa')}</span>
          <span className="block text-sm text-soft">
            {say(
              'Only people on this list, and only if you are on theirs. When this is off, you do not see them either.',
              'Walio kwenye orodha hii tu, na ambao wewe uko kwenye yao. Ukizima, wewe pia hutawaona.'
            )}
          </span>
        </span>
      </label>
    </section>
  );
}

function Setup({
  duel,
  say,
  languageMix,
  onWay,
  onCode,
  callFirst,
}: {
  duel: LiveDuel;
  say: Say;
  languageMix: LanguageMix;
  onWay: (way: Way) => void;
  onCode: (code: string) => void;
  callFirst?: DuelFriend;
}) {
  const { invite } = duel;
  const [earlier, setEarlier] = useState<DuelResultPayload | null>(() =>
    invite ? null : decodeDuelResult(new URLSearchParams(window.location.search).get('d'))
  );
  const [name, setName] = useState(savedName);
  const online = useOnlineStatus();
  const [avatar, setAvatar] = useState(() => randomAnimal(invite?.hostAvatar));
  const [categories, setCategories] = useState<DuelCategory[]>([]);
  const [length, setLength] = useState<number>(DEFAULT_DUEL_LENGTH);
  const [sent, setSent] = useState(false);

  // The connection dropped before the friend was let in: the button must work again. A host's
  // request is sent again by itself.
  useEffect(() => {
    if (!duel.connected && invite) setSent(false);
  }, [duel.connected, invite]);

  const called = useRef(false);
  useEffect(() => {
    if (!callFirst || invite || called.current) return;
    called.current = true;
    go(callFirst);
    // Only once, when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (earlier?.opponent) {
    return <EarlierResult result={earlier} say={say} languageMix={languageMix} onNew={() => setEarlier(null)} />;
  }

  function go(friend?: DuelFriend) {
    if (isRudeName(name)) return;
    const me: DuelMe = { name: name.trim() || generateEastAfricanNickname(), avatar };
    if (name.trim()) saveName(name.trim());
    setSent(true);
    soundFx.playTap();
    if (invite) duel.join(me);
    else duel.create(me, categories, length, friend?.pair);
  }

  return (
    <div className="space-y-6 my-auto">
      {!invite && <WayPicker way="friend" onWay={onWay} say={say} />}
      <div className="space-y-2 text-center">
        {invite && <AvatarMark avatarId={invite.hostAvatar} size={72} className="mx-auto" />}
        {invite && (
          <h1 className="text-3xl sm:text-5xl font-display text-balance">
            {say(`${invite.hostName} challenges you`, `${invite.hostName} anakupa changamoto`)}
          </h1>
        )}
        <p className="text-base text-muted max-w-md mx-auto">
          {invite
            ? say(
                `${invite.length} questions: ${describeDuelMix(invite.categories, 'english')}. You both answer at the same time.`,
                `Maswali ${invite.length}: ${describeDuelMix(invite.categories, 'swahili')}. Mnajibu kwa wakati mmoja.`
              )
            : say(
                'You both get the same questions at the same time.',
                'Mnapata maswali yale yale kwa wakati mmoja.'
              )}
        </p>
        {earlier && !invite && (
          <p className="text-base font-bold max-w-md mx-auto">
            {say(
              `${earlier.creatorName} scored ${earlier.creatorScore} in an earlier duel. Duels are now live, so send them a link and play together.`,
              `${earlier.creatorName} alipata ${earlier.creatorScore} kwenye pambano la awali. Sasa mnacheza pamoja, kwa hivyo mtumie link.`
            )}
          </p>
        )}
      </div>

      {!invite && (
        <>
          <EarlierFriends disabled={sent || !online} onPlay={go} say={say} />
          <CodeEntry onCode={onCode} say={say} />
        </>
      )}

      <section className="p-5 rounded-2xl bg-panel space-y-5">
        <div className="space-y-2">
          <label htmlFor="duel-name" className="block text-base font-bold">
            {say('Your name', 'Jina lako')}
          </label>
          <div className="flex gap-2">
            <input
              id="duel-name"
              type="text"
              maxLength={DUEL_NAME_MAX}
              autoComplete="off"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={say('e.g. Wanjiku', 'Mfano: Wanjiku')}
              className="flex-1 min-w-0 min-h-[48px] px-4 rounded-xl bg-well border border-fg/15 text-fg placeholder:text-muted/60 focus:outline-none focus:border-accent"
            />
            <button
              type="button"
              onClick={() => setName(generateEastAfricanNickname({ exclude: [name] }))}
              className="min-h-[48px] px-4 rounded-xl bg-raised font-bold flex items-center gap-2"
            >
              <Dices className="w-5 h-5" />
              {say('Pick one', 'Nichagulie')}
            </button>
          </div>
          {isRudeName(name) && <p role="alert" className="text-base text-bad">{say(RUDE_NAME_MESSAGE, RUDE_NAME_MESSAGE_SW)}</p>}
        </div>
        <AnimalPicker avatar={avatar} onAvatar={setAvatar} say={say} />
      </section>

      {!invite && (
        <MixPicker
          categories={categories}
          length={length}
          onCategories={setCategories}
          onLength={setLength}
          say={say}
          languageMix={languageMix}
        />
      )}

      <div className="sticky bottom-4 z-10">
        <button type="button" disabled={sent || !online || isRudeName(name) || (invite !== null && !duel.connected)} onClick={() => go()} className={`${PRIMARY} min-h-[60px] text-lg`}>
          <Swords className="w-5 h-5" />
          {!online
            ? say('A duel needs the internet', 'Pambano linahitaji mtandao')
            : sent
            ? say('One moment...', 'Subiri kidogo...')
            : invite
              ? say('Join the duel', 'Ingia kwenye pambano')
              : say('Get a code for your friend', 'Pata nambari ya rafiki yako')}
        </button>
      </div>
    </div>
  );
}

/** What to play and how many questions. An empty choice is everything. */
function MixPicker({
  categories,
  length,
  onCategories,
  onLength,
  say,
  languageMix,
}: {
  categories: DuelCategory[];
  length: number;
  onCategories: (next: DuelCategory[]) => void;
  onLength: (next: number) => void;
  say: Say;
  languageMix: LanguageMix;
}) {
  const tile = (on: boolean) =>
    `relative p-1.5 rounded-xl flex flex-col items-stretch cursor-pointer ${on ? 'bg-pick ring-3 ring-gold' : 'bg-well'}`;
  return (
    <section className="p-5 rounded-2xl bg-panel space-y-5">
      <fieldset>
        <legend className="text-base font-bold mb-2">{say('How many questions', 'Maswali mangapi')}</legend>
        <div className="grid grid-cols-3 gap-2">
          {DUEL_LENGTHS.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={length === n}
              onClick={() => onLength(n)}
              className={`min-h-[48px] rounded-lg text-lg font-bold cursor-pointer ${length === n ? 'bg-fg text-ground' : 'bg-well text-soft'}`}
            >
              {n}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="text-base font-bold mb-2">
          {say('Categories: pick one or several', 'Mada: chagua moja au zaidi')}
        </legend>
        <button
          type="button"
          aria-pressed={categories.length === 0}
          onClick={() => onCategories([])}
          className={`w-full min-h-[52px] mb-3 px-4 rounded-xl text-lg font-bold cursor-pointer ${
            categories.length === 0 ? 'bg-pick ring-3 ring-gold' : 'bg-well'
          }`}
        >
          {describeDuelMix([], languageMix)}
        </button>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
          {DUEL_CATEGORIES.map((c) => {
            const on = categories.includes(c);
            return (
              <button
                key={c}
                type="button"
                aria-pressed={on}
                onClick={() => onCategories(on ? categories.filter((x) => x !== c) : [...categories, c])}
                className={tile(on)}
              >
                <span
                  className="mood-card block w-full h-14 rounded-lg overflow-hidden"
                  style={moodVars(ROUND_MOOD[roundOf(c)])}
                >
                  {c === 'sports' ? (
                    // It has no photograph of its own, because it is not a round of the party game.
                    <Award className="w-full h-full p-2" />
                  ) : (
                    <img
                      src={ROUND_PHOTOS[c].src}
                      alt=""
                      decoding="async"
                      loading="lazy"
                      className="cutout w-full h-full object-contain p-1"
                    />
                  )}
                </span>
                <span className="flex-1 min-h-[2.6rem] flex items-center justify-center text-center text-sm font-bold leading-tight">
                  {duelCategoryLabel(c, languageMix)}
                </span>
                {on && (
                  <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-ink text-paper flex items-center justify-center">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </fieldset>
    </section>
  );
}

interface StageProps {
  duel: LiveDuel;
  state: DuelState;
  say: Say;
  languageMix: LanguageMix;
}

function sides(state: DuelState): { me: DuelPlayer; other: DuelPlayer | null } {
  return { me: state.players[state.you]!, other: state.players[state.you === 0 ? 1 : 0] };
}

function CopyButton({ text, label, done }: { text: string; label: string; done: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1800);
        } catch {
          // The browser does not allow it. The WhatsApp button and the QR code still work.
        }
      }}
      className="min-h-[54px] px-5 rounded-xl bg-raised font-bold flex items-center justify-center gap-2 cursor-pointer"
    >
      {copied ? <Check className="w-5 h-5 text-good" /> : <Copy className="w-5 h-5" />}
      {copied ? done : label}
    </button>
  );
}

/** The host can change what is played before the start and between duels. */
function ChangeMix({ duel, state, say, languageMix }: StageProps) {
  const [open, setOpen] = useState(false);
  const change = (categories: DuelCategory[], length: number) => duel.send({ type: 'settings', categories, length });
  return (
    <>
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className={SECOND}>
        {open ? say('Done', 'Tayari') : say('Change the questions', 'Badilisha maswali')}
      </button>
      {open && (
        <MixPicker
          categories={state.categories}
          length={state.length}
          onCategories={(c) => change(c, state.length)}
          onLength={(n) => change(state.categories, n)}
          say={say}
          languageMix={languageMix}
        />
      )}
    </>
  );
}

function Lobby(props: StageProps) {
  const { duel, state, say, languageMix } = props;
  const { me, other } = sides(state);
  const hosting = state.you === 0;
  const url = `${window.location.origin}/duel/${state.code}`;
  const mix = describeDuelMix(state.categories, languageMix);
  const ready = Boolean(other?.online);
  // Set when this duel calls an earlier friend.
  const called = useDuelFriends().friends.find((f) => f.pair === state.pair)?.name;

  return (
    <div className="space-y-5 my-auto">
      <h1 aria-live="polite" className="text-3xl sm:text-5xl font-display text-center text-balance">
        {hosting
          ? ready
            ? say(`${other!.name} is here`, `${other!.name} amefika`)
            : called
              ? state.declined
                ? say(`${called} cannot play now`, `${called} hawezi kucheza sasa`)
                : say(`Inviting ${called}`, `Tunamwalika ${called}`)
              : say('Give your friend this code', 'Mpe rafiki yako nambari hii')
          : say(`${other?.name} starts the duel`, `${other?.name} ataanzisha pambano`)}
      </h1>
      <div className="grid grid-cols-2 gap-3">
        <SeatCard player={me} say={say} />
        <SeatCard player={other} say={say} />
      </div>
      <p className="text-center text-lg">
        {say(`${state.length} questions: ${mix}`, `Maswali ${state.length}: ${mix}`)}
      </p>

      {hosting ? (
        <>
          {ready ? (
            <button type="button" onClick={() => duel.send({ type: 'start' })} className={`${PRIMARY} min-h-[60px] text-lg`}>
              <Swords className="w-5 h-5" />
              {say('Start the duel', 'Anzisha pambano')}
            </button>
          ) : (
            <section className="p-5 rounded-2xl bg-panel space-y-4">
              {called && !state.declined && (
                <p className="text-lg font-bold">
                  {say(
                    `${called} sees your invitation if Touch Grass is open on their phone. If not, send a message.`,
                    `${called} ataona mwaliko wako kama amefungua Touch Grass kwenye simu yake. Kama hajafungua, mtumie ujumbe.`
                  )}
                </p>
              )}
              <div className="text-center">
                <p className="text-5xl font-extrabold font-mono-tabular tracking-wide">
                  {state.pin?.slice(0, 3)} {state.pin?.slice(3)}
                </p>
                <p className="text-base mt-1">
                  {say(
                    'They open Touch Grass, press Quiz duel and type it.',
                    'Afungue Touch Grass, abonyeze Quiz duel na aiandike.'
                  )}
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <a
                  href={buildWhatsAppChatHref(formatDuelInvite(url, mix, state.length, languageMix))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={WHATSAPP}
                >
                  <Share2 className="w-5 h-5" />
                  {say('Send a link on WhatsApp', 'Tuma link kwa WhatsApp')}
                </a>
                <CopyButton text={url} label={say('Copy the link', 'Nakili link')} done={say('Copied', 'Imenakiliwa')} />
              </div>
              <div className="flex items-center gap-4">
                <span className="p-2.5 bg-paper rounded-xl shrink-0">
                  <QRCodeSVG value={url} size={112} bgColor="#ffffff" fgColor="#1a1420" />
                </span>
                <p className="text-base">
                  {say(
                    'Next to you? They can scan this. If you leave to send a message, come back here to start.',
                    'Akiwa karibu, anaweza kuscan hii. Ukitoka kutuma ujumbe, rudi hapa kuanzisha.'
                  )}
                </p>
              </div>
            </section>
          )}
          <ChangeMix {...props} />
        </>
      ) : (
        !ready && (
          <p role="status" className="p-4 rounded-xl bg-panel text-center font-bold">
            {say(
              `${other?.name} has left the page. Tell them you are waiting here.`,
              `${other?.name} ametoka kwenye ukurasa. Mwambie unamsubiri hapa.`
            )}
          </p>
        )
      )}
    </div>
  );
}

function SeatCard({ player, say, children }: { player: DuelPlayer | null; say: Say; children?: ReactNode }) {
  return (
    <div className="p-4 rounded-2xl bg-panel min-w-0 flex flex-col items-center gap-2 text-center">
      {player ? (
        <>
          <AvatarMark avatarId={player.avatar} size={64} className={player.online ? '' : 'opacity-50'} />
          <p className="text-lg font-bold truncate max-w-full">{player.name}</p>
        </>
      ) : (
        <>
          <span className="w-16 h-16 rounded-2xl border-2 border-dashed border-muted" />
          <p className="text-lg font-bold">{say('Your friend', 'Rafiki yako')}</p>
        </>
      )}
      {children ?? (
        <p className="text-base text-soft">
          {!player ? say('Not here yet', 'Hajafika') : player.online ? say('Ready', 'Tayari') : say('Away', 'Ametoka')}
        </p>
      )}
    </div>
  );
}

// ---- Playing --------------------------------------------------------------------

/** Time left in milliseconds, updated a few times a second while something is counting. */
function useTimeLeft(endsAt: number | null): number {
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    if (endsAt === null) return;
    setNow(performance.now());
    const id = window.setInterval(() => setNow(performance.now()), 100);
    return () => window.clearInterval(id);
  }, [endsAt]);
  return endsAt === null ? 0 : Math.max(0, endsAt - now);
}

function Countdown({ duel, state, say, languageMix }: StageProps) {
  const seconds = Math.min(3, Math.max(1, Math.ceil(useTimeLeft(duel.endsAt) / 1000)));
  const { me, other } = sides(state);
  useEffect(() => soundFx.playTick(), [seconds]);
  return (
    <div className="my-auto text-center space-y-6">
      <p className="text-2xl font-bold">
        {state.index > 0
          ? say('Both back. Carrying on', 'Mmerudi wote. Tunaendelea')
          : state.kind === 'online'
            ? say(`You play ${other?.name}`, `Unacheza na ${other?.name}`)
            : describeDuelMix(state.categories, languageMix)}
      </p>
      <p className="text-[9rem] leading-none font-display" aria-live="assertive">
        {seconds}
      </p>
      <p className="text-xl font-bold flex items-center justify-center gap-3">
        <AvatarMark avatarId={me.avatar} size={48} />
        vs
        <AvatarMark avatarId={other?.avatar ?? ''} size={48} />
      </p>
    </div>
  );
}

function ScoreSide({ player, note }: { player: DuelPlayer; note: string }) {
  return (
    <div className="p-2.5 rounded-xl bg-panel flex items-center gap-2.5 min-w-0">
      <AvatarMark avatarId={player.avatar} size={42} className={player.online ? '' : 'opacity-50'} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold truncate">{player.name}</p>
        <p className="flex items-baseline justify-between gap-2">
          <span className="font-mono-tabular text-xl font-extrabold leading-tight">{player.score}</span>
          <span className="text-sm font-bold text-accent truncate">{note}</span>
        </p>
      </div>
    </div>
  );
}

function Question({ duel, state, say, languageMix }: StageProps) {
  const left = useTimeLeft(duel.endsAt);
  const { me, other } = sides(state);
  const { question, reveal } = state;
  const lang = languageMix === 'swahili' ? 'sw' : 'en';
  // Shown at once, before the server has answered.
  const [tapped, setTapped] = useState<{ index: number; choice: number } | null>(null);
  const picked = state.yourChoice ?? (tapped?.index === state.index && duel.connected ? tapped.choice : null);
  const hurry = !reveal && picked === null && left > 0 && left <= 5000;
  const second = Math.ceil(left / 1000);
  useEffect(() => {
    if (hurry) soundFx.playTick();
  }, [hurry, second]);

  if (!question || !other) return null;

  const status = (p: DuelPlayer) => {
    if (reveal) return p.earned > 0 ? `+${p.earned}` : p.choice === null ? say('No answer', 'Hakujibu') : '0';
    if (!p.online) return say('Offline', 'Hayupo');
    const answered = p === me ? picked !== null : p.done;
    return answered ? say('Answered', 'Amejibu') : say('Thinking', 'Anawaza');
  };

  const answer = (choice: number) => {
    if (reveal || picked !== null || !duel.connected) return;
    setTapped({ index: state.index, choice });
    soundFx.playTap();
    duel.send({ type: 'answer', index: state.index, choice });
  };

  const badge = (choice: number) => {
    const who = [me, other].filter((p) => p.choice === choice).map((p) => (p === me ? say('You', 'Wewe') : p.name));
    return reveal && who.length > 0 ? who.join(' + ') : undefined;
  };
  const tone = (choice: number) => {
    if (reveal) return choice === reveal.correct ? 'right' : choice === me.choice ? 'wrong' : undefined;
    return picked === choice ? 'picked' : undefined;
  };

  return (
    <div className="flex-1 flex flex-col gap-4">
      <PersonWaiting duel={duel} state={state} say={say} />
      <div className="grid grid-cols-2 gap-2.5">
        <ScoreSide player={me} note={status(me)} />
        <ScoreSide player={other} note={status(other)} />
      </div>
      <div className="flex items-center gap-3">
        <p className="text-sm font-bold flex-1 min-w-0 truncate">
          {state.index + 1}/{state.total} · {duelCategoryLabel(question.category, languageMix)}
        </p>
        <p className={`font-mono-tabular text-lg font-extrabold ${hurry ? 'text-accent' : ''}`} aria-hidden="true">
          {reveal ? '' : `${second}s`}
        </p>
      </div>
      <div className="h-2 rounded-full bg-fg/15 overflow-hidden -mt-2" aria-hidden="true">
        <div
          className={`h-full rounded-full ${reveal ? 'bg-fg/40' : 'bg-gold'}`}
          style={{ width: `${state.phaseMs ? (left / state.phaseMs) * 100 : 0}%` }}
        />
      </div>

      {question.pictureId && (
        <div className="max-w-xs mx-auto w-full">
          <Suspense fallback={<div className="aspect-[4/3]" />}>
            <ReferencePhoto photoId={question.pictureId} languageMix={languageMix} />
          </Suspense>
        </div>
      )}
      <h1 className="text-xl sm:text-3xl font-question leading-snug">{question.text[lang]}</h1>

      <div className="grid sm:grid-cols-2 gap-3">
        {question.options[lang].map((option, i) => (
          <AnswerOptionTile
            key={`${question.id}-${i}`}
            text={option}
            disabled={reveal !== null || picked !== null || !duel.connected}
            tone={tone(i)}
            badgeText={badge(i)}
            onClick={() => answer(i)}
          />
        ))}
      </div>

      <div aria-live="polite">
        {!reveal && picked !== null && (
          <p className="text-center text-lg font-bold">
            {other.online
              ? say(`Waiting for ${other.name}`, `Tunamsubiri ${other.name}`)
              : say(`${other.name} is offline`, `${other.name} hana mtandao`)}
          </p>
        )}
        {reveal && (
          <div className="p-4 sm:p-5 rounded-2xl bg-panel space-y-3">
            <p className="text-lg font-bold text-accent">
              {me.choice === reveal.correct
                ? say('You got it', 'Umepata')
                : say(
                    `The answer is ${question.options.en[reveal.correct]}`,
                    `Jibu ni ${question.options.sw[reveal.correct]}`
                  )}
            </p>
            <p className="text-base text-soft leading-relaxed">{reveal.note[lang]}</p>
            <button
              type="button"
              disabled={me.done || !duel.connected}
              onClick={() => duel.send({ type: 'next', index: state.index })}
              className={PRIMARY}
            >
              {me.done
                ? say(`Waiting for ${other.name}`, `Tunamsubiri ${other.name}`)
                : state.index + 1 === state.total
                  ? say('See who won', 'Ona nani ameshinda')
                  : say('Next question', 'Swali linalofuata')}
              <span className="font-mono-tabular">{second}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/** While playing the computer: a real person has come to play. */
function PersonWaiting({ duel, state, say }: Pick<StageProps, 'duel' | 'state' | 'say'>) {
  const { me } = sides(state);
  const { personWaiting } = state;
  useEffect(() => {
    if (personWaiting) soundFx.playJoin();
  }, [personWaiting]);
  if (!personWaiting) return null;
  return (
    <div role="status" className="p-3 rounded-2xl bg-pick ring-3 ring-gold flex items-center gap-3">
      <p className="flex-1 text-base font-bold leading-snug">
        {say('A real person is waiting to play', 'Mtu halisi anasubiri kucheza')}
      </p>
      <button
        type="button"
        onClick={() => duel.find({ name: me.name, avatar: me.avatar })}
        className="min-h-[48px] px-4 rounded-xl bg-gold text-ink font-bold cursor-pointer"
      >
        {say('Play them', 'Cheza naye')}
      </button>
    </div>
  );
}

function Paused({ duel, state, say }: StageProps) {
  const seconds = Math.ceil(useTimeLeft(duel.endsAt) / 1000);
  const { me, other } = sides(state);
  if (!other) return null;
  return (
    <div className="my-auto space-y-6 text-center">
      <h1 className="text-3xl sm:text-5xl font-display text-balance">
        {say(`Waiting for ${other.name}`, `Tunamsubiri ${other.name}`)}
      </h1>
      <p className="text-lg max-w-md mx-auto">
        {state.kind === 'online'
          ? say(
              `They have left or lost connection. If they are not back in ${seconds} seconds, you win.`,
              `Ametoka au amepoteza mtandao. Asiporudi baada ya sekunde ${seconds}, umeshinda.`
            )
          : say(
              'Their phone lost connection. The duel carries on from here as soon as they are back.',
              'Simu yake imepoteza mtandao. Pambano litaendelea kutoka hapa akirudi.'
            )}
      </p>
      <div className="grid grid-cols-2 gap-3">
        {[me, other].map((p, i) => (
          <SeatCard key={i} player={p} say={say}>
            <p className="font-mono-tabular text-3xl font-extrabold">{p.score}</p>
          </SeatCard>
        ))}
      </div>
      {state.kind === 'friend' && (
        <button type="button" onClick={() => duel.send({ type: 'finish' })} className={SECOND}>
          {say('End the duel here', 'Maliza pambano hapa')}
        </button>
      )}
    </div>
  );
}

// ---- After ----------------------------------------------------------------------

function Final(props: StageProps) {
  const { duel, state, say, languageMix } = props;
  const { me, other } = sides(state);
  if (!other) return null;
  const won = state.winner === state.you;
  // Whoever leaves a stranger loses. The scores may say otherwise, so that result is not for sharing.
  const byScore = me.score === other.score ? null : me.score > other.score ? state.you : 1 - state.you;
  const shareable = state.winner === byScore;
  const result: DuelResultPayload = {
    creatorName: me.name,
    creatorAvatar: me.avatar,
    creatorScore: me.score,
    answers: me.marks,
    opponent: { name: other.name, avatar: other.avatar, score: other.score, answers: other.marks },
  };
  const url = buildDuelResultUrl(window.location.origin, result);

  return (
    <div className="space-y-5 my-auto">
      {won && <CelebrationConfetti variant="victory" triggerKey={`duel-${state.code}-${state.game}`} />}
      <h1 className="text-4xl sm:text-6xl font-display text-center text-balance">
        {won
          ? say('You win!', 'Umeshinda!')
          : state.winner === null
            ? say('A tie!', 'Sare!')
            : say(`${other.name} wins`, `${other.name} ameshinda`)}
      </h1>
      {won && !shareable && (
        <p className="text-center text-lg">{say(`${other.name} left the duel.`, `${other.name} aliacha pambano.`)}</p>
      )}
      <PersonWaiting duel={duel} state={state} say={say} />
      <div className="grid grid-cols-2 gap-3">
        {[me, other].map((p, i) => (
          <SeatCard key={i} player={p} say={say}>
            <p className="font-mono-tabular text-4xl font-extrabold">{p.score}</p>
            <p className="text-base">
              {say(`${right(p.marks)} of ${p.marks.length} right`, `Sahihi ${right(p.marks)} kati ya ${p.marks.length}`)}
            </p>
          </SeatCard>
        ))}
      </div>
      {me.wins + other.wins > 1 && (
        <p className="text-center text-xl font-bold">
          {say('Duels won', 'Mapambano mliyoshinda')}: {me.name} {me.wins}, {other.name} {other.wins}
        </p>
      )}

      <NewTitles lang={languageMix} />

      <div className="space-y-3">
        {other.wantsRematch && !me.wantsRematch && state.kind !== 'computer' && (
          <p role="status" className="text-center text-lg font-bold text-accent">
            {say(`${other.name} wants a rematch`, `${other.name} anataka mrudiane`)}
          </p>
        )}
        <button
          type="button"
          disabled={me.wantsRematch || !other.online}
          onClick={() => duel.send({ type: 'rematch' })}
          className={`${PRIMARY} min-h-[60px] text-lg`}
        >
          <RotateCcw className="w-5 h-5" />
          {!other.online
            ? say(`${other.name} has left`, `${other.name} ameondoka`)
            : me.wantsRematch
              ? say(`Waiting for ${other.name}`, `Tunamsubiri ${other.name}`)
              : say('Rematch on new questions', 'Rudianeni kwa maswali mapya')}
        </button>
        {state.kind !== 'friend' && (
          <button
            type="button"
            onClick={() => duel.find({ name: me.name, avatar: me.avatar })}
            className={other.online && state.kind === 'online' ? SECOND : PRIMARY}
          >
            <Search className="w-5 h-5" />
            {state.kind === 'online'
              ? say('Find somebody else', 'Tafuta mwingine')
              : say('Find a real person', 'Tafuta mtu halisi')}
          </button>
        )}
        <p className="text-center text-base text-soft">
          {say(
            `Next: ${state.length} questions, ${describeDuelMix(state.categories, languageMix)}`,
            `Yanayofuata: maswali ${state.length}, ${describeDuelMix(state.categories, languageMix)}`
          )}
        </p>
        {state.kind === 'friend' && state.you === 0 && <ChangeMix {...props} />}
        {shareable && state.kind !== 'computer' && <div className="grid sm:grid-cols-2 gap-3">
          <a
            href={buildWhatsAppChatHref(formatDuelResultText(result, url, languageMix))}
            target="_blank"
            rel="noopener noreferrer"
            className={WHATSAPP}
          >
            <Share2 className="w-5 h-5" />
            {say('Share the result', 'Tuma matokeo')}
          </a>
          <CopyButton
            text={url}
            label={say('Copy the result link', 'Nakili link ya matokeo')}
            done={say('Copied', 'Imenakiliwa')}
          />
        </div>}
      </div>
    </div>
  );
}

/** A result somebody shared, opened from a link. */
function EarlierResult({
  result,
  say,
  languageMix,
  onNew,
}: {
  result: DuelResultPayload;
  say: Say;
  languageMix: LanguageMix;
  onNew: () => void;
}) {
  const players = [
    { name: result.creatorName, avatar: result.creatorAvatar, score: result.creatorScore, answers: result.answers },
    result.opponent!,
  ];
  return (
    <div className="space-y-6 my-auto">
      <h1 className="text-3xl sm:text-5xl font-display text-center text-balance">
        {duelResultHeadline(result, languageMix)}
      </h1>
      <div className="grid grid-cols-2 gap-3">
        {players.map((p, i) => (
          <div key={i} className="p-4 rounded-2xl bg-panel min-w-0 flex flex-col items-center gap-2 text-center">
            <AvatarMark avatarId={p.avatar} size={64} />
            <p className="text-lg font-bold truncate max-w-full">{p.name}</p>
            <p className="font-mono-tabular text-3xl font-extrabold">{p.score}</p>
            <p className="text-sm break-all" aria-label={`${right(p.answers)} / ${p.answers.length}`}>
              {squares(p.answers)}
            </p>
          </div>
        ))}
      </div>
      <button type="button" onClick={onNew} className={PRIMARY}>
        <Swords className="w-5 h-5" />
        {say('Challenge a friend of your own', 'Mpe rafiki yako changamoto')}
      </button>
    </div>
  );
}

function Closed({ reason, say, onNew }: { reason: DuelClosed; say: Say; onNew: () => void }) {
  const [title, text] = {
    gone: [
      say('This duel is over', 'Pambano hili limekwisha'),
      say('Ask your friend for a new link, or start a duel yourself.', 'Mwombe rafiki yako link mpya, au anzisha pambano lako.'),
    ],
    full: [
      say('Two people are already in this duel', 'Watu wawili tayari wako kwenye pambano hili'),
      say('Start one of your own and send the link.', 'Anzisha lako na utume link.'),
    ],
    moved: [
      say('The duel is open on another page', 'Pambano limefunguliwa kwenye ukurasa mwingine'),
      say('Carry on there. This page can be closed.', 'Endelea huko. Unaweza kufunga ukurasa huu.'),
    ],
    busy: [
      say('Too many duels are running', 'Mapambano ni mengi sana kwa sasa'),
      say('Try again in a few minutes.', 'Jaribu tena baada ya dakika chache.'),
    ],
    nocode: [
      say('No duel has that code', 'Hakuna pambano lenye nambari hiyo'),
      say(
        'Check the six numbers with your friend. A code stops working once its duel has started.',
        'Hakikisha tarakimu sita na rafiki yako. Nambari haifanyi kazi pambano likishaanza.'
      ),
    ],
    slow: [
      say('Too many wrong codes', 'Nambari nyingi si sahihi'),
      say('Wait a minute, then try again.', 'Subiri dakika moja, kisha ujaribu tena.'),
    ],
  }[reason];
  return (
    <div className="my-auto space-y-5 text-center">
      <h1 className="text-3xl sm:text-5xl font-display text-balance">{title}</h1>
      <p className="text-lg max-w-md mx-auto">{text}</p>
      {reason !== 'moved' && (
        <button type="button" onClick={onNew} className={PRIMARY}>
          <Swords className="w-5 h-5" />
          {reason === 'nocode' || reason === 'slow' ? say('Back to duels', 'Rudi kwenye mapambano') : say('Start a new duel', 'Anzisha pambano jipya')}
        </button>
      )}
    </div>
  );
}

// ---- Sounds and history -----------------------------------------------------------

function useDuelSounds(state: DuelState | null) {
  const friendHere = Boolean(state?.players[1]?.online);
  const matched = state?.kind === 'online' && state.game === 1 && state.index === 0 && state.phase === 'countdown';
  useEffect(() => {
    // They may have put the phone down while waiting for somebody.
    if (!matched) return;
    soundFx.playJoin();
    navigator.vibrate?.([60, 60, 60]);
  }, [matched]);
  const moment = state ? `${state.game}:${state.index}:${state.phase}` : '';
  const latest = useRef(state);
  latest.current = state;
  useEffect(() => {
    if (friendHere && latest.current?.phase === 'lobby') {
      soundFx.playJoin();
      navigator.vibrate?.([60, 60, 60]);
    }
  }, [friendHere]);
  useEffect(() => {
    const now = latest.current;
    if (!now) return;
    const { me, other } = sides(now);
    if (now.phase === 'question') soundFx.playTransition();
    else if (now.phase === 'reveal') {
      if (me.choice === now.reveal?.correct) soundFx.playCorrect();
      else soundFx.playWrong();
    } else if (now.phase === 'final' && other) {
      if (now.winner !== 1 - now.you) soundFx.playCrowdCheer();
      else soundFx.playScoreboardFanfare();
    }
  }, [moment]);
}

/** Keeps a friend on this phone once a duel with them has begun. Strangers are never kept. */
function useRememberFriend(state: DuelState | null) {
  const { remember } = useDuelFriends();
  const other = state && sides(state).other;
  const pair = state?.kind === 'friend' && state.game > 0 ? state.pair : null;
  const name = other?.name;
  const avatar = other?.avatar;
  useEffect(() => {
    if (pair && name && avatar) remember({ pair, name, avatar });
  }, [pair, name, avatar, remember]);
}

/** Every answer given counts towards this phone's titles, whoever the opponent is. */
function useCountForTitles(state: DuelState | null) {
  const question = state?.phase === 'reveal' ? state.question : null;
  const choice = state ? sides(state).me.choice : null;
  const correct = state?.reveal?.correct;
  const id = question?.id;
  const topic = question?.category;
  useEffect(() => {
    if (!id || !topic || choice === null || correct === undefined) return;
    recordTopicAnswer({ topic, questionId: id, right: choice === correct });
  }, [id, topic, choice, correct]);
}

const SAVED_KEY = 'tg_duel_saved_v1';

/** Adds each finished duel to this person's history once, even if the page is opened again. */
function useSaveResult(state: DuelState | null, languageMix: LanguageMix) {
  const { recordCompletedMatch } = useAuth();
  const id = useMemo(() => (state?.phase === 'final' ? `${state.code}:${state.game}` : null), [state]);
  const latest = useRef({ state, languageMix });
  latest.current = { state, languageMix };
  useEffect(() => {
    const { state: done, languageMix: mix } = latest.current;
    // A practice game against the computer is not a win over anybody.
    if (!id || !done || done.kind === 'computer') return;
    try {
      if (window.localStorage.getItem(SAVED_KEY) === id) return;
      window.localStorage.setItem(SAVED_KEY, id);
    } catch {
      // Storage is blocked: at worst a refresh saves it twice.
    }
    const { me, other } = sides(done);
    const only = done.categories.length === 1 ? done.categories[0] : null;
    void recordCompletedMatch({
      mode: 'friend_duel',
      packId: only === null ? 'all_star' : only === 'sports' ? 'sports_classics' : only,
      packTitle: only === null ? 'Friend Duel Mix' : duelCategoryLabel(only, 'english'),
      locale: mix === 'swahili' ? 'sw-KE' : 'en',
      score: me.score,
      rank: done.winner === null || done.winner === done.you ? 1 : 2,
      playerCount: 2,
      correctCount: right(me.marks),
      answeredCount: me.marks.length,
      isWin: done.winner === done.you,
      durationSeconds: 0,
    });
    // recordCompletedMatch changes when somebody signs in, which must not save it again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
}
