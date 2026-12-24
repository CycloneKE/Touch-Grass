import { checkRoom, createRoomRequest, SERVER_UNREACHABLE_MESSAGE } from '../lib/roomApi';
import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Tv, Smartphone, UserCircle2 } from '../components/icons';
import { AgeGateModal } from '../components/AgeGateModal';
import { AvatarMark } from '../components/AvatarMark';
import { BrandLogo } from '../components/BrandMark';
import { PackPickerGrid } from '../components/PackPickerGrid';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { HERO_PHOTO } from '../shared/gamePhotos';
import { useAuth } from '../lib/authContext';
import { getEffectiveStreak, getLocalDateKey, loadDailyStorage } from '../lib/dailyChallenge';
import {
  getOrCreateDeviceId,
  hasConfirmed18Plus,
  mark18PlusConfirmed,
} from '../lib/deviceConsent';
import {
  DEFAULT_PACK_ID,
  getCuratedPackMeta,
  type CuratedPackMeta,
  type DisplayLocaleMode,
  type PackId,
} from '../shared/curatedPacks';

const RoundFormatIllustration = lazy(() =>
  import('../components/art/RoundFormatCards').then((m) => ({
    default: m.RoundFormatIllustration,
  }))
);
import {
  FORMAT_META,
  MUSIC_ERAS,
  MUSIC_THEMES,
  DEFAULT_MUSIC_THEME,
  RIDDLE_ORIGIN_OPTIONS,
  type CommunityRiddlePublic,
  DIFFICULTY_LABELS,
  ENERGY_LABELS,
  type DifficultyPreference,
  type EnergyLevel,
  type LanguageMix,
  type MusicEraFilter,
  type MusicThemeFilter,
  type OccasionType,
  type PlayMode,
  type RoundFormat,
} from '../shared/types';

interface LandingHubProps {
  initialJoinCode?: string;
  onHostCreated: (code: string, hostSecret: string) => void;
  onJoinRoom: (code: string) => void;
  onOpenLocalPlay: (config: {
    mode: PlayMode;
    occasion: OccasionType;
    energy: EnergyLevel;
    difficulty?: DifficultyPreference;
    languageMix: LanguageMix;
    packId?: PackId;
    musicTheme?: MusicThemeFilter;
    musicEra?: MusicEraFilter;
  }) => void;
  onOpenDailyChallenge: (lang: LanguageMix) => void;
  onOpenTileReveal: (lang: LanguageMix) => void;
  onOpenDuel: () => void;
  onOpenBrackets: () => void;
  onOpenProfile: () => void;
  onOpenLegal: (doc: 'privacy' | 'terms') => void;
  onOpenCredits: () => void;
  onOpenAdmin: () => void;
}

/** Two rounds take a double-width card, so the thirteen rounds fill complete rows. */
const WIDE_ROUNDS = new Set<RoundFormat>(['matatu_madness']);

