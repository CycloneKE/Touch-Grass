/**
 * TV remote navigation for every page.
 *
 * TV browsers handle the remote in one of two ways, and a web page cannot choose:
 *
 *   1. The arrows reach the page as key presses. Each press jumps the highlight
 *      to the next button or field, and OK presses it.
 *   2. The browser draws its own pointer and the arrows slide it about. The page
 *      only learns where the pointer is. Here the highlight snaps to the button
 *      nearest the pointer, and OK presses the highlighted button even when the
 *      pointer is beside it. When a new screen appears its main button is
 *      highlighted, and OK presses that without the pointer moving at all.
 *
 * Marks for page authors:
 *   data-tv-primary  the button a screen starts on
 *   data-tv-scope    a full-screen layer that keeps the highlight inside it
 *   data-tv-close    what Back presses in a dialog (otherwise its Close button)
 *
 * The rules themselves are in tvControls.ts, where they are tested.
 */
import '../tvRemote.css';
import {
  DpadPointerDetector,
  directionForKey,
  isBackKey,
  isTvUserAgent,
  pickNearestToPoint,
  pickSpatialTarget,
  type TvDirection,
  type TvKeyInfo,
} from './tvControls';

const FOCUSABLE = [
  'button:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'a[href]',
  '[data-tv-focusable]',
].join(', ');
const PRIMARY = '[data-tv-primary]:not([disabled])';
const DIALOG = '[role="dialog"][aria-modal="true"]';
const CLOSE = '[data-tv-close], button[aria-label^="Close"]';
/** Shortest time between a highlight appearing by itself and OK pressing it. */
const SETTLE_MS = 600;

let holdUntil = 0;

/** Ignore OK for a while, so a press meant for the last screen cannot act on this one. */
export function holdPresses(ms: number): void {
  holdUntil = Date.now() + ms;
}

export function isDialogOpen(): boolean {
  return document.querySelector(DIALOG) !== null;
}

/** Focus an element with the highlight showing, and keep it on screen. */
export function focusForRemote(el: HTMLElement | null | undefined): void {
  if (!el) return;
  // focusVisible is not honoured by every browser; the others ignore it.
  el.focus({ preventScroll: true, focusVisible: true } as FocusOptions);
  const r = el.getBoundingClientRect();
  const offScreen = r.top < 0 || r.bottom > window.innerHeight;
  el.scrollIntoView({ block: offScreen ? 'center' : 'nearest', inline: 'nearest' });
}

function isField(el: Element | null): boolean {
  return el !== null && ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);
}

function isShown(el: HTMLElement): boolean {
  if (el.closest('[aria-hidden="true"]')) return false;
  const r = el.getBoundingClientRect();
  return r.width > 2 && r.height > 2 && getComputedStyle(el).visibility !== 'hidden';
}

/** The layer in use: the open dialog, else a full-screen layer, else the page. */
function currentScope(): HTMLElement {
  const layers = document.querySelectorAll<HTMLElement>(`${DIALOG}, [data-tv-scope]`);
  return layers.length > 0 ? layers[layers.length - 1] : document.body;
}

function targetsIn(scope: HTMLElement): HTMLElement[] {
  return Array.from(scope.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(isShown);
}

/** Where the highlight starts when a page or dialog opens. */
function startingTarget(scope: HTMLElement): HTMLElement | null {
  const primary = Array.from(scope.querySelectorAll<HTMLElement>(PRIMARY)).find(isShown);
  if (primary) return primary;
  const all = targetsIn(scope);
  // Prefer a real choice over a text box, a Close button or the top bar.
  const choices = all.filter((el) => !isField(el) && !el.matches(CLOSE));
  const content = choices.filter((el) => !el.closest('header, nav'));
  // An option that is already chosen is the safest start: a stray OK changes nothing.
  const chosen = content.find((el) => el.getAttribute('aria-pressed') === 'true');
  return chosen ?? content[0] ?? choices[0] ?? all[0] ?? null;
}

/** Part of a bar that stays put while the page scrolls. */
function isPinned(el: HTMLElement): boolean {
  for (let node: HTMLElement | null = el; node && node !== document.body; node = node.parentElement) {
    const position = getComputedStyle(node).position;
    if (position === 'fixed' || position === 'sticky') return true;
  }
  return false;
}

/** On screen and not covered by something else, such as the round intro card. */
function isReachable(el: HTMLElement): boolean {
  const r = el.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) return false;
  const top = document.elementFromPoint(x, y);
  return top !== null && (el.contains(top) || top.contains(el));
}

