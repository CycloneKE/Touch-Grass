interface AnswerOptionTileProps {
  text: string;
  onClick: () => void;
  disabled?: boolean;
  badgeText?: string;
  /** Set once an answer is in, so that it stands out from the others. */
  tone?: 'picked' | 'right' | 'wrong';
}

const TONES = { picked: 'ring-3 ring-gold bg-pick', right: 'ring-3 ring-good', wrong: 'ring-3 ring-bad' };

/**
 * The answer button used on PhoneControllerView and LitePassAndPlayView
 * and FriendDuelView, so answers look the same as on the TV. Players match them by their words, in the same order: no letters or colours.
 */
export function AnswerOptionTile({
  text,
  onClick,
  disabled = false,
  badgeText,
  tone,
}: AnswerOptionTileProps) {
  return (
    <button
      type="button"
      data-answer
      disabled={disabled}
      onClick={onClick}
      className={`w-full min-h-[52px] sm:min-h-[64px] py-2 sm:py-2.5 px-4 sm:px-5 rounded-xl text-left flex items-center justify-between gap-3 transition-transform duration-100 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent ${
        tone ? TONES[tone] : ''
      } ${tone === 'picked' ? '' : 'bg-panel'} ${
        !disabled ? 'hover:bg-raised active:translate-y-0.5' : tone ? 'cursor-default' : 'opacity-55 cursor-not-allowed'
      }`}
    >
      <span className="min-w-0 text-[1.0625rem] font-bold text-fg leading-snug">{text}</span>
      {badgeText ? (
        <span className="text-xs font-semibold text-muted shrink-0 whitespace-nowrap">{badgeText}</span>
      ) : (
        // A ring to press, filled once this is the answer picked.
        <span
          aria-hidden="true"
          className={`size-5 shrink-0 rounded-full border-2 ${
            tone === 'picked' ? 'border-gold bg-gold' : tone === 'right' ? 'border-good bg-good' : tone === 'wrong' ? 'border-bad' : 'border-fg/30'
          }`}
        />
      )}
    </button>
  );
}
