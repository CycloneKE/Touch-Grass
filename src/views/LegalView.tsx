import { BRAND_NAME } from '../shared/brand';
import { ArrowLeft, FileText } from '../components/icons';
import { BrandLogo } from '../components/BrandMark';
import { PrivacyPolicy } from '../components/PrivacyPolicy';

interface LegalViewProps {
  doc: 'privacy' | 'terms';
  onExitHome: () => void;
  onSwitchDoc: (doc: 'privacy' | 'terms') => void;
  onOpenCredits: () => void;
}

export function LegalView({ doc, onExitHome, onSwitchDoc, onOpenCredits }: LegalViewProps) {
  return (
    <div className="min-h-screen text-fg flex flex-col">
      <header className="max-w-4xl w-full mx-auto flex flex-wrap items-center justify-between gap-4 px-6 py-5 border-b border-fg/10">
        <div className="flex items-center gap-3">
          <button
            onClick={onExitHome}
            className="min-h-[42px] px-3.5 rounded-xl bg-panel text-xs font-medium text-muted hover:text-fg flex items-center gap-1.5 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Home
          </button>
          <BrandLogo size="sm" />
        </div>

        <div className="flex items-center gap-2 text-xs">
          <button
            onClick={() => onSwitchDoc('privacy')}
            className={`px-3 py-2 rounded-lg font-semibold ${
              doc === 'privacy' ? 'bg-gold text-ink' : 'text-muted hover:text-fg'
            }`}
          >
            Privacy Policy
          </button>
          <button
            onClick={() => onSwitchDoc('terms')}
            className={`px-3 py-2 rounded-lg font-semibold ${
              doc === 'terms' ? 'bg-gold text-ink' : 'text-muted hover:text-fg'
            }`}
          >
            Terms of Use
          </button>
          <button
            onClick={onOpenCredits}
            className="px-3 py-2 rounded-lg font-semibold text-muted hover:text-fg"
          >
            Photo Credits
          </button>
        </div>
      </header>

      <main className="max-w-3xl w-full mx-auto px-6 py-10 space-y-8 flex-1">
        {doc === 'privacy' ? (
          <PrivacyPolicy />
        ) : (
          <article className="space-y-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-accent">
                <FileText className="w-4 h-4" />
                <span>Plain-Language Rules · Kenya</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-display">Terms of Use</h1>
              <p className="text-xs text-muted">Last updated: December 2026 · Plain-language summary</p>
            </div>

            <section className="p-6 rounded-2xl bg-panel space-y-4 text-sm text-muted leading-relaxed">
              <h2 className="text-base font-bold text-fg">1. Social Entertainment Only</h2>
              <p>
                {BRAND_NAME} is a social trivia, riddle, and icebreaker game for living rooms, couples
                nights, and community gatherings. Points and podium awards are purely for fun—there is no
                paid entry, betting, or cash prize competition.
              </p>

              <h2 className="text-base font-bold text-fg">2. Respectful Play &amp; Age Guidance</h2>
              <p>
                Players agree to keep nicknames, Sheng bluffs, and custom topics respectful and free of
                hate speech, harassment, or explicit abuse. Choosing{' '}
                <strong className="text-fg">Savage</strong> energy or the{' '}
                <strong className="text-fg">Spicy questions</strong> requires confirmation that
                all participants in the room are 18 years or older.
              </p>

              <h2 className="text-base font-bold text-fg">3. Community Riddles &amp; Permissions</h2>
              <p>
                By submitting a riddle, you confirm it is yours to share or from public oral tradition
                and grant {BRAND_NAME} permission to review, edit lightly for clarity, and publish it with
                your submitted name and county. You need to sign in to send one. Submissions are limited to 3 per account per day and must
                pass review before going live.
              </p>

              <h2 className="text-base font-bold text-fg">4. AI-Generated Custom Rounds</h2>
              <p>
                Hosts may optionally generate custom rounds using AI. Hosts must review and approve
                generated prompts before adding them to a live room, and approved AI items remain clearly
                labeled as &ldquo;AI generated&rdquo; during play.
              </p>
            </section>
          </article>
        )}
        <div className="pt-4 border-t border-fg/10 flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
          <span>Place photography attributions &amp; Creative Commons licences</span>
          <button
            type="button"
            onClick={onOpenCredits}
            className="text-accent font-semibold hover:underline"
          >
            View Photo Credits (/credits)
          </button>
        </div>
      </main>
    </div>
  );
}