export function LandingHub({
  initialJoinCode = '',
  onHostCreated,
  onJoinRoom,
  onOpenLocalPlay,
  onOpenDailyChallenge,
  onOpenTileReveal,
  onOpenDuel,
  onOpenBrackets,
  onOpenProfile,
  onOpenLegal,
  onOpenCredits,
  onOpenAdmin,
}: LandingHubProps) {
  const [mode, setMode] = useState<PlayMode>('squad');
  const [occasion, setOccasion] = useState<OccasionType>('squad');
  const [energy, setEnergy] = useState<EnergyLevel>('lit');
  const [difficulty, setDifficulty] = useState<DifficultyPreference>('mixed');
  const [languageMix, setLanguageMix] = useState<LanguageMix>('english');
  const [shengModeEnabled, setShengModeEnabled] = useState(false);
  const [selectedPackId, setSelectedPackId] = useState<PackId>(DEFAULT_PACK_ID);
  const [musicTheme, setMusicTheme] = useState<MusicThemeFilter>(DEFAULT_MUSIC_THEME);
  const [musicEra, setMusicEra] = useState<MusicEraFilter>('all');
  const [ageGateOpen, setAgeGateOpen] = useState(false);

  const localeMode: DisplayLocaleMode = shengModeEnabled ? 'x-sheng' : languageMix;
  const selectedPackMeta = getCuratedPackMeta(selectedPackId);

  const [joinCode, setJoinCode] = useState(initialJoinCode.toUpperCase());
  const [creatingRoom, setCreatingRoom] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [hostError, setHostError] = useState<string | null>(null);
  const [checkingJoin, setCheckingJoin] = useState(false);

  const [communityRiddles, setCommunityRiddles] = useState<CommunityRiddlePublic[]>([]);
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

  const { activeUser, openAuthModal } = useAuth();
  const [dailyStreak] = useState(() => {
    const s = loadDailyStorage();
    return {
      streak: getEffectiveStreak(s, getLocalDateKey()),
      completedToday: Boolean(s.history[getLocalDateKey()]),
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
          setCommunityRiddles(data.riddles);
        }
      })
      .catch(() => {});
  }, []);

  const handleModeChange = (nextMode: PlayMode) => {
    setMode(nextMode);
    if (nextMode === 'couples') setOccasion('couples');
    else if (nextMode === 'squad') setOccasion('squad');
    else setOccasion('pub');
  };

  const handleSelectPack = (pack: CuratedPackMeta) => {
    setSelectedPackId(pack.id);
    if (pack.primaryLocale === 'x-sheng') {
      setShengModeEnabled(true);
    } else if (pack.primaryLocale === 'sw-KE') {
      setShengModeEnabled(false);
      setLanguageMix('swahili');
    } else {
      setShengModeEnabled(false);
    }
    if (pack.id === 'pub_night' || pack.id === 'tile_reveal_2000s' || pack.id === 'sports_classics' || pack.id === 'music_history') {
      setOccasion('pub');
    } else if (pack.id === 'icebreakers_squad') {
      setOccasion('icebreaker');
    }
  };

  const handleCreateRoom = async () => {
    setCreatingRoom(true);
    setHostError(null);
    try {
      const data = await createRoomRequest({
        mode,
        occasion,
        energy,
        difficulty,
        languageMix,
        packId: selectedPackId,
        musicTheme,
        musicEra,
        totalRounds: 7,
      });
      onHostCreated(data.code, data.hostSecret);
    } catch (err) {
      setHostError(err instanceof Error ? err.message : SERVER_UNREACHABLE_MESSAGE);
    } finally {
      setCreatingRoom(false);
    }
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (cleaned.length < 4) {
      setJoinError('Enter the 4-letter room code shown on the TV.');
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
        headers: { 'Content-Type': 'application/json' },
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

  const handleSelectEnergy = (lvl: EnergyLevel) => {
    if (lvl === 'savage' && !hasConfirmed18Plus()) {
      setAgeGateOpen(true);
      return;
    }
    setEnergy(lvl);
  };

  const formats = Object.entries(FORMAT_META) as [
    RoundFormat,
    { label: string; tagline: string; shortTag: string }
  ][];

  return (
    <div className="min-h-screen bg-ground text-fg flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="max-w-7xl w-full mx-auto flex items-center justify-between gap-8 px-6 py-5 border-b border-fg/10">
        <a
          href="/"
          className="whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-lg"
          aria-label="Touch Grass home"
        >
          <BrandLogo size="md" />
        </a>

        <nav aria-label="Main" className="hidden md:flex items-center gap-7 text-base font-semibold text-soft">
          <button
            type="button"
            onClick={() => onOpenDailyChallenge(languageMix)}
            className="hover:text-fg transition-colors whitespace-nowrap shrink-0"
          >
            Daily quiz
          </button>
          <a href="#vibe-setup" className="hover:text-fg transition-colors whitespace-nowrap shrink-0">
            Set up a game
          </a>
          <a href="#formats" className="hover:text-fg transition-colors whitespace-nowrap shrink-0">
            Rounds
          </a>
          <a href="#riddles" className="hover:text-fg transition-colors whitespace-nowrap shrink-0">
            Send a riddle
          </a>
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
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
          <button
            onClick={handleCreateRoom}
            disabled={creatingRoom}
            className="px-4 py-2.5 min-h-[44px] rounded-xl bg-gold text-ink text-sm font-semibold hover:bg-gold-hi transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
          >
            {creatingRoom ? 'Opening Room...' : 'Host on TV'}
          </button>
        </div>
      </header>

      {/* Hero: what it is, a Nairobi matatu, and the yellow stripe where you type a room code */}
      <section className="overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 pt-10 lg:pt-14 grid lg:grid-cols-12 gap-x-6 items-end">
          <div className="lg:col-span-7 lg:pb-14 space-y-6 relative z-10">
            <h1 className="text-[2.6rem] sm:text-6xl lg:text-[4.1rem] font-display text-fg leading-[1.02]">
              One TV or laptop. Every phone joins in seconds.
            </h1>
            <p className="text-lg text-soft max-w-xl leading-relaxed">
              A quiz and party game for friends, couples and family nights. Riddles, slang, old TV,
              music and the 47 counties: questions every Kenyan has an opinion on.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={handleCreateRoom}
                disabled={creatingRoom}
                className="min-h-[56px] px-7 rounded-xl bg-gold text-ink font-bold text-lg flex items-center gap-2.5 hover:bg-gold-hi transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
              >
                <Tv className="w-5 h-5" />
                {creatingRoom ? 'Creating room...' : 'Host on this screen'}
              </button>
              <button
                onClick={() =>
                  onOpenLocalPlay({
                    mode,
                    occasion,
                    energy,
                    difficulty,
                    languageMix,
                    packId: selectedPackId,
                    musicTheme,
                    musicEra,
                  })
                }
                className="min-h-[56px] px-6 rounded-xl bg-raised text-fg font-bold text-lg flex items-center gap-2.5 hover:brightness-110 transition whitespace-nowrap cursor-pointer"
              >
                <Smartphone className="w-5 h-5" />
                Pass one phone
              </button>
            </div>
            {hostError && (
              <p role="alert" className="p-3 rounded-xl bg-panel text-sm font-semibold max-w-xl">
                {hostError}
              </p>
            )}
          </div>

          <div className="lg:col-span-5 relative mt-8 lg:mt-0">
            <img
              src={HERO_PHOTO.src}
              alt={HERO_PHOTO.alt}
              width={HERO_PHOTO.width}
              height={HERO_PHOTO.height}
              fetchPriority="high"
              className="relative z-10 block w-[112%] max-w-none lg:w-[150%] lg:-ml-[10%] -mb-6 lg:-mb-10"
            />
          </div>
        </div>

        <div className="relative bg-gold text-ink">
          <form
            onSubmit={handleJoinSubmit}
            className="max-w-7xl mx-auto px-6 py-6 flex flex-col md:flex-row md:items-center gap-4 md:gap-8"
          >
            <div className="md:mr-auto">
              <label htmlFor="room-code-input" className="block text-2xl sm:text-3xl font-display leading-tight">
                Got a room code?
              </label>
              <p className="text-base mt-1">Type the 4 letters or numbers shown on the TV.</p>
              {joinError && (
                <p className="mt-2 text-base font-bold text-[#8c1a13]" role="alert">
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
                className="number-plate-input min-w-0 flex-1 md:w-60 md:flex-none h-[4.25rem] text-4xl"
              />
              <button
                type="submit"
                disabled={checkingJoin}
                className="h-[4.25rem] px-7 rounded-xl bg-ink text-paper font-bold text-lg whitespace-nowrap cursor-pointer hover:brightness-125 transition disabled:opacity-60"
              >
                {checkingJoin ? 'Checking...' : 'Join'}
              </button>
            </div>
          </form>
        </div>
      </section>

      <main className="max-w-7xl w-full mx-auto px-6 py-12 lg:py-16 space-y-20">
        {/* Other ways to play */}
        <section className="space-y-5" aria-labelledby="quick-modes">
          <h2 id="quick-modes" className="text-3xl font-display">
            No TV? Play these
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[
              {
                title: 'Daily quiz',
                text:
                  dailyStreak.streak > 0
                    ? `${dailyStreak.streak} day streak. Keep it going.`
                    : dailyStreak.completedToday
                    ? 'Done for today. New questions tomorrow.'
                    : 'Six new questions every day.',
                open: () => onOpenDailyChallenge(languageMix),
              },
              {
                title: 'Tile reveal',
                text: 'Guess the old advert or cartoon.',
                open: () => onOpenTileReveal(languageMix),
              },
              { title: 'Friend duel', text: 'Send a link. Same six questions.', open: onOpenDuel },
              { title: 'Pub bracket', text: 'A knockout for 4 or 8 teams.', open: onOpenBrackets },
            ].map((m) => (
              <button
                key={m.title}
                type="button"
                onClick={m.open}
                className="p-4 sm:p-5 rounded-xl bg-panel text-left cursor-pointer transition-transform duration-100 hover:-translate-y-0.5 active:translate-y-0.5"
              >
                <span className="block text-lg sm:text-xl font-display leading-tight">{m.title}</span>
                <span className="block text-sm sm:text-base text-muted mt-1.5 leading-snug">{m.text}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Game settings */}
        <section id="vibe-setup" className="space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <h2 className="text-3xl sm:text-4xl font-display text-fg">
                Set up your game
              </h2>
            </div>
            <p className="text-sm text-muted max-w-md">
              Who is playing, how wild the questions get, and which language. These apply to the TV
              game and to pass the phone.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {/* Play Mode */}
            <div className="bg-panel rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-display text-fg">1. Who is playing</h3>
              </div>
              <div className="space-y-2">
                {(
                  [
                    { id: 'couples', title: 'Couples (2 players)', desc: 'See if you think alike. Spicy questions are optional' },
                    { id: 'squad', title: 'Friends (3 to 8)', desc: 'Bluffing and bragging rights' },
                    { id: 'big_room', title: 'Big group (bars, events)', desc: 'Up to 8 players, everyone else answers as the audience' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleModeChange(item.id)}
                    className={`w-full text-left px-4 py-3 rounded-xl border transition-colors ${
                      mode === item.id
                        ? 'bg-pick border-accent text-fg'
                        : 'bg-ground border-fg/10 text-muted hover:text-fg'
                    }`}
                  >
                    <div className="text-sm font-semibold">{item.title}</div>
                    <div className="text-xs opacity-80 mt-0.5">{item.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Energy & Occasion */}
            <div className="bg-panel rounded-2xl p-6 space-y-5">
              <h3 className="text-base font-display text-fg">2. What kind of night</h3>
              <div className="space-y-2">
                <span className="text-xs text-muted block">Occasion</span>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'couples', label: 'Couples' },
                      { id: 'squad', label: 'Friends' },
                      { id: 'family', label: 'Family' },
                      { id: 'icebreaker', label: 'Icebreaker' },
                      { id: 'pub', label: 'Pub Quiz' },
                    ] as const
                  ).map((occ) => (
                    <button
                      key={occ.id}
                      type="button"
                      onClick={() => setOccasion(occ.id)}
                      className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        occasion === occ.id
                          ? 'bg-gold text-ink'
                          : 'bg-ground text-muted hover:text-fg'
                      }`}
                    >
                      {occ.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs text-muted block">Difficulty</span>
                <div className="grid grid-cols-3 gap-2 p-1 bg-ground rounded-xl">
                  {(['easy', 'mixed', 'hard'] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDifficulty(d)}
                      aria-pressed={difficulty === d}
                      className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        difficulty === d
                          ? 'bg-gold text-ink'
                          : 'text-muted hover:text-fg'
                      }`}
                    >
                      {DIFFICULTY_LABELS[d]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs text-muted block">Mood</span>
                <div className="grid grid-cols-3 gap-2 p-1 bg-ground rounded-xl">
                  {(['chill', 'lit', 'savage'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => handleSelectEnergy(lvl)}
                      className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        energy === lvl
                          ? 'bg-gold text-ink'
                          : 'text-muted hover:text-fg'
                      }`}
                    >
                      {ENERGY_LABELS[lvl]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Language Mix + Launch */}
            <div className="bg-panel rounded-2xl p-6 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <h3 className="text-base font-display text-fg">3. Language</h3>
                <div className="space-y-2">
                  {(
                    [
                      { id: 'english', label: 'English', sub: 'Kenyan trivia, pub nostalgia & cultural notes' },
                      { id: 'swahili', label: 'Kiswahili', sub: 'Maswali, machaguo na maelezo kwa Kiswahili fasaha' },
                      { id: 'x-sheng', label: 'Sheng', sub: 'Sheng prompts first with English meanings & cultural notes' },
                    ] as const
                  ).map((lang) => {
                    const active = lang.id === 'x-sheng' ? shengModeEnabled : !shengModeEnabled && languageMix === lang.id;
                    return (
                      <button
                        key={lang.id}
                        type="button"
                        onClick={() => {
                          if (lang.id === 'x-sheng') {
                            setShengModeEnabled(true);
                            setLanguageMix('english');
                          } else {
                            setShengModeEnabled(false);
                            setLanguageMix(lang.id);
                          }
                        }}
                        className={`w-full text-left px-4 py-3 rounded-xl border transition-colors cursor-pointer ${
                          active
                            ? lang.id === 'x-sheng'
                              ? 'bg-pick border-accent text-fg'
                              : 'bg-pick border-accent text-fg'
                            : 'bg-ground border-fg/10 text-muted hover:text-fg'
                        }`}
                      >
                        <div className="text-sm font-semibold">{lang.label}</div>
                        <div className="text-xs opacity-80">{lang.sub}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-fg/10 space-y-3">
                <span className="text-xs font-medium text-muted block">
                  Music questions (optional)
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    aria-label="Music Theme"
                    value={musicTheme}
                    onChange={(e) => setMusicTheme(e.target.value as MusicThemeFilter)}
                    className="min-h-[40px] px-2.5 rounded-xl bg-ground border border-fg/15 text-xs text-fg focus:outline-none focus:border-accent"
                  >
                    <option value="kenya">Music: Kenyan songs</option>
                    <option value="all">Music: Kenya and the world</option>
                    {MUSIC_THEMES.map((theme) => (
                      <option key={theme} value={theme}>
                        {theme}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Music Era"
                    value={musicEra}
                    onChange={(e) => setMusicEra(e.target.value as MusicEraFilter)}
                    className="min-h-[40px] px-2.5 rounded-xl bg-ground border border-fg/15 text-xs text-fg focus:outline-none focus:border-accent"
                  >
                    <option value="all">Era: Mix everything</option>
                    {MUSIC_ERAS.map((era) => (
                      <option key={era} value={era}>
                        {era}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCreateRoom}
                disabled={creatingRoom}
                className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-gold text-ink font-semibold text-sm hover:bg-gold-hi transition-colors whitespace-nowrap cursor-pointer"
              >
                {creatingRoom ? 'Creating room...' : `Host ${selectedPackMeta.titleEn}`}
              </button>
              {hostError && (
                <p
                  role="alert"
                  className="p-3 rounded-xl bg-tomato/15 border border-bad/50 text-sm text-fg font-medium"
                >
                  {hostError}
                </p>
              )}
            </div>
          </div>

          {/* Visual Pack Picker + Offline Caching */}
          <div className="pt-6 border-t border-fg/10">
            <PackPickerGrid
              selectedPackId={selectedPackId}
              onSelectPack={handleSelectPack}
              localeMode={localeMode}
            />
          </div>
        </section>

        {/* Signature Cultural Formats */}
        <section id="formats" className="space-y-8">
          <div className="space-y-2">
            <h2 className="text-3xl sm:text-4xl font-display text-fg">
              {formats.length} kinds of round
            </h2>
            <p className="text-sm text-muted max-w-2xl">
              Each question is marked easy, medium or hard. You can also add your own questions on a
              topic you choose.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
            {formats.map(([key, meta]) => (
              <div
                key={key}
                className={`bg-panel rounded-xl p-2 sm:p-2.5 pb-4 flex flex-col gap-3 ${
                  WIDE_ROUNDS.has(key) ? 'col-span-2' : key === 'icebreaker' ? 'max-md:col-span-2' : ''
                }`}
              >
                <Suspense fallback={<div className="aspect-[16/10] rounded-lg bg-raised" />}>
                  <RoundFormatIllustration
                    format={key}
                    className={WIDE_ROUNDS.has(key) ? 'lg:aspect-auto lg:h-full lg:min-h-40' : ''}
                  />
                </Suspense>
                <div className="px-1.5 space-y-1">
                  <h3 className="text-base sm:text-lg font-display leading-tight">{meta.label}</h3>
                  <p className="text-sm text-muted leading-snug">{meta.tagline}</p>
                </div>
              </div>
            ))}
          </div>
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
                All submissions are reviewed before going live (max 3 per device per day).
              </p>
            </div>

            <form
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
                  placeholder='e.g. Nyumba yangu ina nguzo moja tu...'
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-ground border border-fg/15 text-sm text-fg focus:outline-none focus:border-accent"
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
                    placeholder="e.g. Uyoga (Mushroom)"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-ground border border-fg/15 text-sm text-fg focus:outline-none focus:border-accent"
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
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-ground border border-fg/15 text-sm text-fg focus:outline-none focus:border-accent"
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
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-ground border border-fg/15 text-sm text-fg focus:outline-none focus:border-accent"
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
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-ground border border-fg/15 text-sm text-fg focus:outline-none focus:border-accent"
                  />
                  <span className="text-[11px] text-muted mt-1 block">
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
                    className="w-full min-h-[44px] px-3 rounded-xl bg-ground border border-fg/15 text-sm text-fg focus:outline-none focus:border-accent"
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
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-ground border border-fg/15 text-sm text-fg focus:outline-none focus:border-accent"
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

          <div className="lg:col-span-6 space-y-4">
            <h3 className="text-sm font-semibold text-muted">Recently Credited Riddles</h3>
            <div className="space-y-3">
              {communityRiddles.slice(0, 4).map((item) => (
                <div
                  key={item.id}
                  className="bg-panel rounded-2xl p-5 space-y-2"
                >
                  <p className="text-base font-semibold text-fg">{item.riddle}</p>
                  <div className="text-xs text-muted">
                    {item.authorName} · {item.county}
                    {item.originCommunity ? ` · ${item.originCommunity}` : ''}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="max-w-7xl w-full mx-auto px-6 py-8 border-t border-fg/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted">
        <div className="flex items-center gap-3">
          <BrandLogo size="sm" />
          <span aria-hidden="true">·</span>
          <span>The Kenyan party quiz</span>
        </div>
        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-5">
          <PWAInstallButton className="min-h-[36px] px-3 py-1.5 text-xs" />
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

      <AgeGateModal
        open={ageGateOpen}
        contextLabel="Savage Energy Mode"
        onConfirm={() => {
          mark18PlusConfirmed();
          setAgeGateOpen(false);
          setEnergy('savage');
        }}
        onCancel={() => setAgeGateOpen(false)}
      />
    </div>
  );
}
