"use client";

import { useState, type ReactElement } from "react";
import { CollapsibleSection, Select, Tabs } from "@/common/components";
import { useTranslation, type TranslationKey } from "@/common/i18n";
import { MOCK_TEST_KIND } from "@/features/practice/constants";
import type { PracticeCatalogSection, PracticeProgressEntry } from "@/features/practice/contracts";
import { skillKey } from "@/features/practice/presentation";
import {
  HISTORY_FILTERS, HISTORY_KINDS, HISTORY_PAGE_SIZE, historyFilterCounts, matchesHistoryFilter, matchesHistoryKind,
  type HistoryFilter, type HistoryKind,
} from "./history-filter";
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
  const [kind, setKind] = useState<HistoryKind>("ALL");
  const [limit, setLimit] = useState(HISTORY_PAGE_SIZE);
  // The status counts follow the chosen type, so each tab says how many rows it would show.
  const ofKind = entries.filter((entry) => matchesHistoryKind(entry, kind, sections ?? []));
  const counts = historyFilterCounts(ofKind);
  const visible = ofKind.filter((entry) => matchesHistoryFilter(entry, filter));
  const changeFilter = (next: string): void => {
    setFilter(next as HistoryFilter);
    setLimit(HISTORY_PAGE_SIZE);
  };
  const changeKind = (next: string): void => {
    setKind(next as HistoryKind);
    setLimit(HISTORY_PAGE_SIZE);
  };
  const kindLabel = (id: HistoryKind): string => {
    if (id === "ALL") return t("progress.historyKindAll");
    if (id === MOCK_TEST_KIND) return t("progress.historyKindMock");
    const key = skillKey(id);
    return key ? t(key) : id;
  };

  return (
    <CollapsibleSection title={t("progress.history")} className="home-section history-section">
      {ready && entries.length === 0 ? <p className="catalog-note">{t("progress.empty")}</p> : null}
      {entries.length ? (
        <>
          <div className="history-toolbar">
            <Tabs ariaLabel={t("progress.history")} value={filter} onChange={changeFilter} variant="minimal"
              className="history-filters"
              items={HISTORY_FILTERS.map((id) => ({ id, label: t(FILTER_LABELS[id]), count: counts[id] }))} />
            <Select id="history-kind" className="history-kind-select" value={kind} aria-label={t("progress.historyKind")}
              options={HISTORY_KINDS.map((id) => ({ value: id, label: kindLabel(id) }))}
              onChange={(event) => changeKind(event.target.value)} />
          </div>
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
