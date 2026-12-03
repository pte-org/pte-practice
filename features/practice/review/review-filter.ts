import type { PracticeReviewItem } from "../contracts";
import { scoreTone } from "../presentation";

/** The groups of the question chips, in legend order: scored (by the colour band of the score), answered without a score, no answer. */
export const REVIEW_GROUPS = ["high", "mid", "low", "answered", "empty"] as const;
export type ReviewGroup = (typeof REVIEW_GROUPS)[number];

export function reviewGroup(item: PracticeReviewItem): ReviewGroup {
  const tone = scoreTone(item.score);
  if (tone !== "none") return tone;
  return item.status === "ANSWERED" ? "answered" : "empty";
}

/** Chosen statuses and test sections ("READING"); within each an empty list means all, and a question must match both. */
export interface ReviewFilter {
  groups: readonly ReviewGroup[];
  sections: readonly string[];
}

export const NO_REVIEW_FILTER: ReviewFilter = { groups: [], sections: [] };

const inSections = (item: PracticeReviewItem, sections: readonly string[]): boolean =>
  sections.length === 0 || sections.includes(item.section.toUpperCase());

const toggled = <T>(list: readonly T[], entry: T): T[] =>
  list.includes(entry) ? list.filter((other) => other !== entry) : [...list, entry];

/** Questions of a status within the chosen sections. */
export function groupCount(items: readonly PracticeReviewItem[], sections: readonly string[], group: ReviewGroup): number {
  return items.filter((item) => inSections(item, sections) && reviewGroup(item) === group).length;
}

export const toggleGroup = (filter: ReviewFilter, group: ReviewGroup): ReviewFilter =>
  ({ ...filter, groups: toggled(filter.groups, group) });

/** Also turns off the statuses the new choice of sections has no question for, so the list never ends up empty. */
export function toggleSection(items: readonly PracticeReviewItem[], filter: ReviewFilter, section: string): ReviewFilter {
  const sections = toggled(filter.sections, section);
  return { sections, groups: filter.groups.filter((group) => groupCount(items, sections, group) > 0) };
}

/** Positions of the questions that match the filter. */
export function filteredPositions(items: readonly PracticeReviewItem[], { groups, sections }: ReviewFilter): number[] {
  return items.flatMap((item, position) =>
    inSections(item, sections) && (groups.length === 0 || groups.includes(reviewGroup(item))) ? [position] : []);
}

/** The filtered positions plus the open question, which stays listed if it has just changed group (scored while open). */
export function shownPositions(items: readonly PracticeReviewItem[], filter: ReviewFilter, open: number): number[] {
  const positions = filteredPositions(items, filter);
  return positions.includes(open) ? positions : [...positions, open].sort((a, b) => a - b);
}
