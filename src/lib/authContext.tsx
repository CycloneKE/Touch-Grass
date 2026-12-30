import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  auth,
  ensureGoogleUserProfile,
  saveMatchRecord,
  signInWithGoogle,
  signOutFirebase,
  updateGoogleUserPreferences,
  type StoredGoogleProfile,
} from './firebase';
import { saveChosenEmblem } from './emblem';
import { saveLocalMatchRecord, type MatchRecordInput } from './matchHistory';

export type AuthProviderKind = 'google' | 'discord' | 'twitch' | 'github';
export type SocialProviderKind = 'discord' | 'twitch' | 'github';

export interface SocialProviderStatus {
  id: SocialProviderKind;
  label: string;
  configured: boolean;
  callbackPath: string;
  envVars: string[];
}

export interface SocialUserProfile {
  id: string;
  provider: SocialProviderKind;
  displayName: string;
  email: string | null;
  handle: string | null;
  avatarUrl: string | null;
}

export interface ActivePlayerAccount {
  provider: AuthProviderKind;
  providerLabel: string;
  displayName: string;
  email: string | null;
  handle: string | null;
  avatarUrl: string | null;
  avatarId: string;
  gamesPlayed: number;
  winsCount: number;
  canSyncCloudProfile: boolean;
}

interface AuthContextValue {
  authReady: boolean;
  activeUser: ActivePlayerAccount | null;
  firebaseUser: User | null;
  socialUser: SocialUserProfile | null;
  socialProviders: SocialProviderStatus[];
  busyProvider: AuthProviderKind | null;
  authError: string | null;
  authNotice: string | null;
  modalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  clearMessages: () => void;
  signInGoogle: () => Promise<boolean>;
  connectSocial: (provider: SocialProviderKind) => Promise<void>;
  savePreferences: (displayName: string, avatarId: string) => Promise<void>;
  recordCompletedMatch: (input: MatchRecordInput) => Promise<void>;
  signOutAll: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const PROVIDER_LABELS: Record<AuthProviderKind, string> = {
  google: 'Google',
  discord: 'Discord',
  twitch: 'Twitch',
  github: 'GitHub',
};

function persistLocalNicknameAndAvatar(name: string, avatarId?: string) {
  try {
    const clean = name.trim().slice(0, 18);
    if (clean) {
      window.localStorage.setItem('tg_nickname', clean);
    }
    if (avatarId) {
      window.localStorage.setItem('tg_avatar', avatarId);
    }
  } catch {
    // Ignore storage errors in private mode
  }
}

export function isTrustedOAuthOrigin(origin: string): boolean {
  return typeof window !== 'undefined' && origin === window.location.origin;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [googleProfile, setGoogleProfile] = useState<StoredGoogleProfile | null>(null);
  const [socialUser, setSocialUser] = useState<SocialUserProfile | null>(null);
  const [socialProviders, setSocialProviders] = useState<SocialProviderStatus[]>([
    {
      id: 'discord',
      label: 'Discord',
      configured: false,
      callbackPath: '/auth/callback/discord',
      envVars: ['DISCORD_CLIENT_ID', 'DISCORD_CLIENT_SECRET'],
    },
    {
      id: 'twitch',
      label: 'Twitch',
      configured: false,
      callbackPath: '/auth/callback/twitch',
      envVars: ['TWITCH_CLIENT_ID', 'TWITCH_CLIENT_SECRET'],
    },
    {
      id: 'github',
      label: 'GitHub',
      configured: false,
      callbackPath: '/auth/callback/github',
      envVars: ['GITHUB_CLIENT_ID', 'GITHUB_CLIENT_SECRET'],
    },
  ]);

  const [busyProvider, setBusyProvider] = useState<AuthProviderKind | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const popupRef = useRef<Window | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const refreshSocialStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/status', { credentials: 'include' });
      if (!res.ok) return;
      const data = (await res.json()) as { connected: boolean; user: SocialUserProfile | null };
      if (data.connected && data.user) {
        setSocialUser(data.user);
        persistLocalNicknameAndAvatar(data.user.displayName);
      } else {
        setSocialUser(null);
      }
    } catch {
      // Ignore transient network errors
    }
  }, []);

  // Load social provider availability & current social session on boot
  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/providers', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && Array.isArray(data?.providers)) {
          setSocialProviders(data.providers);
        }
      })
      .catch(() => {});

    void refreshSocialStatus();
    return () => {
      cancelled = true;
    };
  }, [refreshSocialStatus]);

  // Subscribe to Firebase Auth state & gate Firestore profile reads on authReady + uid
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);

      if (!user) {
        setGoogleProfile(null);
        return;
      }

      try {
        const savedAvatar = window.localStorage.getItem('tg_avatar') ?? 'simba';
        const profile = await ensureGoogleUserProfile(user, savedAvatar);
        if (profile) {
          setGoogleProfile(profile);
          persistLocalNicknameAndAvatar(profile.displayName, profile.avatarId);
        }
      } catch {
        // Fallback to Firebase Auth identity if Firestore is temporarily unreachable
        persistLocalNicknameAndAvatar(user.displayName || 'Player');
      }
    });
    return unsubscribe;
  }, []);

  // Listen for OAuth popup completion messages from same-origin callback HTML
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (!isTrustedOAuthOrigin(event.origin)) return;
      if (!popupRef.current || event.source !== popupRef.current) return;

      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        stopPolling();
        popupRef.current = null;
        setBusyProvider(null);
        setAuthError(null);
        setAuthNotice('Social account connected! Your player name is ready.');
        void refreshSocialStatus();
      } else if (event.data?.type === 'OAUTH_AUTH_ERROR') {
        stopPolling();
        popupRef.current = null;
        setBusyProvider(null);
        setAuthError(
          typeof event.data.error === 'string'
            ? event.data.error
            : 'Social sign-in failed. Please try again.'
        );
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      stopPolling();
    };
  }, [refreshSocialStatus, stopPolling]);

  const signInGoogle = useCallback(async () => {
    setAuthError(null);
    setAuthNotice(null);
    setBusyProvider('google');
    try {
      const user = await signInWithGoogle();
      const savedAvatar = window.localStorage.getItem('tg_avatar') ?? 'simba';
      const profile = await ensureGoogleUserProfile(user, savedAvatar);
      if (profile) {
        setGoogleProfile(profile);
        persistLocalNicknameAndAvatar(profile.displayName, profile.avatarId);
      } else {
        persistLocalNicknameAndAvatar(user.displayName || 'Player');
      }
      setAuthNotice(`Signed in with Google as ${user.displayName || user.email}.`);
      return true;
    } catch (err) {
      const message =
        err instanceof Error && err.message.includes('popup-closed-by-user')
          ? 'Google sign-in popup was closed before finishing.'
          : err instanceof Error && err.message.includes('popup-blocked')
          ? 'Please allow popups for this site to sign in with Google.'
          : err instanceof Error
          ? err.message
          : 'Google sign-in failed.';
      setAuthError(message);
      return false;
    } finally {
      setBusyProvider(null);
    }
  }, []);

  const connectSocial = useCallback(
    async (provider: SocialProviderKind) => {
      setAuthError(null);
      setAuthNotice(null);
      setBusyProvider(provider);
      try {
        const res = await fetch(`/api/auth/url/${provider}`, { credentials: 'include' });
        const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
        if (!res.ok || !data.url) {
          throw new Error(data.error || `Could not start ${PROVIDER_LABELS[provider]} sign-in.`);
        }

        const popup = window.open(data.url, 'oauth_popup', 'width=600,height=700');
        if (!popup) {
          setBusyProvider(null);
          setAuthError(`Please allow popups to connect your ${PROVIDER_LABELS[provider]} account.`);
          return;
        }

        popupRef.current = popup;
        stopPolling();
        pollTimerRef.current = window.setInterval(async () => {
          if (!popup.closed) return;
          stopPolling();
          popupRef.current = null;
          setBusyProvider(null);
          await refreshSocialStatus();
        }, 500);
      } catch (err) {
        setBusyProvider(null);
        setAuthError(err instanceof Error ? err.message : 'Could not start social sign-in.');
      }
    },
    [refreshSocialStatus, stopPolling]
  );

  const savePreferences = useCallback(
    async (displayName: string, avatarId: string) => {
      const cleanName = displayName.trim().slice(0, 18);
      if (!cleanName) {
        setAuthError('Enter a player name before saving.');
        return;
      }
      setAuthError(null);
      setAuthNotice(null);
      persistLocalNicknameAndAvatar(cleanName, avatarId);
      saveChosenEmblem(avatarId);

      if (firebaseUser) {
        try {
          const updated = await updateGoogleUserPreferences(firebaseUser, cleanName, avatarId);
          setGoogleProfile((prev) => ({
            ...updated,
            gamesPlayed: prev?.gamesPlayed ?? 0,
            winsCount: prev?.winsCount ?? 0,
          }));
          setAuthNotice('Saved name and animal emblem to your Google profile.');
          return;
        } catch (err) {
          setAuthError(
            err instanceof Error ? err.message : 'Could not sync preferences to cloud.'
          );
          return;
        }
      }

      if (socialUser) {
        setSocialUser((prev) => (prev ? { ...prev, displayName: cleanName } : prev));
        setAuthNotice('Saved player name and emblem on this device.');
      }
    },
    [firebaseUser, socialUser]
  );

  const recordCompletedMatch = useCallback(
    async (input: MatchRecordInput) => {
      // Saved on the device first: without internet, the cloud save below waits and may never finish.
      const local = saveLocalMatchRecord(input, { syncedToCloud: false });
      if (firebaseUser && firebaseUser.emailVerified) {
        try {
          const result = await saveMatchRecord(firebaseUser, input, local.id);
          saveLocalMatchRecord(input, {
            id: local.id,
            createdAtMs: local.createdAtMs,
            syncedToCloud: true,
          });
          setGoogleProfile((prev) =>
            prev
              ? {
                  ...prev,
                  gamesPlayed: result.gamesPlayed,
                  winsCount: result.winsCount,
                }
              : prev
          );
        } catch {
          // The copy on this device stays.
        }
      }
    },
    [firebaseUser]
  );

  const signOutAll = useCallback(async () => {
    setAuthError(null);
    setAuthNotice(null);
    try {
      if (firebaseUser) {
        await signOutFirebase();
        setGoogleProfile(null);
      }
      if (socialUser) {
        await fetch('/api/auth/logout', {
          method: 'POST',
          credentials: 'include',
        });
        setSocialUser(null);
      }
      setAuthNotice('Signed out. You can still play anytime as a guest.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-out failed.');
    }
  }, [firebaseUser, socialUser]);

  const activeUser = useMemo<ActivePlayerAccount | null>(() => {
    if (firebaseUser) {
      const savedAvatar =
        typeof window !== 'undefined' ? window.localStorage.getItem('tg_avatar') ?? 'simba' : 'simba';
      return {
        provider: 'google',
        providerLabel: 'Google',
        displayName:
          googleProfile?.displayName ||
          firebaseUser.displayName ||
          firebaseUser.email?.split('@')[0] ||
          'Player',
        email: googleProfile?.email || firebaseUser.email,
        handle: null,
        avatarUrl: firebaseUser.photoURL,
        avatarId: googleProfile?.avatarId || savedAvatar,
        gamesPlayed: googleProfile?.gamesPlayed ?? 0,
        winsCount: googleProfile?.winsCount ?? 0,
        canSyncCloudProfile: true,
      };
    }

    if (socialUser) {
      const savedAvatar =
        typeof window !== 'undefined' ? window.localStorage.getItem('tg_avatar') ?? 'simba' : 'simba';
      return {
        provider: socialUser.provider,
        providerLabel: PROVIDER_LABELS[socialUser.provider],
        displayName: socialUser.displayName,
        email: socialUser.email,
        handle: socialUser.handle,
        avatarUrl: socialUser.avatarUrl,
        avatarId: savedAvatar,
        gamesPlayed: 0,
        winsCount: 0,
        canSyncCloudProfile: false,
      };
    }

    return null;
  }, [firebaseUser, googleProfile, socialUser]);

  const value = useMemo<AuthContextValue>(
    () => ({
      authReady,
      activeUser,
      firebaseUser,
      socialUser,
      socialProviders,
      busyProvider,
      authError,
      authNotice,
      modalOpen,
      openAuthModal: () => {
        setAuthError(null);
        setAuthNotice(null);
        setModalOpen(true);
      },
      closeAuthModal: () => setModalOpen(false),
      clearMessages: () => {
        setAuthError(null);
        setAuthNotice(null);
      },
      signInGoogle,
      connectSocial,
      savePreferences,
      recordCompletedMatch,
      signOutAll,
    }),
    [
      authReady,
      activeUser,
      firebaseUser,
      socialUser,
      socialProviders,
      busyProvider,
      authError,
      authNotice,
      modalOpen,
      signInGoogle,
      connectSocial,
      savePreferences,
      recordCompletedMatch,
      signOutAll,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return ctx;
}
