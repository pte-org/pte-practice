"use client";

import type { ReactElement } from "react";
import type { PracticeAccessState } from "./access-state";
import { DuoIcon, LockBadge } from "@/common/components";
import { useTranslation } from "@/common/i18n";
import { canStartPractice, type PracticeCatalogTask } from "./contracts";
import { iconForTaskType } from "./icon-mapping";
import { toneForSection } from "./icon-tones";
import { formatScore, scoreTone, taskDisplayName } from "./presentation";
import { awaitingScoreCount, TaskActionButtons, type CompletedTaskSession } from "./TaskActionButtons";

export interface SkillTaskRowProps {
  task: PracticeCatalogTask;
  isPracticeUnlocked: boolean;
  accessState?: PracticeAccessState;
  contentState?: "ready" | "loading" | "error";
  activeSession?: {
    sessionPublicId: string;
    answeredItemCount: number;
    totalItemCount: number;
  } | null;
  completedSession?: CompletedTaskSession | null;
  onStart: (task: PracticeCatalogTask) => void;
  className?: string;
}

/**
 * Unified task row component used in both Trang chủ (Home) and Tiến độ (Progress).
 * Includes icon, title, question counts, in-progress indicator, score/lock badge, and chevron right action.
 */
export const SkillTaskRow = ({
  task,
  isPracticeUnlocked,
  activeSession,
  completedSession,
  onStart,
  className,
  accessState,
  contentState = "ready",
}: SkillTaskRowProps): ReactElement => {
  const { t } = useTranslation();
  const state = accessState ?? (isPracticeUnlocked ? "unlocked" : "locked");
  const canStart = contentState === "ready" && isPracticeUnlocked && canStartPractice("UNLOCKED", task);
  const blockedLabel = state === "locked" ? t("common.lockedAction")
    : state === "error" || contentState === "error" ? t("common.unavailableAction")
      : state === "loading" || contentState === "loading" ? t("ui.accessChecking") : t("common.unavailableAction");

  const awaiting = awaitingScoreCount(completedSession);

  return (
    <div className={`skill-task-row ${className ?? ""}`.trim()}>
      <span className="skill-task-icon" aria-hidden="true">
        <DuoIcon name={iconForTaskType(task.code)} tone={toneForSection(task.section)} />
      </span>
      <span className="skill-task-copy">
        <strong>{taskDisplayName(task.code, task.displayName, t)}</strong>
        <span>
          {task.availableQuestionCount > 0
            ? t("presentation.answeredOfTotal").replace("{answered}", String(Math.min(task.answeredQuestionCount,
              task.availableQuestionCount))).replace("{total}", String(task.availableQuestionCount))
            : task.answeredQuestionCount > 0
              ? `${task.answeredQuestionCount} ${t("presentation.answers")}`
              : t("presentation.statusPending")}
          {activeSession ? (
            <span className="active-session-indicator">
              {" "}· {t("progress.inProgress")} ({activeSession.answeredItemCount}/{activeSession.totalItemCount})
            </span>
          ) : null}
        </span>
      </span>
      {awaiting > 0 ? (
        <span className="history-scoring history-scoring-warn">{t("progress.historyUnscored").replace("{count}", String(awaiting))}</span>
      ) : null}
      {!canStart ? (
        state === "locked" ? <LockBadge locked label={blockedLabel} /> : <span className="quiet-note" role="status">{blockedLabel}</span>
      ) : task.averageScore !== null && Number.isFinite(task.averageScore) ? (
        <span className={`score-badge score-badge-${scoreTone(task.averageScore)}`}>
          {formatScore(task.averageScore)}
        </span>
      ) : null}
      <TaskActionButtons
        task={task}
        activeSession={activeSession}
        completedSession={completedSession}
        canStart={canStart}
        onStart={onStart}
      />
    </div>
  );
};
