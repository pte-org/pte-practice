"use client";

import type { ReactElement } from "react";
import { useTranslation } from "@/common/i18n";
import type { PracticeRubric } from "../rubric-contracts";

interface CriteriaBodyProps {
  rubric: PracticeRubric;
  vi: boolean;
  selectedKey: string | null;
  onSelect: (key: string) => void;
}

/**
 * The trait tabs and the level list of one rubric (same layout as the examiner screen), shown by the review's
 * "Tiêu chí" dialog and by the scoring guide.
 */
export const CriteriaBody = ({ rubric, vi, selectedKey, onSelect }: CriteriaBodyProps): ReactElement => {
  const { t } = useTranslation();
  if (rubric.traits.length === 0) return <p className="rubric-note">{t("review.criteriaNone")}</p>;
  const selected = rubric.traits.find((trait) => trait.key === selectedKey) ?? rubric.traits[0];
  const levels = [...selected.levels].sort((left, right) => right.level - left.level);
  return (
    <div className="rubric-body">
      <div className="rubric-traits" role="tablist">
        {rubric.traits.map((trait) => (
          <button key={trait.key} type="button" role="tab" aria-selected={trait.key === selected.key}
            className={`rubric-trait${trait.key === selected.key ? " rubric-trait-active" : ""}`} onClick={() => onSelect(trait.key)}>
            {vi ? trait.displayNameVi : trait.displayNameEn} <span>/{trait.maxScore ?? t("review.criteriaPerWord")}</span>
          </button>
        ))}
      </div>
      <ul className="rubric-levels">
        {levels.map((entry) => (
          <li key={entry.level}><strong>{t("review.criteriaLevel")} {entry.level}</strong><span>{entry.text}</span></li>
        ))}
      </ul>
      <p className="rubric-note">{t("review.criteriaSource")}</p>
    </div>
  );
};
