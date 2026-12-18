"use client";

import { useEffect } from "react";
import { useTranslation } from "@/common/i18n";
import type { PracticeApiClient } from "./api";
import type { PracticeItemResult } from "./contracts";
import { formatSubScore, subScoreLabel } from "./score-labels";
import { scoringFailureReason } from "./scoring-failure";
import { AnswerFeedback } from "./feedback/AnswerFeedback";
import { ScoringOrb } from "./feedback/ScoringOrb";
import { ScoringRequest } from "./feedback/ScoringRequest";
import { ScoreDial } from "./ScoreDial";
import { useItemResult } from "./useItemResult";
import { usePracticeScoringSwitch } from "./usePracticeScoringSwitch";

export { formatSubScore, subScoreLabel };

const hasTraitReasons = (result: PracticeItemResult): boolean =>
  Object.keys(result.feedbackDetail?.traitReasons ?? {}).length > 0;

interface ScoreViewProps {
  api: PracticeApiClient;
  sessionId: string;
  itemId: string;
  initial: PracticeItemResult | null;
  /** Compact layout for the review list; the session view uses the full card. */
  compact?: boolean;
  /** False in a mock test, whose answers are scored together from the report's own button. */
  canRequestScoring?: boolean;
  /** Told about every newer result, so a parent that remounts this view can start from it. */
  onResultChange?: (result: PracticeItemResult) => void;
}

/** Score of one answered item: waits for scoring, then shows score, breakdown, feedback and transcript. */
export function ScoreView({ api, sessionId, itemId, initial, compact = false, canRequestScoring = true, onResultChange }: ScoreViewProps) {
  const { t } = useTranslation();
  const { result, watch, retrying, recheck, retryScoring, requestScoring } =
    useItemResult(api, sessionId, itemId, initial);
  const scoringOn = usePracticeScoringSwitch(api);
  useEffect(() => {
    if (result && result !== initial) onResultChange?.(result);
  }, [result, initial, onResultChange]);
  const className = `score-panel${compact ? " score-panel-compact" : ""}`;

  if (watch === "timeout" || watch === "error") {
    return (
      <div className={className} role="status">
        <p>{t("score.timeout")}</p>
        <button className="button button-muted" type="button" onClick={recheck}>{t("score.checkAgain")}</button>
      </div>
    );
  }
  if (!result || result.state === "SCORING") {
    return (
      <div className={`${className} score-panel-scoring`} role="status" aria-live="polite">
        <ScoringOrb />
        <p>{t("score.scoring")}</p>
        <small>{t("score.scoringHint")}</small>
      </div>
    );
  }
  if (result.state === "FAILED") {
    return (
      <div className={className} role="alert">
        <p>{t("score.failed")}</p>
        {/* Say why, so the student knows whether to wait and retry or whether the answer itself was the problem. */}
        <small>{t(scoringFailureReason(result.failureCode))}</small>
        {/* A mock test retries its failed answers together from the report's own button. */}
        {result.retryable && !canRequestScoring ? <small>{t("score.retryFromReport")}</small>
          : result.retryable ? (
          <button className="button button-outline button-pill" type="button" disabled={retrying} onClick={retryScoring}>
            {retrying ? t("score.retrying") : t("score.retry")}
          </button>
        ) : <small>{t("score.retryLimit")}</small>}
      </div>
    );
  }
  if (result.state === "NONE") {
    return (
      <div className={className}>
        <ScoringRequest canRequest={canRequestScoring} requesting={retrying} switchedOff={!scoringOn}
          onRequest={requestScoring} />
      </div>
    );
  }
  if (result.score === null) {
    return <div className={className}><p>{t("score.notScoredYet")}</p></div>;
  }

  const subScores = Object.entries(result.subScores);
  return (
    <div className={className} data-testid="practice-score">
      {result.transcript ? <div className="score-transcript"><h3>{t("score.transcript")}</h3><p>{result.transcript}</p></div> : null}
      <div className="score-dial-wrap"><ScoreDial score={result.score} /></div>
      {/* With per-trait reasons the feedback below lists every trait and its score, so the bare list would repeat it. */}
      {subScores.length > 0 && !hasTraitReasons(result) ? (
        <div className="score-breakdown">
          <h3>{t("score.subScores")}</h3>
          <ul>{subScores.map(([key, value]) => (
            <li key={key}><span>{subScoreLabel(key)}</span><strong>{formatSubScore(value, result.subScoreMax?.[key])}</strong></li>
          ))}</ul>
        </div>
      ) : null}
      {result.feedback ? <div className="score-feedback"><h3>{t("score.feedback")}</h3><p>{result.feedback}</p></div> : null}
      <AnswerFeedback result={result} />
    </div>
  );
}
