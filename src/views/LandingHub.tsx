import { BRAND_NAME, BRAND_TAGLINE } from '../shared/brand';
import { checkRoom, SERVER_UNREACHABLE_MESSAGE } from '../lib/roomApi';
import React, { Suspense, lazy, useEffect, useState } from 'react';
import { ArrowRight, ChevronRight, UserCircle2 } from '../components/icons';
import { ThemeSwitch } from '../components/kit/ThemeSwitch';
import { useIsPhone } from '../lib/useIsPhone';
import { PhoneNav } from '../components/kit/PhoneNav';
import { moodVars } from '../lib/mood';
import { ROUND_PHOTOS } from '../shared/gamePhotos';
import { ROUND_MOOD } from '../shared/moods';
import { AvatarMark } from '../components/AvatarMark';
import { BrandLogo } from '../components/BrandMark';
import { InstallCard } from '../components/PWAInstallButton';
import { HeroScreens } from '../components/art/HeroScreens';
import { FriendsHere } from '../components/FriendsHere';
import type { DuelFriend } from '../lib/duelFriends';
import { useDuelHour } from '../lib/useDuelHour';
import { useAuth } from '../lib/authContext';
import { hostAuthHeaders } from '../lib/hostAccount';
import { getEffectiveStreak, getQuizDay, isStreakForgiven, loadDailyStorage } from '../lib/dailyChallenge';
import { getOrCreateDeviceId } from '../lib/deviceConsent';

const RoundFormatIllustration = lazy(() =>
  import('../components/art/RoundFormatCards').then((m) => ({
    default: m.RoundFormatIllustration,
  }))
);
import { CATEGORY_GROUPS } from '../shared/categoryGroups';
import { describeWait } from '../shared/duelHour';
import { ABOUT_PATH } from '../shared/pages';
import {
  FORMAT_META,
  RIDDLE_ORIGIN_OPTIONS,
  type RiddleCredit,
  type RoundFormat,
} from '../shared/types';

interface LandingHubProps {
  initialJoinCode?: string;
  /** Where hosting starts. With a category, the game is set up with only that one chosen. */
  onOpenEvents: (only?: RoundFormat) => void;
  onJoinRoom: (code: string) => void;
  onOpenDailyChallenge: () => void;
  onOpenReference: () => void;
  /** With a friend, invites them at once. */
  onOpenDuel: (invite?: DuelFriend) => void;
  onOpenDuelHour: () => void;
  onOpenBrackets: () => void;
  onOpenGroups: () => void;
  onOpenProfile: () => void;
  onOpenLegal: (doc: 'privacy' | 'terms') => void;
  onOpenCredits: () => void;
  onOpenAdmin: () => void;
}

