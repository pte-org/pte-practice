"use client";

import { useTranslation } from "@/common/i18n";
import type { ContentCount, SpeechMeasure } from "../feedback-contracts";

const CONTENT = "CONTENT";

interface TraitBasisProps {
  trait: string;
  evidence: string | undefined;
  measure: SpeechMeasure | undefined;
  content: ContentCount | null;
}

const fill = (template: string, values: Record<string, string | number>): string =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{${key}}`, String(value)), template);

const round = (value: number): string => (Number.isInteger(value) ? String(value) : value.toFixed(1));

/**
 * What one trait's level rests on, so the student can check it against the scoring criteria: the words the model
 * quoted, the Azure score with the cut-offs it fell between, or the counted words of Read Aloud Content.
 */
export function TraitBasis({ trait, evidence, measure, content }: TraitBasisProps) {
  const { t } = useTranslation();
  const counted = trait === CONTENT ? content : null;
  if (!evidence && !measure && !counted) return null;
  return (
    <div className="answer-feedback-basis" data-testid={`answer-feedback-basis-${trait}`}>
      {evidence ? <blockquote className="answer-feedback-evidence">
        <span>{t("score.evidence")}</span> “{evidence}”</blockquote> : null}
      {measure ? <p className="answer-feedback-measure">{measureText(measure, t("score.azureMeasure"),
        t("score.bandRange"), t("score.bandTop"), t("score.bandBottom"))}</p> : null}
      {counted ? <p className="answer-feedback-measure">{fill(t("score.contentCount"), {
        achieved: counted.achieved, total: counted.wordCount, replaced: counted.replacements,
        omitted: counted.omissions, inserted: counted.insertions })}</p> : null}
    </div>
  );
}

function measureText(measure: SpeechMeasure, scoreText: string, rangeText: string, topText: string,
  bottomText: string): string {
  const score = fill(scoreText, { value: round(measure.value) });
  if (measure.band === null) return score;
  if (measure.from === null && measure.below !== null) {
    return `${score} ${fill(bottomText, { below: round(measure.below), band: measure.band })}`;
  }
  if (measure.below === null && measure.from !== null) {
    return `${score} ${fill(topText, { from: round(measure.from), band: measure.band })}`;
  }
  if (measure.from === null || measure.below === null) return score;
  return `${score} ${fill(rangeText, { from: round(measure.from), below: round(measure.below), band: measure.band })}`;
}
