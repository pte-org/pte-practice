"use client";

import type { ReactElement } from "react";
import { useTranslation, type TranslationKey } from "@/common/i18n";
import type { PracticeReviewItem } from "../contracts";
import { formatScore } from "../presentation";
import { groupCount, REVIEW_GROUPS, reviewGroup, type ReviewFilter, type ReviewGroup } from "./review-filter";

interface ReviewPagerProps {
  /** Positions in the review of the questions being shown, in question order. */
  positions: readonly number[];
  index: number;
  onSelect: (index: number) => void;
}

interface ReviewQuestionNavProps extends ReviewPagerProps {
  items: readonly PracticeReviewItem[];
  filter: ReviewFilter;
  onToggleGroup: (group: ReviewGroup) => void;
}

const GROUP_LABELS: Record<ReviewGroup, TranslationKey> = {
  high: "review.chipHigh",
  mid: "review.chipMid",
  low: "review.chipLow",
  answered: "review.chipAnswered",
  empty: "review.chipEmpty",
};

/** Numbered question chips, coloured by score band / not scored / empty; the legend entries filter them by group. */
export const ReviewQuestionNav = ({ items, positions, index, filter, onSelect, onToggleGroup }: ReviewQuestionNavProps): ReactElement => {
  const { t } = useTranslation();
  return (
    <div className="review-nav-block">
      <nav className="review-question-nav" aria-label={t("review.questionNav")}>
        {positions.map((position) => {
          const item = items[position];
          return (
            <button key={item.publicId} type="button" onClick={() => onSelect(position)}
              className={`review-chip review-chip-${reviewGroup(item)}${position === index ? " review-chip-active" : ""}`}
              aria-current={position === index ? "step" : undefined} title={item.score === null ? item.displayName : `${item.displayName} · ${formatScore(item.score)}`}>
              {item.orderIndex + 1}
            </button>
          );
        })}
      </nav>
      <div className="review-chip-legend" role="group" aria-label={t("review.filterLabel")}>
        {REVIEW_GROUPS.map((group) => {
          const count = groupCount(items, filter.sections, group);
          const pressed = filter.groups.includes(group);
          return (
            <button key={group} type="button" className="review-filter" aria-pressed={pressed}
              disabled={count === 0 && !pressed} onClick={() => onToggleGroup(group)}>
              <span className={`review-chip review-chip-${group}`} aria-hidden="true" />
              {t(GROUP_LABELS[group])} ({count})
              <span className="review-filter-check" aria-hidden="true">✓</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/** Previous / position / next under the panels, moving through the questions being shown. */
export const ReviewPager = ({ positions, index, onSelect }: ReviewPagerProps): ReactElement => {
  const { t } = useTranslation();
  const place = positions.indexOf(index);
  return (
    <div className="review-pager">
      <button type="button" className="button button-outline button-pill" disabled={place <= 0}
        onClick={() => onSelect(positions[place - 1])}>{t("presentation.previous")}</button>
      <span>{t("review.pagerPosition").replace("{n}", String(place + 1)).replace("{total}", String(positions.length))}</span>
      <button type="button" className="button button-primary button-pill" disabled={place >= positions.length - 1}
        onClick={() => onSelect(positions[place + 1])}>{t("presentation.next")}</button>
    </div>
  );
};
