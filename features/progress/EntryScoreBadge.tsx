"use client";

import type { ReactElement } from "react";
import { Tooltip } from "@/common/components";
import { useTranslation } from "@/common/i18n";
import { estimateTone } from "@/features/mockTests/mock-test-row";
import type { PracticeProgressEntry } from "@/features/practice/contracts";
import { formatScore, scoreTone } from "@/features/practice/presentation";
import { isEntryInProgress } from "./history-filter";

interface EntryScoreBadgeProps {
  entry: PracticeProgressEntry;
  /** The whole row is a link, so the badge does not take the focus itself. */
  insideLink?: boolean;
}

/**
 * Score of a finished session in the history: a mock test shows its estimate out of the
 * top of its scale ("30/90", the same number as its review), any other session the mean of its scored answers ("51%"). A session in progress shows none.
 */
export const EntryScoreBadge = ({ entry, insideLink = false }: EntryScoreBadgeProps): ReactElement | null => {
  const { t } = useTranslation();
  if (isEntryInProgress(entry)) return null;
  if (entry.kind === "MOCK_TEST") {
    const { estimatedOverall, estimatedScale } = entry;
    if (estimatedOverall === null) return null;
    return (
      <Tooltip className={`score-badge score-badge-${estimateTone(estimatedOverall, estimatedScale)}`} text={t("progress.estimateHint")}
        focusable={!insideLink}>
        {estimatedScale ? `${estimatedOverall}/${estimatedScale.max}` : estimatedOverall}
      </Tooltip>
    );
  }
  if (entry.score === null || !Number.isFinite(entry.score)) return null;
  return (
    <Tooltip className={`score-badge score-badge-${scoreTone(entry.score)}`} text={t("progress.sessionScoreHint")}
      focusable={!insideLink}>
      {formatScore(entry.score)}
    </Tooltip>
  );
};
