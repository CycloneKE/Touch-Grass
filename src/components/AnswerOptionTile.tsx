import { OPTION_STYLES } from '../lib/optionStyles';
import { optionLetter } from '../lib/phoneHelpers';

interface AnswerOptionTileProps {
  index: number;
  text: string;
  onClick: () => void;
  disabled?: boolean;
  badgeText?: string;
}

/**
 * Unified color-coded answer button used on PhoneControllerView and LitePassAndPlayView
 * so options A-D match the TV screen visually and tactually.
 */
export function AnswerOptionTile({
  index,
  text,
  onClick,
  disabled = false,
  badgeText,
}: AnswerOptionTileProps) {
  const style = OPTION_STYLES[index % OPTION_STYLES.length];
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`w-full min-h-[58px] p-3.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-[transform,border-color,background-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e09f3e] ${
        disabled
          ? 'bg-[#1a1714] border-[#f6f2ea]/10 opacity-55 cursor-not-allowed'
          : `bg-[#201d1a] ${style.ring} hover:bg-[#2a2622] hover:border-[#e09f3e] active:scale-[0.98]`
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <span
          className={`w-9 h-9 rounded-lg flex items-center justify-center font-mono-tabular font-extrabold text-base shrink-0 ${
            disabled ? 'bg-[#f6f2ea]/15 text-[#a89f91]' : style.chip
          }`}
        >
          {optionLetter(index)}
        </span>
        <span className="text-base font-medium text-[#f6f2ea] leading-snug">{text}</span>
      </div>
      {badgeText && (
        <span className="text-xs font-medium text-[#a89f91] shrink-0 whitespace-nowrap">
          {badgeText}
        </span>
      )}
    </button>
  );
}
