"use client";

import { usePathname } from "next/navigation";
import type { ReactElement } from "react";
import { AppIcon, ArrowAction, Button } from "@/common/components";
import { useTranslation } from "@/common/i18n";
import { PRACTICE_ROUTES } from "./constants";
import type { PracticeCatalogTask } from "./contracts";
import { reviewHref } from "./review-return";

/** The task's latest finished session; the scoring counts come with a progress entry. */
export interface CompletedTaskSession {
  sessionPublicId: string;
  answeredItemCount?: number;
  totalItemCount?: number;
  score?: number | null;
  unscoredAiCount?: number;
  retryableFailedCount?: number;
}

/** Answers of the session the student still has to send to the AI scorer: never scored, or failed and still retryable. */
export const awaitingScoreCount = (session: CompletedTaskSession | null | undefined): number =>
  (session?.unscoredAiCount ?? 0) + (session?.retryableFailedCount ?? 0);

export interface TaskActionButtonsProps {
  task: PracticeCatalogTask;
  activeSession?: { sessionPublicId: string; answeredItemCount?: number; totalItemCount?: number } | null;
  completedSession?: CompletedTaskSession | null;
  canStart: boolean;
  onStart: (task: PracticeCatalogTask) => void;
  className?: string;
}

export const TaskActionButtons = ({ task, activeSession, completedSession, canStart, onStart, className }: TaskActionButtonsProps): ReactElement => {
  const pathname = usePathname();
  const { t } = useTranslation();
  const resumeHref = activeSession
    ? `${PRACTICE_ROUTES.practiceSession}?sessionId=${encodeURIComponent(activeSession.sessionPublicId)}` : undefined;
  // One labelled main action: resume a live session, else start a set. A new set puts the
  // unanswered questions first, so it reads "Luyện tiếp" while some are left and "Luyện lại" once all are answered.
  const allAnswered = task.availableQuestionCount > 0 && task.answeredQuestionCount >= task.availableQuestionCount;
  const startOver = Boolean(completedSession) && allAnswered;
  const startLabel = t(!completedSession ? "progress.practise"
    : startOver ? "progress.practiseNewSet" : "progress.practiseRemaining");
  return (
    <div className={`skill-task-actions ${className ?? ""}`.trim()}>
      {!activeSession && completedSession && canStart
        ? <ArrowAction label={t(awaitingScoreCount(completedSession) > 0 ? "progress.scoreAction" : "progress.review")} href={reviewHref(completedSession.sessionPublicId, pathname)} /> : null}
      {activeSession ? <Button variant="secondary" appearance="fill" size="sm" className="task-new-set-button"
        title={t("progress.startNewSetAction")} aria-label={t("progress.startNewSetAction")}
        disabled={!canStart} onClick={() => onStart(task)} leftIcon={<AppIcon name="retake" size={16} />}>
        {t("progress.startNewSetAction")}
      </Button> : null}
      {activeSession && canStart
        ? <ArrowAction className="task-primary-action" label={t("progress.resume")} href={resumeHref} />
        : <ArrowAction className="task-primary-action" label={startLabel} icon={startOver ? "retake" : undefined} disabled={!canStart} onClick={() => onStart(task)} />}
    </div>
  );
};
