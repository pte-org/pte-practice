"use client";

import { useTranslation } from "@/common/i18n";
import type { PracticeApiClient } from "../api";
import type { PracticeReview } from "../contracts";
import { scoringCounts, useMockTestScoring } from "../useMockTestScoring";
import { usePracticeScoringSwitch } from "../usePracticeScoringSwitch";
import { AiScoreButton } from "./AiScoreButton";
import { ScoringOrb } from "./ScoringOrb";

interface MockTestScoringBarProps {
  api: PracticeApiClient;
  review: PracticeReview;
  onReview: (review: PracticeReview) => void;
}

/** Above a finished mock test's report: one "Chấm điểm" for every speaking and writing answer not scored yet. */
export function MockTestScoringBar({ api, review, onReview }: MockTestScoringBarProps) {
  const { t } = useTranslation();
  const { requesting, scoreAll } = useMockTestScoring(api, review, onReview);
  const scoringOn = usePracticeScoringSwitch(api);
  const { unscored, scoring } = scoringCounts(review);
  if (unscored === 0 && scoring === 0) return null;
  if (scoring > 0 && unscored === 0) {
    return (
      <div className="mock-scoring-bar" role="status" aria-live="polite" data-testid="mock-scoring-progress">
        <div className="mock-scoring-wait">
          <ScoringOrb small />
          <p>{scoring === 1 ? t("review.scoringAllOne") : t("review.scoringAll").replace("{n}", String(scoring))}</p>
        </div>
      </div>
    );
  }
  return (
    <div className="mock-scoring-bar" data-testid="mock-scoring-bar">
      <p>{!scoringOn ? t("score.scoringSwitchedOff")
        : unscored === 1 ? t("review.scoreAllHintOne") : t("review.scoreAllHint").replace("{n}", String(unscored))}</p>
      <AiScoreButton label={requesting ? t("score.requesting") : t("review.scoreAll")}
        disabled={requesting || !scoringOn} onClick={scoreAll} />
    </div>
  );
}
