/**
 * TV remote navigation for every page.
 *
 * TV browsers handle the remote in one of two ways, and a web page cannot choose:
 *
 *   1. The arrows reach the page as key presses. Each press jumps the highlight
 *      to the next button or field, and OK presses it.
 *   2. The browser draws its own pointer and the arrows slide it about. The page
 *      only learns where the pointer is. Here the highlight snaps to the button
 *      beside the pointer. Anywhere else on the screen OK presses the screen's
 *      main button, so the pointer can be left where it is for a whole game.
 *
 * Marks for page authors:
 *   data-tv-primary  the next step on this screen, which OK presses by default.
 *                    Give it a value when one screen moves through several steps:
 *                    the highlight jumps to it each time the value changes.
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
  isUntouchableAndroid,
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
/** The same for remotes that send key presses, where only a double press needs catching. */
const KEY_SETTLE_MS = 350;
/** How close the pointer must be to pick a button, as a share of the screen's height. */
const REACH = 0.12;
/** The same on a screen without a main button, where there is nothing to fall back on. */
const REACH_WITHOUT_PRIMARY = 0.35;
/** Things that answer a click themselves without being a highlight target. */
const HANDLES_CLICKS = 'label, summary, video, audio, iframe, [role="button"], [contenteditable="true"]';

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

/** The next step on this screen, if it has one that can be pressed now. */
function primaryIn(scope: HTMLElement): HTMLElement | null {
  return Array.from(scope.querySelectorAll<HTMLElement>(PRIMARY)).find(isShown) ?? null;
}

/** Where the highlight starts when a page or dialog opens. */
function startingTarget(scope: HTMLElement): HTMLElement | null {
  const primary = primaryIn(scope);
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
  return (
    isTvUserAgent(navigator.userAgent) ||
    isUntouchableAndroid(navigator.userAgent, navigator.maxTouchPoints)
  );
}

