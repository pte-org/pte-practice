import type { ReactElement } from "react";
import { DuoIcon } from "@/common/components";
import { MockTestEmblem } from "@/features/mockTests/MockTestEmblem";
import { MOCK_TEST_KIND } from "@/features/practice/constants";
import type { PracticeCatalogSection, PracticeProgressEntry } from "@/features/practice/contracts";
import { iconForSection, iconForTaskType } from "@/features/practice/icon-mapping";
import { toneForSection } from "@/features/practice/icon-tones";
import { isEntryExpired, isEntryInProgress } from "@/features/progress/history-filter";
import type { MockTestAction } from "@/features/mockTests/mock-test-row";

interface ActivityIconProps {
  entry: PracticeProgressEntry;
  sections: readonly PracticeCatalogSection[];
}

const emblemAction = (entry: PracticeProgressEntry): MockTestAction => {
  if (isEntryInProgress(entry)) return "CONTINUE";
  return isEntryExpired(entry) ? "START" : "RETAKE";
};

/** The skill a session belongs to: its task type's skill, or the skill it practised. */
export const entrySection = (entry: PracticeProgressEntry, sections: readonly PracticeCatalogSection[]): string =>
  sections.find((item) => item.taskTypes.some((task) => task.code === entry.taskCode))?.code ?? entry.skillCode ?? "";

/** The exam paper for a mock test, otherwise the task's or skill's icon in its skill colour. */
export const ActivityIcon = ({ entry, sections }: ActivityIconProps): ReactElement => {
  if (entry.kind === MOCK_TEST_KIND) {
    return <MockTestEmblem action={emblemAction(entry)} answered={entry.answeredItemCount} total={entry.totalItemCount} size={36} />;
  }
  const { taskCode } = entry;
  const section = entrySection(entry, sections);
  return <DuoIcon name={taskCode ? iconForTaskType(taskCode) : iconForSection(section)} tone={toneForSection(section)} size={20} />;
};
