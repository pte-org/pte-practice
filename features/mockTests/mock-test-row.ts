import { scoreTone } from "@/features/practice/presentation";
import type { MockTest, ScoreScale } from "./mock-test-contracts";

export type MockTestAction = "START" | "CONTINUE" | "RETAKE";

/** What the row's button does, from the latest attempt: nothing yet starts, unfinished continues, finished retakes. */
export function mockTestAction(test: MockTest): MockTestAction {
  const status = test.latestAttempt?.status;
  if (status === "OVERVIEW" || status === "IN_PROGRESS") return "CONTINUE";
  if (status === "COMPLETED") return "RETAKE";
  return "START";
}

/** The attempt whose answers can be reviewed: submitted, or closed by its deadline with at least one answer. */
export function reviewableAttempt(test: MockTest): string | null {
  const attempt = test.latestAttempt;
  if (!attempt) return null;
  const readable = attempt.status === "COMPLETED" || (attempt.status === "EXPIRED" && attempt.answeredItemCount > 0);
  return readable ? attempt.sessionPublicId : null;
}

/**
 * Tone of an estimate by its place on its scale, on the same low/mid/high limits as the 0-100 scores; neutral when the
 * scale is unknown.
 */
export const estimateTone = (estimate: number, scale: ScoreScale | null): ReturnType<typeof scoreTone> =>
  scoreTone(scale ? ((estimate - scale.min) / (scale.max - scale.min)) * 100 : null);

/** "2h 15m", "45m", "2h" - the estimated length shown on a row. */
export function formatEstimatedDuration(minutes: number): string {
  const whole = Math.max(0, Math.round(minutes));
  const hours = Math.floor(whole / 60);
  const rest = whole % 60;
  if (hours === 0) return `${rest}m`;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}
