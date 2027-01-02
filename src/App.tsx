import { useEffect, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { MoodBackdrop } from './components/kit/MoodBackdrop';
import { updateBetweenGames } from './lib/appUpdate';
import { finishBootScreen, fontsLoaded } from './lib/bootScreen';
import { startRemoteNavigation } from './lib/remoteNavigation';
import { AuthProvider, useAuth } from './lib/authContext';
import { AboutView } from './views/AboutView';
import { AdminView } from './views/AdminView';
import { LandingHub } from './views/LandingHub';
import { LegalView } from './views/LegalView';
import { LitePassAndPlayView } from './views/LitePassAndPlayView';
import { NotFoundView } from './views/NotFoundView';
import { PhoneControllerView } from './views/PhoneControllerView';
import { PhotoCreditsView } from './views/PhotoCreditsView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { DailyChallengeView } from './views/DailyChallengeView';
import { FriendCalls } from './components/FriendCalls';
import { DuelFriendsProvider, type DuelFriend } from './lib/duelFriends';
import { FriendDuelView } from './views/FriendDuelView';
import { BracketTournamentView } from './views/BracketTournamentView';
import { CupModeratorView } from './views/CupModeratorView';
import { ReferenceRoundView } from './views/ReferenceRoundView';
import { GroupsView } from './views/GroupsView';
import { EventSetupView } from './views/EventSetupView';
import { WriteQuestionsView } from './views/WriteQuestionsView';
import { TvHostView } from './views/TvHostView';
import { WhereToPlayView } from './views/WhereToPlayView';
import { ProfileView } from './views/ProfileView';
import { GROUP_ID } from './shared/groups';
import { DUEL_HOUR_PATH } from './shared/duelHour';
import { ABOUT_PATH, pageTitle, publicPageAt } from './shared/pages';
import type { PackId } from './shared/packList';
import type {
  DifficultyPreference,
  EnergyLevel,
  LanguageMix,
  MusicEraFilter,
  MusicThemeFilter,
  OccasionType,
  PlayMode,
  RoundFormat,
} from './shared/types';

type RouteState =
  | { view: 'landing'; initialJoinCode?: string }
  /** "Where are you playing?", asked before a game is set up. */
  | { view: 'where'; only?: RoundFormat }
  | { view: 'host'; roomCode: string; hostSecret: string }
  | { view: 'play'; roomCode: string }
  | { view: 'write'; linkId: string }
  | { view: 'moderate'; linkId: string }
  | { view: 'about' }
  | { view: 'admin' }
  | { view: 'privacy' }
  | { view: 'terms' }
  | { view: 'credits' }
  | { view: 'not_found'; title?: string; message?: string }
  | {
      view: 'daily';
      initialLang?: LanguageMix;
      initialTab?: 'daily' | 'leaderboard';
    }
  | {
      view: 'reference';
      initialLang?: LanguageMix;
    }
  | {
      view: 'events';
      /** Start with only this category chosen. */
      only?: RoundFormat;
      /** Everyone plays on their own phone, with no shared screen. */
      onPhones?: boolean;
    }
  | {
      view: 'duel';
      code?: string;
      /** Start on "Anyone online" instead of "A friend". */
      anyone?: boolean;
      /** Calls this friend at once. */
      invite?: DuelFriend;
    }
  | { view: 'brackets' }
  | { view: 'groups'; id?: string }
  | { view: 'profile' }
  | {
      view: 'local';
      config: {
        mode: PlayMode;
        occasion: OccasionType;
        energy: EnergyLevel;
        difficulty?: DifficultyPreference;
        languageMix: LanguageMix;
        packId?: PackId;
        musicTheme?: MusicThemeFilter;
        musicEra?: MusicEraFilter;
      };
    };

/** Where pass-the-phone starts. Its own first screen changes all of this. */
const LOCAL_GAME: Extract<RouteState, { view: 'local' }>['config'] = {
  mode: 'squad',
  occasion: 'squad',
  energy: 'lit',
  languageMix: 'english',
  musicTheme: 'kenya',
  musicEra: 'all',
};

function resolveInitialRoute(): RouteState {
  if (typeof window === 'undefined') return { view: 'landing' };

  const params = new URLSearchParams(window.location.search);
  const joinParam = params.get('join')?.toUpperCase().trim();
  if (joinParam && joinParam.length >= 4) {
    return { view: 'play', roomCode: joinParam };
  }
  const initialTab = params.get('tab') === 'leaderboard' ? 'leaderboard' : undefined;

  if (params.get('daily') === '1') {
    return { view: 'daily', initialTab };
  }

  const path = window.location.pathname;
  if (path === '/daily') return { view: 'daily', initialTab };
  // /tile-reveal is the old address of this page, kept for links already shared.
  if (path === '/reference' || path === '/tile-reveal') return { view: 'reference' };
  if (path === '/host') return { view: 'where' };
  if (path === '/events') return { view: 'events', onPhones: params.get('on') === 'phones' };
  if (path === '/duel') return { view: 'duel' };
  if (path === DUEL_HOUR_PATH) return { view: 'duel', anyone: true };
  if (path.startsWith('/duel/')) {
    return { view: 'duel', code: path.replace('/duel/', '').replace(/\/+$/, '').toLowerCase() };
  }
  if (path === '/groups') return { view: 'groups' };
  if (path.startsWith('/groups/')) {
    const id = path.replace('/groups/', '').replace(/\/+$/, '').toLowerCase();
    return GROUP_ID.test(id) ? { view: 'groups', id } : { view: 'not_found' };
  }
  if (path === '/brackets') return { view: 'brackets' };
  if (path === '/profile') return { view: 'profile' };
  if (path === ABOUT_PATH) return { view: 'about' };
  if (path === '/admin') return { view: 'admin' };
  if (path === '/privacy') return { view: 'privacy' };
  if (path === '/terms') return { view: 'terms' };
  if (path === '/credits') return { view: 'credits' };

  if (path.startsWith('/host/')) {
    const code = path.replace('/host/', '').replace(/\/+$/, '').toUpperCase().trim();
    const secret = window.sessionStorage.getItem(`tg_host_secret_${code}`) ?? '';
    if (code && secret) {
      return { view: 'host', roomCode: code, hostSecret: secret };
    }
    return {
      view: 'not_found',
      title: 'Host link not available here',
      message:
        'A host link only works in the browser that created the room. Open the home page and choose Host a game to start a new room. To join as a player, use the 4-letter room code or the QR code.',
    };
  }
  if (path.startsWith('/write/')) {
    return { view: 'write', linkId: path.replace('/write/', '').replace(/\/+$/, '') };
  }
  if (path.startsWith('/moderate/')) {
    return { view: 'moderate', linkId: path.replace('/moderate/', '').replace(/\/+$/, '') };
  }
  if (path.startsWith('/play/') || path.startsWith('/join/')) {
    const code = path.replace(/^\/(play|join)\//, '').replace(/\/+$/, '').toUpperCase().trim();
    if (code) {
      return { view: 'play', roomCode: code };
    }
  }
  if (path === '/local') {
    return {
      view: 'local',
      config: LOCAL_GAME,
    };
  }

  if (path !== '/' && path !== '') {
    return { view: 'not_found' };
  }

  return { view: 'landing', initialJoinCode: joinParam };
}

/** Live games, which say so themselves when the connection drops. */
const NEEDS_INTERNET: RouteState['view'][] = ['host', 'play', 'moderate', 'duel'];

/** Pages where a friend's invitation may appear, and where friends see that this phone is free. */
const FREE_FOR_DUELS: RouteState['view'][] = [
  'landing', 'duel', 'daily', 'reference', 'groups', 'profile', 'about', 'credits', 'privacy', 'terms',
];

/** Longest wait for sign-in and lettering. Neither is needed to play, so a slow one is not waited for. */
const BOOT_WAIT_MS = 2500;

/** Takes the loading screen (in index.html) away once the first page can be shown properly. */
function BootScreenCloser() {
  const { authReady } = useAuth();
  const [fontsReady, setFontsReady] = useState(false);

  useEffect(() => {
    void fontsLoaded().then(() => setFontsReady(true));
    const id = window.setTimeout(finishBootScreen, BOOT_WAIT_MS);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (authReady && fontsReady) finishBootScreen();
  }, [authReady, fontsReady]);

  return null;
}

export default function App() {
  const [route, setRoute] = useState<RouteState>(resolveInitialRoute);

  useEffect(() => {
    const onPopState = () => setRoute(resolveInitialRoute());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Back on the home page nothing is being played, so a waiting new version can take over.
  useEffect(() => {
    if (route.view === 'landing') updateBetweenGames();
  }, [route.view]);

  // The server names the first page; moving around inside the app has to rename the tab.
  useEffect(() => {
    document.title = pageTitle(publicPageAt(new URL(window.location.href)));
  }, [route]);

  // TV remote: arrows jump between buttons on every page.
  useEffect(() => startRemoteNavigation(), []);

  const navigateHome = () => {
    window.history.pushState({}, '', '/');
    setRoute({ view: 'landing' });
  };

  const navigatePath = (path: string, nextRoute: RouteState) => {
    window.history.pushState({}, '', path);
    window.scrollTo({ top: 0 });
    setRoute(nextRoute);
  };

  const openHostRoom = (code: string, hostSecret: string) => {
    window.sessionStorage.setItem(`tg_host_secret_${code}`, hostSecret);
    navigatePath(`/host/${code}`, { view: 'host', roomCode: code, hostSecret });
  };

  /** The host plays too, so they join like everyone else. The secret is what gives them the controls. */
  const openPhoneRoom = (code: string, hostSecret: string) => {
    window.sessionStorage.setItem(`tg_host_secret_${code}`, hostSecret);
    navigatePath(`/play/${code}`, { view: 'play', roomCode: code });
  };

  const renderRoute = () => {
    if (route.view === 'about') return <AboutView />;

    if (route.view === 'admin') {
      return <AdminView onExitHome={navigateHome} />;
    }

    if (route.view === 'not_found') {
      return <NotFoundView title={route.title} message={route.message} onExitHome={navigateHome} />;
    }

    if (route.view === 'privacy' || route.view === 'terms') {
      return (
        <LegalView
          doc={route.view}
          onExitHome={navigateHome}
          onSwitchDoc={(doc) => navigatePath(`/${doc}`, { view: doc })}
          onOpenCredits={() => navigatePath('/credits', { view: 'credits' })}
        />
      );
    }

    if (route.view === 'credits') {
      return (
        <PhotoCreditsView
          onExitHome={navigateHome}
          onOpenLegal={(doc) => navigatePath(`/${doc}`, { view: doc })}
        />
      );
    }

    if (route.view === 'host') {
      return (
        <TvHostView
          roomCode={route.roomCode}
          hostSecret={route.hostSecret}
          onExitHome={navigateHome}
        />
      );
    }

    if (route.view === 'where') {
      const { only } = route;
      return (
        <WhereToPlayView
          onSharedScreen={() => navigatePath('/events', { view: 'events', only })}
          onPhones={() => navigatePath('/events?on=phones', { view: 'events', only, onPhones: true })}
          onOnePhone={() => navigatePath('/local', { view: 'local', config: LOCAL_GAME })}
          onExitHome={navigateHome}
        />
      );
    }

    if (route.view === 'events') {
      return (
        <EventSetupView
          only={route.only}
          onPhones={route.onPhones}
          onHostCreated={route.onPhones ? openPhoneRoom : openHostRoom}
          onExitHome={navigateHome}
        />
      );
    }

    if (route.view === 'write') {
      return <WriteQuestionsView linkId={route.linkId} />;
    }

    if (route.view === 'moderate') {
      return <CupModeratorView linkId={route.linkId} />;
    }

    if (route.view === 'play') {
      return <PhoneControllerView roomCode={route.roomCode} onExitHome={navigateHome} />;
    }

    if (route.view === 'daily') {
      return (
        <DailyChallengeView
          initialLang={route.initialLang}
          initialTab={route.initialTab}
          onExitHome={navigateHome}
        />
      );
    }

    if (route.view === 'reference') {
      return (
        <ReferenceRoundView
          initialLang={route.initialLang}
          onExitHome={navigateHome}
        />
      );
    }

    if (route.view === 'duel') {
      return (
        // A friend's call can lead from one duel to the next.
        <FriendDuelView
          key={route.code}
          initialCode={route.code}
          anyone={route.anyone}
          invite={route.invite}
          onBack={navigateHome}
        />
      );
    }

    if (route.view === 'groups') {
      return (
        <GroupsView
          id={route.id}
          onOpenGroup={(id) => navigatePath(`/groups/${id}`, { view: 'groups', id })}
          onOpenBoard={() => navigatePath('/groups', { view: 'groups' })}
          onRoom={(where, code, secret) => (where === 'phones' ? openPhoneRoom : openHostRoom)(code, secret)}
          onExitHome={navigateHome}
        />
      );
    }

    if (route.view === 'brackets') {
      return <BracketTournamentView onBack={navigateHome} />;
    }

    if (route.view === 'profile') {
      return (
        <ProfileView
          onExitHome={navigateHome}
          onOpenDailyChallenge={() => navigatePath('/daily', { view: 'daily' })}
          onOpenEvents={() => navigatePath('/host', { view: 'where' })}
          onOpenGroups={() => navigatePath('/groups', { view: 'groups' })}
        />
      );
    }

    if (route.view === 'local') {
      return <LitePassAndPlayView initialConfig={route.config} onExitHome={navigateHome} />;
    }

    return (
      <LandingHub
        initialJoinCode={route.initialJoinCode}
        onOpenEvents={(only) => {
          navigatePath('/host', { view: 'where', only });
        }}
        onJoinRoom={(code) => {
          navigatePath(`/play/${code}`, { view: 'play', roomCode: code });
        }}
        onOpenDailyChallenge={() => {
          navigatePath('/daily', { view: 'daily' });
        }}
        onOpenReference={() => {
          navigatePath('/reference', { view: 'reference' });
        }}
        onOpenDuel={(invite) => {
          navigatePath('/duel', { view: 'duel', invite });
        }}
        onOpenDuelHour={() => navigatePath(DUEL_HOUR_PATH, { view: 'duel', anyone: true })}
        onOpenGroups={() => navigatePath('/groups', { view: 'groups' })}
        onOpenBrackets={() => {
          navigatePath('/brackets', { view: 'brackets' });
        }}
        onOpenProfile={() => {
          navigatePath('/profile', { view: 'profile' });
        }}
        onOpenLegal={(doc) => {
          navigatePath(`/${doc}`, { view: doc });
        }}
        onOpenCredits={() => {
          navigatePath('/credits', { view: 'credits' });
        }}
        onOpenAdmin={() => {
          navigatePath('/admin', { view: 'admin' });
        }}
      />
    );
  };

  return (
    <AuthProvider>
      <DuelFriendsProvider free={FREE_FOR_DUELS.includes(route.view)}>
      <MoodBackdrop />
      {!NEEDS_INTERNET.includes(route.view) && <OfflineIndicator />}
      {renderRoute()}
      <FriendCalls onJoin={(code) => navigatePath(`/duel/${code}`, { view: 'duel', code })} />
      <AuthModal />
      <BootScreenCloser />
      </DuelFriendsProvider>
    </AuthProvider>
  );
}