function keyInfo(e: KeyboardEvent): TvKeyInfo {
  const target = e.target instanceof HTMLElement ? e.target : null;
  return {
    key: e.key,
    repeat: e.repeat,
    ctrlKey: e.ctrlKey,
    metaKey: e.metaKey,
    altKey: e.altKey,
    targetTag: target?.tagName ?? '',
    targetEditable: Boolean(target?.isContentEditable),
  };
}

/** True when left or right has no more text to move through (or it is a tick box). */
function isAtTextEdge(input: HTMLInputElement, key: string): boolean {
  if (key !== 'ArrowLeft' && key !== 'ArrowRight') return false;
  let start: number | null = null;
  let end: number | null = null;
  try {
    start = input.selectionStart;
    end = input.selectionEnd;
  } catch {
    // Some field types have no text cursor.
  }
  if (start === null) return true;
  return start === end && start === (key === 'ArrowLeft' ? 0 : input.value.length);
}

/** Choose the next or previous option, telling React as if the host had picked it. */
function stepSelect(select: HTMLSelectElement, step: 1 | -1): void {
  let i = select.selectedIndex + step;
  while (select.options[i]?.disabled) i += step;
  if (!select.options[i]) return;
  select.selectedIndex = i;
  select.dispatchEvent(new Event('change', { bubbles: true }));
}

/** "?tv=1" marks a TV whose browser does not say it is one; "?tv=0" switches this off. */
function readTvSetting(): boolean {
  const asked = new URLSearchParams(window.location.search).get('tv');
  try {
    if (asked === '1' || asked === '0') window.sessionStorage.setItem('tg_tv', asked);
    const saved = asked ?? window.sessionStorage.getItem('tg_tv');
    if (saved === '1' || saved === '0') return saved === '1';
  } catch {
    // Storage can be blocked; the address and browser name still work.
    if (asked === '1' || asked === '0') return asked === '1';
  }
  return isTvUserAgent(navigator.userAgent);
}

