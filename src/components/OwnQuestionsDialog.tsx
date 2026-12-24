import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { OwnQuestionsEditor } from './OwnQuestionsEditor';
import { ownLinkUrl } from '../lib/ownLink';
import { normalizeOwnCategory, type OwnCategory } from '../shared/ownQuestions';

interface OwnQuestionsDialogProps {
  linkId: string;
  value: OwnCategory | null;
  onChange: (next: OwnCategory | null) => void;
  onClose: () => void;
}

/**
 * Add the host's own questions. A big screen shows a QR code, so they are written on a phone and
 * the room does not see the answers. A phone goes straight to writing.
 */
export function OwnQuestionsDialog({ linkId, value, onChange, onClose }: OwnQuestionsDialogProps) {
  const [writingHere, setWritingHere] = useState(() => window.matchMedia('(max-width: 639px)').matches);
  /** What is being written on this screen. It only counts once "Use these questions" is pressed. */
  const [draft, setDraft] = useState<OwnCategory>(value ?? { name: '', questions: [] });
  const count = value?.questions.length ?? 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Your own questions"
      onKeyDown={(e) => {
        // Not while writing here: one stray key would throw the questions away.
        if (e.key === 'Escape' && !writingHere) onClose();
      }}
      className="fixed inset-0 z-50 overflow-y-auto mood-curtain tv-safe-zone"
    >
      {writingHere ? (
        <div className="max-w-[36rem] mx-auto">
          <OwnQuestionsEditor
            title="Your own questions"
            value={draft}
            onChange={setDraft}
            footer={
              <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3">
                <button
                  type="button"
                  data-tv-close
                  onClick={onClose}
                  className="min-h-[3.6rem] rounded-xl bg-raised text-lg font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={count === 0 && draft.questions.length === 0}
                  onClick={() => {
                    onChange(normalizeOwnCategory(draft));
                    onClose();
                  }}
                  className="min-h-[3.6rem] rounded-xl bg-gold text-ink text-xl font-bold cursor-pointer disabled:opacity-40"
                >
                  {draft.questions.length === 0 && count > 0 ? 'Use none' : 'Use these questions'}
                </button>
              </div>
            }
          />
        </div>
      ) : (
        <div className="min-h-full max-w-[72rem] mx-auto grid lg:grid-cols-[auto_minmax(0,1fr)] gap-10 lg:gap-14 items-center content-center">
          <div className="p-4 bg-paper rounded-2xl justify-self-start">
            <QRCodeSVG
              value={ownLinkUrl(linkId)}
              size={320}
              bgColor="#ffffff"
              fgColor="#13110f"
              className="w-[20rem] h-[20rem] max-w-full"
            />
          </div>
          <div className="space-y-6 min-w-0">
            <h2 className="text-5xl font-display leading-tight">Write your own questions</h2>
            <ol className="space-y-2 text-2xl leading-snug">
              <li>1. Scan the code with your phone.</li>
              <li>2. Write your questions there, so nobody here sees the answers.</li>
              <li>3. Press "Send to the TV".</li>
            </ol>
            <p
              aria-live="polite"
              className={`inline-block px-5 py-3 rounded-xl text-2xl font-bold break-words ${count > 0 ? 'bg-pick' : 'bg-well text-soft'}`}
            >
              {value
                ? `${value.name}: ${count} ${count === 1 ? 'question' : 'questions'} ready`
                : 'Waiting for your questions.'}
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                data-tv-primary
                data-tv-close
                autoFocus
                onClick={onClose}
                className={`min-h-[3.6rem] px-8 rounded-xl text-xl font-bold cursor-pointer ${count > 0 ? 'bg-gold text-ink' : 'bg-raised'}`}
              >
                {count > 0 ? 'Done' : 'Back'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraft(value ?? { name: '', questions: [] });
                  setWritingHere(true);
                }}
                className="min-h-[3.6rem] px-6 rounded-xl bg-raised text-lg font-bold cursor-pointer"
              >
                Write on this screen
              </button>
              {count > 0 && (
                <button
                  type="button"
                  onClick={() => onChange(null)}
                  className="min-h-[3.6rem] px-6 rounded-xl bg-raised text-bad text-lg font-bold cursor-pointer"
                >
                  Remove questions
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
