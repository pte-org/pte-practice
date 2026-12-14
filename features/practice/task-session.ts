import type { PracticeProgressEntry } from "./contracts";

function activityTime(entry: PracticeProgressEntry): number {
  for (const value of [entry.lastActivityAt, entry.startedAt]) {
    const timestamp = Date.parse(value ?? "");
    if (Number.isFinite(timestamp)) return timestamp;
  }
  return 0;
}

/** Resume only a live session, choosing the most recently used one for the task. */
export function latestActiveTaskSession(entries: PracticeProgressEntry[], taskCode: string): PracticeProgressEntry | undefined {
  return entries.filter((entry) => entry.taskCode === taskCode && entry.status === "IN_PROGRESS" && entry.sessionStatus === "IN_PROGRESS")
    .sort((a, b) => activityTime(b) - activityTime(a))[0];
}

const isFinished = (entry: PracticeProgressEntry): boolean =>
  entry.status !== "IN_PROGRESS" && entry.sessionStatus !== "IN_PROGRESS";

/**
 * The latest finished session that practised a task type: one of that task type alone, or a skill session of its
 * skill, which mixes the skill's task types. The task's row links its review, where the answers behind the task's
 * level can be seen. A progress entry does not list the task types of a skill session, so one is only taken for a
 * task type the student has answered questions of: a task type never done has nothing to review.
 */
export function latestFinishedTaskSession(entries: PracticeProgressEntry[],
  task: { code: string; section: string; answeredQuestionCount: number }): PracticeProgressEntry | undefined {
  const skill = task.section.toUpperCase();
  const skillSessionCounts = task.answeredQuestionCount > 0;
  return entries.filter((entry) => isFinished(entry) && (entry.taskCode === task.code
    || (skillSessionCounts && entry.kind === "SKILL" && entry.skillCode?.toUpperCase() === skill)))
    .sort((a, b) => activityTime(b) - activityTime(a))[0];
}
