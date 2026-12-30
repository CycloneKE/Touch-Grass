import { useState } from 'react';
import { Flag, X } from './icons';

interface ReportQuestionModalProps {
  open: boolean;
  questionId: string;
  format: string;
  promptText: string;
  source: 'tv_host' | 'pass_and_play' | 'phone';
  roomCode?: string;
  onClose: () => void;
  onReported: () => void;
}

const PRESET_REASONS = [
  'Inaccurate answer or fact',
  'Copyright or song lyrics concern',
  'Offensive or culturally insensitive',
  'Wrong Sheng or Swahili translation',
  'Other',
];

export function ReportQuestionModal({
  open,
  questionId,
  format,
  promptText,
  source,
  roomCode,
  onClose,
  onReported,
}: ReportQuestionModalProps) {
  const [selectedReason, setSelectedReason] = useState(PRESET_REASONS[0]);
  const [customNote, setCustomNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const reasonText =
      selectedReason === 'Other'
        ? customNote.trim() || 'Other issue'
        : customNote.trim()
        ? `${selectedReason}: ${customNote.trim()}`
        : selectedReason;

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId,
          format,
          promptText,
          reason: reasonText,
          source,
          roomCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit report.');
      setCustomNote('');
      onReported();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to log report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-q-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-panel rounded-2xl p-6 space-y-4 text-fg"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-accent">
            <Flag className="w-4 h-4" />
            <h2 id="report-q-title" className="text-base font-display">
              Report this question
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-muted hover:text-fg"
            aria-label="Close report dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-muted line-clamp-2 bg-well p-3 rounded-xl border border-fg/10">
          [{questionId}] {promptText}
        </p>

        <div className="space-y-2">
          {PRESET_REASONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setSelectedReason(r)}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-colors ${
                selectedReason === r
                  ? 'bg-pick border-accent text-fg'
                  : 'bg-well border-fg/10 text-muted'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        <input
          type="text"
          maxLength={160}
          value={customNote}
          onChange={(e) => setCustomNote(e.target.value)}
          placeholder="Optional details for our reviewers..."
          className="w-full min-h-[42px] px-3.5 rounded-xl bg-well border border-fg/15 text-xs text-fg"
        />

        {error && <p className="text-xs text-bad">{error}</p>}

        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] rounded-xl bg-well border border-fg/15 text-xs font-semibold text-muted"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 min-h-[44px] rounded-xl bg-tomato text-paper text-xs font-bold hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? 'Sending...' : 'Submit Report'}
          </button>
        </div>
      </form>
    </div>
  );
}
