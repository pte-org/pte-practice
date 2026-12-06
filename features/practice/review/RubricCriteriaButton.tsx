"use client";

import { useState, type ReactElement } from "react";
import { AppIcon, Button, Modal } from "@/common/components";
import { useTranslation } from "@/common/i18n";
import { ScoringGuideDialog } from "@/features/scoringGuide/ScoringGuideDialog";
import type { PracticeApiClient } from "../api";
import type { PracticeRubric } from "../rubric-contracts";
import { CriteriaBody } from "./CriteriaBody";

interface RubricCriteriaButtonProps {
  api: PracticeApiClient;
  taskType: string;
}

type RubricState = { status: "idle" | "loading" | "error" } | { status: "ready"; rubric: PracticeRubric };

/** Opens the level descriptions of the task type's traits, one trait at a time (same layout as the examiner screen). */
export const RubricCriteriaButton = ({ api, taskType }: RubricCriteriaButtonProps): ReactElement => {
  const { t, locale } = useTranslation();
  const [open, setOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [state, setState] = useState<RubricState>({ status: "idle" });
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const openCriteria = (): void => {
    setOpen(true);
    if (state.status === "ready" || state.status === "loading") return;
    setState({ status: "loading" });
    void api.getRubric(taskType).then((rubric) => setState({ status: "ready", rubric }))
      .catch(() => setState({ status: "error" }));
  };

  // One dialog at a time: the criteria close before the scoring guide opens.
  const openGuide = (): void => {
    setOpen(false);
    setGuideOpen(true);
  };

  return (
    <>
      <Button type="button" variant="primary" appearance="outline" size="sm" onClick={openCriteria}>{t("review.criteria")}</Button>
      <Modal open={open} onClose={() => setOpen(false)} size="xl"
        title={`${t("review.criteriaTitle")} · ${taskType.replaceAll("_", " ")}`}>
        {state.status === "ready" ? <CriteriaBody rubric={state.rubric} vi={locale === "vi"} selectedKey={selectedKey}
          onSelect={setSelectedKey} /> : (
          <p className="rubric-note">{t(state.status === "error" ? "review.criteriaError" : "review.criteriaLoading")}</p>
        )}
        <button type="button" className="rubric-guide-link" onClick={openGuide}>
          {t("review.criteriaGuideLink")} <AppIcon name="arrowRight" size={14} />
        </button>
      </Modal>
      <ScoringGuideDialog open={guideOpen} onClose={() => setGuideOpen(false)} initialTaskCode={taskType} />
    </>
  );
};
