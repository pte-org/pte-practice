"use client";

import { useTranslation } from "@/common/i18n";
import type { TranslationKey } from "@/common/i18n/LocaleProvider";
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

/**
 * Above a finished mock test's report, one step at a time: the progress while answers score, then "Chấm điểm" for the
 * answers not scored yet, then "Chấm lại các câu lỗi" for the failed ones that may still be retried.
 */
export function MockTestScoringBar({ api, review, onReview }: MockTestScoringBarProps) {
  const { t } = useTranslation();
  const { requesting, scoreAll, retryFailed } = useMockTestScoring(api, review, onReview);
  const scoringOn = usePracticeScoringSwitch(api);
  const { unscored, scoring, retryable, notRetryable } = scoringCounts(review);
  if (unscored === 0 && scoring === 0 && retryable === 0 && notRetryable === 0) return null;
  if (scoring === 0 && unscored === 0) {
    const count = (one: TranslationKey, many: TranslationKey, n: number): string => (n === 1 ? t(one) : t(many).replace("{n}", String(n)));
    if (retryable === 0) {
      return (
        <div className="mock-scoring-bar" role="status" data-testid="mock-scoring-not-retryable">
          <p>{count("review.notRetryableOne", "review.notRetryable", notRetryable)}</p>
        </div>
      );
    }
    return (
      <div className="mock-scoring-bar" data-testid="mock-scoring-retry">
        <p>{!scoringOn ? t("score.scoringSwitchedOff")
          : count("review.retryFailedHintOne", "review.retryFailedHint", retryable)}</p>
        <AiScoreButton label={requesting ? t("score.requesting") : t("review.retryFailed")}
          disabled={requesting || !scoringOn} onClick={retryFailed} />
      </div>
    );
  }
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
