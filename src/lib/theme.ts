import { useEffect, useSyncExternalStore } from 'react';

/**
 * Dark or light, as picked on this phone. Dark is the standard. The shared TV stays dark whatever
 * was picked: a white screen glares across a room, and the photographs stand out better on dark.
 */
export type Theme = 'dark' | 'light';

const KEY = 'tg-theme';
const listeners = new Set<() => void>();
/** How many screens that must stay dark are open. */
let darkOnly = 0;

function stored(): Theme {
  try {
    return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

let chosen: Theme = stored();

function apply() {
  if (typeof document !== 'undefined') document.documentElement.dataset.theme = darkOnly ? 'dark' : chosen;
}
apply();

export function setTheme(next: Theme) {
  chosen = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // Private browsing: the choice lasts until the page is closed.
  }
  apply();
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, () => chosen, () => 'dark');
}

/** Keeps the page dark while the calling screen is open. */
export function useDarkOnly() {
  useEffect(() => {
    darkOnly += 1;
    apply();
    return () => {
      darkOnly -= 1;
      apply();
    };
  }, []);
}
