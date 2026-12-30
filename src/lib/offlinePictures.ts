import { PLACE_PHOTOS_LIST } from '../shared/placePhotos';
import { REFERENCE_PHOTOS } from '../shared/referencePhotos';
import { clearOldOfflinePacks, keepOfflineSet } from './questions';
import { isRunningInstalled } from './usePWAInstall';

/**
 * Saves a small set of questions and the small copy of every question picture (about 2.6 MB in all)
 * once the game is installed, so that it can be played without internet. Someone who only opened a link pays for none of
 * it. The service worker does the storing: see runtimeCaching in vite.config.ts.
 */

/** The first address in a srcset is the smallest copy. */
const SMALL_COPIES = [...PLACE_PHOTOS_LIST, ...Object.values(REFERENCE_PHOTOS)].map(
  (photo) => photo.webpSrcSet.split(' ')[0]
);

let saving = false;

async function savePictures(): Promise<void> {
  if (saving || !navigator.onLine || !('serviceWorker' in navigator) || !('caches' in window)) return;
  saving = true;
  try {
    await keepOfflineSet();
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise((resolve) =>
        navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true })
      );
    }
    // Asks the browser not to clear the game when the phone runs short of space.
    void navigator.storage?.persist?.().catch(() => false);
    // One at a time, so a game being played on a slow connection still gets its share.
    for (const url of SMALL_COPIES) {
      if (!(await caches.match(url))) await fetch(url);
    }
  } catch {
    // The connection dropped. The rest are fetched when it returns, or the next time the game opens.
  } finally {
    saving = false;
  }
}

export function startOfflinePictures(): void {
  clearOldOfflinePacks();
  const saveIfInstalled = () => {
    if (isRunningInstalled()) void savePictures();
  };
  window.addEventListener('appinstalled', () => void savePictures());
  window.addEventListener('online', saveIfInstalled);
  // The first screen goes first.
  window.setTimeout(saveIfInstalled, 4000);
}
