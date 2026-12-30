import { useEffect } from 'react';
import { RECENT_PROMPT_MEMORY } from '../shared/dealing';

/**
 * The questions this device has shown lately, oldest first, so the same people do not meet
 * one again soon. Kept in this browser. A phone that joins a room sends the list along, and
 * the server forgets it with the room.
 */
const RECENT_KEY = 'tg_recent_prompts_v1';

export function loadRecentPromptIds(): string[] {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(RECENT_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function rememberPromptIds(ids: string[]): void {
  try {
    const older = loadRecentPromptIds().filter((id) => !ids.includes(id));
    window.localStorage.setItem(RECENT_KEY, JSON.stringify([...older, ...ids].slice(-RECENT_PROMPT_MEMORY)));
  } catch {
    // Private browsing or a full disk: repeat protection is a nicety, never required.
  }
}

/** Remembers a question once it is on this device's screen. */
export function useRememberShown(id: string | null | undefined, partnerId?: string | null): void {
  useEffect(() => {
    if (id) rememberPromptIds(partnerId ? [id, partnerId] : [id]);
  }, [id, partnerId]);
}
