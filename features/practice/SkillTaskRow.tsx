"use client";

import type { ReactElement } from "react";
import type { PracticeAccessState } from "./access-state";
import { DuoIcon, LockBadge, ProgressRing, Tooltip } from "@/common/components";
import { useTranslation } from "@/common/i18n";
import { canStartPractice, type PracticeCatalogTask } from "./contracts";
import { iconForTaskType } from "./icon-mapping";
import { toneForSection } from "./icon-tones";
import { taskDisplayName } from "./presentation";
import { taskRing } from "./task-ring";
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
 * Includes icon, title, question counts, score/lock badge, and chevron right action.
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
  const ring = taskRing(task);
  const ringDone = t("presentation.ringDone").replace("{answered}", String(ring.value)).replace("{total}", String(ring.max));
  const ringHint = ring.level
    ? `${ringDone} · ${t("presentation.ringLevel").replace("{level}", t(ring.level.label)).replace("{count}", String(task.scoredQuestionCount))}`
    : `${ringDone} · ${t("presentation.ringNoLevel")}`;

  return (
    <div className={`skill-task-row ${className ?? ""}`.trim()}>
      {/* How much of the task type is done, in the skill's own colour so every row of a skill matches. */}
      <span className="skill-task-ring" data-icon-tone={toneForSection(task.section)}>
        <Tooltip text={ringHint}>
          <ProgressRing label={ringHint} variant={ring.value > 0 ? "progress" : "empty"} value={ring.value} max={ring.max}
            size={48} thickness={3}>
            <DuoIcon name={iconForTaskType(task.code)} tone={toneForSection(task.section)} size={20} />
          </ProgressRing>
        </Tooltip>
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
          {/* How well it goes is a band in words, never a number: practice has no score. */}
          {ring.level ? <> · <em className={`skill-task-level skill-task-level-${ring.level.band}`}>{t(ring.level.label)}</em></> : null}
        </span>
      </span>
      {awaiting > 0 ? (
        <span className="history-scoring history-scoring-warn">{t("progress.historyUnscored").replace("{count}", String(awaiting))}</span>
      ) : null}
      {!canStart ? (
        state === "locked" ? <LockBadge locked label={blockedLabel} /> : <span className="quiet-note" role="status">{blockedLabel}</span>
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
