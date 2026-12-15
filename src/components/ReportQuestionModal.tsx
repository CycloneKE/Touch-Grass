import { useState } from 'react';
import { Flag, X } from 'lucide-react';

interface ReportQuestionModalProps {
  open: boolean;
  questionId: string;
  format: string;
  promptText: string;
  source: 'tv_host' | 'pass_and_play';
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
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-q-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-[#201d1a] border border-[#f6f2ea]/15 rounded-2xl p-6 space-y-4 text-[#f6f2ea]"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[#e09f3e]">
            <Flag className="w-4 h-4" />
            <h2 id="report-q-title" className="text-base font-bold font-display">
              Report this question
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#a89f91] hover:text-[#f6f2ea]"
            aria-label="Close report dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[#a89f91] line-clamp-2 bg-[#13110f] p-3 rounded-xl border border-[#f6f2ea]/10">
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
                  ? 'bg-[#e09f3e]/15 border-[#e09f3e] text-[#f6f2ea]'
                  : 'bg-[#13110f] border-[#f6f2ea]/10 text-[#a89f91]'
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
          className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs text-[#f6f2ea]"
        />

        {error && <p className="text-xs text-[#c83e37]">{error}</p>}

        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs font-semibold text-[#a89f91]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 min-h-[44px] rounded-xl bg-[#c83e37] text-[#f6f2ea] text-xs font-bold hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? 'Sending...' : 'Submit Report'}
          </button>
        </div>
      </form>
    </div>
  );
}
