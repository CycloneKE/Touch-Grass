import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { useAuth } from './authContext';

export interface HostAiAllowance {
  tier: 'guest' | 'free' | 'pass';
  used: number;
  limit: number;
  remaining: number;
  resetsAt: number;
}

export interface HostAccountSummary {
  signedIn: boolean;
  displayName: string | null;
  pass: { kind: 'night' | 'month'; label: string; expiresAt: number } | null;
  ai: HostAiAllowance;
}

/**
 * Headers that tell the server who the host is. Discord, Twitch and GitHub
 * sign-ins travel as a cookie; Google sign-in needs its proof sent here.
 */
export async function hostAuthHeaders(firebaseUser: User | null): Promise<Record<string, string>> {
  if (!firebaseUser) return {};
  try {
    const token = await firebaseUser.getIdToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

/** The host's own account and today's AI allowance, refreshed when they sign in or out. */
export function useHostAccount() {
  const { firebaseUser, socialUser, authReady } = useAuth();
  const [summary, setSummary] = useState<HostAccountSummary | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/host/me', {
        credentials: 'include',
        headers: await hostAuthHeaders(firebaseUser),
      });
      if (!res.ok) return;
      setSummary((await res.json()) as HostAccountSummary);
    } catch {
      // Offline or server busy: keep whatever we last knew.
    }
  }, [firebaseUser]);

  useEffect(() => {
    if (authReady) void refresh();
  }, [authReady, refresh, socialUser?.id]);

  return {
    summary,
    setSummary,
    setAi: (ai: HostAiAllowance) => setSummary((s) => (s ? { ...s, ai } : s)),
    refresh,
  };
}

/** Short line for the AI panel, e.g. "2 of 3 AI rounds left today". */
export function aiAllowanceLine(ai: HostAiAllowance): string {
  const rounds = ai.limit === 1 ? 'AI round' : 'AI rounds';
  return `${ai.remaining} of ${ai.limit} ${rounds} left today`;
}
