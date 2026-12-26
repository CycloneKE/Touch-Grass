import { CheckCircle2 } from './icons';
import type { PartnerReveal } from '../shared/types';

/** Couples: how each partner's own question went, side by side on a shared screen. */
export function PartnerReveals({
  partners,
  languageMix,
  large = false,
}: {
  partners: PartnerReveal[];
  languageMix?: string;
  large?: boolean;
}) {
  const sw = languageMix === 'swahili';
  return (
    <div className={`grid text-left ${large ? 'sm:grid-cols-2 gap-6' : 'gap-3'}`}>
      {partners.map((p) => (
        <div key={p.playerId} className={`rounded-2xl bg-panel ${large ? 'p-7 space-y-3' : 'p-4 space-y-1.5'} ${p.right ? 'ring-4 ring-gold' : ''}`}>
          <p className={`font-semibold text-accent ${large ? 'text-xl' : 'text-sm'}`}>
            {sw ? `Swali la ${p.name}` : `${p.name}’s question`}
          </p>
          <p className={`font-question leading-snug ${large ? 'text-2xl text-soft' : 'text-sm text-soft'}`}>{p.question}</p>
          {p.answer && <p className={`font-display leading-tight ${large ? 'text-4xl' : 'text-xl'}`}>{p.answer}</p>}
          {p.detail && (
            <p className={`flex items-center gap-2 font-semibold ${large ? 'text-xl' : 'text-sm'} ${p.right ? 'text-good' : 'text-muted'}`}>
              {p.right && <CheckCircle2 className={large ? 'w-6 h-6' : 'w-4 h-4'} />}
              {p.detail}
            </p>
          )}
          {p.note && <p className={`leading-snug text-muted ${large ? 'text-xl' : 'text-sm'}`}>{p.note}</p>}
        </div>
      ))}
    </div>
  );
}
