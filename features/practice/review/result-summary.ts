import type { PracticeReviewItem } from "../contracts";
import { scoreTone } from "../presentation";

/**
 * The counts at the top of a finished session's result screen. Skill practice has no overall score, so there is no
 * average here: each answer is judged on its own, and the screen says how many are scored and in which band.
 */
export interface ResultSummary {
  total: number;
  answered: number;
  /** Questions with no answer: skipped, or left when the session was submitted early. */
  skipped: number;
  /** Answers with a score, split by the colour band of that score. */
  scored: { total: number; high: number; mid: number; low: number };
  /** Answers with no score yet: not sent for AI scoring, or still being scored. */
  pending: number;
  failed: number;
}

export function resultSummary(items: readonly PracticeReviewItem[]): ResultSummary {
  const answered = items.filter((item) => item.status === "ANSWERED");
  const tones = answered.map((item) => scoreTone(item.score));
  const band = (tone: string): number => tones.filter((entry) => entry === tone).length;
  const scored = { high: band("high"), mid: band("mid"), low: band("low") };
  return {
    total: items.length,
    answered: answered.length,
    skipped: items.length - answered.length,
    scored: { ...scored, total: scored.high + scored.mid + scored.low },
    pending: answered.filter((item) => item.score === null && item.result?.state !== "FAILED").length,
    failed: answered.filter((item) => item.result?.state === "FAILED").length,
  };
}
