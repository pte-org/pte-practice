"use client";

import { useEffect, useMemo, useRef, useState, type ReactElement } from "react";
import { AppIcon, DuoIcon, LoadingState, Modal, Tabs } from "@/common/components";
import { useTranslation, type TranslationKey } from "@/common/i18n";
import { createPracticeApiClient } from "@/features/practice/api";
import { orderCatalogSections } from "@/features/practice/catalog-order";
import { iconForSection } from "@/features/practice/icon-mapping";
import { toneForSection } from "@/features/practice/icon-tones";
import { skillKey, taskDisplayName } from "@/features/practice/presentation";
import { usePractice } from "@/features/practice/PracticeProvider";
import { CriteriaBody } from "@/features/practice/review/CriteriaBody";
import type { PracticeRubric } from "@/features/practice/rubric-contracts";
import {
  SCORING_GUIDE_SKILLS, SCORING_GUIDE_TAB_LABELS, SCORING_GUIDE_TEXT_TABS, type ScoringGuideSection, type ScoringGuideTabId,
} from "./constants";
import "@/features/practice/review/review.css";
import "./scoring-guide.css";

const TAB_ORDER: readonly ScoringGuideTabId[] = ["item", "mock", "criteria"];

interface ScoringGuideDialogProps {
  open: boolean;
  onClose: () => void;
  /** The task type to show first in the criteria tab, when opened from a reviewed answer. */
  initialTaskCode?: string;
}

/**
 * "Cách chấm điểm": what a practice score is based on, in plain words, with the criteria of each speaking or writing
 * task type. It explains the levels and the 10-90 estimate but never the trait weights, which stay internal.
 */
export function ScoringGuideDialog({ open, onClose, initialTaskCode }: ScoringGuideDialogProps): ReactElement {
  const { t } = useTranslation();
  const [tab, setTab] = useState<ScoringGuideTabId>("item");
  return (
    <Modal open={open} onClose={onClose} size="xl" className="scoring-guide-modal" title={t("scoringGuide.title")}
      titleIcon={<AppIcon name="info" size={18} />}>
      <p className="scoring-guide-disclaimer">{t("scoringGuide.disclaimer")}</p>
      <Tabs ariaLabel={t("scoringGuide.title")} value={tab} onChange={(value) => setTab(value as ScoringGuideTabId)}
        variant="minimal" items={TAB_ORDER.map((id) => ({ id, label: t(SCORING_GUIDE_TAB_LABELS[id]) }))} />
      <div className="scoring-guide-panel" role="tabpanel">
        {tab === "criteria" ? <CriteriaExplorer initialTaskCode={initialTaskCode} />
          : SCORING_GUIDE_TEXT_TABS[tab].map((section) => <GuideSection key={section.id} section={section} />)}
      </div>
    </Modal>
  );
}

function GuideSection({ section }: { section: ScoringGuideSection }): ReactElement {
  const { t } = useTranslation();
  return (
    <section className="scoring-guide-section" aria-labelledby={`scoring-guide-${section.id}`}>
      <h3 id={`scoring-guide-${section.id}`}><AppIcon name={section.icon} size={18} /> {t(section.title)}</h3>
      {section.body ? <p>{t(section.body)}</p> : null}
      {section.points.length > 0 ? (
        <ul className="scoring-guide-points">{section.points.map((point) => <li key={point}>{t(point)}</li>)}</ul>
      ) : null}
    </section>
  );
}

/** A task type absent from the map is still loading. */
type RubricState = { status: "error" } | { status: "ready"; rubric: PracticeRubric };

/** Pick a speaking or writing task type to read its criteria and levels, as the review's "Tiêu chí" dialog shows them. */
function CriteriaExplorer({ initialTaskCode }: { initialTaskCode?: string }): ReactElement {
  const { t, locale } = useTranslation();
  const { catalog, catalogStatus } = usePractice();
  const api = useMemo(() => createPracticeApiClient(), []);
  const sections = useMemo(() => orderCatalogSections(catalog.sections)
    .filter((section) => SCORING_GUIDE_SKILLS.includes(section.code))
    .map((section) => ({ ...section, taskTypes: section.taskTypes.filter((task) => task.scored) }))
    .filter((section) => section.taskTypes.length > 0), [catalog.sections]);
  const initialSkill = sections.find((section) => section.taskTypes.some((task) => task.code === initialTaskCode))?.code;
  const [skill, setSkill] = useState<string | null>(initialSkill ?? null);
  const [taskCode, setTaskCode] = useState<string | null>(initialTaskCode ?? null);
  const [traitKey, setTraitKey] = useState<string | null>(null);
  const [rubrics, setRubrics] = useState<Record<string, RubricState>>({});
  const requested = useRef(new Set<string>());

  const currentSection = sections.find((section) => section.code === skill) ?? sections[0];
  const currentTask = currentSection?.taskTypes.find((task) => task.code === taskCode) ?? currentSection?.taskTypes[0];
  const current = currentTask ? rubrics[currentTask.code] : undefined;

  // Each task type's criteria are fetched once, when it is first shown; until they arrive the panel says "loading".
  useEffect(() => {
    const code = currentTask?.code;
    if (!code || requested.current.has(code)) return;
    requested.current.add(code);
    void api.getRubric(code)
      .then((rubric) => setRubrics((previous) => ({ ...previous, [code]: { status: "ready", rubric } })))
      .catch(() => setRubrics((previous) => ({ ...previous, [code]: { status: "error" } })));
  }, [api, currentTask?.code]);

  const pickSkill = (code: string): void => {
    setSkill(code);
    setTaskCode(null);
    setTraitKey(null);
  };
  const pickTask = (code: string): void => {
    setTaskCode(code);
    setTraitKey(null);
  };

  if (!currentSection || !currentTask) {
    return catalogStatus === "ready"
      ? <p className="rubric-note">{t("scoringGuide.criteriaEmpty")}</p>
      : <LoadingState compact message={t("review.criteriaLoading")} />;
  }
  return (
    <div className="scoring-guide-criteria">
      <p className="scoring-guide-lead">{t("scoringGuide.criteriaBody")}</p>
      <div className="scoring-guide-skills" role="group" aria-label={t("scoringGuide.criteriaSkills")}>
        {sections.map((section) => {
          const key = skillKey(section.code);
          return (
            <button key={section.code} type="button" aria-pressed={section.code === currentSection.code}
              className={`scoring-guide-chip${section.code === currentSection.code ? " scoring-guide-chip-active" : ""}`}
              onClick={() => pickSkill(section.code)}>
              <DuoIcon name={iconForSection(section.code)} tone={toneForSection(section.code)} size={16} />
              {key ? t(key) : section.displayName}
            </button>
          );
        })}
      </div>
      <div className="scoring-guide-tasks" role="group" aria-label={t("scoringGuide.criteriaTasks")}>
        {currentSection.taskTypes.map((task) => (
          <button key={task.code} type="button" aria-pressed={task.code === currentTask.code}
            className={`scoring-guide-task${task.code === currentTask.code ? " scoring-guide-task-active" : ""}`}
            onClick={() => pickTask(task.code)}>
            {taskDisplayName(task.code, task.displayName, (key: TranslationKey) => t(key))}
          </button>
        ))}
      </div>
      {current?.status === "ready" ? (
        <CriteriaBody rubric={current.rubric} vi={locale === "vi"} selectedKey={traitKey} onSelect={setTraitKey} />
      ) : (
        <p className="rubric-note">{t(current?.status === "error" ? "review.criteriaError" : "review.criteriaLoading")}</p>
      )}
    </div>
  );
}
