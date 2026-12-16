import type { TranslationKey } from "@/common/i18n";

/**
 * Why an answer could not be scored, in the student's terms, from the failure code the server keeps for it
 * (PracticeScoringFailure on the API, plus the practice side's TIMED_OUT). The student learns whether to wait and
 * score again or whether their own answer was the problem, instead of a bare "could not score".
 */
const FAILURE_REASONS: Record<string, TranslationKey> = {
  PROVIDER_UNAVAILABLE: "score.failedBusy",
  BUDGET_EXCEEDED: "score.failedBusy",
  PROVIDER_RESPONSE_INVALID: "score.failedBusy",
  TIMED_OUT: "score.failedBusy",
  AI_DISABLED: "score.failedDisabled",
  INVALID_PAYLOAD: "score.failedInvalidAnswer",
  PROVIDER_REJECTED: "score.failedRejected",
  UNSUPPORTED_TASK_TYPE: "score.failedUnsupported",
  INTERNAL: "score.failedInternal",
};

export function scoringFailureReason(failureCode: string | null): TranslationKey {
  return (failureCode && FAILURE_REASONS[failureCode]) || "score.failedInternal";
}
