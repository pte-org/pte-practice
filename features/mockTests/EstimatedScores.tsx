"use client";

import { AppIcon, DuoIcon, Tooltip } from "@/common/components";
import { useTranslation } from "@/common/i18n";
import type { TranslationKey } from "@/common/i18n";
import { iconForSection } from "@/features/practice/icon-mapping";
import { toneForSection } from "@/features/practice/icon-tones";
import type { EstimatedScores as EstimatedScoresData } from "./mock-test-contracts";

const SKILLS = ["speaking", "writing", "reading", "listening"] as const;

interface EstimatedScoresProps {
  scores: EstimatedScoresData;
  compact?: boolean;
  /** Section codes ("READING") whose questions are being shown; none means all. */
  selectedSections: readonly string[];
  /** Sections the test has questions for. */
  availableSections: readonly string[];
  onToggleSection: (section: string) => void;
}

/**
 * Reference 10-90 estimate of a finished mock test; always labelled as unofficial. Each skill is also a filter for the
 * questions of that section. The score itself can draw on task types of other sections too.
 */
export function EstimatedScores({ scores, compact = false, selectedSections, availableSections, onToggleSection }: EstimatedScoresProps) {
  const { t } = useTranslation();
  const notes = (
    <>
      <p className="estimated-note">{t("mockTests.estimateNote")}</p>
      {scores.pending ? <p className="estimated-note" role="status">{t("mockTests.estimatePending")}</p> : null}
      {scores.skippedItemCount > 0 ? <p className="estimated-note">{t("mockTests.estimateSkipped").replace("{n}", String(scores.skippedItemCount))}</p> : null}
      {scores.excludedItemCount > 0 ? <p className="estimated-note">{t("mockTests.estimateExcluded").replace("{n}", String(scores.excludedItemCount))}</p> : null}
    </>
  );
  return (
    <section className="estimated-scores" aria-label={t("mockTests.estimateTitle")} data-testid="estimated-scores">
      <div className="estimated-overall">
        <span>{t("mockTests.estimateTitle")}</span>
        <Tooltip as="strong" text={t("progress.estimateHint")}>{scores.overall ?? "-"}</Tooltip>
        {scores.pending ? <span className="estimated-provisional" title={t("mockTests.estimatePending")}>{t("mockTests.estimateProvisional")}</span> : null}
      </div>
      <ul className="estimated-skills">
        {SKILLS.map((skill) => {
          const section = skill.toUpperCase();
          const name = t(`skills.${skill}` as TranslationKey);
          return (
            <li key={skill}>
              <button type="button" className="estimated-skill" data-icon-tone={toneForSection(skill)}
                aria-pressed={selectedSections.includes(section)} disabled={!availableSections.includes(section)}
                onClick={() => onToggleSection(section)}>
                <DuoIcon name={iconForSection(skill)} tone={toneForSection(skill)} size={18} />
                <span title={t("review.filterSkill").replace("{skill}", name)}>{name}</span>
                <Tooltip as="strong" text={t("progress.estimateSkillHint")} focusable={false}>{scores[skill] ?? "-"}</Tooltip>
                <AppIcon name="filter" size={16} />
                <span className="estimated-skill-check" aria-hidden="true">✓</span>
              </button>
            </li>
          );
        })}
      </ul>
      {compact ? (
        <details className="estimated-notes">
          <summary aria-label={t("mockTests.estimateNote")} title={t("mockTests.estimateNote")}>i</summary>
          <div className="estimated-notes-body">{notes}</div>
        </details>
      ) : notes}
    </section>
  );
}
