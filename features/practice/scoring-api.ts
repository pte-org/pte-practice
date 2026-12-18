import type { Locale } from "@/common/i18n/types";
import { API_PATHS } from "./constants";
import type { PracticeItemResult } from "./contracts";
import { normalizePracticeItemResult } from "./session-contracts";
import { normalizeRubric, type PracticeRubric } from "./rubric-contracts";

type PracticeRequest = <T>(path: string, options?: { method?: string; headers?: Record<string, string> }) => Promise<T>;

/** What pressing "Chấm điểm" on a finished mock test started. */
export interface MockTestScoringStart {
  queuedCount: number;
  scoringCount: number;
}

/** Asks the AI to write its feedback in the language the student reads the app in. */
export const withFeedbackLanguage = (path: string, language?: Locale): string =>
  language ? `${path}?language=${language}` : path;

/** The "Chấm điểm" calls: one answer of a task or skill session, or every unscored answer of a finished mock test. */
export function scoringRequests(request: PracticeRequest, invalid: (code: string) => Error) {
  return {
    requestScoring: async (sessionPublicId: string, itemPublicId: string, language?: Locale): Promise<PracticeItemResult> => {
      const result = normalizePracticeItemResult(await request<unknown>(withFeedbackLanguage(
        `${API_PATHS.practiceSessions}/${sessionPublicId}/items/${itemPublicId}/scoring`, language), { method: "POST" }));
      if (!result) throw invalid("INVALID_ITEM_RESULT");
      return result;
    },
    /** False while the platform admin has AI practice scoring switched off; an unreadable switch counts as on. */
    isPracticeScoringOn: async (): Promise<boolean> => {
      try {
        const response = await request<{ practiceScoring?: unknown } | null>(API_PATHS.aiCapabilities);
        return response?.practiceScoring !== false;
      } catch {
        return true;
      }
    },
    /** A short-lived playback link for the student's own recorded answer. */
    getRecordingUrl: async (mediaPublicId: string): Promise<string | null> => {
      const response = await request<{ url?: unknown }>(`${API_PATHS.mediaObjects}/${mediaPublicId}/preview-url`);
      return typeof response?.url === "string" ? response.url : null;
    },
    /** The criteria (traits and level descriptions) a task type is scored against; empty for objective tasks. */
    getRubric: async (taskType: string): Promise<PracticeRubric> => normalizeRubric(
      await request<unknown>(`${API_PATHS.catalog}/rubrics/${encodeURIComponent(taskType)}`)),
    /** "Thoát không lưu": drops the session when nothing was answered; true when it was dropped. */
    /** "Nộp bài": ends a task or skill session early; false when it has no answer yet (or is a mock test). */
    finishSession: async (sessionPublicId: string): Promise<boolean> =>
      (await request<unknown>(`${API_PATHS.practiceSessions}/${sessionPublicId}/finish`, { method: "POST" })) === true,
    discardSession: async (sessionPublicId: string): Promise<boolean> =>
      (await request<unknown>(`${API_PATHS.practiceSessions}/${sessionPublicId}/discard`, { method: "POST" })) === true,
    requestMockTestScoring: async (sessionPublicId: string, language?: Locale): Promise<MockTestScoringStart> => {
      const response = await request<{ queuedCount?: unknown; scoringCount?: unknown }>(
        withFeedbackLanguage(`${API_PATHS.practiceSessions}/${sessionPublicId}/scoring`, language), { method: "POST" });
      return {
        queuedCount: typeof response?.queuedCount === "number" ? response.queuedCount : 0,
        scoringCount: typeof response?.scoringCount === "number" ? response.scoringCount : 0,
      };
    },
    /** "Chấm lại các câu lỗi" of a finished mock test: queues again every failed answer that may still be retried. */
    retryMockTestScoring: async (sessionPublicId: string, language?: Locale): Promise<MockTestScoringStart> => {
      const response = await request<{ queuedCount?: unknown; scoringCount?: unknown }>(
        withFeedbackLanguage(`${API_PATHS.practiceSessions}/${sessionPublicId}/scoring/retry`, language), { method: "POST" });
      return {
        queuedCount: typeof response?.queuedCount === "number" ? response.queuedCount : 0,
        scoringCount: typeof response?.scoringCount === "number" ? response.scoringCount : 0,
      };
    },
  };
}
