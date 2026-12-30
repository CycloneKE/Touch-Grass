import { registerSW } from 'virtual:pwa-register';

/**
 * Moves people to a new version of the game without reloading the page under someone who is playing.
 *
 * The browser downloads a new version in the background. It takes over at once if the page has only
 * just opened and nobody has touched it, otherwise the next time the player is on the home page.
 * Failing both, the browser itself switches once every window of the game has been closed.
 */

let install: (() => void) | null = null;
let touched = false;

/** Screens that other people's phones can be driving, so an untouched screen may still be in use. */
const RUN_FROM_ELSEWHERE = /^\/(host|moderate)\/|^\/brackets/;

export function startAppUpdates(): void {
  for (const type of ['pointerdown', 'keydown']) {
    window.addEventListener(type, () => (touched = true), { once: true, capture: true });
  }
  // Tells the next version's service worker that this one will ask for it: see public/sw-handover.js.
  void window.caches?.open('updates-between-games').catch(() => {});
  const activate = registerSW({
    immediate: true,
    onNeedRefresh: () => {
      // Tells the waiting version to take over. The page reloads itself when it has.
      install = () => void activate();
      if (!touched && !RUN_FROM_ELSEWHERE.test(window.location.pathname)) updateBetweenGames();
    },
  });
}

/** Call when no game is being played. Does nothing if there is no new version waiting. */
export function updateBetweenGames(): void {
  install?.();
  install = null;
}
