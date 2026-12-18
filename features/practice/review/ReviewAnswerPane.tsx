"use client";

import { useEffect, useState, type ReactElement } from "react";
import { useTranslation } from "@/common/i18n";
import type { PracticeApiClient } from "../api";
import type { PracticeReviewItem } from "../contracts";
import { parseBlankPrompt } from "../blank-prompt";
import { describeSavedAnswer } from "../review-answer";
import { ChoiceOptionList } from "../renderers/ChoiceOptionList";
import { dictationWords, highlightedWords, orderedParagraphs } from "./answer-key";
import { DictationComparison, HighlightedPassage, OrderedParagraphList } from "./AnswerKeyView";
import { reviewBlankRows, type ReviewBlankRow } from "./review-blank";
import { reviewChoiceView } from "./review-choice";

interface ReviewAnswerPaneProps {
  item: PracticeReviewItem;
  api: PracticeApiClient;
}

/** Left side of a reviewed question: the question text and what the student submitted, playable when recorded. */
export const ReviewAnswerPane = ({ item, api }: ReviewAnswerPaneProps): ReactElement => {
  const { t } = useTranslation();
  const choice = reviewChoiceView(item);
  const blanks = reviewBlankRows(item);
  const isBlankTask = item.taskCode.startsWith("FILL_IN_THE_BLANKS");
  const segments = item.promptText && (blanks || isBlankTask) ? parseBlankPrompt(item.promptText) : null;
  // A marked answer is read in its own sentence; the list of gaps is only for a prompt that does not show every gap.
  const isFilledIn = blanks !== null && segments !== null
    && blanks.every((row) => segments.some((segment) => segment.kind !== "text" && segment.index === row.gap));
  if (isFilledIn) {
    return (
      <section className="review-block review-block-answer">
        <h4>{t("review.answerPane")}</h4>
        <p className="review-prompt review-prompt-filled">
          {segments.map((segment, index) => segment.kind === "text" ? <span key={index}>{segment.text}</span>
            : <FilledBlank key={index} row={blanks.find((row) => row.gap === segment.index)} />)}
        </p>
      </section>
    );
  }
  const passage = highlightedWords(item);
  if (passage) {
    return (
      <section className="review-block review-block-answer">
        <h4>{t("review.answerPane")}</h4>
        <HighlightedPassage words={passage} />
      </section>
    );
  }
  const paragraphs = orderedParagraphs(item);
  const dictation = dictationWords(item);
  return (
    <>
      {item.promptText || item.audioUrl || item.imageUrl ? (
        <section className="review-block review-block-question">
          <h4>{t("review.questionLabel")}</h4>
          {item.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- presigned, short-lived URL; not optimizable
            <img className="review-prompt-image" src={item.imageUrl} alt={t("score.imagePrompt")} />
          ) : null}
          {item.audioUrl ? (
            <audio className="review-audio" controls preload="metadata" src={item.audioUrl}
              aria-label={t("score.audioPrompt")} />
          ) : null}
          {item.promptText ? <p className="review-prompt">
            {/* A blanks prompt marks its gaps as {{0}}; the review numbers them instead of showing the markers.
                Type-in answers have no per-gap verdicts, so the task type decides, not the rows. */}
            {segments ? segments.map((segment, index) => segment.kind === "text"
              ? <span key={index}>{segment.text}</span>
              : <span key={index} className="review-blank-slot">{segment.index + 1}</span>)
              : item.promptText}
          </p> : null}
        </section>
      ) : null}
      {/* A skipped question has no answer to show: the question card says it was skipped instead. */}
      {item.status !== "ANSWERED" ? null : <section className="review-block review-block-answer">
        <h4>{t("review.answerPane")}</h4>
        {choice ? (
          <ChoiceOptionList options={choice.options} selected={choice.selected} multiple={choice.multiple} disabled
            verdicts={choice.verdicts} />
        ) : blanks ? <BlankRowList rows={blanks} />
          : paragraphs ? <OrderedParagraphList paragraphs={paragraphs} />
            : dictation ? <DictationComparison words={dictation} /> : <SavedAnswerView item={item} api={api} />}
      </section>}
    </>
  );
};

/** One gap inside its sentence: the right word, or the student's word struck out followed by the one that belonged there. */
const FilledBlank = ({ row }: { row: ReviewBlankRow | undefined }): ReactElement | null => {
  const { t } = useTranslation();
  if (!row) return null;
  if (row.state === "right") {
    return <span className="review-fill review-fill-right" title={t("session.correct")}>{row.chosenWord || row.correctWord} ✓</span>;
  }
  return (
    <span className="review-fill-pair">
      <del className="review-fill review-fill-wrong">{row.chosenWord || "—"}</del>
      {row.correctWord ? <ins className="review-fill review-fill-right" title={t("session.rightAnswer")}>{row.correctWord}</ins> : null}
    </span>
  );
};

/** A marked fill-in-the-blanks answer: a row per gap with the word put in it and the word that belonged there. */
const BlankRowList = ({ rows }: { rows: readonly ReviewBlankRow[] }): ReactElement => {
  const { t } = useTranslation();
  return (
    <ol className="review-blank-rows">
      {rows.map((row) => (
        <li key={row.gap} className={`review-blank-row review-blank-row-${row.state}`}>
          <span className="review-blank-gap">{t("score.blankLabel")} {row.gap + 1}</span>
          <span className="review-blank-word">{row.chosenWord || "—"}</span>
          {row.state === "right"
            ? <span className="review-blank-verdict">{t("session.correct")}</span>
            : <span className="review-blank-verdict">{t("session.rightAnswer")}: <em>{row.correctWord || "—"}</em></span>}
        </li>
      ))}
    </ol>
  );
};

const SavedAnswerView = ({ item, api }: ReviewAnswerPaneProps): ReactElement => {
  const { t } = useTranslation();
  const answer = describeSavedAnswer(item.savedPayload, item.promptText, item.options);
  switch (answer.kind) {
    case "empty":
      return <p className="review-answer review-answer-empty">{t("score.answerNotSubmitted")}</p>;
    case "audio":
      return (
        <RecordingPlayer api={api} mediaPublicId={answer.mediaPublicId} />
      );
    case "text":
      return <p className="review-answer review-answer-text">{answer.text}</p>;
    case "entries":
      return (
        <ol className="review-answer review-answer-list">
          {answer.entries.map((entry, index) => (
            <li key={index}>{entry.label ? <strong>{entry.label}. </strong> : null}{entry.value || "—"}</li>
          ))}
        </ol>
      );
    default:
      return <pre className="review-answer">{answer.text}</pre>;
  }
};

type RecordingState = { status: "loading" } | { status: "ready"; url: string } | { status: "error" };

/** The playback link is signed and short-lived, so it is fetched when the question is opened, not with the review. */
const RecordingPlayer = ({ api, mediaPublicId }: { api: PracticeApiClient; mediaPublicId: string }): ReactElement => {
  const { t } = useTranslation();
  const [state, setState] = useState<RecordingState>({ status: "loading" });

  useEffect(() => {
    let active = true;
    void api.getRecordingUrl(mediaPublicId)
      .then((url) => { if (active) setState(url ? { status: "ready", url } : { status: "error" }); })
      .catch(() => { if (active) setState({ status: "error" }); });
    return () => { active = false; };
  }, [api, mediaPublicId]);

  if (state.status === "loading") return <p className="review-recording-note">{t("review.recordingLoading")}</p>;
  if (state.status === "error") return <p className="review-recording-note">{t("review.recordingUnavailable")}</p>;
  return <audio className="review-audio" controls preload="metadata" src={state.url} />;
};
