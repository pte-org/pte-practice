"use client";

import Link from "next/link";
import type { ReactElement } from "react";
import { AppIcon, ProgressRing, Tooltip } from "@/common/components";
import { useTranslation } from "@/common/i18n";
import { ActivityIcon } from "@/features/home/ActivityIcon";
import { MOCK_TEST_KIND } from "@/features/practice/constants";
import type { PracticeCatalogSection, PracticeProgressEntry } from "@/features/practice/contracts";
import { toneForSection } from "@/features/practice/icon-tones";
import { PRACTICE_ROUTES } from "@/features/practice/constants";
import { reviewHref } from "@/features/practice/review-return";
import { sessionDisplayName } from "@/features/practice/presentation";
import { EntryScoreBadge } from "./EntryScoreBadge";
import { entrySection, entryStatusLabel, isEntryInProgress } from "./history-filter";

interface HistoryRowProps {
  entry: PracticeProgressEntry;
  taskName: (code: string) => string;
  /** The catalog, to name the skill of a task type for its icon and colour; without it the icon is the skill's own. */
  sections?: readonly PracticeCatalogSection[];
  /** The button text; by default "Tiếp tục" for a live session and "Xem lại" for a finished one. */
  actionLabel?: string;
}

/** One practice session: its icon, name, date, answered count, scoring badges, score and the button that opens it. */
export const HistoryRow = ({ entry, taskName, sections = [], actionLabel }: HistoryRowProps): ReactElement => {
  const { t } = useTranslation();
  const inProgress = isEntryInProgress(entry);
  const targetUrl = inProgress
    ? `${PRACTICE_ROUTES.practiceSession}?sessionId=${entry.sessionPublicId}`
    : reviewHref(entry.sessionPublicId, PRACTICE_ROUTES.progress);
  const badges: Array<{ key: string; tone: string; text: string }> = [];
  if (entry.scoringCount > 0) badges.push({ key: "scoring", tone: "info", text: t("progress.historyScoring").replace("{count}", String(entry.scoringCount)) });
  if (entry.scoringFailedCount > 0) badges.push({ key: "failed", tone: "error", text: t("progress.historyScoringFailed").replace("{count}", String(entry.scoringFailedCount)) });
  // A session still being done is not waiting to be scored yet, the same rule as the Waiting to be scored section.
  if (!inProgress && entry.unscoredAiCount > 0) badges.push({ key: "unscored", tone: "warn", text: t("progress.historyUnscored").replace("{count}", String(entry.unscoredAiCount)) });

  return (
    <li className="history-row">
      <HistoryIcon entry={entry} sections={sections} />
      <Link className="history-copy history-row-link" href={targetUrl}>
        <strong>{sessionDisplayName(entry, taskName, t)}</strong>
        <span>
          {formatDate(entry.completedAt ?? entry.lastActivityAt ?? entry.startedAt)} · {entry.answeredItemCount}/{entry.totalItemCount} · {t(entryStatusLabel(entry))}
          {entry.timingMode ? <> · <span className={`history-timing history-timing-${entry.timingMode.toLowerCase()}`}>
            {entry.timingMode === "TIMED" ? <AppIcon name="timer" size={13} /> : null}
            {t(entry.timingMode === "TIMED" ? "progress.historyTimed" : "progress.historyUntimed")}
          </span></> : null}
        </span>
      </Link>
      {badges.map((badge) => <span key={badge.key} className={`history-scoring history-scoring-${badge.tone}`}>{badge.text}</span>)}
      <EntryScoreBadge entry={entry} />
      <Link className="button button-outline button-pill" href={targetUrl}>
        {actionLabel ?? (inProgress ? t("progress.resume") : t("progress.review"))}
      </Link>
    </li>
  );
};

/**
 * The task's or skill's icon. A session with answers gets a ring in the skill's colour filled by how many of its
 * questions are answered; one with none keeps the bare icon. A mock test's emblem shows its own progress.
 */
const HistoryIcon = ({ entry, sections }: { entry: PracticeProgressEntry; sections: readonly PracticeCatalogSection[] }): ReactElement => {
  const { t } = useTranslation();
  const icon = <ActivityIcon entry={entry} sections={sections} />;
  if (entry.kind === MOCK_TEST_KIND) return <span className="history-icon">{icon}</span>;
  const done = t("presentation.ringDone").replace("{answered}", String(entry.answeredItemCount))
    .replace("{total}", String(entry.totalItemCount));
  return (
    <span className="history-icon skill-task-ring" data-icon-tone={toneForSection(entrySection(entry, sections))}>
      {entry.answeredItemCount > 0 && entry.totalItemCount > 0 ? (
        <Tooltip text={done}>
          <ProgressRing label={done} variant="progress" value={entry.answeredItemCount} max={entry.totalItemCount} size={44} thickness={3}>
            {icon}
          </ProgressRing>
        </Tooltip>
      ) : icon}
    </span>
  );
};

function formatDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
}
