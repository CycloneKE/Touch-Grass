import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw } from '../icons';
import type { FlaggedQuestion } from '../../shared/questionRating';
import { FORMAT_META, TIER_LABELS } from '../../shared/types';

interface RatingsReport {
  answers: number;
  ratedQuestions: number;
  flagged: FlaggedQuestion[];
}

/** Questions that players' answers say a person should look at. */
export function QuestionRatingsPanel({ token, onUnauthorized }: { token: string; onUnauthorized: () => void }) {
  const [report, setReport] = useState<RatingsReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  // Kept in a ref so a new callback from the parent doesn't trigger a reload.
  const onUnauthorizedRef = useRef(onUnauthorized);
  onUnauthorizedRef.current = onUnauthorized;

  const request = useCallback(
    async (path: string, body?: object) => {
      setError(null);
      try {
        const res = await fetch(`/api/admin/question-ratings${path}`, {
          method: body ? 'POST' : 'GET',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: body && JSON.stringify(body),
        });
        if (res.status === 401) {
          onUnauthorizedRef.current();
          return;
        }
        if (!res.ok) throw new Error();
        setReport(await res.json());
      } catch {
        setError(body ? 'Could not save that. Try again.' : 'Could not load the question totals.');
      }
    },
    [token]
  );

  useEffect(() => {
    void request('');
  }, [request]);

  async function markChecked(id: string, corrected: boolean) {
    setBusyId(id);
    await request(`/${encodeURIComponent(id)}/checked`, { corrected });
    setBusyId(null);
  }

  const toCheck = report?.flagged.filter((q) => q.flag === 'check_answer') ?? [];
  const mismarked = report?.flagged.filter((q) => q.flag !== 'check_answer') ?? [];

  const row = (q: FlaggedQuestion) => (
    <div key={q.id} className="px-4 py-3 bg-panel border-b border-fg/8 last:border-b-0 space-y-2">
      <div>
        <p className="font-semibold text-fg">{q.question}</p>
        <p className="text-sm text-muted">Answer in the game: {q.answer}</p>
        <p className="text-xs text-muted">
          {FORMAT_META[q.format].label} · {q.right} of {q.answers} right, over {q.games} {q.games === 1 ? 'game' : 'games'} · marked{' '}
          {TIER_LABELS[q.markedAs].en.toLowerCase()}
          {q.flag === 'harder_than_marked' && ', players find it hard'}
          {q.flag === 'easier_than_marked' && ', players find it easy'} · {q.id}
        </p>
      </div>
      {q.flag === 'check_answer' && (
        <div className="flex flex-wrap gap-2">
          {[
            { label: 'Answer is right', corrected: false },
            { label: 'I corrected it', corrected: true },
          ].map((b) => (
            <button
              key={b.label}
              type="button"
              disabled={busyId === q.id}
              onClick={() => void markChecked(q.id, b.corrected)}
              className="min-h-[36px] px-3 rounded-lg bg-well border border-fg/15 text-xs font-semibold text-fg hover:border-accent/60 disabled:opacity-50"
            >
              {b.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-fg">Answers to check</h2>
          <p className="text-sm text-muted max-w-2xl">
            Fewer players get these right than would by guessing. The answer may be wrong, or it may be a good
            trick. The game never changes or removes a question by itself.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void request('')}
          className="min-h-[40px] px-3 rounded-xl bg-panel text-xs font-semibold text-fg flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {error && <p className="text-sm text-bad">{error}</p>}
      {!report ? (
        !error && <p className="text-sm text-muted">Loading question totals...</p>
      ) : (
        <>
          <p className="text-sm text-muted">
            {report.answers.toLocaleString('en-KE')} {report.answers === 1 ? 'answer' : 'answers'} so far, on{' '}
            {report.ratedQuestions.toLocaleString('en-KE')} {report.ratedQuestions === 1 ? 'question' : 'questions'}.
          </p>
          {toCheck.length > 0 ? (
            <div className="rounded-2xl border border-fg/10 overflow-hidden">{toCheck.map(row)}</div>
          ) : (
            <p className="p-6 rounded-2xl bg-panel text-sm text-muted">
              Nothing to check yet. A question needs at least 20 answers before it can appear here.
            </p>
          )}
          {mismarked.length > 0 && (
            <div className="pt-4 space-y-3">
              <div>
                <h2 className="text-lg font-bold text-fg">Harder or easier than marked</h2>
                <p className="text-sm text-muted max-w-2xl">
                  For your information. The game already treats these the way players find them.
                </p>
              </div>
              <div className="rounded-2xl border border-fg/10 overflow-hidden">{mismarked.map(row)}</div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
