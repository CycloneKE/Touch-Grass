import { AnswerTop } from './kit/BottleTop';

interface AnswerOptionTileProps {
  index: number;
  text: string;
  onClick: () => void;
  disabled?: boolean;
  badgeText?: string;
}

/**
 * Unified color-coded answer button used on PhoneControllerView and LitePassAndPlayView
 * so the answers look the same as on the TV, in the same order.
 */
export function AnswerOptionTile({
  index,
  text,
  onClick,
  disabled = false,
  badgeText,
}: AnswerOptionTileProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`w-full min-h-[64px] py-2.5 pl-2.5 pr-4 rounded-xl text-left flex items-center justify-between gap-3 bg-panel transition-transform duration-100 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent ${
        disabled ? 'opacity-55 cursor-not-allowed' : 'hover:bg-raised active:translate-y-0.5'
      }`}
    >
      <span className="flex items-center gap-3 min-w-0">
        <AnswerTop index={index} size={46} dimmed={disabled} />
        <span className="text-[1.0625rem] font-bold text-fg leading-snug">{text}</span>
      </span>
      {badgeText && (
        <span className="text-xs font-semibold text-muted shrink-0 whitespace-nowrap">{badgeText}</span>
      )}
    </button>
  );
}
