import { checkRoom, createRoomRequest, SERVER_UNREACHABLE_MESSAGE } from '../lib/roomApi';
import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Tv, Smartphone, Users, Heart, ArrowRight, BookOpen, UserCircle2, Flame, LayoutGrid, Swords, Trophy } from 'lucide-react';
import { AgeGateModal } from '../components/AgeGateModal';
import { AvatarMark } from '../components/AvatarMark';
import { BrandLogo } from '../components/BrandMark';
import { PackPickerGrid } from '../components/PackPickerGrid';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { KitengeBorderStrip } from '../components/art/EastAfricanPatterns';
import { HeroIllustration } from '../components/art/HeroIllustration';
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
    <div className="min-h-screen bg-[#13110f] text-[#f6f2ea] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="max-w-7xl w-full mx-auto flex items-center justify-between gap-8 px-6 py-5 border-b border-[#f6f2ea]/10">
        <a
          href="/"
          className="whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e09f3e] rounded-lg"
          aria-label="Touch Grass home"
        >
          <BrandLogo size="md" />
        </a>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#a89f91]">
          <button
            type="button"
            onClick={() => onOpenDailyChallenge(languageMix)}
            className="hover:text-[#f6f2ea] transition-colors whitespace-nowrap shrink-0"
          >
            Daily Solo
          </button>
          <a href="#vibe-setup" className="hover:text-[#f6f2ea] transition-colors whitespace-nowrap shrink-0">
            Play Modes
          </a>
          <a href="#formats" className="hover:text-[#f6f2ea] transition-colors whitespace-nowrap shrink-0">
            Round Formats
          </a>
          <a href="#riddles" className="hover:text-[#f6f2ea] transition-colors whitespace-nowrap shrink-0">
            Community Riddles
          </a>
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenProfile}
            className="min-h-[44px] px-3 sm:px-3.5 py-2 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/15 text-[#f6f2ea] text-sm font-medium flex items-center gap-2 hover:border-[#e09f3e]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {activeUser ? (
              <>
                <AvatarMark avatarId={activeUser.avatarId} size={22} />
                <span className="hidden sm:inline max-w-[110px] truncate">{activeUser.displayName}</span>
              </>
            ) : (
              <>
                <UserCircle2 className="w-4 h-4 text-[#e09f3e]" />
                <span className="hidden sm:inline">Profile</span>
              </>
            )}
          </button>
          <button
            onClick={handleCreateRoom}
            disabled={creatingRoom}
            className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#e09f3e] text-[#13110f] text-sm font-semibold hover:bg-[#ebb156] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
          >
            {creatingRoom ? 'Opening Room...' : 'Host on TV'}
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12 lg:py-16 space-y-20">
        {/* Hero Split */}
        <section className="space-y-8">
          <div className="grid lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between space-y-8">
              <div className="space-y-5">
                <p className="text-sm text-[#e09f3e] font-medium">
                  East African Shared-Screen Party Game · English &amp; Kiswahili
                </p>
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold font-display tracking-tight text-[#f6f2ea] leading-[1.08]">
                  One TV or laptop. Every phone joins in seconds.
                </h1>
                <p className="text-base sm:text-lg text-[#a89f91] max-w-2xl leading-relaxed">
                  A quiz and party game for friends, couples and family nights. Riddles, slang, old TV,
                  music and the 47 counties: questions every Kenyan has an opinion on. Or pass one phone
                  around the room.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3.5">
                <button
                  data-tv-primary
                  onClick={handleCreateRoom}
                  disabled={creatingRoom}
                  className="min-h-[50px] px-6 py-3 rounded-xl bg-[#e09f3e] text-[#13110f] font-semibold text-sm flex items-center gap-2.5 hover:bg-[#ebb156] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Tv className="w-4 h-4" />
                  {creatingRoom ? 'Creating Room...' : 'Host Shared Screen'}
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
                  className="min-h-[50px] px-6 py-3 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/15 text-[#f6f2ea] font-semibold text-sm flex items-center gap-2.5 hover:bg-[#2a2622] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Users className="w-4 h-4 text-[#e09f3e]" />
                  Lite Pass &amp; Play
                </button>
              </div>

              {/* Clean 4-item Quick Modes Launcher */}
              <div className="pt-4 border-t border-[#f6f2ea]/10 space-y-2.5">
                <p className="text-xs font-medium text-[#a89f91]">Quick Modes</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onOpenDailyChallenge(languageMix)}
                    className="group min-h-[56px] px-3 py-2.5 rounded-xl bg-[#1b1815] hover:bg-[#24201c] border border-[#f6f2ea]/8 hover:border-[#f26419]/45 text-left transition-colors flex items-start gap-2.5 cursor-pointer"
                  >
                    <Flame className="w-4 h-4 text-[#f26419] shrink-0 mt-0.5" />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-[#f6f2ea] leading-tight truncate">
                        Daily Solo
                      </span>
                      <span className="block text-xs text-[#a89f91] mt-0.5 truncate">
                        {dailyStreak.streak > 0
                          ? `${dailyStreak.streak}d streak`
                          : dailyStreak.completedToday
                          ? 'Done today'
                          : '6 fresh Qs'}
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenTileReveal(languageMix)}
                    className="group min-h-[56px] px-3 py-2.5 rounded-xl bg-[#1b1815] hover:bg-[#24201c] border border-[#f6f2ea]/8 hover:border-[#e09f3e]/45 text-left transition-colors flex items-start gap-2.5 cursor-pointer"
                  >
                    <LayoutGrid className="w-4 h-4 text-[#e09f3e] shrink-0 mt-0.5" />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-[#f6f2ea] leading-tight truncate">
                        Tile Reveal
                      </span>
                      <span className="block text-xs text-[#a89f91] mt-0.5 truncate">
                        Ads &amp; cartoons
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onOpenDuel}
                    className="group min-h-[56px] px-3 py-2.5 rounded-xl bg-[#1b1815] hover:bg-[#24201c] border border-[#f6f2ea]/8 hover:border-[#2d936c]/55 text-left transition-colors flex items-start gap-2.5 cursor-pointer"
                  >
                    <Swords className="w-4 h-4 text-[#2d936c] shrink-0 mt-0.5" />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-[#f6f2ea] leading-tight truncate">
                        Friend Duel
                      </span>
                      <span className="block text-xs text-[#a89f91] mt-0.5 truncate">
                        Send a link
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onOpenBrackets}
                    className="group min-h-[56px] px-3 py-2.5 rounded-xl bg-[#1b1815] hover:bg-[#24201c] border border-[#f6f2ea]/8 hover:border-[#e09f3e]/45 text-left transition-colors flex items-start gap-2.5 cursor-pointer"
                  >
                    <Trophy className="w-4 h-4 text-[#e09f3e] shrink-0 mt-0.5" />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-[#f6f2ea] leading-tight truncate">
                        Pub Bracket
                      </span>
                      <span className="block text-xs text-[#a89f91] mt-0.5 truncate">
                        4 or 8 teams
                      </span>
                    </span>
                  </button>
                </div>
              </div>

              {hostError && (
                <p
                  role="alert"
                  className="p-3 rounded-xl bg-[#c83e37]/15 border border-[#c83e37]/50 text-sm text-[#f6f2ea] font-medium max-w-xl"
                >
                  {hostError}
                </p>
              )}

              <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#a89f91]">
                <span>Free for guests</span>
                <span aria-hidden="true">·</span>
                <span>Works in any phone browser</span>
                <span aria-hidden="true">·</span>
                <span>{activeUser ? `Synced with ${activeUser.providerLabel}` : 'Optional Google & social sign-in'}</span>
              </div>
            </div>

            {/* Right Panel: Join Existing Room by Code */}
            <div className="lg:col-span-5 bg-[#201d1a] border border-[#f6f2ea]/10 rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#e09f3e]">
                <Smartphone className="w-4 h-4" />
                <span>Join From Your Phone</span>
              </div>
              <h2 className="text-2xl font-bold font-display text-[#f6f2ea]">
                Got a 4-letter room code?
              </h2>
              <p className="text-sm text-[#a89f91]">
                Enter the code displayed on the TV, laptop, or projector to turn this browser into
                your buzzer and answer pad.
              </p>
            </div>

            <form onSubmit={handleJoinSubmit} className="space-y-4">
              <div>
                <label htmlFor="room-code-input" className="block text-xs font-medium text-[#a89f91] mb-2">
                  Room Code
                </label>
                <input
                  id="room-code-input"
                  type="text"
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) => {
                    setJoinCode(e.target.value.toUpperCase());
                    setJoinError(null);
                  }}
                  placeholder="e.g. NBO4"
                  className="w-full min-h-[52px] px-4 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-[#f6f2ea] font-mono-tabular text-2xl tracking-[0.22em] uppercase placeholder:text-[#a89f91]/40 placeholder:tracking-normal placeholder:text-base focus:outline-none focus:border-[#e09f3e]"
                />
              </div>

              {joinError && (
                <p className="text-sm text-[#c83e37] font-medium" role="alert">
                  {joinError}
                </p>
              )}

              <button
                type="submit"
                disabled={checkingJoin}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#2d936c] text-[#f6f2ea] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#36a87d] transition-colors whitespace-nowrap"
              >
                {checkingJoin ? 'Checking...' : 'Join game'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="pt-4 border-t border-[#f6f2ea]/10 text-xs text-[#a89f91] flex items-center justify-between gap-3">
              <span>{activeUser ? `Ready as ${activeUser.displayName}` : 'Nickname only · Optional account'}</span>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={onOpenProfile}
                  className="text-[#f6f2ea] font-semibold hover:text-[#e09f3e] whitespace-nowrap cursor-pointer"
                >
                  Stats
                </button>
                <button
                  type="button"
                  onClick={openAuthModal}
                  className="text-[#e09f3e] font-semibold hover:underline whitespace-nowrap cursor-pointer"
                >
                  {activeUser ? 'Account' : 'Sign in'}
                </button>
              </div>
            </div>
          </div>
          </div>

          <div className="rounded-3xl overflow-hidden border border-[#e09f3e]/25 bg-[#1a1714] shadow-xl">
            <HeroIllustration />
          </div>
        </section>

        <KitengeBorderStrip className="rounded-full overflow-hidden" />

        {/* Game settings */}
        <section id="vibe-setup" className="space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#e09f3e]">Before you start</p>
              <h2 className="text-3xl font-bold font-display text-[#f6f2ea]">
                Set up your game
              </h2>
            </div>
            <p className="text-sm text-[#a89f91] max-w-md">
              Who is playing, how wild the questions get, and which language. These apply to the TV
              game and to pass the phone.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {/* Play Mode */}
            <div className="bg-[#201d1a] border border-[#f6f2ea]/10 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold font-display text-[#f6f2ea]">1. Who is playing</h3>
                <Heart className="w-4 h-4 text-[#e09f3e]" />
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
                        ? 'bg-[#e09f3e]/15 border-[#e09f3e] text-[#f6f2ea]'
                        : 'bg-[#13110f] border-[#f6f2ea]/10 text-[#a89f91] hover:text-[#f6f2ea]'
                    }`}
                  >
                    <div className="text-sm font-semibold">{item.title}</div>
                    <div className="text-xs opacity-80 mt-0.5">{item.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Energy & Occasion */}
            <div className="bg-[#201d1a] border border-[#f6f2ea]/10 rounded-2xl p-6 space-y-5">
              <h3 className="text-base font-bold font-display text-[#f6f2ea]">2. Occasion &amp; Energy</h3>
              <div className="space-y-2">
                <span className="text-xs text-[#a89f91] block">Occasion</span>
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
                          ? 'bg-[#e09f3e] text-[#13110f]'
                          : 'bg-[#13110f] text-[#a89f91] hover:text-[#f6f2ea]'
                      }`}
                    >
                      {occ.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs text-[#a89f91] block">Difficulty</span>
                <div className="grid grid-cols-3 gap-2 p-1 bg-[#13110f] rounded-xl">
                  {(['easy', 'mixed', 'hard'] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDifficulty(d)}
                      aria-pressed={difficulty === d}
                      className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        difficulty === d
                          ? 'bg-[#2a2622] text-[#e09f3e] border border-[#e09f3e]/40'
                          : 'text-[#a89f91] hover:text-[#f6f2ea]'
                      }`}
                    >
                      {DIFFICULTY_LABELS[d]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs text-[#a89f91] block">Energy Level</span>
                <div className="grid grid-cols-3 gap-2 p-1 bg-[#13110f] rounded-xl">
                  {(['chill', 'lit', 'savage'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => handleSelectEnergy(lvl)}
                      className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-semibold capitalize transition-colors whitespace-nowrap ${
                        energy === lvl
                          ? 'bg-[#2a2622] text-[#e09f3e] border border-[#e09f3e]/40'
                          : 'text-[#a89f91] hover:text-[#f6f2ea]'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Language Mix + Launch */}
            <div className="bg-[#201d1a] border border-[#f6f2ea]/10 rounded-2xl p-6 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <h3 className="text-base font-bold font-display text-[#f6f2ea]">3. Language</h3>
                <div className="space-y-2">
                  {(
                    [
                      { id: 'english', label: 'English', sub: 'Kenyan trivia, pub nostalgia & cultural notes' },
                      { id: 'swahili', label: 'Kiswahili (sw-KE)', sub: 'Maswali, machaguo na maelezo kwa Kiswahili fasaha' },
                      { id: 'x-sheng', label: 'Sheng Mode (x-sheng)', sub: 'Sheng prompts first with English meanings & cultural notes' },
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
                              ? 'bg-[#f26419]/15 border-[#f26419] text-[#f6f2ea]'
                              : 'bg-[#2d936c]/15 border-[#2d936c] text-[#f6f2ea]'
                            : 'bg-[#13110f] border-[#f6f2ea]/10 text-[#a89f91] hover:text-[#f6f2ea]'
                        }`}
                      >
                        <div className="text-sm font-semibold">{lang.label}</div>
                        <div className="text-xs opacity-80">{lang.sub}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-[#f6f2ea]/10 space-y-3">
                <span className="text-xs font-medium text-[#a89f91] block">
                  Music questions (optional)
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    aria-label="Music Theme"
                    value={musicTheme}
                    onChange={(e) => setMusicTheme(e.target.value as MusicThemeFilter)}
                    className="min-h-[40px] px-2.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs text-[#f6f2ea] focus:outline-none focus:border-[#e09f3e]"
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
                    className="min-h-[40px] px-2.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs text-[#f6f2ea] focus:outline-none focus:border-[#e09f3e]"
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
                className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#e09f3e] text-[#13110f] font-semibold text-sm hover:bg-[#ebb156] transition-colors whitespace-nowrap cursor-pointer"
              >
                {creatingRoom ? 'Launching Host Lobby...' : `Launch ${selectedPackMeta.titleEn}`}
              </button>
              {hostError && (
                <p
                  role="alert"
                  className="p-3 rounded-xl bg-[#c83e37]/15 border border-[#c83e37]/50 text-sm text-[#f6f2ea] font-medium"
                >
                  {hostError}
                </p>
              )}
            </div>
          </div>

          {/* Visual Pack Picker + Offline Caching */}
          <div className="pt-6 border-t border-[#f6f2ea]/10">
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
            <p className="text-xs font-medium text-[#e09f3e]">The rounds</p>
            <h2 className="text-3xl font-bold font-display text-[#f6f2ea]">
              {formats.length} kinds of round
            </h2>
            <p className="text-sm text-[#a89f91] max-w-2xl">
              Each question is marked easy, medium or hard. You can also add your own questions on a
              topic you choose.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {formats.map(([key, meta], idx) => (
              <div
                key={key}
                className="bg-[#201d1a] border border-[#f6f2ea]/10 rounded-2xl p-4 space-y-2.5 flex flex-col"
              >
                <div className="rounded-xl overflow-hidden bg-[#181512]">
                  <Suspense fallback={<div className="aspect-[16/10] bg-[#181512]" />}>
                    <RoundFormatIllustration format={key} />
                  </Suspense>
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#a89f91]">
                  <span className="truncate">{String(idx + 1).padStart(2, '0')}. {meta.shortTag}</span>
                </div>
                <h3 className="text-base font-bold font-display text-[#f6f2ea] leading-snug">{meta.label}</h3>
                <p className="text-xs sm:text-sm text-[#a89f91] leading-relaxed flex-1">{meta.tagline}</p>
                {key === 'pub_nostalgia' && (
                  <button
                    type="button"
                    onClick={() => onOpenTileReveal(languageMix)}
                    className="mt-1 min-h-[40px] inline-flex items-center gap-1.5 text-xs font-semibold text-[#e09f3e] hover:text-[#ebb156] transition-colors cursor-pointer self-start"
                  >
                    <span>Play Tile Reveal</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        <div className="kanga-divider" />

        {/* Community Vitendawili Archive & Submit */}
        <section id="riddles" className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-5">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-[#e09f3e]">
                <BookOpen className="w-4 h-4" />
                <span>Community Cultural Archive</span>
              </div>
              <h2 className="text-3xl font-bold font-display text-[#f6f2ea]">
                Submit a riddle from home
              </h2>
              <p className="text-sm text-[#a89f91]">
                Contribute <em className="not-italic text-[#f6f2ea]">vitendawili</em> from Coastal,
                Kamba, Kikuyu, Luo, Luhya, or Kalenjin traditions—credited by your name and county.
                All submissions are reviewed before going live (max 3 per device per day).
              </p>
            </div>

            <form
              onSubmit={handleSubmitCommunityRiddle}
              className="bg-[#201d1a] border border-[#f6f2ea]/10 rounded-2xl p-6 space-y-4"
            >
              <div>
                <label className="block text-xs font-medium text-[#a89f91] mb-1.5">
                  Riddle (Kitendawili)
                </label>
                <input
                  type="text"
                  required
                  value={riddleText}
                  onChange={(e) => setRiddleText(e.target.value)}
                  placeholder='e.g. Nyumba yangu ina nguzo moja tu...'
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-sm text-[#f6f2ea] focus:outline-none focus:border-[#e09f3e]"
                />
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#a89f91] mb-1.5">Answer</label>
                  <input
                    type="text"
                    required
                    value={riddleAnswer}
                    onChange={(e) => setRiddleAnswer(e.target.value)}
                    placeholder="e.g. Uyoga (Mushroom)"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-sm text-[#f6f2ea] focus:outline-none focus:border-[#e09f3e]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#a89f91] mb-1.5">Your Name</label>
                  <input
                    type="text"
                    required
                    value={riddleAuthor}
                    onChange={(e) => setRiddleAuthor(e.target.value)}
                    placeholder="e.g. Wanjiku"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-sm text-[#f6f2ea] focus:outline-none focus:border-[#e09f3e]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#a89f91] mb-1.5">County / City</label>
                  <input
                    type="text"
                    required
                    value={riddleCounty}
                    onChange={(e) => setRiddleCounty(e.target.value)}
                    placeholder="e.g. Kiambu"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-sm text-[#f6f2ea] focus:outline-none focus:border-[#e09f3e]"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#a89f91] mb-1.5">
                    Phone (+254...) or Email <span className="text-[#e09f3e]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={riddleContact}
                    onChange={(e) => setRiddleContact(e.target.value)}
                    placeholder="+254712345678 or you@email.com"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-sm text-[#f6f2ea] focus:outline-none focus:border-[#e09f3e]"
                  />
                  <span className="text-[11px] text-[#a89f91] mt-1 block">
                    Private verification only — never shown publicly.
                  </span>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#a89f91] mb-1.5">
                    Community / Language of Origin (Optional)
                  </label>
                  <select
                    value={originCommunity}
                    onChange={(e) => setOriginCommunity(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-sm text-[#f6f2ea] focus:outline-none focus:border-[#e09f3e]"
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
                <label className="block text-xs font-medium text-[#a89f91] mb-1.5">
                  Who taught you this riddle / source (Optional)
                </label>
                <input
                  type="text"
                  value={sourceTeacher}
                  onChange={(e) => setSourceTeacher(e.target.value)}
                  placeholder="e.g. My cucu in Nyeri, or Lamu evening storytelling"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-sm text-[#f6f2ea] focus:outline-none focus:border-[#e09f3e]"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#a89f91] cursor-pointer select-none pt-1">
                <input
                  type="checkbox"
                  required
                  checked={consentConfirmed}
                  onChange={(e) => setConsentConfirmed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-[#f6f2ea]/30 accent-[#e09f3e]"
                />
                <span>
                  I confirm this riddle is traditional or my own, and I agree my name and county may
                  be shown with it.
                </span>
              </label>

              {riddleNotice && (
                <p
                  className={`text-xs font-medium ${
                    riddleNotice.isError ? 'text-[#c83e37]' : 'text-[#2d936c]'
                  }`}
                >
                  {riddleNotice.text}
                </p>
              )}

              <button
                type="submit"
                disabled={submittingRiddle}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#2a2622] border border-[#f6f2ea]/15 text-sm font-semibold text-[#f6f2ea] hover:bg-[#342f2a] transition-colors whitespace-nowrap"
              >
                {submittingRiddle ? 'Submitting...' : 'Submit for Review'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <h3 className="text-sm font-semibold text-[#a89f91]">Recently Credited Riddles</h3>
            <div className="space-y-3">
              {communityRiddles.slice(0, 4).map((item) => (
                <div
                  key={item.id}
                  className="bg-[#201d1a] border border-[#f6f2ea]/10 rounded-2xl p-5 space-y-2"
                >
                  <p className="text-base font-semibold text-[#f6f2ea]">{item.riddle}</p>
                  <div className="text-xs text-[#a89f91]">
                    {item.authorName} · {item.county}
                    {item.originCommunity ? ` · ${item.originCommunity}` : ''}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="max-w-7xl w-full mx-auto px-6 py-8 border-t border-[#f6f2ea]/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#a89f91]">
        <div className="flex items-center gap-3">
          <BrandLogo size="sm" />
          <span aria-hidden="true">·</span>
          <span>East African Shared-Screen Party Game</span>
        </div>
        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-5">
          <PWAInstallButton className="min-h-[36px] px-3 py-1.5 text-xs" />
          <button
            type="button"
            onClick={() => onOpenLegal('privacy')}
            className="hover:text-[#f6f2ea] transition-colors"
          >
            Privacy Policy
          </button>
          <button
            type="button"
            onClick={() => onOpenLegal('terms')}
            className="hover:text-[#f6f2ea] transition-colors"
          >
            Terms of Use
          </button>
          <button
            type="button"
            onClick={onOpenCredits}
            className="hover:text-[#f6f2ea] transition-colors"
          >
            Photo Credits
          </button>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="hover:text-[#f6f2ea] transition-colors"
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
