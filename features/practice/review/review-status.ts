import type { TranslationKey } from "@/common/i18n";
import type { PracticeReviewItem } from "../contracts";
import { groupCount, type ReviewFilter, type ReviewGroup } from "./review-filter";

/** The status filters of the question list: one chosen at a time, each standing for one or more chip groups. */
export const REVIEW_STATUSES = ["all", "scored", "pending", "failed", "skipped"] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

const STATUS_GROUPS: Record<ReviewStatus, readonly ReviewGroup[]> = {
  all: [],
  scored: ["high", "mid", "low"],
  pending: ["answered"],
  failed: ["failed"],
  skipped: ["empty"],
};

export const STATUS_LABELS: Record<ReviewStatus, TranslationKey> = {
  all: "review.statusAll",
  scored: "review.statusScored",
  pending: "review.statusPending",
  failed: "review.statusFailed",
  skipped: "review.statusSkipped",
};

/** What a question's row says under its number: the hint band of a scored answer, or where it stands. */
export const GROUP_LABELS: Record<ReviewGroup, TranslationKey> = {
  high: "presentation.levelHigh",
  mid: "presentation.levelMid",
  low: "presentation.levelLow",
  answered: "review.statusPending",
  failed: "review.statusFailed",
  empty: "review.statusSkipped",
};

export const statusGroups = (status: ReviewStatus): ReviewGroup[] => [...STATUS_GROUPS[status]];

/**
 * The status the filter's groups stand for. Choosing a skill can drop the bands it has no question in, so a status
 * still counts as chosen while the groups left are all its own.
 */
export function activeStatus(filter: ReviewFilter): ReviewStatus {
  if (filter.groups.length === 0) return "all";
  return REVIEW_STATUSES.find((status) => status !== "all"
    && filter.groups.every((group) => STATUS_GROUPS[status].includes(group))) ?? "all";
}

/** Questions of a status within the chosen sections. */
export function statusCount(items: readonly PracticeReviewItem[], sections: readonly string[], status: ReviewStatus): number {
  if (status === "all") return items.filter((item) => sections.length === 0 || sections.includes(item.section.toUpperCase())).length;
  return STATUS_GROUPS[status].reduce((total, group) => total + groupCount(items, sections, group), 0);
}

export interface TaskGroup {
  taskCode: string;
  displayName: string;
  /** Positions in the review of the group's questions that are being shown. */
  positions: number[];
  answered: number;
  total: number;
}

/** The shown questions grouped by task type, in the order the session ran them. */
export function taskGroups(items: readonly PracticeReviewItem[], shown: readonly number[]): TaskGroup[] {
  const groups = new Map<string, TaskGroup>();
  items.forEach((item, position) => {
    const group = groups.get(item.taskCode)
      ?? { taskCode: item.taskCode, displayName: item.displayName, positions: [], answered: 0, total: 0 };
    group.total += 1;
    if (item.status === "ANSWERED") group.answered += 1;
    if (shown.includes(position)) group.positions.push(position);
    groups.set(item.taskCode, group);
  });
  return [...groups.values()].filter((group) => group.positions.length > 0);
}
