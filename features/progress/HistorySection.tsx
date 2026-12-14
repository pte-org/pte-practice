"use client";

import { useState, type ReactElement } from "react";
import { CollapsibleSection, Tabs } from "@/common/components";
import { useTranslation, type TranslationKey } from "@/common/i18n";
import type { PracticeCatalogSection, PracticeProgressEntry } from "@/features/practice/contracts";
import { HISTORY_FILTERS, HISTORY_PAGE_SIZE, historyFilterCounts, matchesHistoryFilter, type HistoryFilter } from "./history-filter";
import { HistoryRow } from "./HistoryRow";

const FILTER_LABELS: Record<HistoryFilter, TranslationKey> = {
  ALL: "progress.historyFilterAll",
  IN_PROGRESS: "progress.historyFilterInProgress",
  COMPLETED: "progress.historyFilterCompleted",
  AWAITING_SCORE: "progress.historyFilterAwaitingScore",
};

interface HistorySectionProps {
  entries: readonly PracticeProgressEntry[];
  ready: boolean;
  taskName: (code: string) => string;
  sections?: readonly PracticeCatalogSection[];
}

export const HistorySection = ({ entries, ready, taskName, sections }: HistorySectionProps): ReactElement => {
  const { t } = useTranslation();
  const [filter, setFilter] = useState<HistoryFilter>("ALL");
  const [limit, setLimit] = useState(HISTORY_PAGE_SIZE);
  const counts = historyFilterCounts(entries);
  const visible = entries.filter((entry) => matchesHistoryFilter(entry, filter));
  const changeFilter = (next: string): void => {
    setFilter(next as HistoryFilter);
    setLimit(HISTORY_PAGE_SIZE);
  };

  return (
    <CollapsibleSection title={t("progress.history")} className="home-section history-section">
      {ready && entries.length === 0 ? <p className="catalog-note">{t("progress.empty")}</p> : null}
      {entries.length ? (
        <>
          <Tabs ariaLabel={t("progress.history")} value={filter} onChange={changeFilter} variant="minimal"
            className="history-filters"
            items={HISTORY_FILTERS.map((id) => ({ id, label: t(FILTER_LABELS[id]), count: counts[id] }))} />
          {visible.length === 0 ? <p className="catalog-note">{t("progress.historyFilterEmpty")}</p> : (
            <ul className="card card-flush history-list">
              {visible.slice(0, limit).map((entry) => (
                <HistoryRow key={entry.sessionPublicId} entry={entry} taskName={taskName} sections={sections} />
              ))}
            </ul>
          )}
          {visible.length > limit ? (
            <button type="button" className="button button-outline button-pill history-more"
              onClick={() => setLimit((current) => current + HISTORY_PAGE_SIZE)}>
              {t("progress.historyShowMore")} ({visible.length - limit})
            </button>
          ) : null}
        </>
      ) : null}
    </CollapsibleSection>
  );
};
