/**
 * Carries a host's own questions from the phone they are written on to the TV that shows the QR
 * code. Both know one long random id, which is the only way in. Kept in memory for a few hours:
 * the questions are saved with the event, not here.
 */
import type { OwnCategory } from '../shared/ownQuestions.ts';

export interface OwnDraft {
  /** Goes up with every change, also across a server restart, so a screen can tell what is new. */
  version: number;
  category: OwnCategory | null;
}

export const OWN_DRAFT_ID = /^[a-f0-9]{32}$/;
const KEEP_MS = 6 * 60 * 60 * 1000;
const MAX_DRAFTS = 1000;

export class OwnDraftStore {
  private drafts = new Map<string, OwnDraft>();

  public get(id: string, now = Date.now()): OwnDraft {
    const draft = this.drafts.get(id);
    return draft && now - draft.version < KEEP_MS ? draft : { version: 0, category: null };
  }

  public put(id: string, category: OwnCategory | null, now = Date.now()): OwnDraft {
    const version = Math.max(now, (this.drafts.get(id)?.version ?? 0) + 1);
    const draft = { version, category };
    // Re-adding moves it to the end, so the first one is always the least recently changed.
    this.drafts.delete(id);
    this.drafts.set(id, draft);
    for (const [oldId, old] of this.drafts) {
      if (this.drafts.size <= MAX_DRAFTS && now - old.version < KEEP_MS) break;
      this.drafts.delete(oldId);
    }
    return draft;
  }
}
