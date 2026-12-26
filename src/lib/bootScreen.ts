/**
 * The loading screen is written in index.html, so that it shows before any of this code has
 * downloaded. The app's only job is to take it away.
 */

/** Lights up the whole logo for one last hop, then fades the loading screen out and removes it. */
export function finishBootScreen() {
  const boot = document.getElementById('boot');
  if (!boot || boot.classList.contains('boot-done')) return;

  // Lets the TV remote and screen readers move to the page underneath straight away.
  boot.removeAttribute('data-tv-scope');
  boot.setAttribute('aria-hidden', 'true');
  boot.classList.add('boot-done');

  window.setTimeout(() => boot.remove(), 560);
}

/** Settles when the lettering is in, or when it cannot be fetched. */
export async function fontsLoaded(): Promise<void> {
  const sheet = document.getElementById('font-sheet') as HTMLLinkElement | null;
  // index.html switches the sheet from "print" to "all" when it arrives.
  if (sheet && sheet.media !== 'all') {
    await new Promise<void>((resolve) => {
      sheet.addEventListener('load', () => resolve(), { once: true });
      sheet.addEventListener('error', () => resolve(), { once: true });
    });
  }
  await document.fonts?.ready;
}
