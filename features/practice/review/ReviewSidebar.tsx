"use client";

import type { ReactElement } from "react";
import { useTranslation } from "@/common/i18n";
import type { PracticeReviewItem } from "../contracts";
import { formatScore, taskDisplayName } from "../presentation";
import { reviewGroup, type ReviewFilter } from "./review-filter";
import {
  activeStatus, GROUP_LABELS, REVIEW_STATUSES, STATUS_LABELS, statusCount, taskGroups, type ReviewStatus,
} from "./review-status";

interface ReviewSidebarProps {
  items: readonly PracticeReviewItem[];
  /** Positions of the questions being shown, in question order. */
  positions: readonly number[];
  index: number;
  filter: ReviewFilter;
  onSelect: (index: number) => void;
  onStatus: (status: ReviewStatus) => void;
}

/**
 * The question list beside the open question: status tabs on top (only the statuses some question has), then the
 * questions grouped by task type with how many of that type were answered. Each question reads at a glance: its
 * number in a circle coloured by where it stands, that standing in a word, and its score once scored.
 */
export const ReviewSidebar = ({ items, positions, index, filter, onSelect, onStatus }: ReviewSidebarProps): ReactElement => {
  const { t } = useTranslation();
  const status = activeStatus(filter);
  return (
    <aside className="review-sidebar" aria-label={t("review.questionNav")}>
      <div className="review-status-filters" role="group" aria-label={t("review.filterLabel")}>
        {REVIEW_STATUSES.map((entry) => {
          const count = statusCount(items, filter.sections, entry);
          if (count === 0 && entry !== status) return null;
          return (
            <button key={entry} type="button" className={`review-status review-status-${entry}`} aria-pressed={entry === status}
              onClick={() => onStatus(entry)}>
              {t(STATUS_LABELS[entry])}<span className="review-status-count">{count}</span>
            </button>
          );
        })}
      </div>
      <div className="review-groups">
        {taskGroups(items, positions).map((group) => (
          <section key={group.taskCode} className="review-group">
            <header className="review-group-head">
              <strong title={taskDisplayName(group.taskCode, group.displayName, t)}>
                {taskDisplayName(group.taskCode, group.displayName, t)}</strong>
              <span>{t("review.groupDone").replace("{done}", String(group.answered)).replace("{total}", String(group.total))}</span>
            </header>
            {group.positions.map((position) => {
              const item = items[position];
              const tone = reviewGroup(item);
              const number = t("review.questionNumber").replace("{n}", String(item.orderIndex + 1));
              const state = t(GROUP_LABELS[tone]);
              const score = item.score !== null ? formatScore(item.score) : null;
              return (
                <button key={item.publicId} type="button" onClick={() => onSelect(position)}
                  className={`review-row review-row-${tone}${position === index ? " review-row-active" : ""}`}
                  aria-current={position === index ? "step" : undefined}
                  aria-label={[number, state, score].filter(Boolean).join(" · ")}>
                  <span className="review-row-number" aria-hidden="true">{item.orderIndex + 1}</span>
                  <span className="review-row-state">{state}</span>
                  {score ? <span className="review-row-score">{score}</span> : null}
                </button>
              );
            })}
          </section>
        ))}
      </div>
    </aside>
  );
};
