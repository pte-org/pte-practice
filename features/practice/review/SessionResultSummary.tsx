"use client";

import Link from "next/link";
import type { ReactElement } from "react";
import { AppIcon } from "@/common/components";
import { useTranslation, type TranslationKey } from "@/common/i18n";
import type { PracticeApiClient } from "../api";
import type { PracticeReview, PracticeSession } from "../contracts";
import { MockTestScoringBar } from "../feedback/MockTestScoringBar";
import { sessionDisplayName, skillKey, taskDisplayName } from "../presentation";
import { continueHref } from "../session/complete-actions";
import { resultSummary } from "./result-summary";

interface SessionResultSummaryProps {
  api: PracticeApiClient;
  review: PracticeReview;
  /** The finished session, for its name and "practise again"; null until it loads (or if it cannot). */
  session: PracticeSession | null;
  isMockTest: boolean;
  returnLabel: TranslationKey;
  onBack: () => void;
  onReview: (review: PracticeReview) => void;
}

/**
 * Top of the one result screen a finished session opens on: what was done, how many answers are scored and in which
 * band, and what still waits for a score or failed. Skill practice has no overall score, so there is no average. A
 * mock test shows its estimated scores under this instead, so it keeps only the heading here.
 */
export const SessionResultSummary = ({ api, review, session, isMockTest, returnLabel, onBack, onReview }:
  SessionResultSummaryProps): ReactElement => {
  const { t } = useTranslation();
  const summary = resultSummary(review.items);
  const taskName = (code: string): string =>
    taskDisplayName(code, review.items.find((item) => item.taskCode === code)?.displayName ?? code, t);
  const name = session ? sessionDisplayName(session, taskName, t) : null;
  const again = session && !isMockTest ? continueHref(session) : null;
  // "Practise again" names what it opens: the same skill for a skill session, the same task type otherwise.
  const skill = session?.kind === "SKILL" ? skillKey(session.skillCode) : null;
  const againLabel = skill ? t("review.practiseSkillAgain").replace("{skill}", t(skill)) : t("review.practiseAgain");

  return (
    <section className="result-card" data-testid="practice-session-result">
      <header className="result-head">
        <span className="result-head-icon"><AppIcon name="check" size={24} /></span>
        <div className="result-head-text">
          <h1>{t("review.completedTitle")}{name ? ` · ${name}` : ""}</h1>
          <p>{t("review.completedSummary").replace("{answered}", String(summary.answered))
            .replace("{total}", String(summary.total))}</p>
        </div>
        <div className="review-heading-actions">
          {isMockTest ? <MockTestScoringBar api={api} review={review} onReview={onReview} /> : null}
          <button className="button button-outline button-pill" type="button" onClick={onBack}>{t(returnLabel)}</button>
          {again ? <Link className="button button-primary button-pill" href={again}>{againLabel}</Link> : null}
        </div>
      </header>
      {isMockTest ? null : (
        <ul className="result-stats" aria-label={t("review.resultTitle")}>
          <ResultStat label={t("review.statAnswered")} value={`${summary.answered}/${summary.total}`}
            hint={summary.skipped > 0 ? t("review.statSkipped").replace("{n}", String(summary.skipped)) : t("review.statNoneSkipped")} />
          <ResultStat label={t("review.statScored")} value={`${summary.scored.total}/${summary.answered}`}
            tone={summary.scored.total > 0 ? "high" : "none"}
            hint={summary.scored.total > 0 ? t("review.statScoredBands").replace("{high}", String(summary.scored.high))
              .replace("{mid}", String(summary.scored.mid)).replace("{low}", String(summary.scored.low)) : t("review.statScoredNone")} />
          <ResultStat label={t("review.statPending")} value={String(summary.pending)} tone={summary.pending > 0 ? "pending" : "none"}
            hint={summary.pending > 0 ? t("review.statPendingHint") : t("review.statPendingNone")} />
          <ResultStat label={t("review.statFailed")} value={String(summary.failed)} tone={summary.failed > 0 ? "low" : "none"}
            hint={summary.failed > 0 ? t("review.statFailedHint") : t("review.statFailedNone")} />
        </ul>
      )}
    </section>
  );
};

interface ResultStatProps {
  label: string;
  value: string;
  hint: string;
  tone?: string;
}

const ResultStat = ({ label, value, hint, tone = "none" }: ResultStatProps): ReactElement => (
  <li className={`result-stat result-stat-${tone}`}>
    <span>{label}</span>
    <strong>{value}</strong>
    <small>{hint}</small>
  </li>
);
