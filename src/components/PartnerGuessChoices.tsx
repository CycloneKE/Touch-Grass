import { useRef } from 'react';
import { getUiCopy } from '../lib/uiCopy';
import { AnswerOptionTile } from './AnswerOptionTile';

/** The two steps share the same spot on screen, so a double tap must not answer both. */
const DOUBLE_TAP_MS = 400;

/** Couples: choose your own answer, then guess your partner's. */
export function PartnerGuessChoices({
  options,
  partnerOptions = options,
  partnerName,
  ownChoice,
  onOwnChoice,
  onGuess,
  languageMix,
}: {
  options: string[];
  /** The partner's own choices, when they had a different question. */
  partnerOptions?: string[];
  partnerName: string;
  ownChoice: number | null;
  /** Null goes back to the first step. */
  onOwnChoice: (index: number | null) => void;
  onGuess: (index: number, partnerName: string) => void;
  languageMix?: string;
}) {
  const copy = getUiCopy(languageMix);
  const partner = partnerName || (copy.lang === 'swahili' ? 'mwenzi wako' : 'your partner');
  const guessing = ownChoice !== null;
  const chosenAt = useRef(0);
  const choose = (idx: number) => {
    if (!guessing) {
      chosenAt.current = Date.now();
      onOwnChoice(idx);
    } else if (Date.now() - chosenAt.current > DOUBLE_TAP_MS) {
      onGuess(idx, partner);
    }
  };
  return (
    <div className="space-y-2.5">
      <p aria-live="polite" className="text-lg font-bold text-accent">
        {guessing ? copy.coupleGuessStep(partner) : copy.coupleOwnStep}
      </p>
      {(guessing ? partnerOptions : options).map((text, idx) => (
        <AnswerOptionTile
          key={`${guessing ? 'guess' : 'own'}-${idx}`}
          index={idx}
          text={text}
          onClick={() => choose(idx)}
        />
      ))}
      {guessing ? (
        <button
          type="button"
          onClick={() => onOwnChoice(null)}
          className="w-full min-h-[44px] rounded-xl text-sm font-semibold text-muted hover:text-fg"
        >
          {copy.coupleChangeAnswer}
        </button>
      ) : (
        <p className="text-sm text-muted">{copy.couplePrivateNote}</p>
      )}
    </div>
  );
}
