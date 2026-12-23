"use client";

import type { ReactElement } from "react";
import { AppIcon, ErrorBanner, Skeleton, Tooltip } from "@/common/components";
import { useTranslation } from "@/common/i18n";
import { orderCatalogSections } from "@/features/practice/catalog-order";
import { usePractice } from "@/features/practice/PracticeProvider";
import { formatScore, taskDisplayName } from "@/features/practice/presentation";
import { AwaitingScoreSection } from "./AwaitingScoreSection";
import { HistorySection } from "./HistorySection";
import { progressMetrics } from "./progress-summary";
import { useWorkspaceProgress } from "@/features/workspace/WorkspaceProgressProvider";

export const ProgressView = (): ReactElement => {
  const { catalog } = usePractice();
  const { t } = useTranslation();
  const { progress, status: loadState, refresh: loadProgress } = useWorkspaceProgress();
  const sections = orderCatalogSections(catalog.sections);

  const metrics = progressMetrics(progress);
  const taskName = (code: string) => {
    const found = sections.flatMap((section) => section.taskTypes).find((task) => task.code === code);
    return taskDisplayName(code, found?.displayName ?? code, t);
  };
  const cells = [
    { label: t("progress.metricSessions"), value: String(metrics.sessions), icon: "responses" as const },
    { label: t("progress.metricCompleted"), value: String(metrics.completed), icon: "check" as const },
    { label: t("progress.metricAnswered"), value: String(metrics.answered), icon: "writing" as const },
    { label: t("progress.metricAverage"), value: formatScore(metrics.averageScore), icon: "progress" as const, hint: t("progress.metricAverageHint") },
  ];

  return (
    <div className="page-column" data-testid="progress-page">
      <h2 className="section-title">{t("progress.title")}</h2>
      {loadState === "error" ? (
        <ErrorBanner message={t("progress.loadError")} retryLabel={t("common.tryAgain")} onRetry={() => void loadProgress()} />
      ) : null}
      <div className="metric-grid" aria-busy={loadState === "loading"}>
        {cells.map((cell) => (
          <div className="card metric-card" key={cell.label}>
            <AppIcon name={cell.icon} size={20} />
            <span>{cell.label}</span>
            {loadState === "loading" ? <Skeleton variant="title" />
              : cell.hint ? <Tooltip as="strong" className="metric-hint" text={cell.hint}>{cell.value}</Tooltip>
                : <strong>{cell.value}</strong>}
          </div>
        ))}
      </div>
      <p className="estimated-note" data-testid="progress-practice-note">{t("progress.practiceNote")}</p>

      <AwaitingScoreSection entries={progress.entries} taskName={taskName} sections={sections} />

      <HistorySection entries={progress.entries} ready={loadState === "ready"} taskName={taskName} sections={sections} />
    </div>
  );
};
