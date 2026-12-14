"use client";

import { AppIcon } from "@/common/components";
import { useTranslation } from "@/common/i18n";
import type { PracticeItemResult } from "../contracts";
import type { WordMark } from "../feedback-contracts";
import { formatSubScore, subScoreLabel } from "../score-labels";
import { weakestTrait } from "../weakest-trait";
import { TraitBasis } from "./TraitBasis";

interface AnswerFeedbackProps {
  result: PracticeItemResult;
}

/**
 * The feedback of a scored speaking or writing answer, shared by the session card, the review and the mock test
 * report: each trait with the reason for its level, the word check of a read-out task, then the tips.
 */
export function AnswerFeedback({ result }: AnswerFeedbackProps) {
  const { t } = useTranslation();
  const detail = result.feedbackDetail;
  if (!detail) return null;
  // A trait is listed when anything explains it: its score, a reason, quoted evidence, or a measured input,
  // so no trait's score drops out of sight.
  const traits = [...new Set([...Object.keys(result.subScores), ...Object.keys(detail.traitReasons),
    ...Object.keys(detail.traitEvidence), ...Object.keys(detail.speechMeasures),
    ...(detail.contentCount ? ["CONTENT"] : [])])];
  // Only the trait's share is named, never how the traits add up to the score: the weights stay internal.
  const focus = weakestTrait(result.subScores, result.subScoreMax);
  return (
    <div className="answer-feedback" data-testid="answer-feedback">
      {traits.length > 0 ? (
        <section className="inline-result-section answer-feedback-section-traits">
          <h4>{t("score.traitReasons")}</h4>
          {focus ? (
            <p className="answer-feedback-focus" data-testid="answer-feedback-focus">
              <AppIcon name="lightbulb" size={16} />
              <span>{t("score.focusTrait")} <strong>{subScoreLabel(focus.key)} ({formatSubScore(focus.achieved, focus.max)})</strong></span>
            </p>
          ) : null}
          <ul className="answer-feedback-reasons">
            {traits.map((trait) => (
              <li key={trait}>
                <strong>{subScoreLabel(trait)}</strong>
                {result.subScores[trait] !== undefined
                  ? <span className="answer-feedback-band">{formatSubScore(result.subScores[trait],
                    result.subScoreMax?.[trait])}</span> : null}
                {detail.traitReasons[trait] ? <p>{detail.traitReasons[trait]}</p> : null}
                <TraitBasis trait={trait} evidence={detail.traitEvidence[trait]}
                  measure={detail.speechMeasures[trait]} content={detail.contentCount} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {detail.wordMarks.length > 0 ? <WordCheck marks={detail.wordMarks} /> : null}
      {detail.tips.length > 0 ? (
        <section className="inline-result-section answer-feedback-section-tips">
          <h4>{t("score.tips")}</h4>
          <ul className="answer-feedback-tips">{detail.tips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
        </section>
      ) : null}
    </div>
  );
}

function WordCheck({ marks }: { marks: WordMark[] }) {
  const { t } = useTranslation();
  const omitted = marks.filter((mark) => mark.mark === "OMITTED");
  const inserted = marks.filter((mark) => mark.mark === "INSERTED");
  return (
    <section className="inline-result-section answer-feedback-section-words" data-testid="answer-feedback-words">
      <h4>{t("score.wordMarks")}</h4>
      {omitted.length > 0 ? <WordRow label={t("score.omittedWords")} marks={omitted} tone="omitted" /> : null}
      {inserted.length > 0 ? <WordRow label={t("score.insertedWords")} marks={inserted} tone="inserted" /> : null}
    </section>
  );
}

function WordRow({ label, marks, tone }: { label: string; marks: WordMark[]; tone: "omitted" | "inserted" }) {
  return (
    <p className="answer-feedback-words">
      <span className="answer-feedback-words-label">{label}</span>
      {marks.map((mark, index) => (
        <span key={`${mark.word}-${index}`} className={`answer-feedback-word answer-feedback-word-${tone}`}>
          {mark.word}
        </span>
      ))}
    </p>
  );
}
