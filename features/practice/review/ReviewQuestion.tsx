"use client";

import type { ReactElement } from "react";
import { Tooltip } from "@/common/components";
import { useTranslation } from "@/common/i18n";
import type { PracticeApiClient } from "../api";
import type { PracticeItemResult, PracticeReviewItem } from "../contracts";
import { formatScore, scoreTone, skillKey, taskDisplayName, type ScoreTone } from "../presentation";
import { ScoreView } from "../ScoreView";
import { ObjectiveResultCard } from "./ObjectiveResultCard";
import { isObjectiveTask } from "./objective-result";
import { ReviewAnswerPane } from "./ReviewAnswerPane";
import { highlightVerdicts } from "./answer-key";
import { correctOptionLabels, reviewChoiceView } from "./review-choice";
import { RubricCriteriaButton } from "./RubricCriteriaButton";
import { reviewGroup } from "./review-filter";
import { GROUP_LABELS } from "./review-status";

interface ReviewQuestionProps {
  item: PracticeReviewItem;
  sessionId: string;
  api: PracticeApiClient;
  canRequestScoring: boolean;
  onResultChange: (result: PracticeItemResult) => void;
}

/** Colour of the result panel: blue while the AI scores, then the colour band of the score, neutral otherwise. */
function resultPanelTone(item: PracticeReviewItem): ScoreTone | "scoring" {
  if (item.status !== "ANSWERED") return "none";
  if (!item.result || item.result.state === "SCORING") return "scoring";
  return item.result.state === "SCORED" ? scoreTone(item.result.score) : "none";
}

/**
 * One reviewed question as two panels: the question and answer on the left, its result on the right. A skipped
 * question has neither an answer nor a result, so it is one panel: the question and a note that it was skipped.
 */
export const ReviewQuestion = ({ item, sessionId, api, canRequestScoring, onResultChange }: ReviewQuestionProps): ReactElement => {
  const { t } = useTranslation();
  const skill = skillKey(item.section);
  const details = [taskDisplayName(item.taskCode, item.displayName, t), skill ? t(skill) : item.section,
    ...(item.cefrLevel ? [`${t("review.metaCefr")} ${item.cefrLevel}`] : [])];
  const hasScore = item.score !== null && Number.isFinite(item.score);
  // A fixed-key answer is not an AI report: it gets a plain "Result" panel and no rubric criteria to browse.
  const objective = isObjectiveTask(item.taskCode);
  const scored = item.status === "ANSWERED" && item.result?.state === "SCORED" ? item.result : null;
  const objectiveScore = objective && scored ? scored.score : null;
  const resultTitle = t(objective ? "review.resultPanelObjective" : "review.resultPanelTitle");
  const choice = reviewChoiceView(item);
  const group = reviewGroup(item);
  const head = (
    <header className="review-panel-head"><span className="review-panel-dot" />
      <span className="review-panel-number">{t("review.questionNumber").replace("{n}", String(item.orderIndex + 1))}</span>
      <span className="review-panel-details">{details.join(" · ")}</span>
      <span className={`review-status-badge review-status-badge-${group}`}>{t(GROUP_LABELS[group])}</span>
      {objective || item.status !== "ANSWERED" ? null : <RubricCriteriaButton api={api} taskType={item.taskCode} />}</header>
  );

  if (item.status !== "ANSWERED") {
    return (
      <div className="review-panels review-panels-skipped">
        <section className="review-panel review-panel-answer" aria-label={t("review.answerPanelTitle")}>
          {head}
          <ReviewAnswerPane item={item} api={api} />
          <div className="review-skipped-card">
            <strong>{t("review.skippedTitle")}</strong>
            <p>{t("review.skippedHint")}</p>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className={`review-panels${objectiveScore !== null ? " review-panels-objective" : ""}`}>
      <section className="review-panel review-panel-answer" aria-label={t("review.answerPanelTitle")}>
        {head}
        <ReviewAnswerPane item={item} api={api} />
      </section>
      <section className={`review-panel review-panel-result review-panel-tone-${resultPanelTone(item)}${objectiveScore !== null ? " review-panel-result-objective" : ""}`}
        aria-label={resultTitle}>
        <header className="review-panel-head">
          <span className="review-panel-dot" />{resultTitle}
          {hasScore && objectiveScore === null
            ? <Tooltip className={`score-badge score-badge-${scoreTone(item.score)}`} text={t("progress.questionScoreHint")}>
              {formatScore(item.score)}</Tooltip> : null}
        </header>
        {objectiveScore !== null && scored ? (
            <ObjectiveResultCard score={objectiveScore} verdicts={scored.optionVerdicts ?? highlightVerdicts(item)}
              correctAnswers={choice ? correctOptionLabels(choice) : []} />
          ) : (
            <ScoreView api={api} sessionId={sessionId} itemId={item.publicId} initial={item.result} compact
              canRequestScoring={canRequestScoring} onResultChange={onResultChange} />
          )}
      </section>
    </div>
  );
};
