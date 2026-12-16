"use client";

import type { ReactElement } from "react";
import { Tooltip } from "@/common/components";
import { useTranslation } from "@/common/i18n";
import { estimateTone } from "@/features/mockTests/mock-test-row";
import type { PracticeProgressEntry } from "@/features/practice/contracts";
import { isEntryInProgress } from "./history-filter";

interface EntryScoreBadgeProps {
  entry: PracticeProgressEntry;
  /** The whole row is a link, so the badge does not take the focus itself. */
  insideLink?: boolean;
}

/**
 * Score of a finished mock test in the history: its estimate out of the top of its scale ("30/90", the same number as
 * its review). Skill and task practice is not scored as a whole, so those sessions show no badge, and neither does a
 * session in progress.
 */
export const EntryScoreBadge = ({ entry, insideLink = false }: EntryScoreBadgeProps): ReactElement | null => {
  const { t } = useTranslation();
  if (isEntryInProgress(entry) || entry.kind !== "MOCK_TEST") return null;
  const { estimatedOverall, estimatedScale } = entry;
  if (estimatedOverall === null) return null;
  return (
    <Tooltip className={`score-badge score-badge-${estimateTone(estimatedOverall, estimatedScale)}`} text={t("progress.estimateHint")}
      focusable={!insideLink}>
      {estimatedScale ? `${estimatedOverall}/${estimatedScale.max}` : estimatedOverall}
    </Tooltip>
  );
};
