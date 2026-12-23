import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { LocaleProvider } from "@/common/i18n";
import type { PracticeProgressEntry } from "@/features/practice/contracts";
import { AwaitingScoreSection } from "@/features/progress/AwaitingScoreSection";

const entry = (id: string, overrides: Partial<PracticeProgressEntry> = {}): PracticeProgressEntry => ({
  sessionPublicId: id, productCode: "PTE_CORE", title: "Read Aloud", status: "COMPLETED_PENDING_SCORE",
  sessionStatus: "COMPLETED", startedAt: null, lastActivityAt: null, completedAt: null, answeredItemCount: 6,
  draftItemCount: 0, skippedItemCount: 0, totalItemCount: 6, lowConfidenceCount: 0, mediumConfidenceCount: 0,
  highConfidenceCount: 0, unscoredAiCount: 0, scoringCount: 0, scoringFailedCount: 0, retryableFailedCount: 0, timingMode: null, estimatedOverall: null, estimatedScale: null,
  score: null, kind: "TASK", skillCode: "SPEAKING", taskCode: "READ_ALOUD", ...overrides,
});

const render = (entries: PracticeProgressEntry[]): string =>
  renderToStaticMarkup(<LocaleProvider><AwaitingScoreSection entries={entries} taskName={(code) => code} /></LocaleProvider>);

describe("the sessions waiting to be scored", () => {
  it("is not shown when every answer has a score or is being scored", () => {
    expect(render([entry("a"), entry("b", { scoringCount: 2 })])).toBe("");
  });

  it("lists unscored and failed sessions first on the page, each with a Score button to its review", () => {
    const html = render([entry("a"), entry("b", { unscoredAiCount: 1 }), entry("c", { scoringFailedCount: 1, retryableFailedCount: 1 }),
      entry("d", { scoringFailedCount: 1 }), entry("e", { unscoredAiCount: 1, status: "IN_PROGRESS", sessionStatus: "IN_PROGRESS" })]);
    expect(html).toContain('data-testid="awaiting-score"');
    expect(html).toContain("sessionId=b");
    expect(html).toContain("sessionId=c");
    expect(html).not.toContain("sessionId=a");
    expect(html.match(/>Score</g)).toHaveLength(2);
  });

  it("shows three and keeps the rest behind Show more", () => {
    const html = render(["a", "b", "c", "d", "e"].map((id) => entry(id, { unscoredAiCount: 1 })));
    expect(html.match(/>Score</g)).toHaveLength(3);
    expect(html).toContain("(2)");
  });
});
