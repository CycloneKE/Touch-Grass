import { ArrowLeft, ShieldCheck, FileText } from 'lucide-react';
import { BrandLogo } from '../components/BrandMark';

interface LegalViewProps {
  doc: 'privacy' | 'terms';
  onExitHome: () => void;
  onSwitchDoc: (doc: 'privacy' | 'terms') => void;
  onOpenCredits: () => void;
}

export function LegalView({ doc, onExitHome, onSwitchDoc, onOpenCredits }: LegalViewProps) {
  return (
    <div className="min-h-screen bg-[#13110f] text-[#f6f2ea] flex flex-col">
      <header className="max-w-4xl w-full mx-auto flex items-center justify-between gap-4 px-6 py-5 border-b border-[#f6f2ea]/10">
        <div className="flex items-center gap-3">
          <button
            onClick={onExitHome}
            className="min-h-[42px] px-3.5 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/10 text-xs font-medium text-[#a89f91] hover:text-[#f6f2ea] flex items-center gap-1.5 whitespace-nowrap"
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
              doc === 'privacy' ? 'bg-[#e09f3e] text-[#13110f]' : 'text-[#a89f91] hover:text-[#f6f2ea]'
            }`}
          >
            Privacy Policy
          </button>
          <button
            onClick={() => onSwitchDoc('terms')}
            className={`px-3 py-2 rounded-lg font-semibold ${
              doc === 'terms' ? 'bg-[#e09f3e] text-[#13110f]' : 'text-[#a89f91] hover:text-[#f6f2ea]'
            }`}
          >
            Terms of Use
          </button>
          <button
            onClick={onOpenCredits}
            className="px-3 py-2 rounded-lg font-semibold text-[#a89f91] hover:text-[#f6f2ea]"
          >
            Photo Credits
          </button>
        </div>
      </header>

      <main className="max-w-3xl w-full mx-auto px-6 py-10 space-y-8 flex-1">
        {doc === 'privacy' ? (
          <article className="space-y-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#e09f3e]">
                <ShieldCheck className="w-4 h-4" />
                <span>Kenya Data Protection Act, 2019 Aligned Draft</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold font-display">Privacy Policy</h1>
              <p className="text-xs text-[#a89f91]">Last updated: December 2026 · Plain-language summary</p>
            </div>

            <section className="p-6 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 space-y-4 text-sm text-[#a89f91] leading-relaxed">
              <h2 className="text-base font-bold text-[#f6f2ea]">1. Data Minimisation (Nicknames Only)</h2>
              <p>
                Touch Grass follows the principles of the{' '}
                <strong className="text-[#f6f2ea]">Kenya Data Protection Act, 2019</strong>. We only
                collect the temporary <strong className="text-[#f6f2ea]">nickname</strong> and emblem you
                choose when joining a game room so scores and answers can appear on the shared screen.
                We do not ask players for email addresses, phone numbers, national IDs, or accounts to play.
              </p>

              <h2 className="text-base font-bold text-[#f6f2ea]">2. Live Rooms &amp; Temporary Memory</h2>
              <p>
                Room codes, nicknames, bluffs, and round scores exist only in temporary server memory for
                the duration of your game night and are cleared automatically after rooms go idle. Your
                browser may store your last chosen nickname, an optional 18+ confirmation flag, and a
                random device identifier locally to prevent spam submissions.
              </p>

              <h2 className="text-base font-bold text-[#f6f2ea]">3. Community Riddle Submissions &amp; Contributor Verification</h2>
              <p>
                If you submit a community riddle (<em className="not-italic">kitendawili</em>), it
                enters a moderation queue first. We collect your{' '}
                <strong className="text-[#f6f2ea]">
                  display name, county, optional community/source, consent timestamp, and a required
                  private contact (Kenyan +254 phone number or email address)
                </strong>
                . Your contact is collected solely so our editorial moderators can verify authenticity,
                prevent spam, or follow up on heritage attributions—
                <strong className="text-[#f6f2ea]">
                  your phone number or email is never published on the website, shown on TV screens,
                  or shared with other players
                </strong>
                . Only your display name, county, and optional origin community appear alongside
                approved riddles.
              </p>

              <h2 className="text-base font-bold text-[#f6f2ea]">4. Your Rights &amp; Data Deletion Under Kenyan Law</h2>
              <p>
                Under the Kenya Data Protection Act, 2019, you have the right to know how your
                information is used, to request correction, or to ask for complete deletion of your
                contributor contact details and any published community riddle carrying your name and
                county. To request removal or correction, flag the riddle in-game with &ldquo;Report
                this question&rdquo; or reach out through the moderation team using the verified
                contact you submitted.
              </p>
            </section>
          </article>
        ) : (
          <article className="space-y-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#e09f3e]">
                <FileText className="w-4 h-4" />
                <span>Plain-Language Rules · Kenya</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold font-display">Terms of Use</h1>
              <p className="text-xs text-[#a89f91]">Last updated: December 2026 · Plain-language summary</p>
            </div>

            <section className="p-6 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 space-y-4 text-sm text-[#a89f91] leading-relaxed">
              <h2 className="text-base font-bold text-[#f6f2ea]">1. Social Entertainment Only</h2>
              <p>
                Touch Grass is a social trivia, riddle, and icebreaker game for living rooms, couples
                nights, and community gatherings. Points and podium awards are purely for fun—there is no
                paid entry, betting, or cash prize competition.
              </p>

              <h2 className="text-base font-bold text-[#f6f2ea]">2. Respectful Play &amp; Age Guidance</h2>
              <p>
                Players agree to keep nicknames, Sheng bluffs, and custom topics respectful and free of
                hate speech, harassment, or explicit abuse. Choosing{' '}
                <strong className="text-[#f6f2ea]">Savage</strong> energy or the{' '}
                <strong className="text-[#f6f2ea]">Couples Spice Dial</strong> requires confirmation that
                all participants in the room are 18 years or older.
              </p>

              <h2 className="text-base font-bold text-[#f6f2ea]">3. Community Riddles &amp; Permissions</h2>
              <p>
                By submitting a riddle, you confirm it is yours to share or from public oral tradition
                and grant Touch Grass permission to review, edit lightly for clarity, and publish it with
                your submitted name and county. Submissions are limited to 3 per device per day and must
                pass review before going live.
              </p>

              <h2 className="text-base font-bold text-[#f6f2ea]">4. AI-Generated Custom Rounds</h2>
              <p>
                Hosts may optionally generate custom rounds using AI. Hosts must review and approve
                generated prompts before adding them to a live room, and approved AI items remain clearly
                labeled as &ldquo;AI generated&rdquo; during play.
              </p>
            </section>
          </article>
        )}
        <div className="pt-4 border-t border-[#f6f2ea]/10 flex flex-wrap items-center justify-between gap-3 text-xs text-[#a89f91]">
          <span>Place photography attributions &amp; Creative Commons licences</span>
          <button
            type="button"
            onClick={onOpenCredits}
            className="text-[#e09f3e] font-semibold hover:underline"
          >
            View Photo Credits (/credits)
          </button>
        </div>
      </main>
    </div>
  );
}