/** Start listening. Returns the function that stops it. */
export function startRemoteNavigation(): () => void {
  const isTv = readTvSetting();
  const detector = new DpadPointerDetector();

  let usingArrows = false;
  let usingPointer = false;
  let current: HTMLElement | null = null;
  let scope: HTMLElement = document.body;
  /** The last highlight on the page itself, to return to when a dialog closes. */
  let beforeDialog: HTMLElement | null = null;
  /** True when the highlight was put there by the page, not by moving the pointer. */
  let placedByPage = false;
  let placedAt = 0;
  let lastArrowAt = 0;
  let pointer: { x: number; y: number } | null = null;
  let lastPressWasTouch = false;
  /** Which step the highlight was last moved to: the mark's value, or the button itself. */
  let lastStep: string | HTMLElement | null = null;
  let steppedAt = 0;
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
    // Noted here, not when a dialog opens: a dialog may take the focus at once.
    if (el && !el.closest(DIALOG)) beforeDialog = el;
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

  /** True when the screen has moved on to a new step since the last look. */
  const hasNewStep = (primary: HTMLElement | null): boolean => {
    // Without one (switched off for a moment, say) the last step still stands.
    if (!primary) return false;
    const step = primary.getAttribute('data-tv-primary') || primary;
    const isNew = lastStep !== null && step !== lastStep;
    lastStep = step;
    return isNew;
  };

  /** After the page changes, make sure something sensible is highlighted. */
  const settle = () => {
    if (editing && !editing.isConnected) stopEditing();
    if (!active() || window.location.pathname === '/admin') return;
    const next = currentScope();
    if (next !== scope) {
      scope = next;
      hasNewStep(primaryIn(scope));
      const focused = document.activeElement as HTMLElement | null;
      const back = next === document.body ? beforeDialog : null;
      if (isUsable(back)) place(back);
      else if (isUsable(focused)) mark(focused, true);
      else place(startingTarget(scope));
      return;
    }
    const primary = primaryIn(scope);
    if (hasNewStep(primary) && !isField(document.activeElement)) {
      steppedAt = Date.now();
      place(primary);
      return;
    }
    if (isUsable(current)) return;
    // With a pointer over open space and no main button, nothing is highlighted.
    if (current === null && usingPointer && !placedByPage && !primary) return;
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

    if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const onNothing = e.target === document.body || e.target === document.documentElement;
      const primary = onNothing ? primaryIn(currentScope()) : null;
      const now = Date.now();
      // A held or doubled OK must not run on through the next step as well.
      const tooSoon = e.repeat || now < holdUntil || now - steppedAt < KEY_SETTLE_MS;
      if (primary) {
        usingArrows = true;
        consume(e);
        place(primary);
        if (!tooSoon) press(primary);
        return;
      }
      if (tooSoon && active() && e.target === current && !isField(current)) {
        consume(e);
        return;
      }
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

  /** What OK should press with the pointer where it is: a button beside it, else the next step. */
  const pointerTarget = (): HTMLElement | null => {
    const primary = primaryIn(currentScope());
    if (!pointer) return primary;
    const all = targetsIn(currentScope()).filter(isReachable);
    const i = pickNearestToPoint(
      pointer.x,
      pointer.y,
      all.map((el) => el.getBoundingClientRect()),
      window.innerHeight * (primary ? REACH : REACH_WITHOUT_PRIMARY)
    );
    return i >= 0 ? all[i] : primary;
  };

  const followPointer = () => {
    scope = currentScope();
    const el = pointerTarget();
    const focused = document.activeElement as HTMLElement | null;
    // Leave a text box alone while it is being typed in; otherwise show one highlight only.
    if (focused && focused !== el && focused !== document.body && !isField(focused)) focused.blur();
    // A pointer still drifting as the screen changes does not make it a deliberate choice.
    mark(el, placedByPage && el === current);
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
    if (!isUsable(current)) return null;
    const now = Date.now();
    if (!isReachable(current)) {
      if (current !== primaryIn(scope)) return null;
      // Scrolled out of view: bring it back, so nothing is pressed unseen.
      focusForRemote(current);
      return 'ignore';
    }
    if (now < holdUntil) return 'ignore';
    if (placedByPage) return now - placedAt < SETTLE_MS ? 'ignore' : current;
    // The page changed under the pointer: show the new choice first, press it next time.
    const target = pointerTarget();
    if (target !== current) {
      mark(target, false);
      return target ? 'ignore' : null;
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

  /**
   * A press on empty space from something that has never moved like a hand: most
   * likely a TV that does not say it is one, with its pointer left where it was.
   */
  const isUnknownRemote = (e: MouseEvent): boolean => {
    if (usingPointer || !e.isTrusted || e.button !== 0 || window.location.pathname === '/admin') return false;
    if (!isTv && (detector.movedByHand || lastPressWasTouch)) return false;
    const el = e.target as Element | null;
    if (!isTv && el?.closest?.(`${FOCUSABLE}, ${HANDLES_CLICKS}`)) return false;
    return primaryIn(currentScope()) !== null;
  };

  const onPointerDown = (e: PointerEvent) => {
    lastPressWasTouch = e.pointerType === 'touch';
  };

  const onMouseDown = (e: MouseEvent) => {
    if (e.target instanceof HTMLSelectElement) nativeListOpen = true;
    if (isUnknownRemote(e)) {
      usingPointer = true;
      pointer = { x: e.clientX, y: e.clientY };
      followPointer();
    }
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
    attributeFilter: ['disabled', 'data-tv-scope', 'data-tv-primary'],
  });

  window.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('mousemove', onMouseMove, true);
  window.addEventListener('pointerdown', onPointerDown, true);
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
    window.removeEventListener('pointerdown', onPointerDown, true);
    window.removeEventListener('mousedown', onMouseDown, true);
    window.removeEventListener('click', onClick, true);
    window.removeEventListener('change', onChange, true);
    window.removeEventListener('focusin', onFocusIn);
    window.removeEventListener('focusout', onFocusOut);
    current?.removeAttribute('data-tv-highlight');
    document.documentElement.removeAttribute('data-tv-remote');
  };
}
