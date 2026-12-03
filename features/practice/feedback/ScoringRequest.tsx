"use client";

import { useTranslation } from "@/common/i18n";
import { AiScoreButton } from "./AiScoreButton";

interface ScoringRequestProps {
  /** False in a mock test, whose answers are scored together after it is submitted. */
  canRequest: boolean;
  requesting: boolean;
  /** True while the platform admin has AI practice scoring switched off: the button stays locked. */
  switchedOff?: boolean;
  onRequest: () => void;
}

/** An answered speaking or writing question nobody has asked to score yet. */
export function ScoringRequest({ canRequest, requesting, switchedOff = false, onRequest }: ScoringRequestProps) {
  const { t } = useTranslation();
  if (!canRequest) {
    return <div className="scoring-request" data-testid="scoring-request-later"><p>{t("score.mockScoredLater")}</p></div>;
  }
  return (
    <div className="scoring-request" data-testid="scoring-request">
      <p>{switchedOff ? t("score.scoringSwitchedOff") : t("score.requestHint")}</p>
      <AiScoreButton label={requesting ? t("score.requesting") : t("score.requestScoring")}
        disabled={requesting || switchedOff} onClick={onRequest} />
    </div>
  );
}
