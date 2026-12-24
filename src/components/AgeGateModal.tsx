import { ShieldAlert } from './icons';

interface AgeGateModalProps {
  open: boolean;
  contextLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function AgeGateModal({
  open,
  contextLabel,
  onConfirm,
  onCancel,
}: AgeGateModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="age-gate-title"
    >
      <div className="w-full max-w-md bg-panel rounded-2xl p-6 space-y-5 text-fg">
        <div className="flex items-center gap-2.5 text-accent">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <span className="text-xs font-semibold">18+ Confirmation</span>
        </div>

        <div className="space-y-2">
          <h2 id="age-gate-title" className="text-xl font-display">
            All players are 18+
          </h2>
          <p className="text-sm text-muted leading-relaxed">
            You selected <span className="text-fg font-semibold">{contextLabel}</span>, which
            includes bold party banter and adult relationship prompts. Please confirm that everyone
            playing in this room is 18 years or older.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            data-tv-close
            onClick={onCancel}
            className="flex-1 min-h-[46px] px-4 rounded-xl bg-well border border-fg/15 text-sm font-semibold text-muted hover:text-fg"
          >
            Keep It Standard
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 min-h-[46px] px-4 rounded-xl bg-gold text-ink text-sm font-bold hover:bg-gold-hi"
          >
            All players are 18+
          </button>
        </div>
      </div>
    </div>
  );
}
