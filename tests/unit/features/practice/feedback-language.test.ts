import { describe, expect, it } from "vitest";
import { withFeedbackLanguage } from "@/features/practice/scoring-api";

describe("withFeedbackLanguage", () => {
  it("asks for the feedback in the language the app is shown in", () => {
    expect(withFeedbackLanguage("/scoring", "en")).toBe("/scoring?language=en");
    expect(withFeedbackLanguage("/scoring", "vi")).toBe("/scoring?language=vi");
  });

  it("leaves the path alone when no language is given", () => {
    expect(withFeedbackLanguage("/scoring")).toBe("/scoring");
  });
});
