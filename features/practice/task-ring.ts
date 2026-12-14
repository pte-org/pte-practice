import type { TranslationKey } from "@/common/i18n";
import type { PracticeCatalogTask } from "./catalog-contracts";
import { scoredQuestionsNeeded, scoreTone } from "./presentation";

export type TaskLevelBand = "high" | "mid" | "low";

export interface TaskRing {
  /** Questions of the task type done, out of those the student can practise. */
  value: number;
  max: number;
  /** How well the scored answers went, or null while there are too few of them to tell. */
  level: { band: TaskLevelBand; label: TranslationKey } | null;
}

const LEVEL_LABELS: Record<TaskLevelBand, TranslationKey> = {
  high: "presentation.levelHigh",
  mid: "presentation.levelMid",
  low: "presentation.levelLow",
};

/**
 * A task type's row: the ring around its icon fills by how many of its questions are done, and a level names how
 * well they went. Practice has no score, so the level is a band (the thresholds of the result screen's filters),
 * never a number.
 */
export function taskRing(task: PracticeCatalogTask): TaskRing {
  const max = Math.max(1, task.availableQuestionCount || task.answeredQuestionCount);
  const value = Math.min(task.answeredQuestionCount, max);
  const enough = task.scoredQuestionCount >= scoredQuestionsNeeded(task.availableQuestionCount);
  const band = enough ? scoreTone(task.averageScore) : "none";
  return { value, max, level: band === "none" ? null : { band, label: LEVEL_LABELS[band] } };
}
