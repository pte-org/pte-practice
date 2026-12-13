import { asRecord } from "./contract-helpers";

export type WordMarkKind = "OMITTED" | "INSERTED";

export interface WordMark {
  word: string;
  mark: WordMarkKind;
}

/** An Azure score (0-100) and the rubric cut-offs it fell between; band/from/below are null on older results. */
export interface SpeechMeasure {
  value: number;
  band: number | null;
  from: number | null;
  below: number | null;
}

/** Read Aloud Content: passage words, words still credited, and each kind of error. */
export interface ContentCount {
  wordCount: number;
  achieved: number;
  replacements: number;
  omissions: number;
  insertions: number;
}

/**
 * What came with an AI score beyond its summary: a reason and quoted evidence per trait, tips, the word check of a
 * read-out task, and the measured inputs behind the machine-scored traits.
 */
export interface PracticeAnswerFeedback {
  traitReasons: Record<string, string>;
  traitEvidence: Record<string, string>;
  speechMeasures: Record<string, SpeechMeasure>;
  contentCount: ContentCount | null;
  tips: string[];
  wordMarks: WordMark[];
}

const finiteOrNull = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

const texts = (value: unknown): Record<string, string> => Object.fromEntries(Object.entries(asRecord(value))
  .filter((entry): entry is [string, string] => typeof entry[1] === "string" && entry[1].trim() !== ""));

function speechMeasures(value: unknown): Record<string, SpeechMeasure> {
  const measures: Record<string, SpeechMeasure> = {};
  for (const [trait, raw] of Object.entries(asRecord(value))) {
    const entry = asRecord(raw);
    const measured = finiteOrNull(entry.value);
    if (measured === null) continue;
    measures[trait] = { value: measured, band: finiteOrNull(entry.band), from: finiteOrNull(entry.from),
      below: finiteOrNull(entry.below) };
  }
  return measures;
}

function contentCount(value: unknown): ContentCount | null {
  const raw = asRecord(value);
  const wordCount = finiteOrNull(raw.wordCount);
  const achieved = finiteOrNull(raw.achieved);
  if (wordCount === null || achieved === null) return null;
  return { wordCount, achieved, replacements: finiteOrNull(raw.replacements) ?? 0,
    omissions: finiteOrNull(raw.omissions) ?? 0, insertions: finiteOrNull(raw.insertions) ?? 0 };
}

/** Reads the feedback of a scored answer; null when the scorer wrote none (older results). */
export function normalizeAnswerFeedback(value: unknown): PracticeAnswerFeedback | null {
  const record = asRecord(value);
  const traitReasons = texts(record.traitReasons);
  const traitEvidence = texts(record.traitEvidence);
  const measures = speechMeasures(record.speechMeasures);
  const content = contentCount(record.contentCount);
  const tips = Array.isArray(record.tips)
    ? record.tips.filter((tip): tip is string => typeof tip === "string" && tip.trim() !== "") : [];
  const wordMarks = Array.isArray(record.wordMarks) ? record.wordMarks.flatMap((entry) => {
    const mark = asRecord(entry);
    return typeof mark.word === "string" && (mark.mark === "OMITTED" || mark.mark === "INSERTED")
      ? [{ word: mark.word, mark: mark.mark as WordMarkKind }] : [];
  }) : [];
  const empty = Object.keys(traitReasons).length === 0 && Object.keys(traitEvidence).length === 0
    && Object.keys(measures).length === 0 && content === null && tips.length === 0 && wordMarks.length === 0;
  if (empty) return null;
  return { traitReasons, traitEvidence, speechMeasures: measures, contentCount: content, tips, wordMarks };
}
