/**
 * Which animal this browser's player chose, if any.
 *
 * The lion used to be saved for everyone who did not choose, so a saved lion only counts when
 * it was tapped. Without a choice, the room hands out an animal nobody else has yet.
 */
const AVATAR_KEY = 'tg_avatar';
/** The last animal the player tapped. Signing in also writes AVATAR_KEY, but never this one. */
const CHOSEN_KEY = 'tg_avatar_chosen';
const OLD_DEFAULT = 'simba';

export function loadChosenEmblem(): string | null {
  try {
    const saved = window.localStorage.getItem(AVATAR_KEY);
    if (!saved) return null;
    if (saved === OLD_DEFAULT && window.localStorage.getItem(CHOSEN_KEY) !== OLD_DEFAULT) return null;
    return saved;
  } catch {
    return null;
  }
}

/** Call only when the player picked this animal themselves. */
export function saveChosenEmblem(avatarId: string): void {
  try {
    window.localStorage.setItem(AVATAR_KEY, avatarId);
    window.localStorage.setItem(CHOSEN_KEY, avatarId);
  } catch {
    // Private mode: the choice still counts for this game.
  }
}
