import { getUiCopy } from '../lib/uiCopy';
import { icebreakerPoints, icebreakerRule } from '../shared/icebreakerRules';
import { TIER_POINTS, type DifficultyTier, type IcebreakerSubType } from '../shared/types';

/** Says how this icebreaker is won, before anybody chooses. */
export function IcebreakerRuleCard({
  kind,
  tier,
  multiplier,
  languageMix,
  performerName,
  large = false,
}: {
  kind: IcebreakerSubType;
  tier: DifficultyTier;
  multiplier: number;
  languageMix?: string;
  performerName?: string;
  large?: boolean;
}) {
  const points = icebreakerPoints(kind, TIER_POINTS[tier]) * multiplier;
  return (
    <div
      className={`rounded-xl bg-[#e09f3e]/12 border border-[#e09f3e]/45 text-left ${large ? 'px-6 py-4' : 'px-4 py-3'}`}
    >
      <p className={`font-semibold text-[#e09f3e] ${large ? 'text-lg' : 'text-xs'}`}>
        {getUiCopy(languageMix).howToWinLabel}
      </p>
      <p className={`font-semibold text-[#f6f2ea] leading-snug ${large ? 'text-2xl' : 'text-sm'}`}>
        {icebreakerRule(kind, points, languageMix === 'swahili', multiplier, performerName)}
      </p>
    </div>
  );
}
