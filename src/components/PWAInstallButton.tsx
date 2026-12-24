import { useState } from 'react';
import { Download, Share, X } from './icons';
import { usePWAInstall } from '../lib/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  className?: string;
}

export function PWAInstallButton({ compact = false, className = '' }: PWAInstallButtonProps) {
  const { canInstall, isIOS, isInstalled, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || (!canInstall && !isIOS)) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (canInstall) {
            void promptInstall();
          } else if (isIOS) {
            setShowIOSGuide(true);
          }
        }}
        className={`inline-flex items-center justify-center gap-2 rounded-xl border border-accent/40 bg-panel text-accent hover:bg-raised transition-colors font-semibold whitespace-nowrap shrink-0 ${
          compact ? 'min-h-[36px] px-3 text-xs' : 'min-h-[44px] px-4 text-xs sm:text-sm'
        } ${className}`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>Install App</span>
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-md flex items-end sm:items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Install Touch Grass on iPhone or iPad"
        >
          <div className="w-full max-w-sm rounded-2xl bg-panel p-6 space-y-4 text-left shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-accent">Install Touch Grass</p>
                <h3 className="text-xl font-display text-fg">Add to Home Screen</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close install guide"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg bg-well text-muted hover:text-fg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="space-y-3 text-sm text-muted">
              <li className="flex items-start gap-2.5">
                <span className="font-mono-tabular font-bold text-accent">1.</span>
                <span>
                  Tap the <Share className="w-4 h-4 inline mx-1 text-fg align-text-bottom" />{' '}
                  <strong className="text-fg">Share</strong> button in Safari.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="font-mono-tabular font-bold text-accent">2.</span>
                <span>
                  Scroll down and tap <strong className="text-fg">Add to Home Screen</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="font-mono-tabular font-bold text-accent">3.</span>
                <span>Launch Touch Grass fullscreen anytime—even offline for Pass &amp; Play.</span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full min-h-[44px] rounded-xl bg-gold text-ink font-bold text-sm"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
