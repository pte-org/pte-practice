import type { IconName } from "@/common/components/icon-paths";
import type { TranslationKey } from "@/common/i18n";

/** One block of the scoring guide: a heading, an optional paragraph and optional bullet points. */
export interface ScoringGuideSection {
  id: string;
  icon: IconName;
  title: TranslationKey;
  body: TranslationKey | null;
  points: TranslationKey[];
}

export type ScoringGuideTabId = "item" | "mock" | "criteria";

/** The skills whose answers are scored against criteria; the others are scored by an answer key. */
export const SCORING_GUIDE_SKILLS: readonly string[] = ["SPEAKING", "WRITING"];

/** The text tabs of the guide; the "criteria" tab is the task type picker instead. */
export const SCORING_GUIDE_TEXT_TABS: Readonly<Record<Exclude<ScoringGuideTabId, "criteria">, readonly ScoringGuideSection[]>> = {
  item: [
    {
      id: "objective",
      icon: "checkCircle",
      title: "scoringGuide.objectiveTitle",
      body: "scoringGuide.objectiveBody",
      points: ["scoringGuide.objectivePoint1", "scoringGuide.objectivePoint2"],
    },
    {
      id: "criteria-scoring",
      icon: "sparkle",
      title: "scoringGuide.aiTitle",
      body: "scoringGuide.aiBody",
      points: ["scoringGuide.aiPoint1", "scoringGuide.aiPoint2", "scoringGuide.aiPoint3"],
    },
    {
      id: "reading-a-result",
      icon: "lightbulb",
      title: "scoringGuide.resultTitle",
      body: "scoringGuide.resultBody",
      points: ["scoringGuide.resultPoint1", "scoringGuide.resultPoint2"],
    },
  ],
  mock: [
    {
      id: "mock-estimate",
      icon: "trophy",
      title: "scoringGuide.mockTitle",
      body: "scoringGuide.mockBody",
      points: ["scoringGuide.mockPoint1", "scoringGuide.mockPoint2", "scoringGuide.mockPoint3"],
    },
    {
      id: "ai-requests",
      icon: "timer",
      title: "scoringGuide.requestTitle",
      body: null,
      points: ["scoringGuide.requestPoint1", "scoringGuide.requestPoint2", "scoringGuide.requestPoint3",
        "scoringGuide.requestPoint4"],
    },
  ],
};

export const SCORING_GUIDE_TAB_LABELS: Readonly<Record<ScoringGuideTabId, TranslationKey>> = {
  item: "scoringGuide.tabItem",
  mock: "scoringGuide.tabMock",
  criteria: "scoringGuide.tabCriteria",
};
