/**
 * Saved events. A signed-in host's events are kept with their account, so they follow
 * them to any TV. Otherwise, or when the account cannot be reached, they stay on this device.
 */
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from './authContext';
import { hostAuthHeaders } from './hostAccount';
import {
  MAX_SAVED_EVENTS,
  normalizeSavedEvent,
  type SavedEvent,
} from '../shared/events';

export const SAVED_EVENTS_KEY = 'tg_saved_events_v1';

export type StoredEvent = SavedEvent & { where: 'device' | 'account' };
type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

const FULL_MESSAGE = `You can keep ${MAX_SAVED_EVENTS} events. Delete one to make room.`;

export function readDeviceEvents(storage: StorageLike): SavedEvent[] {
  try {
    const parsed = JSON.parse(storage.getItem(SAVED_EVENTS_KEY) ?? '[]') as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeSavedEvent).filter((e): e is SavedEvent => e !== null);
  } catch {
    return [];
  }
}

/** Adds or replaces one event. Returns a message when it could not be saved. */
export function writeDeviceEvent(event: SavedEvent, storage: StorageLike): string | null {
  const others = readDeviceEvents(storage).filter((e) => e.id !== event.id);
  if (others.length >= MAX_SAVED_EVENTS) return FULL_MESSAGE;
  try {
    storage.setItem(SAVED_EVENTS_KEY, JSON.stringify([event, ...others]));
    return null;
  } catch {
    return 'This browser would not save the event.';
  }
}

export function removeDeviceEvent(id: string, storage: StorageLike): void {
  try {
    storage.setItem(
      SAVED_EVENTS_KEY,
      JSON.stringify(readDeviceEvents(storage).filter((e) => e.id !== id))
    );
  } catch {
    // Storage is blocked, so there was nothing saved to remove.
  }
}

function deviceStorage(): StorageLike | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const byNewest = (a: SavedEvent, b: SavedEvent) => b.savedAt - a.savedAt;

export function useSavedEvents() {
  const { firebaseUser, socialUser, authReady } = useAuth();
  const signedIn = Boolean(firebaseUser || socialUser);
  const [onDevice, setOnDevice] = useState<SavedEvent[]>(() => {
    const storage = deviceStorage();
    return storage ? readDeviceEvents(storage) : [];
  });
  const [inAccount, setInAccount] = useState<SavedEvent[]>([]);

  const call = useCallback(
    async (path: string, method: string, body?: unknown) =>
      fetch(`/api/host/events${path}`, {
        method,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...(await hostAuthHeaders(firebaseUser)) },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
    [firebaseUser]
  );

  useEffect(() => {
    setInAccount([]);
    if (!authReady || !signedIn) return;
    let active = true;
    void (async () => {
      try {
        const res = await call('', 'GET');
        if (!res.ok) return;
        const data = (await res.json()) as { events?: unknown[] };
        const events = (data.events ?? []).map(normalizeSavedEvent).filter((e): e is SavedEvent => e !== null);
        if (active) setInAccount(events);
      } catch {
        // Offline: the events on this device are still listed.
      }
    })();
    return () => {
      active = false;
    };
  }, [authReady, signedIn, call]);

  const events: StoredEvent[] = [
    ...inAccount.map((e) => ({ ...e, where: 'account' as const })),
    ...onDevice.map((e) => ({ ...e, where: 'device' as const })),
  ].sort(byNewest);

  /** Saves the event. Returns where it went, or a message when it could not be saved. */
  const save = async (event: SavedEvent): Promise<{ where: 'device' | 'account' } | { error: string }> => {
    const known = events.find((e) => e.id === event.id);
    if (signedIn && known?.where !== 'device') {
      try {
        const res = await call('', 'POST', event);
        if (res.ok) {
          setInAccount((list) => [event, ...list.filter((e) => e.id !== event.id)]);
          return { where: 'account' };
        }
        if (res.status === 409) return { error: FULL_MESSAGE };
        if (res.status === 400) {
          const data = (await res.json()) as { error?: string };
          return { error: data.error ?? 'That event could not be saved.' };
        }
      } catch {
        // Fall through to this device.
      }
      if (known) return { error: 'Could not reach your account. Check the connection and try again.' };
    }
    const storage = deviceStorage();
    if (!storage) return { error: 'This browser would not save the event.' };
    const error = writeDeviceEvent(event, storage);
    if (error) return { error };
    setOnDevice(readDeviceEvents(storage));
    return { where: 'device' };
  };

  /** Returns false when the event could not be deleted. */
  const remove = async (event: StoredEvent): Promise<boolean> => {
    if (event.where === 'account') {
      try {
        const res = await call(`/${encodeURIComponent(event.id)}`, 'DELETE');
        if (!res.ok) return false;
      } catch {
        return false;
      }
      setInAccount((list) => list.filter((e) => e.id !== event.id));
      return true;
    }
    const storage = deviceStorage();
    if (storage) removeDeviceEvent(event.id, storage);
    setOnDevice((list) => list.filter((e) => e.id !== event.id));
    return true;
  };

  return { events, save, remove };
}
