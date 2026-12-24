import { ShieldAlert } from 'lucide-react';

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
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="age-gate-title"
    >
      <div className="w-full max-w-md bg-[#201d1a] border border-[#e09f3e]/40 rounded-2xl p-6 space-y-5 text-[#f6f2ea]">
        <div className="flex items-center gap-2.5 text-[#e09f3e]">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <span className="text-xs font-semibold uppercase tracking-wider">18+ Confirmation</span>
        </div>

        <div className="space-y-2">
          <h2 id="age-gate-title" className="text-xl font-bold font-display">
            All players are 18+
          </h2>
          <p className="text-sm text-[#a89f91] leading-relaxed">
            You selected <span className="text-[#f6f2ea] font-semibold">{contextLabel}</span>, which
            includes bold party banter and adult relationship prompts. Please confirm that everyone
            playing in this room is 18 years or older.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            data-tv-close
            onClick={onCancel}
            className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-sm font-semibold text-[#a89f91] hover:text-[#f6f2ea]"
          >
            Keep It Standard
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#e09f3e] text-[#13110f] text-sm font-bold hover:bg-[#ebb156]"
          >
            All players are 18+
          </button>
        </div>
      </div>
    </div>
  );
}
