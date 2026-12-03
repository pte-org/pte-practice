"use client";

import Link from "next/link";
import type { ReactElement } from "react";
import { useTranslation } from "@/common/i18n";
import type { PracticeProgressEntry } from "@/features/practice/contracts";
import { PRACTICE_ROUTES } from "@/features/practice/constants";
import { reviewHref } from "@/features/practice/review-return";
import { formatScore, scoreTone, sessionDisplayName } from "@/features/practice/presentation";
import { entryStatusLabel, isEntryInProgress } from "./history-filter";

interface HistoryRowProps {
  entry: PracticeProgressEntry;
  taskName: (code: string) => string;
  /** The button text; by default "Tiếp tục" for a live session and "Xem lại" for a finished one. */
  actionLabel?: string;
}

/** One practice session: name, date, answered count, scoring badges, score and the button that opens it. */
export const HistoryRow = ({ entry, taskName, actionLabel }: HistoryRowProps): ReactElement => {
  const { t } = useTranslation();
  const inProgress = isEntryInProgress(entry);
  const targetUrl = inProgress
    ? `${PRACTICE_ROUTES.practiceSession}?sessionId=${entry.sessionPublicId}`
    : reviewHref(entry.sessionPublicId, PRACTICE_ROUTES.progress);
  const badges: Array<{ key: string; tone: string; text: string }> = [];
  if (entry.scoringCount > 0) badges.push({ key: "scoring", tone: "info", text: t("progress.historyScoring").replace("{count}", String(entry.scoringCount)) });
  if (entry.scoringFailedCount > 0) badges.push({ key: "failed", tone: "error", text: t("progress.historyScoringFailed").replace("{count}", String(entry.scoringFailedCount)) });
  if (entry.unscoredAiCount > 0) badges.push({ key: "unscored", tone: "warn", text: t("progress.historyUnscored").replace("{count}", String(entry.unscoredAiCount)) });

  return (
    <li className="history-row">
      <Link className="history-copy history-row-link" href={targetUrl}>
        <strong>{sessionDisplayName(entry, taskName, t)}</strong>
        <span>{formatDate(entry.completedAt ?? entry.lastActivityAt ?? entry.startedAt)} · {entry.answeredItemCount}/{entry.totalItemCount} · {t(entryStatusLabel(entry))}</span>
      </Link>
      {badges.map((badge) => <span key={badge.key} className={`history-scoring history-scoring-${badge.tone}`}>{badge.text}</span>)}
      {/* The score averages only the answered items, so a half-done session would read as 100%. */}
      {!inProgress && entry.score !== null && Number.isFinite(entry.score) ? (
        <span className={`score-badge score-badge-${scoreTone(entry.score)}`}>{formatScore(entry.score)}</span>
      ) : null}
      <Link className="button button-outline button-pill" href={targetUrl}>
        {actionLabel ?? (inProgress ? t("progress.resume") : t("progress.review"))}
      </Link>
    </li>
  );
};

function formatDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
}
