import {
  addResult,
  flagQuestion,
  freshTotals,
  joinTotals,
  readTotals,
  type FlaggedQuestion,
  type QuestionTotals,
  type RoundResult,
} from '../shared/questionRating.ts';
import type { PromptItem } from '../shared/types.ts';

export interface RatingsDatabase {
  /** Null when the database cannot be read. */
  loadQuestionTotals(): Promise<unknown[] | null>;
  /** False when nothing was saved. */
  saveQuestionTotals(rows: QuestionTotals[]): Promise<boolean>;
}

/**
 * What the game has learned about its questions. Only totals: no names, devices, room codes
 * or times are ever passed in here.
 */
export class QuestionRatings {
  private totals = new Map<string, QuestionTotals>();
  private unsaved = new Set<string>();
  private loaded = false;
  private busy: Promise<void> | null = null;

  constructor(private readonly db: RatingsDatabase) {}

  public get = (id: string): QuestionTotals | undefined => this.totals.get(id);

  public record(result: RoundResult, roomLevel: number): void {
    this.totals.set(result.prompt.id, addResult(this.get(result.prompt.id), result, roomLevel));
    this.unsaved.add(result.prompt.id);
  }

  /**
   * Saves what is new. Totals are first read from the database, and nothing is written until
   * that has worked, so a bad start can never replace real totals with empty ones.
   */
  public sync(): Promise<void> {
    this.busy ??= this.run().finally(() => { this.busy = null; });
    return this.busy;
  }

  private async run(): Promise<void> {
    if (!this.loaded) {
      const rows = await this.db.loadQuestionTotals();
      if (!rows) return;
      for (const raw of rows) {
        const stored = readTotals(raw);
        if (!stored) continue;
        const here = this.totals.get(stored.id);
        this.totals.set(stored.id, here ? joinTotals(stored, here) : stored);
      }
      this.loaded = true;
    }
    const ids = [...this.unsaved];
    if (ids.length === 0) return;
    this.unsaved.clear();
    const saved = await this.db.saveQuestionTotals(ids.map((id) => this.totals.get(id)!));
    if (!saved) for (const id of ids) this.unsaved.add(id);
  }

  /** Starts a question again, for example after its answer was corrected. */
  public reset(prompt: PromptItem): void {
    this.totals.set(prompt.id, freshTotals(prompt));
    this.unsaved.add(prompt.id);
  }

  /** Somebody checked the answer and it is right, so the question is just a hard one. */
  public markRight(id: string): void {
    const totals = this.totals.get(id);
    if (!totals) return;
    this.totals.set(id, { ...totals, checked: true });
    this.unsaved.add(id);
  }

  public report(prompts: PromptItem[]): { answers: number; ratedQuestions: number; flagged: FlaggedQuestion[] } {
    const flagged: FlaggedQuestion[] = [];
    let answers = 0;
    let ratedQuestions = 0;
    for (const item of prompts) {
      const t = this.totals.get(item.id);
      if (!t || t.answers === 0) continue;
      answers += t.answers;
      ratedQuestions += 1;
      const flag = flagQuestion(item, t);
      if (!flag) continue;
      flagged.push({
        id: item.id, flag, format: item.format, question: item.englishPrompt || item.prompt, answer: item.answer,
        markedAs: item.tier, answers: t.answers, right: t.right, games: t.games,
      });
    }
    const first = (f: FlaggedQuestion) => (f.flag === 'check_answer' ? 0 : 1);
    flagged.sort((a, b) => first(a) - first(b) || b.answers - a.answers);
    return { answers, ratedQuestions, flagged };
  }
}
