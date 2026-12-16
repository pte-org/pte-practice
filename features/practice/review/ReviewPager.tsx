"use client";

import type { ReactElement } from "react";
import { useTranslation } from "@/common/i18n";

interface ReviewPagerProps {
  /** Positions in the review of the questions being shown, in question order. */
  positions: readonly number[];
  index: number;
  onSelect: (index: number) => void;
}

/** Previous / position / next under the open question, moving through the questions being shown. */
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
