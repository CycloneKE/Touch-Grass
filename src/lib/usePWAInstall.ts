import { useCallback, useSyncExternalStore } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/** True when the game was opened from its own icon rather than in a browser tab. */
export function isRunningInstalled(): boolean {
  return (
    typeof window !== 'undefined' &&
    (window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true)
  );
}

// The browser offers installing once, soon after the page opens, so the offer is kept here for
// whichever screen shows an install button later.
let offer: BeforeInstallPromptEvent | null = null;
let installed = isRunningInstalled();
const listeners = new Set<() => void>();

function changed() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    offer = e as BeforeInstallPromptEvent;
    changed();
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    offer = null;
    changed();
  });
}

// iPhones and iPads have no install offer, only a menu item. An iPad calls itself a Mac.
export const isIOS =
  typeof navigator !== 'undefined' &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));

export function usePWAInstall() {
  const currentOffer = useSyncExternalStore(subscribe, () => offer);
  const isInstalled = useSyncExternalStore(subscribe, () => installed);

  const promptInstall = useCallback(async () => {
    if (!offer) return;
    const current = offer;
    await current.prompt();
    await current.userChoice;
    // The browser lets each offer be used once.
    offer = null;
    changed();
  }, []);

  return {
    canInstall: Boolean(currentOffer) && !isInstalled,
    isIOS: isIOS && !isInstalled,
    isInstalled,
    promptInstall,
  };
}
