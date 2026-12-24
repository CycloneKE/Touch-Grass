import { QRCodeSVG } from 'qrcode.react';
import type { CupTvLink } from '../../lib/cupSocket';

interface ModeratorPhoneDialogProps {
  link: CupTvLink;
  /** The scoring buttons are on this screen even though a phone is paired. */
  controlsHere: boolean;
  onControlsHere: (here: boolean) => void;
  onClose: () => void;
}

const BUTTON = 'min-h-[3.6rem] px-6 rounded-xl text-lg font-bold cursor-pointer';

/** On the TV: pair the moderator's phone, or take control back from it. */
export function ModeratorPhoneDialog({
  link,
  controlsHere,
  onControlsHere,
  onClose,
}: ModeratorPhoneDialogProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Moderator's phone"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
      className="fixed inset-0 z-50 overflow-y-auto mood-curtain tv-safe-zone"
    >
      {link.paired ? (
        <div className="min-h-full max-w-[44rem] mx-auto flex flex-col justify-center gap-6">
          <h2 className="text-5xl font-display leading-tight">
            {link.phoneOnline ? "The moderator's phone is connected" : "The moderator's phone is not connected"}
          </h2>
          <p className="text-2xl leading-snug text-soft">
            {link.phoneOnline
              ? 'It keeps the answers private and runs the matches.'
              : 'Open the same page on that phone and it connects again by itself. The scores are safe on this screen.'}
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              data-tv-primary
              autoFocus
              onClick={() => {
                onControlsHere(!controlsHere);
                onClose();
              }}
              className={`${BUTTON} bg-gold text-ink`}
            >
              {controlsHere ? 'Hide the controls on this screen' : 'Show the controls on this screen'}
            </button>
            <button type="button" onClick={link.reset} className={`${BUTTON} bg-raised`}>
              Connect a different phone
            </button>
            <button type="button" data-tv-close onClick={onClose} className={`${BUTTON} bg-raised`}>
              Close
            </button>
          </div>
        </div>
      ) : (
        <div className="min-h-full max-w-[72rem] mx-auto grid lg:grid-cols-[auto_minmax(0,1fr)] gap-10 lg:gap-14 items-center content-center">
          <div className="p-4 bg-paper rounded-2xl justify-self-start">
            <QRCodeSVG
              value={link.url}
              size={320}
              bgColor="#ffffff"
              fgColor="#13110f"
              className="w-[20rem] h-[20rem] max-w-full"
            />
          </div>
          <div className="space-y-6 min-w-0">
            <div className="space-y-2">
              <p className="text-xl font-bold text-accent">Moderator only</p>
              <h2 className="text-5xl font-display leading-tight">Run the cup from your phone</h2>
            </div>
            <ol className="space-y-2 text-2xl leading-snug">
              <li>1. Scan the code. Your phone shows a number.</li>
              <li>2. Pick the same number here with the remote.</li>
            </ol>
            <div aria-live="polite" className="min-h-[7rem]">
              {!link.connected ? (
                <p className="inline-block px-5 py-3 rounded-xl bg-well text-2xl font-bold text-soft">
                  Connecting. This needs the internet, but the remote does not.
                </p>
              ) : link.requests.length === 0 ? (
                <p className="inline-block px-5 py-3 rounded-xl bg-well text-2xl font-bold text-soft">
                  Waiting for your phone.
                </p>
              ) : (
                <div className="space-y-3">
                  <p className="text-2xl font-bold">Which number is on the moderator's phone?</p>
                  <div className="flex flex-wrap gap-3">
                    {link.requests.map((request) => (
                      <button
                        key={request.id}
                        type="button"
                        onClick={() => link.accept(request.id)}
                        className="min-h-[4.5rem] min-w-[6rem] rounded-xl bg-gold text-ink text-4xl font-bold font-mono-tabular cursor-pointer"
                      >
                        {request.number}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                data-tv-primary
                data-tv-close
                autoFocus
                onClick={onClose}
                className={`${BUTTON} bg-raised`}
              >
                Use this screen without a phone
              </button>
              {link.requests.length > 0 && (
                <button type="button" onClick={link.reset} className={`${BUTTON} bg-raised`}>
                  None of these: make a new code
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
