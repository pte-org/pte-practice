"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useToast } from "@/common/components";
import { useTranslation } from "@/common/i18n";
import type { PracticeApiClient } from "./api";
import type { PracticeReview } from "./contracts";
import { POLL_MAX_DELAY_MS, POLL_TIMEOUT_MS } from "./scoring-poll";

export interface ScoringCounts {
  unscored: number;
  scoring: number;
  /** Failed answers that may still be scored again (a passing failure, attempts left). */
  retryable: number;
  /** Failed answers that can no longer be scored. */
  notRetryable: number;
}

/** Unscored, still-scoring and failed answers of a review, from each answer's scoring state. */
export function scoringCounts(review: PracticeReview): ScoringCounts {
  const counts: ScoringCounts = { unscored: 0, scoring: 0, retryable: 0, notRetryable: 0 };
  for (const item of review.items) {
    const result = item.result;
    if (result?.state === "NONE") counts.unscored += 1;
    if (result?.state === "SCORING") counts.scoring += 1;
    if (result?.state === "FAILED") {
      if (result.retryable) counts.retryable += 1;
      else counts.notRetryable += 1;
    }
  }
  return counts;
}

export interface MockTestScoringControls {
  requesting: boolean;
  /** "Chấm điểm": queue every unscored answer, then refresh the review until none is scoring. A failure shows a toast. */
  scoreAll: () => void;
  /** "Chấm lại các câu lỗi": queue again every failed answer that may still be retried, then watch as scoreAll does. */
  retryFailed: () => void;
}

/**
 * The finished mock test's "Chấm điểm". After the request, and whenever the review is opened while answers are still
 * scoring, the review is reloaded every few seconds so each answer's result and the estimated scores appear as they
 * settle.
 */
export function useMockTestScoring(api: PracticeApiClient, review: PracticeReview,
  onReview: (review: PracticeReview) => void): MockTestScoringControls {
  const [requesting, setRequesting] = useState(false);
  const [watchRun, setWatchRun] = useState(0);
  const scoring = scoringCounts(review).scoring;
  const sessionId = review.sessionPublicId;
  // The AI writes its feedback in the language the student reads the app in when they ask.
  const { t, locale } = useTranslation();
  const { showToast } = useToast();
  const onReviewRef = useRef(onReview);

  useEffect(() => {
    onReviewRef.current = onReview;
  }, [onReview]);

  useEffect(() => {
    if (scoring === 0) return;
    const startedAt = Date.now();
    let cancelled = false;
    const timer = window.setInterval(() => {
      if (Date.now() - startedAt > POLL_TIMEOUT_MS * 5) {
        window.clearInterval(timer);
        return;
      }
      void api.getReview(sessionId).then((next) => {
        if (!cancelled) onReviewRef.current(next);
      }).catch(() => undefined);
    }, POLL_MAX_DELAY_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [api, sessionId, scoring, watchRun]);

  const start = useCallback((send: () => Promise<unknown>) => {
    setRequesting(true);
    send()
      .then(() => api.getReview(sessionId))
      .then((next) => {
        onReviewRef.current(next);
        setWatchRun((run) => run + 1);
      })
      .catch(() => showToast(t("review.scoreAllError"), { tone: "error" }))
      .finally(() => setRequesting(false));
  }, [api, sessionId, showToast, t]);

  const scoreAll = useCallback(() => start(() => api.requestMockTestScoring(sessionId, locale)),
    [start, api, sessionId, locale]);
  const retryFailed = useCallback(() => start(() => api.retryMockTestScoring(sessionId, locale)),
    [start, api, sessionId, locale]);

  return { requesting, scoreAll, retryFailed };
}
