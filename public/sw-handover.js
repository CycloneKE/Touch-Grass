/*
 * Runs inside the service worker (see importScripts in vite.config.ts).
 *
 * A new version normally waits until the player is between games (src/lib/appUpdate.ts). Copies of
 * the game from before that existed do not know to ask for it, so for them it takes over at once,
 * as it always did. The app leaves the cache named below as a sign that it knows how to ask.
 */
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.has('updates-between-games').then((knows) => {
      if (!knows) return self.skipWaiting();
    })
  );
});
