"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppIcon, ErrorPage, Tooltip } from "@/common/components";
import { useTranslation } from "@/common/i18n";
import type { PracticeApiClient } from "../api";
import type { PracticeSession } from "../contracts";
import { formatScore, scoreTone } from "../presentation";
import { continueHref, scoredAnswerCount, sessionAverageScore } from "./complete-actions";
import { SessionSkeleton } from "./SessionSkeleton";

export function SessionLoading() {
  return <SessionSkeleton />;
}

interface SessionErrorCardProps {
  message: string | null;
  /** True when the failure came from a command that can be re-run, so the button says "retry that command". */
  hasRetryAction: boolean;
  onRetry: () => void;
  onBackHome: () => void;
}

export function SessionErrorCard({ message, hasRetryAction, onRetry, onBackHome }: SessionErrorCardProps) {
  const { t } = useTranslation();
  return (
    <ErrorPage testId="practice-session-error" description={message ?? t("ui.sessionError")} onRetry={onRetry}
      retryLabel={hasRetryAction ? t("ui.sessionRetryAction") : undefined} onHome={onBackHome} />
  );
}

interface ScoreSummary {
  /** Mean of the answers that have a score; null while none has one. */
  average: number | null;
  /** How many answers that mean covers. */
  scored: number;
}

interface SessionCompleteCardProps {
  session: PracticeSession;
  api: PracticeApiClient;
  onReview: () => void;
  onBackHome: () => void;
}

/** End of a session: how many answered, the average score so far, and where to go next. */
export function SessionCompleteCard({ session, api, onReview, onBackHome }: SessionCompleteCardProps) {
  const { t } = useTranslation();
  const [summary, setSummary] = useState<ScoreSummary>({ average: null, scored: 0 });
  const again = continueHref(session);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const loadReview = () => {
      api.getReview(session.publicId)
        .then((review) => {
          if (!active) return;
          const scores = review.items.map((item) => item.score);
          setSummary({ average: sessionAverageScore(scores), scored: scoredAnswerCount(scores) });
          const stillScoring = review.items.some(
            (item) => item.status === "ANSWERED" && item.score === null
          );
          if (stillScoring && active) {
            timer = setTimeout(loadReview, 2000);
          }
        })
        .catch(() => undefined);
    };

    loadReview();
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [api, session.publicId]);

  return (
    <section className="session-state-card card" data-testid="practice-session-complete">
      <AppIcon name="check" size={32} />
      <h1>{t("review.completedTitle")}</h1>
      <p>{t("review.completedSummary").replace("{answered}", String(session.answeredItemCount))
        .replace("{total}", String(session.totalItemCount))}</p>
      <p className="complete-average">
        {t("review.averageScore")}:
        <Tooltip className={`score-badge score-badge-${scoreTone(summary.average)}`} text={t("progress.sessionScoreHint")}>
          {formatScore(summary.average)}
        </Tooltip>
        {/* A skipped question has no score, so the average covers fewer answers than the session has. Say so. */}
        {summary.scored > 0 ? (
          <span className="complete-average-basis">
            {t("review.averageScoreBasis").replace("{scored}", String(summary.scored))
              .replace("{total}", String(session.totalItemCount))}
          </span>
        ) : null}
      </p>
      <div className="session-actions">
        <button className="button button-outline button-pill" type="button" onClick={onReview}>{t("review.reviewAnswers")}</button>
        {again ? <Link className="button button-outline button-pill" href={again}>{t("review.practiseAgain")}</Link> : null}
        <button className="button button-outline button-pill" type="button" onClick={onBackHome}>{t("review.home")}</button>
      </div>
    </section>
  );
}
