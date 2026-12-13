import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { LocaleProvider } from "@/common/i18n";
import { en } from "@/common/i18n/en";
import type { PracticeItemResult } from "@/features/practice/contracts";
import { AnswerFeedback } from "@/features/practice/feedback/AnswerFeedback";
import { ScoringRequest } from "@/features/practice/feedback/ScoringRequest";

const scored: PracticeItemResult = {
  itemPublicId: "item-1", taskCode: "READ_ALOUD", state: "SCORED", score: 74, scoreStatus: "UNVALIDATED",
  subScores: { CONTENT: 9, PRONUNCIATION: 4 }, subScoreMax: { CONTENT: 12, PRONUNCIATION: 5 },
  feedback: "Khá tốt.", transcript: "Solar power", failureCode: null, retryable: false, scoredAt: null,
  feedbackDetail: {
    traitReasons: { PRONUNCIATION: "Phát âm rõ." },
    traitEvidence: {},
    speechMeasures: {},
    contentCount: null,
    tips: ["Đọc theo cụm từ."],
    wordMarks: [{ word: "annual", mark: "OMITTED" }, { word: "very", mark: "INSERTED" }],
  },
};

const render = (node: React.ReactNode): string => renderToStaticMarkup(<LocaleProvider>{node}</LocaleProvider>);

describe("AnswerFeedback", () => {
  it("shows each trait's reason with its band, the word check and the tips", () => {
    const html = render(<AnswerFeedback result={scored} />);
    expect(html).toContain("Phát âm rõ.");
    expect(html).toContain("4 / 5");
    expect(html).toContain(en.score.omittedWords);
    expect(html).toContain("answer-feedback-word-omitted\">annual");
    expect(html).toContain("answer-feedback-word-inserted\">very");
    expect(html).toContain("Đọc theo cụm từ.");
  });

  it("shows what each level rests on: quoted words, the Azure score between its cut-offs, the counted words", () => {
    const html = render(<AnswerFeedback result={{ ...scored, feedbackDetail: { ...scored.feedbackDetail!,
      traitEvidence: { PRONUNCIATION: "solar power" },
      speechMeasures: { PRONUNCIATION: { value: 72, band: 4, from: 65, below: 80 },
        ORAL_FLUENCY: { value: 91.5, band: 5, from: 80, below: null } },
      contentCount: { wordCount: 7, achieved: 5, replacements: 1, omissions: 1, insertions: 0 } } }} />);
    expect(html).toContain("solar power");
    expect(html).toContain("Azure measured 72/100 → within 65 to below 80 in the scoring criteria → level 4.");
    expect(html).toContain("Azure measured 91.5/100 → 80 or above in the scoring criteria → level 5.");
    expect(html).toContain("Word count: 5/7 words credited · 1 misread · 1 left out · 0 added.");
  });

  it("shows only the Azure score of a result scored before its cut-offs were stored", () => {
    const html = render(<AnswerFeedback result={{ ...scored, feedbackDetail: { ...scored.feedbackDetail!,
      speechMeasures: { PRONUNCIATION: { value: 72, band: null, from: null, below: null } } } }} />);
    expect(html).toContain("Azure measured 72/100<");
  });

  it("renders nothing for a result scored before feedback existed", () => {
    expect(render(<AnswerFeedback result={{ ...scored, feedbackDetail: undefined }} />)).toBe("");
  });
});

describe("ScoringRequest", () => {
  it("offers the Score button in a task session", () => {
    const html = render(<ScoringRequest canRequest requesting={false} onRequest={() => undefined} />);
    expect(html).toContain(en.score.requestScoring);
    expect(html).toContain(en.score.requestHint);
  });

  it("locks the Score button and says why while the admin has AI scoring off", () => {
    const html = render(
      <ScoringRequest canRequest requesting={false} switchedOff onRequest={() => undefined} />);
    expect(html).toContain(en.score.scoringSwitchedOff);
    expect(html).toMatch(/<button[^>]* disabled=""/);
  });

  it("explains that a mock test is scored after it is submitted", () => {
    const html = render(<ScoringRequest canRequest={false} requesting={false} onRequest={() => undefined} />);
    expect(html).toContain(en.score.mockScoredLater);
    expect(html).not.toContain("<button");
  });

  it("shows the sending state", () => {
    const html = render(<ScoringRequest canRequest requesting onRequest={() => undefined} />);
    expect(html).toContain(en.score.requesting);
  });
});
