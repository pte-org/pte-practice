import type { ReactElement } from "react";
import { useTranslation } from "@/common/i18n";
import type { DictationWord, MarkedWord, OrderedParagraph } from "./answer-key";

/** The passage with each pick marked right or wrong, and the words that should have been picked too. */
export const HighlightedPassage = ({ words }: { words: readonly MarkedWord[] }): ReactElement => {
  const { t } = useTranslation();
  const labels = { right: t("review.statRight"), wrong: t("review.statWrong"), missed: t("review.statMissed") };
  const signs = { right: "✓", wrong: "✕", missed: "!" };
  return (
    <>
      <p className="review-prompt review-prompt-filled">
        {words.map(({ text, state }, index) => (
          <span key={index}>{state === "plain" ? text
            : <mark className={`review-fill review-mark-${state}`} title={labels[state]}>{text} {signs[state]}</mark>}{" "}</span>
        ))}
      </p>
      <p className="review-mark-legend">
        {(["right", "wrong", "missed"] as const).map((state) => (
          <span key={state}><mark className={`review-fill review-mark-${state}`}>{signs[state]}</mark> {labels[state]}</span>
        ))}
      </p>
    </>
  );
};

/** The paragraphs in the student's order, each with the place it belongs in when it is elsewhere. */
export const OrderedParagraphList = ({ paragraphs }: { paragraphs: readonly OrderedParagraph[] }): ReactElement => {
  const { t } = useTranslation();
  return (
    <ol className="review-blank-rows">
      {paragraphs.map(({ text, position, rightPosition }) => (
        <li key={position} className={`review-blank-row review-order-row review-blank-row-${position === rightPosition ? "right" : "wrong"}`}>
          <span className="review-blank-gap">{position}</span>
          <span className="review-order-text">{text}</span>
          <span className="review-blank-verdict">{position === rightPosition ? t("session.correct")
            : t("review.rightPosition").replace("{n}", String(rightPosition))}</span>
        </li>
      ))}
    </ol>
  );
};

/** The dictated sentence: words the student got as they are, extra words struck out, missing ones put back. */
export const DictationComparison = ({ words }: { words: readonly DictationWord[] }): ReactElement => {
  const { t } = useTranslation();
  return (
    <p className="review-prompt review-prompt-filled">
      {words.map(({ text, state }, index) => (
        <span key={index}>{state === "same" ? text
          : state === "extra" ? <del className="review-fill review-fill-wrong" title={t("session.incorrect")}>{text}</del>
            : <ins className="review-fill review-fill-right" title={t("review.statMissed")}>{text}</ins>}{" "}</span>
      ))}
    </p>
  );
};
