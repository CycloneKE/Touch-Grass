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
  forTwo = false,
  large = false,
}: {
  kind: IcebreakerSubType;
  tier: DifficultyTier;
  multiplier: number;
  languageMix?: string;
  performerName?: string;
  forTwo?: boolean;
  large?: boolean;
}) {
  const points = icebreakerPoints(kind, TIER_POINTS[tier], forTwo) * multiplier;
  return (
    <div
      className={`rounded-xl bg-pick border border-accent/60 text-fg text-left ${large ? 'px-6 py-4' : 'px-4 py-3'}`}
    >
      <p className={`font-semibold ${large ? 'text-lg' : 'text-sm'}`}>
        {getUiCopy(languageMix).howToWinLabel}
      </p>
      <p className={`font-bold leading-snug ${large ? 'text-2xl' : 'text-base'}`}>
        {icebreakerRule(kind, points, languageMix === 'swahili', multiplier, performerName, forTwo)}
      </p>
    </div>
  );
}