export function LandingHub({
  initialJoinCode = '',
  onOpenEvents,
  onJoinRoom,
  onOpenDailyChallenge,
  onOpenReference,
  onOpenDuel,
  onOpenDuelHour,
  onOpenBrackets,
  onOpenGroups,
  onOpenProfile,
  onOpenLegal,
  onOpenCredits,
  onOpenAdmin,
}: LandingHubProps) {
  const [joinCode, setJoinCode] = useState(initialJoinCode.toUpperCase());
  const [joinError, setJoinError] = useState<string | null>(null);
  const [checkingJoin, setCheckingJoin] = useState(false);

  const [riddleCredits, setRiddleCredits] = useState<RiddleCredit[]>([]);
  const [riddleText, setRiddleText] = useState('');
  const [riddleAnswer, setRiddleAnswer] = useState('');
  const [riddleAuthor, setRiddleAuthor] = useState('');
  const [riddleCounty, setRiddleCounty] = useState('');
  const [riddleContact, setRiddleContact] = useState('');
  const [originCommunity, setOriginCommunity] = useState('');
  const [sourceTeacher, setSourceTeacher] = useState('');
  const [consentConfirmed, setConsentConfirmed] = useState(false);
  const [riddleNotice, setRiddleNotice] = useState<{ text: string; isError?: boolean } | null>(null);
  const [submittingRiddle, setSubmittingRiddle] = useState(false);

  const phone = useIsPhone();
  const duelHour = useDuelHour();
  const { activeUser, firebaseUser, openAuthModal } = useAuth();
  const [dailyStreak] = useState(() => {
    const s = loadDailyStorage();
    return {
      streak: getEffectiveStreak(s, getQuizDay()),
      forgiven: isStreakForgiven(s, getQuizDay()),
      completedToday: Boolean(s.history[getQuizDay()]),
    };
  });

  useEffect(() => {
    if (activeUser) {
      setRiddleAuthor((prev) => prev || activeUser.displayName);
      if (activeUser.email) {
        setRiddleContact((prev) => prev || activeUser.email || '');
      }
    }
  }, [activeUser]);

  useEffect(() => {
    fetch('/api/community-riddles')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.riddles)) {
          setRiddleCredits(data.riddles);
        }
      })
      .catch(() => {});
  }, []);

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (cleaned.length < 4) {
      setJoinError('Enter the 4-letter room code the host gave you.');
      return;
    }
    setCheckingJoin(true);
    setJoinError(null);
    try {
      const result = await checkRoom(cleaned);
      if (result === 'invalid') {
        setJoinError('Room codes use only letters and numbers. Check the code on the shared screen.');
      } else if (result === 'missing') {
        setJoinError(`Room "${cleaned}" was not found. Confirm the code on the shared screen.`);
      } else if (result === 'unreachable') {
        setJoinError(SERVER_UNREACHABLE_MESSAGE);
      } else {
        onJoinRoom(cleaned);
      }
    } finally {
      setCheckingJoin(false);
    }
  };

  const handleSubmitCommunityRiddle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!riddleText.trim() || !riddleAnswer.trim()) return;
    if (!riddleContact.trim()) {
      setRiddleNotice({
        text: 'Please provide a +254 Kenyan phone number or email for private verification.',
        isError: true,
      });
      return;
    }
    if (!consentConfirmed) {
      setRiddleNotice({
        text: 'Please tick the ownership and display consent checkbox before submitting.',
        isError: true,
      });
      return;
    }
    setSubmittingRiddle(true);
    setRiddleNotice(null);
    try {
      const res = await fetch('/api/community-riddles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(await hostAuthHeaders(firebaseUser)) },
        body: JSON.stringify({
          riddle: riddleText.trim(),
          answer: riddleAnswer.trim(),
          authorName: riddleAuthor.trim(),
          county: riddleCounty.trim(),
          contact: riddleContact.trim(),
          originCommunity: originCommunity || undefined,
          sourceTeacher: sourceTeacher.trim() || undefined,
          consentConfirmed,
          deviceId: getOrCreateDeviceId(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save riddle.');
      setRiddleText('');
      setRiddleAnswer('');
      setSourceTeacher('');
      setConsentConfirmed(false);
      setRiddleNotice({
        text:
          data.message ||
          'Asante! Your riddle was submitted for review and will go live once approved.',
      });
    } catch (err) {
      setRiddleNotice({
        text: err instanceof Error ? err.message : 'Could not submit riddle.',
        isError: true,
      });
    } finally {
      setSubmittingRiddle(false);
    }
  };

  /* Used by both layouts: the phone's and the wider one. */
  const headline = (
    <>
          <h1 className="text-[1.75rem] sm:text-5xl lg:text-[3.6rem] font-display text-fg leading-[1.05] lg:max-w-[38rem]">
            Game night, on a TV or just your phones.
          </h1>
          <p className="text-base sm:text-lg text-soft max-w-xl leading-snug">
            Riddles, slang, old TV, music and the 47 counties. Questions every Kenyan has an opinion on.
          </p>
    </>
  );
  const alerts = (
    <>
            <FriendsHere onInvite={onOpenDuel} />
            {duelHour.on && (
              <button
                type="button"
                onClick={onOpenDuelHour}
                className="w-full min-h-[48px] py-1.5 pl-4 pr-1.5 rounded-xl bg-ground ring-3 ring-gold flex items-center justify-between gap-3 text-left text-base font-bold cursor-pointer"
              >
                Duel hour is on: {describeWait(duelHour.msLeft, false)} left
                <span className="px-4 py-1.5 rounded-lg bg-gold text-ink">Play</span>
              </button>
            )}
    </>
  );
  const joinForm = (
            <form onSubmit={handleJoinSubmit} className="bg-panel paper-in-light rounded-3xl p-3.5 sm:p-6 space-y-2.5 sm:space-y-3">
              <div>
                <label htmlFor="room-code-input" className="block text-xl sm:text-2xl font-display leading-tight">
                  Got a room code?
                </label>
                <p className="text-sm sm:text-base text-muted sm:text-fg mt-0.5">Type the 4 letters your host sees.</p>
                {joinError && (
                  <p className="mt-2 text-base font-bold text-bad" role="alert">
                    {joinError}
                  </p>
                )}
              </div>
              <div className="flex items-stretch gap-3">
                <input
                  id="room-code-input"
                  type="text"
                  maxLength={6}
                  value={joinCode}
                  autoComplete="off"
                  autoCapitalize="characters"
                  onChange={(e) => {
                    setJoinCode(e.target.value.toUpperCase());
                    setJoinError(null);
                  }}
                  placeholder="NBO4"
                  className="number-plate-input min-w-0 flex-1 h-12 sm:h-16 text-2xl sm:text-4xl"
                />
                <button
                  type="submit"
                  disabled={checkingJoin}
                  className="px-6 rounded-xl bg-gold text-ink font-bold text-lg whitespace-nowrap cursor-pointer hover:bg-gold-hi transition disabled:opacity-60"
                >
                  {checkingJoin ? 'Checking...' : 'Join'}
                </button>
              </div>
            </form>
  );
  const howToPlay = (
            <div className="bg-panel rounded-3xl p-4 sm:p-5">
              <h2 className="text-lg font-display leading-tight">How to play</h2>
              <ol className="mt-2.5 space-y-2.5">
                {['Host on a TV or just your phones', 'Friends scan the code and join', 'Answer on your own phone'].map((step, i) => (
                  <li key={step} className="flex items-center gap-3 text-base">
                    <span className="w-7 h-7 shrink-0 rounded-full bg-fg text-ground flex items-center justify-center text-sm font-extrabold">
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>
  );
  const streakDays = dailyStreak.streak;
  /* The phone's short list of things to play. */
  const playNow = [
    {
      title: 'Daily quiz',
      picture: 'kcpe_revenge' as const,
      line: dailyStreak.completedToday ? 'Done for today' : 'Ten questions, new every day',
      tag: streakDays > 0 ? `${streakDays} ${streakDays === 1 ? 'day' : 'days'}` : '',
      open: () => onOpenDailyChallenge(),
    },
    {
      title: 'Quiz duel',
      picture: 'pop_culture' as const,
      line: duelHour.on ? 'Duel hour is on now' : 'A friend, or anyone online',
      tag: '',
      open: () => (duelHour.on ? onOpenDuelHour() : onOpenDuel()),
    },
    { title: 'Guess the reference', picture: 'guess_reference' as const, line: 'A clue and a photo', tag: '', open: () => onOpenReference() },
    { title: 'Pub bracket', picture: 'sports' as const, line: 'Knockout for 4 to 16 teams', tag: '', open: onOpenBrackets },
  ];

  return (
    <div className="min-h-screen text-fg flex flex-col">
      {phone && (
        <div className="screen-head pb-4">
          <header className="px-4 pt-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <a href="/" aria-label={`${BRAND_NAME} home`} className="inline-block rounded-lg">
                <BrandLogo size="sm" />
              </a>
              <p className="text-2xl font-display leading-tight">Ready to play?</p>
            </div>
            <div className="flex items-center gap-2">
              <ThemeSwitch />
              <button
                type="button"
                onClick={onOpenProfile}
                aria-label="Profile"
                className="size-11 shrink-0 rounded-full bg-raised flex items-center justify-center cursor-pointer"
              >
                {activeUser ? <AvatarMark avatarId={activeUser.avatarId} size={36} /> : <UserCircle2 className="w-6 h-6" />}
              </button>
            </div>
          </header>
          <div className="px-4 pt-3 flex flex-col gap-3">
            {alerts}
            {joinForm}
            <button
              data-tv-primary
              type="button"
              onClick={() => onOpenEvents()}
              className="paper-in-light host-card w-full rounded-3xl pl-4 pr-2 py-3.5 flex items-center gap-2 text-left cursor-pointer"
            >
              <span className="flex-1 min-w-0">
                <span className="block text-xl font-display leading-tight">Host a game night</span>
                <span className="block text-sm text-muted">On a TV or just your phones</span>
                <span className="mt-2.5 inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-gold text-ink text-sm font-bold">
                  Start <ArrowRight className="w-4 h-4" />
                </span>
              </span>
              <img src={ROUND_PHOTOS.name_the_jam.src} alt="" className="cutout h-24 w-24 object-contain" />
            </button>
          </div>
        </div>
      )}
      {!phone && (
      <>
      {/* The band: top bar and headline. The cards below it overlap its lower edge. */}
      <div className="screen-head pb-16 sm:pb-20">
      <header className="max-w-7xl w-full mx-auto flex items-center justify-between gap-8 px-4 sm:px-6 py-4 sm:py-5">
        <a
          href="/"
          className="whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-lg"
          aria-label={`${BRAND_NAME} home`}
        >
          <BrandLogo size="md" />
        </a>

        <nav aria-label="Main" className="hidden md:flex items-center gap-7 text-base font-semibold text-soft">
          <button
            type="button"
            onClick={() => onOpenDailyChallenge()}
            className="hover:text-fg transition-colors whitespace-nowrap shrink-0"
          >
            Daily quiz
          </button>
          <a href="#formats" className="hover:text-fg transition-colors whitespace-nowrap shrink-0">
            Categories
          </a>
          <a href="#riddles" className="hover:text-fg transition-colors whitespace-nowrap shrink-0">
            Send a riddle
          </a>
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <ThemeSwitch />
          <button
            type="button"
            onClick={onOpenProfile}
            className="min-h-[44px] px-3 sm:px-3.5 py-2 rounded-xl bg-raised text-fg text-sm font-bold flex items-center gap-2 hover:brightness-110 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {activeUser ? (
              <>
                <AvatarMark avatarId={activeUser.avatarId} size={22} />
                <span className="hidden sm:inline max-w-[110px] truncate">{activeUser.displayName}</span>
              </>
            ) : (
              <>
                <UserCircle2 className="w-4 h-4 text-accent" />
                <span className="hidden sm:inline">Profile</span>
              </>
            )}
          </button>
          {/* Left out on a phone, where the same button is just below and the logo needs the room. */}
          <button
            onClick={() => onOpenEvents()}
            className="max-sm:hidden px-4 py-2.5 min-h-[44px] rounded-xl bg-gold text-ink text-sm font-semibold hover:bg-gold-hi transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
          >
            Host a game
          </button>
        </div>
      </header>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-2 sm:pt-8 lg:pt-12 space-y-3">
          {headline}
        </div>
      </div>

      {/* Hero: join with a code or host a game. Both fit a small phone without scrolling. */}
      <section className="relative -mt-10 sm:-mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-[minmax(0,1fr)] lg:grid-cols-12 gap-x-6 items-start">
          <div className="lg:col-span-7 flex flex-col gap-3 sm:gap-4 max-w-xl w-full max-lg:mx-auto">
            {alerts}
            {joinForm}
            <button
              data-tv-primary
              onClick={() => onOpenEvents()}
              className="lg:order-first w-full min-h-[3.5rem] sm:min-h-[4rem] px-5 rounded-2xl bg-gold text-ink text-xl sm:text-2xl font-bold hover:bg-gold-hi transition-colors cursor-pointer flex items-center justify-center gap-2.5"
            >
              Host a game
              <ArrowRight className="w-6 h-6" />
            </button>
            {howToPlay}
          </div>

          <div className="lg:col-span-5 relative mt-8 lg:mt-0">
            <HeroScreens className="w-full lg:w-[118%] mb-5 lg:mb-8" />
          </div>
        </div>
      </section>

      </>
      )}

      {/* On a phone everything under the band is a sheet. */}
      <div className={phone ? 'sheet -mt-1 px-0 pt-4' : 'contents'}>
      {phone && (
        <div className="px-4 space-y-6">
          <section aria-labelledby="play-now" className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 id="play-now" className="text-base font-display">Play now</h2>
              <a href="#formats" className="min-h-[44px] -my-2 flex items-center text-sm font-bold text-accent">See all</a>
            </div>
            {playNow.map((m) => (
              <button
                key={m.title}
                type="button"
                onClick={m.open}
                className="bg-panel w-full rounded-2xl p-2 pr-3 flex items-center gap-3 text-left cursor-pointer"
              >
                <span className="mood-card size-14 shrink-0 rounded-xl overflow-hidden" style={moodVars(ROUND_MOOD[m.picture])}>
                  <img src={ROUND_PHOTOS[m.picture].src} alt="" className="cutout w-full h-full object-contain p-1.5" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-bold leading-tight">{m.title}</span>
                  <span className="block text-sm text-muted leading-snug">{m.line}</span>
                </span>
                {m.tag && <span className="shrink-0 px-2.5 py-1 rounded-lg bg-pick text-xs font-extrabold text-accent">{m.tag}</span>}
                <ChevronRight className="w-4 h-4 shrink-0 text-accent" />
              </button>
            ))}
          </section>
          <div className="space-y-2">{headline}</div>
          {howToPlay}
          <HeroScreens className="w-full" />
        </div>
      )}

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 lg:py-16 space-y-10 sm:space-y-20">
        {/* Other ways to play */}
        <section className="space-y-5" aria-labelledby="quick-modes">
          <h2 id="quick-modes" className="text-3xl font-display max-sm:sr-only">
            More ways to play
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4 max-sm:hidden">
            {[
              {
                title: 'Daily quiz',
                picture: 'kcpe_revenge' as const,
                text:
                  dailyStreak.streak > 0
                    ? dailyStreak.forgiven
                      ? `Your ${dailyStreak.streak} day streak is still on.`
                      : `${dailyStreak.streak} day streak. Keep it going.`
                    : dailyStreak.completedToday
                    ? 'Done for today. New questions tomorrow.'
                    : 'Ten hard questions every day.',
                open: () => onOpenDailyChallenge(),
              },
              {
                title: 'Guess the reference',
                picture: 'guess_reference' as const,
                text: 'Cartoons and adverts, from a clue and a photo.',
                open: () => onOpenReference(),
              },
              {
                title: 'Quiz duel',
                picture: 'pop_culture' as const,
                text: duelHour.on
                  ? 'Duel hour is on. Find somebody to play now.'
                  : 'A friend or anyone online. Duel hour is every night at 9.',
                open: () => (duelHour.on ? onOpenDuelHour() : onOpenDuel()),
              },
              { title: 'Pub bracket', picture: 'sports' as const, text: 'A knockout for 4 to 16 teams.', open: onOpenBrackets },
              { title: 'Group boards', picture: 'icebreaker' as const, text: 'Your chama, office or WhatsApp group against the others.', open: onOpenGroups },
            ].map((m) => (
              <button
                key={m.title}
                type="button"
                onClick={m.open}
                className="p-2 pb-4 rounded-2xl bg-panel text-left flex flex-col cursor-pointer transition-transform duration-100 hover:-translate-y-0.5 active:translate-y-0.5 max-lg:last:col-span-2"
              >
                <span className="mood-card block w-full h-20 sm:h-24 rounded-xl overflow-hidden" style={moodVars(ROUND_MOOD[m.picture])}>
                  <img src={ROUND_PHOTOS[m.picture].src} alt="" loading="lazy" className="cutout w-full h-full object-contain p-2" />
                </span>
                <span className="block px-2 mt-2.5 text-lg sm:text-xl font-display leading-tight">{m.title}</span>
                <span className="block px-2 text-sm sm:text-base text-muted mt-1.5 leading-snug">{m.text}</span>
              </button>
            ))}
          </div>
          <InstallCard />
        </section>

        {/* Every category. Each one is also a way into hosting. */}
        <section id="formats" className="space-y-8">
          <div className="space-y-2">
            <h2 className="text-3xl sm:text-4xl font-display text-fg">Host one category</h2>
            <p className="text-base text-soft max-w-2xl">
              Press one to host a game with only those questions. You can add more on the next screen.
            </p>
          </div>

          {CATEGORY_GROUPS.map((group) => (
            <div key={group.title} className="space-y-3">
              <h3 className="text-xl font-display">{group.title}</h3>
              <div className={`grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 ${group.formats.length > 5 ? 'lg:grid-cols-6' : 'lg:grid-cols-5'}`}>
                {group.formats.map((format) => (
                  <button
                    key={format}
                    type="button"
                    onClick={() => onOpenEvents(format)}
                    className="bg-panel rounded-xl p-2 sm:p-2.5 pb-4 flex flex-col gap-3 text-left cursor-pointer transition-transform duration-100 hover:-translate-y-0.5 active:translate-y-0.5 max-md:last:odd:col-span-2"
                  >
                    <span className="block w-full">
                      <Suspense fallback={<span className="block aspect-[16/10] rounded-lg bg-raised" />}>
                        <RoundFormatIllustration format={format} />
                      </Suspense>
                    </span>
                    <span className="block px-1.5 space-y-1">
                      <span className="block text-base sm:text-lg font-display leading-tight">
                        {FORMAT_META[format].label}
                      </span>
                      <span className="block text-sm text-muted leading-snug">{FORMAT_META[format].tagline}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </section>

        {/* Community Vitendawili Archive & Submit */}
        <section id="riddles" className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-5">
            <div className="space-y-2">
              <h2 className="text-3xl sm:text-4xl font-display text-fg">
                Submit a riddle from home
              </h2>
              <p className="text-sm text-muted">
                Contribute <em className="not-italic text-fg">vitendawili</em> from Coastal,
                Kamba, Kikuyu, Luo, Luhya, or Kalenjin traditions, credited by your name and county.
                All submissions are reviewed before going live (max 3 per account per day).
              </p>
            </div>

            {!activeUser && (
              <div className="bg-panel rounded-2xl p-6 space-y-4">
                <p className="text-sm text-fg">
                  You need an account to send a riddle. Playing stays open to everyone.
                </p>
                <button
                  type="button"
                  onClick={openAuthModal}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-gold text-ink text-sm font-bold hover:bg-gold-hi transition-colors"
                >
                  Sign in to send a riddle
                </button>
              </div>
            )}

            <form
              hidden={!activeUser}
              onSubmit={handleSubmitCommunityRiddle}
              className="bg-panel rounded-2xl p-6 space-y-4"
            >
              <div>
                <label className="block text-xs font-medium text-muted mb-1.5">
                  Riddle (Kitendawili)
                </label>
                <input
                  type="text"
                  required
                  value={riddleText}
                  onChange={(e) => setRiddleText(e.target.value)}
                  placeholder="Write the riddle in any language"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-well border border-fg/15 text-sm text-fg focus:outline-none focus:border-accent"
                />
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-muted mb-1.5">Answer</label>
                  <input
                    type="text"
                    required
                    value={riddleAnswer}
                    onChange={(e) => setRiddleAnswer(e.target.value)}
                    placeholder="What is it?"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-well border border-fg/15 text-sm text-fg focus:outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted mb-1.5">Your Name</label>
                  <input
                    type="text"
                    required
                    value={riddleAuthor}
                    onChange={(e) => setRiddleAuthor(e.target.value)}
                    placeholder="e.g. Wanjiku"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-well border border-fg/15 text-sm text-fg focus:outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted mb-1.5">County / City</label>
                  <input
                    type="text"
                    required
                    value={riddleCounty}
                    onChange={(e) => setRiddleCounty(e.target.value)}
                    placeholder="e.g. Kiambu"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-well border border-fg/15 text-sm text-fg focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-muted mb-1.5">
                    Phone (+254...) or Email <span className="text-accent">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={riddleContact}
                    onChange={(e) => setRiddleContact(e.target.value)}
                    placeholder="+254712345678 or you@email.com"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-well border border-fg/15 text-sm text-fg focus:outline-none focus:border-accent"
                  />
                  <span className="text-xs text-muted mt-1 block">
                    Private verification only, never shown publicly.
                  </span>
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted mb-1.5">
                    Community / Language of Origin (Optional)
                  </label>
                  <select
                    value={originCommunity}
                    onChange={(e) => setOriginCommunity(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-well border border-fg/15 text-sm text-fg focus:outline-none focus:border-accent"
                  >
                    <option value="">Select community (optional)</option>
                    {RIDDLE_ORIGIN_OPTIONS.map((origin) => (
                      <option key={origin} value={origin}>
                        {origin}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted mb-1.5">
                  Who taught you this riddle / source (Optional)
                </label>
                <input
                  type="text"
                  value={sourceTeacher}
                  onChange={(e) => setSourceTeacher(e.target.value)}
                  placeholder="e.g. My cucu in Nyeri, or Lamu evening storytelling"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-well border border-fg/15 text-sm text-fg focus:outline-none focus:border-accent"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-muted cursor-pointer select-none pt-1">
                <input
                  type="checkbox"
                  required
                  checked={consentConfirmed}
                  onChange={(e) => setConsentConfirmed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-fg/30 accent-gold"
                />
                <span>
                  I confirm this riddle is traditional or my own, and I agree my name and county may
                  be shown with it.
                </span>
              </label>

              {riddleNotice && (
                <p
                  className={`text-xs font-medium ${
                    riddleNotice.isError ? 'text-bad' : 'text-good'
                  }`}
                >
                  {riddleNotice.text}
                </p>
              )}

              <button
                type="submit"
                disabled={submittingRiddle}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-raised border border-fg/15 text-sm font-semibold text-fg hover:bg-raised transition-colors whitespace-nowrap"
              >
                {submittingRiddle ? 'Submitting...' : 'Submit for Review'}
              </button>
            </form>
          </div>

          {riddleCredits.length > 0 && (
            <div className="lg:col-span-6 space-y-4">
              <h3 className="text-sm font-semibold text-muted">Thank you for the riddles in the game</h3>
              <div className="space-y-3">
                {riddleCredits.slice(0, 4).map((item) => (
                  <div key={item.id} className="bg-panel rounded-2xl p-5">
                    <p className="text-base font-semibold text-fg">{item.authorName}</p>
                    <p className="text-xs text-muted">
                      {item.county}
                      {item.originCommunity ? ` · ${item.originCommunity}` : ''}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>

      <footer className="max-w-7xl w-full mx-auto px-6 py-8 border-t border-fg/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted">
        <div className="flex items-center gap-3">
          <BrandLogo size="sm" />
          <span aria-hidden="true">·</span>
          <span>{BRAND_TAGLINE}</span>
        </div>
        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-5">
          <a href={ABOUT_PATH} className="hover:text-fg transition-colors">
            How it works
          </a>
          <button
            type="button"
            onClick={() => onOpenLegal('privacy')}
            className="hover:text-fg transition-colors"
          >
            Privacy Policy
          </button>
          <button
            type="button"
            onClick={() => onOpenLegal('terms')}
            className="hover:text-fg transition-colors"
          >
            Terms of Use
          </button>
          <button
            type="button"
            onClick={onOpenCredits}
            className="hover:text-fg transition-colors"
          >
            Photo Credits
          </button>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="hover:text-fg transition-colors"
          >
            Admin
          </button>
        </div>
      </footer>
      </div>
      <PhoneNav
        at="home"
        onHome={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        onHost={() => onOpenEvents()}
        onDaily={onOpenDailyChallenge}
        onBoards={onOpenGroups}
        onProfile={onOpenProfile}
      />
    </div>
  );
}
