interface AnswerOptionTileProps {
  text: string;
  onClick: () => void;
  disabled?: boolean;
  badgeText?: string;
}

/**
 * The answer button used on PhoneControllerView and LitePassAndPlayView
 * so answers
 * look the same as on the TV. Players match them by their words, in the same order: no letters or colours.
 */
export function AnswerOptionTile({
  text,
  onClick,
  disabled = false,
  badgeText,
}: AnswerOptionTileProps) {
  return (
    <button
      type="button"
      data-answer
      disabled={disabled}
      onClick={onClick}
      className={`w-full min-h-[64px] py-2.5 px-5 rounded-xl text-left flex items-center justify-between gap-3 bg-panel transition-transform duration-100 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent ${
        disabled ? 'opacity-55 cursor-not-allowed' : 'hover:bg-raised active:translate-y-0.5'
      }`}
    >
      <span className="min-w-0 text-[1.0625rem] font-bold text-fg leading-snug">{text}</span>
      {badgeText && (
        <span className="text-xs font-semibold text-muted shrink-0 whitespace-nowrap">{badgeText}</span>
      )}
    </button>
  );
}
