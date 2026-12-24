import { useEffect, useState } from 'react';
import { OwnQuestionsEditor } from '../components/OwnQuestionsEditor';
import { readOwnLink, sendOwnLink } from '../lib/ownLink';
import { cleanOwnQuestion, normalizeOwnCategory, type OwnCategory } from '../shared/ownQuestions';

const EMPTY: OwnCategory = { name: '', questions: [] };
const DRAFT_KEY = 'tg_own_draft_v1';

/** What this phone was writing for this link, so a closed browser does not lose it. */
function readDraft(id: string): { category: OwnCategory; sent: boolean } | null {
  try {
    const saved = JSON.parse(window.localStorage.getItem(DRAFT_KEY) ?? 'null');
    if (saved?.id !== id || !Array.isArray(saved.category?.questions)) return null;
    return {
      category: {
        name: String(saved.category.name ?? ''),
        questions: saved.category.questions.map(cleanOwnQuestion),
      },
      sent: saved.sent === true,
    };
  } catch {
    return null;
  }
}

function writeDraft(id: string, category: OwnCategory, sent: boolean) {
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ id, category, sent }));
  } catch {
    // Storage is blocked: the questions are still on the page.
  }
}

/** The phone page behind the QR code on the event screen: write questions, send them to the TV. */
export function WriteQuestionsView({ linkId }: { linkId: string }) {
  const [category, setCategory] = useState<OwnCategory | null>(null);
  const [status, setStatus] = useState<'editing' | 'sending' | 'sent'>('editing');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const draft = readDraft(linkId);
    if (draft && !draft.sent) {
      setCategory(draft.category);
      return;
    }
    readOwnLink(linkId)
      .then((state) => active && setCategory(state.category ?? draft?.category ?? EMPTY))
      .catch((err: Error) => {
        if (!active) return;
        setCategory(draft?.category ?? EMPTY);
        setError(err.message);
      });
    return () => {
      active = false;
    };
  }, [linkId]);

  if (!category) return null;

  const change = (next: OwnCategory) => {
    setCategory(next);
    setStatus('editing');
    setError(null);
    writeDraft(linkId, next, false);
  };

  const send = async () => {
    setStatus('sending');
    setError(null);
    try {
      await sendOwnLink(linkId, normalizeOwnCategory(category));
      writeDraft(linkId, category, true);
      setStatus('sent');
    } catch (err) {
      setError((err as Error).message);
      setStatus('editing');
    }
  };

  const count = category.questions.length;
  return (
    <main className="min-h-dvh max-w-md mx-auto text-fg px-4 py-6">
      <OwnQuestionsEditor
        title="Your own questions"
        value={category}
        onChange={change}
        footer={
          <div className="space-y-3">
            <p className="text-base text-soft leading-snug">
              Only your event uses these questions. They are never shared with other hosts.
            </p>
            {error && <p role="alert" className="text-lg font-bold text-bad">{error}</p>}
            {status === 'sent' && (
              <p role="status" className="text-lg font-bold text-good">
                Sent. Look at the TV. You can still change them here and send again.
              </p>
            )}
            <button
              type="button"
              disabled={count === 0 || status !== 'editing'}
              onClick={send}
              className="w-full min-h-[3.8rem] rounded-xl bg-gold text-ink text-xl font-bold cursor-pointer disabled:opacity-40"
            >
              {status === 'sent'
                ? 'Sent to the TV'
                : status === 'sending'
                  ? 'Sending...'
                  : `Send ${count === 1 ? '1 question' : `${count} questions`} to the TV`}
            </button>
          </div>
        }
      />
    </main>
  );
}