/** Start listening. Returns the function that stops it. */
export function startRemoteNavigation(): () => void {
  const isTv = readTvSetting();
  const detector = new DpadPointerDetector();

  let usingArrows = false;
  let usingPointer = false;
  let current: HTMLElement | null = null;
  let currentRect: DOMRect | null = null;
  let scope: HTMLElement = document.body;
  /** What was highlighted under each dialog, to return to when it closes. */
  let beforeDialog: HTMLElement | null = null;
  /** True when the highlight was put there by the page, not by moving the pointer. */
  let placedByPage = false;
  let placedAt = 0;
  let lastArrowAt = 0;
  let pointer: { x: number; y: number } | null = null;
  let editing: HTMLSelectElement | null = null;
  /** The browser's own dropdown list is open and needs the arrows. */
  let nativeListOpen = false;

  const active = () => isTv || usingArrows || usingPointer;

  const mark = (el: HTMLElement | null, byPage: boolean) => {
    if (current !== el) {
      current?.removeAttribute('data-tv-highlight');
      el?.setAttribute('data-tv-highlight', '');
      placedAt = Date.now();
    }
    current = el;
    currentRect = el?.getBoundingClientRect() ?? currentRect;
    placedByPage = byPage;
    document.documentElement.toggleAttribute('data-tv-remote', active());
  };

  const place = (el: HTMLElement | null) => {
    if (!el) return;
    // Focusing a text box can open the TV's on-screen keyboard, so when a pointer
    // is in use it is only highlighted until the host presses OK.
    if (!(usingPointer && isField(el))) focusForRemote(el);
    mark(el, true);
  };

  const stopEditing = () => {
    editing?.removeAttribute('data-tv-editing');
    editing = null;
  };

  const isUsable = (el: HTMLElement | null): el is HTMLElement =>
    el !== null && el.isConnected && scope.contains(el) && el.matches(FOCUSABLE) && isShown(el);

  /** After the page changes, make sure something sensible is highlighted. */
  const settle = () => {
    if (editing && !editing.isConnected) stopEditing();
    if (!active() || window.location.pathname === '/admin') return;
    const next = currentScope();
    if (next !== scope) {
      const cameFrom = scope;
      if (cameFrom === document.body) beforeDialog = current;
      scope = next;
      const focused = document.activeElement as HTMLElement | null;
      const back = next === document.body ? beforeDialog : null;
      if (isUsable(back)) place(back);
      else if (isUsable(focused)) mark(focused, true);
      else place(startingTarget(scope));
      return;
    }
    if (isUsable(current)) {
      currentRect = current.getBoundingClientRect();
      return;
    }
    // With a pointer over open space, having nothing highlighted is normal.
    if (current === null && usingPointer && !placedByPage) return;
    place(startingTarget(scope));
  };

  const move = (dir: TvDirection): boolean => {
    scope = currentScope();
    const all = targetsIn(scope);
    if (all.length === 0) return false;
    const focused = document.activeElement as HTMLElement | null;
    const from = focused && all.includes(focused) ? focused : isUsable(current) ? current : null;
    if (!from) {
      place(startingTarget(scope));
      return true;
    }
    const others = all.filter((el) => el !== from);
    const pick = (list: HTMLElement[]) => {
      const i = pickSpatialTarget(
        from.getBoundingClientRect(),
        list.map((el) => el.getBoundingClientRect()),
        dir
      );
      return i >= 0 ? list[i] : null;
    };
    let target: HTMLElement | null = null;
    const vertical = dir === 'up' || dir === 'down';
    if (vertical && window.scrollY > 0 && !isPinned(from)) {
      // A bar pinned to the top looks close by, but the content comes first.
      target = pick(others.filter((el) => !isPinned(el)));
    }
    target ??= pick(others);
    // Nothing further that way. Up and down may still scroll the page.
    if (!target) return !vertical;

    if (vertical && scope === document.body) {
      // A long stretch of text or pictures in between: scroll through it, not past it.
      const r = target.getBoundingClientRect();
      const height = window.innerHeight;
      if (r.top > height * 1.5 || r.bottom < -height * 0.5) {
        window.scrollBy({ top: (dir === 'down' ? 0.7 : -0.7) * height });
        return true;
      }
    }
    place(target);
    return true;
  };

  const consume = (e: Event) => {
    e.preventDefault();
    e.stopImmediatePropagation();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.defaultPrevented || window.location.pathname === '/admin') return;

    if (editing) {
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') stepSelect(editing, -1);
      else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') stepSelect(editing, 1);
      else {
        stopEditing();
        if (e.key === 'Tab') return;
      }
      consume(e);
      return;
    }
    if (nativeListOpen) {
      if (e.key === 'Enter' || e.key === 'Escape' || e.key === 'Tab') nativeListOpen = false;
      return;
    }

    const info = keyInfo(e);
    // Left at the start of the text, or right at the end, leaves the box as well.
    const leaving = e.target instanceof HTMLInputElement && isAtTextEdge(e.target, e.key);
    const dir = directionForKey(leaving ? { ...info, targetTag: '' } : info);
    if (dir) {
      const area = e.target instanceof HTMLTextAreaElement ? e.target : null;
      if (area) {
        // Up and down move between lines first, and leave at the first or last one.
        const edge = dir === 'up' ? 0 : area.value.length;
        if (area.selectionStart !== edge) return;
      }
      usingArrows = true;
      lastArrowAt = Date.now();
      if (move(dir)) e.preventDefault();
      return;
    }

    if (e.target instanceof HTMLSelectElement && (e.key === 'Enter' || e.key === ' ')) {
      editing = e.target;
      editing.setAttribute('data-tv-editing', 'true');
      usingArrows = true;
      mark(editing, true);
      consume(e);
      return;
    }

    if (isBackKey(info) && isDialogOpen()) {
      const close = currentScope().querySelector<HTMLElement>(CLOSE);
      if (!close) return;
      consume(e);
      close.click();
    }
  };

  const nearestToPointer = (): HTMLElement | null => {
    if (!pointer) return null;
    const all = targetsIn(currentScope()).filter(isReachable);
    const i = pickNearestToPoint(
      pointer.x,
      pointer.y,
      all.map((el) => el.getBoundingClientRect()),
      window.innerHeight * 0.35
    );
    return i >= 0 ? all[i] : null;
  };

  const followPointer = () => {
    scope = currentScope();
    const el = nearestToPointer();
    const focused = document.activeElement as HTMLElement | null;
    // Leave a text box alone while it is being typed in; otherwise show one highlight only.
    if (focused && focused !== el && focused !== document.body && !isField(focused)) focused.blur();
    mark(el, false);
  };

  let frame = 0;
  const onMouseMove = (e: MouseEvent) => {
    const before = pointer;
    pointer = { x: e.clientX, y: e.clientY };
    // Browsers repeat the last position when the page changes; that is not a movement.
    if (before && before.x === pointer.x && before.y === pointer.y) return;
    // Some TVs send key presses and slide a pointer as well. The keys win.
    if (Date.now() - lastArrowAt < 1000) return;

    if (before) detector.push(pointer.x - before.x, pointer.y - before.y);
    if (isTv || detector.detected) usingPointer = true;
    else if (detector.looksLikeMouse) usingPointer = false;

    if (!usingPointer) {
      if (usingArrows) {
        usingArrows = false;
        mark(null, false);
      } else if (current) {
        mark(null, false);
      }
      return;
    }
    if (!frame) {
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        followPointer();
      });
    }
  };

  /** What OK should press: an element, 'ignore', or null to let the browser handle it. */
  const decidePress = (): HTMLElement | 'ignore' | null => {
    if (frame) {
      window.cancelAnimationFrame(frame);
      frame = 0;
      followPointer();
    }
    scope = currentScope();
    if (!isUsable(current) || !isReachable(current)) return null;
    if (placedByPage) {
      const now = Date.now();
      return now < holdUntil || now - placedAt < SETTLE_MS ? 'ignore' : current;
    }
    // The page changed under the pointer: show the new choice first, press it next time.
    const nearest = nearestToPointer();
    if (nearest !== current) {
      mark(nearest, false);
      return nearest ? 'ignore' : null;
    }
    return current;
  };

  const press = (el: HTMLElement) => {
    if (isField(el)) {
      el.focus();
      if (el instanceof HTMLSelectElement) {
        try {
          el.showPicker?.();
          nativeListOpen = true;
        } catch {
          // Older browsers cannot open the list from here; it still has focus.
        }
      }
      return;
    }
    el.click();
  };

  let decision: HTMLElement | 'ignore' | null | undefined;
  const isRemotePress = (e: MouseEvent) => usingPointer && e.isTrusted && e.button === 0 && e.detail > 0;

  const onMouseDown = (e: MouseEvent) => {
    if (e.target instanceof HTMLSelectElement) nativeListOpen = true;
    if (!isRemotePress(e)) return;
    decision = decidePress();
    const under = (e.target as Element | null)?.closest?.(FOCUSABLE);
    if (decision !== null && decision === under) decision = null;
    // Stops the press from taking the focus away before the click arrives.
    if (decision) consume(e);
  };

  const onClick = (e: MouseEvent) => {
    if (!isRemotePress(e)) return;
    const choice = decision;
    decision = undefined;
    if (!choice) return;
    consume(e);
    if (choice !== 'ignore') press(choice);
  };

  const onFocusIn = (e: FocusEvent) => {
    const el = e.target as HTMLElement | null;
    if (active() && el?.matches?.(FOCUSABLE) && el !== current) mark(el, true);
  };

  const onFocusOut = (e: FocusEvent) => {
    if (e.target === editing) stopEditing();
    if (e.target instanceof HTMLSelectElement) nativeListOpen = false;
  };

  const onChange = () => {
    nativeListOpen = false;
  };

  let settleFrame = 0;
  const observer = new MutationObserver(() => {
    if (settleFrame || !active()) return;
    settleFrame = window.requestAnimationFrame(() => {
      settleFrame = 0;
      settle();
    });
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['disabled', 'data-tv-scope'],
  });

  window.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('mousemove', onMouseMove, true);
  window.addEventListener('mousedown', onMouseDown, true);
  window.addEventListener('click', onClick, true);
  window.addEventListener('change', onChange, true);
  window.addEventListener('focusin', onFocusIn);
  window.addEventListener('focusout', onFocusOut);
  if (isTv) settle();

  return () => {
    observer.disconnect();
    window.cancelAnimationFrame(frame);
    window.cancelAnimationFrame(settleFrame);
    window.removeEventListener('keydown', onKeyDown, true);
    window.removeEventListener('mousemove', onMouseMove, true);
    window.removeEventListener('mousedown', onMouseDown, true);
    window.removeEventListener('click', onClick, true);
    window.removeEventListener('change', onChange, true);
    window.removeEventListener('focusin', onFocusIn);
    window.removeEventListener('focusout', onFocusOut);
    current?.removeAttribute('data-tv-highlight');
    document.documentElement.removeAttribute('data-tv-remote');
  };
}
