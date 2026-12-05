/** The trait an answer reached the smallest share of, with what it got out of its maximum. */
export interface WeakestTrait {
  key: string;
  achieved: number;
  max: number;
}

/**
 * The trait to work on first: the lowest achieved / max among the answer's rubric traits. Null when the result has no
 * maximums (an older result), fewer than two traits to compare, or every trait at its maximum. Ties keep the first
 * trait, in the order the scorer returned them.
 */
export function weakestTrait(subScores: Record<string, number>, subScoreMax: Record<string, number> | undefined):
  WeakestTrait | null {
  if (!subScoreMax) return null;
  const traits = Object.entries(subScores).flatMap(([key, achieved]) => {
    const max = subScoreMax[key];
    return Number.isFinite(achieved) && typeof max === "number" && max > 0 ? [{ key, achieved, max }] : [];
  });
  if (traits.length < 2) return null;
  const weakest = traits.reduce((lowest, trait) =>
    trait.achieved / trait.max < lowest.achieved / lowest.max ? trait : lowest);
  return weakest.achieved < weakest.max ? weakest : null;
}
