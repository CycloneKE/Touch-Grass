import { Fragment } from 'react';
import { Check } from '../icons';

/** The way through setting a game up. */
export const SETUP_STEPS = ['Pick a game', 'Categories', 'Room code'];

/** The numbered steps of setting a game up: done ones ticked, the present one in orange. */
export function StepTrail({ steps, at, className = '' }: { steps: string[]; at: number; className?: string }) {
  return (
    <ol className={`flex items-start justify-center ${className}`}>
      {steps.map((step, i) => {
        const n = i + 1;
        return (
          <Fragment key={step}>
            {i > 0 && <li aria-hidden="true" className={`w-6 mt-4 border-t-2 border-dashed ${n <= at ? 'border-fg' : 'border-fg/40'}`} />}
            <li aria-current={n === at ? 'step' : undefined} className="flex flex-col items-center gap-1 w-24 text-center">
              <span
                className={`w-8 h-8 rounded-full flex items-center justify-center text-base font-extrabold tabular-nums ${
                  n === at ? 'bg-gold text-ink' : n < at ? 'bg-fg text-ground' : 'bg-ground/45 text-fg'
                }`}
              >
                {n < at ? <Check className="w-4 h-4" /> : n}
              </span>
              <span className="text-sm font-bold leading-tight">{step}</span>
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}
