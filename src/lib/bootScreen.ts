/**
 * The loading screen is written in index.html, so that it shows before any of this code has
 * downloaded. The app's only job is to take it away.
 */

/** Rolls the bottle top to the end of its line, fades the loading screen out and removes it. */
export function finishBootScreen() {
  const boot = document.getElementById('boot');
  if (!boot || boot.classList.contains('boot-done')) return;

  // Lets the TV remote and screen readers move to the page underneath straight away.
  boot.removeAttribute('data-tv-scope');
  boot.setAttribute('aria-hidden', 'true');
  boot.classList.add('boot-done');

  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const run = (selector: string, end: string) => {
      const el = boot.querySelector(selector);
      if (!el?.animate) return;
      const from = getComputedStyle(el).transform;
      el.animate([{ transform: from }, { transform: end }], { duration: 260, easing: 'ease-out', fill: 'forwards' });
    };
    run('.boot-top', 'translateX(calc(var(--top) * 5))');
    run('.boot-trail', 'translateX(calc(var(--top) * 5.5))');
  }

  window.setTimeout(() => boot.remove(), 400);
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
