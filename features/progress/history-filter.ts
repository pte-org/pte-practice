import type { TranslationKey } from "@/common/i18n";
import { MOCK_TEST_KIND } from "@/features/practice/constants";
import type { PracticeCatalogSection, PracticeProgressEntry } from "@/features/practice/contracts";

export type HistoryFilter = "ALL" | "IN_PROGRESS" | "COMPLETED" | "AWAITING_SCORE";

export const HISTORY_FILTERS: readonly HistoryFilter[] = ["ALL", "IN_PROGRESS", "COMPLETED", "AWAITING_SCORE"];

/** Rows shown at first and added by each "Xem thêm" press. */
export const HISTORY_PAGE_SIZE = 10;

export const isEntryInProgress = (entry: PracticeProgressEntry): boolean =>
  entry.status === "IN_PROGRESS" && entry.sessionStatus === "IN_PROGRESS";

/** Closed by its deadline before the student submitted it: neither resumable nor completed. */
export const isEntryExpired = (entry: PracticeProgressEntry): boolean => entry.sessionStatus === "EXPIRED";

export const entryStatusLabel = (entry: PracticeProgressEntry): TranslationKey => {
  if (isEntryExpired(entry)) return "progress.expired";
  return isEntryInProgress(entry) ? "progress.inProgress" : "progress.completed";
};

/** The skill a session belongs to: its task type's skill, or the skill it practised. */
export const entrySection = (entry: PracticeProgressEntry, sections: readonly PracticeCatalogSection[]): string =>
  sections.find((item) => item.taskTypes.some((task) => task.code === entry.taskCode))?.code ?? entry.skillCode ?? "";

/** A closed session with answers the student can still send to the AI: never scored, or failed and still retryable. */
export const isAwaitingScore = (entry: PracticeProgressEntry): boolean =>
  !isEntryInProgress(entry) && (entry.unscoredAiCount > 0 || entry.retryableFailedCount > 0);

export const matchesHistoryFilter = (entry: PracticeProgressEntry, filter: HistoryFilter): boolean => {
  switch (filter) {
    case "IN_PROGRESS": return isEntryInProgress(entry);
    case "COMPLETED": return !isEntryInProgress(entry) && !isEntryExpired(entry);
    case "AWAITING_SCORE": return isAwaitingScore(entry);
    default: return true;
  }
};

/** The session type picker: every session, one skill's practice sessions, or the mock tests. */
export type HistoryKind = "ALL" | "SPEAKING" | "WRITING" | "READING" | "LISTENING" | typeof MOCK_TEST_KIND;

export const HISTORY_KINDS: readonly HistoryKind[] = ["ALL", "SPEAKING", "WRITING", "READING", "LISTENING", MOCK_TEST_KIND];

/** A mock test spans every skill, so it shows only under its own type, never under a skill. */
export const matchesHistoryKind = (entry: PracticeProgressEntry, kind: HistoryKind,
  sections: readonly PracticeCatalogSection[]): boolean => {
  if (kind === "ALL") return true;
  if (entry.kind === MOCK_TEST_KIND) return kind === MOCK_TEST_KIND;
  return kind !== MOCK_TEST_KIND && entrySection(entry, sections).toUpperCase() === kind;
};

export const historyFilterCounts =(entries: readonly PracticeProgressEntry[]): Record<HistoryFilter, number> => {
  const counts: Record<HistoryFilter, number> = { ALL: 0, IN_PROGRESS: 0, COMPLETED: 0, AWAITING_SCORE: 0 };
  for (const entry of entries) {
    for (const filter of HISTORY_FILTERS) {
      if (matchesHistoryFilter(entry, filter)) counts[filter] += 1;
    }
  }
  return counts;
};
