"use client";

import { useState, type ReactElement } from "react";
import { useTranslation } from "@/common/i18n";
import type { PracticeCatalogSection, PracticeProgressEntry } from "@/features/practice/contracts";
import { isAwaitingScore } from "./history-filter";
import { HistoryRow } from "./HistoryRow";

/** Sessions shown at first; the rest open with "Xem thêm". */
const AWAITING_PAGE_SIZE = 3;

interface AwaitingScoreSectionProps {
  entries: readonly PracticeProgressEntry[];
  taskName: (code: string) => string;
  sections?: readonly PracticeCatalogSection[];
}

/**
 * At the top of Tiến trình: the sessions with answers still to score, each opening its review where "Chấm điểm" is.
 * Without it the only way in was the "Chưa chấm" filter of the history at the bottom of the page.
 */
export const AwaitingScoreSection = ({ entries, taskName, sections }: AwaitingScoreSectionProps): ReactElement | null => {
  const { t } = useTranslation();
  const [limit, setLimit] = useState(AWAITING_PAGE_SIZE);
  const awaiting = entries.filter(isAwaitingScore);
  if (awaiting.length === 0) return null;

  return (
    <section className="home-section awaiting-score-section" aria-labelledby="awaiting-score-title" data-testid="awaiting-score">
      <h2 id="awaiting-score-title" className="section-title">
        {t("progress.awaitingTitle")} <span className="history-scoring history-scoring-warn">{awaiting.length}</span>
      </h2>
      <p className="estimated-note">{t("progress.awaitingHint")}</p>
      <ul className="card card-flush history-list">
        {awaiting.slice(0, limit).map((entry) => (
          <HistoryRow key={entry.sessionPublicId} entry={entry} taskName={taskName} sections={sections} actionLabel={t("progress.scoreAction")} />
        ))}
      </ul>
      {awaiting.length > limit ? (
        <button type="button" className="button button-outline button-pill history-more"
          onClick={() => setLimit(awaiting.length)}>
          {t("progress.historyShowMore")} ({awaiting.length - limit})
        </button>
      ) : null}
    </section>
  );
};
