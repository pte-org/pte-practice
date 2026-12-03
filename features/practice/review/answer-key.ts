import { stringArray, wordIndexes } from "../answer-payloads";
import type { PracticeOptionVerdict, PracticeReviewItem } from "../contracts";
import { parsePayload } from "../session/session-draft";

/** The key of a scored answer that has no options to mark; empty when the server sent none. */
const keyOf = (item: PracticeReviewItem): readonly string[] => item.result?.answerKey ?? [];

export type MarkedWordState = "right" | "wrong" | "missed" | "plain";
export interface MarkedWord { text: string; state: MarkedWordState }

/** Every pick and every word to pick of a highlight-incorrect-words answer, by word position; empty for other answers. */
export function highlightVerdicts(item: PracticeReviewItem): PracticeOptionVerdict[] {
  if (item.taskCode !== "HIGHLIGHT_INCORRECT_WORDS" || keyOf(item).length === 0) return [];
  const expected = new Set(keyOf(item).map(Number));
  const picked = new Set(wordIndexes(parsePayload(item.savedPayload)));
  return [...new Set([...expected, ...picked])].sort((left, right) => left - right)
    .map((orderIndex) => ({ orderIndex, selected: picked.has(orderIndex), correct: expected.has(orderIndex) }));
}

/** The passage of a highlight-incorrect-words answer with its picks marked; null when there is nothing to mark. */
export function highlightedWords(item: PracticeReviewItem): MarkedWord[] | null {
  const verdicts = new Map(highlightVerdicts(item).map((verdict) => [verdict.orderIndex, verdict]));
  if (verdicts.size === 0 || !item.promptText) return null;
  // Split as the practice room does, so the positions line up.
  return item.promptText.split(/\s+/).filter(Boolean).map((text, index) => {
    const verdict = verdicts.get(index);
    if (!verdict) return { text, state: "plain" };
    if (!verdict.selected) return { text, state: "missed" };
    return { text, state: verdict.correct ? "right" : "wrong" };
  });
}

export interface OrderedParagraph {
  text: string;
  /** Where the student put it and where it belongs, counted from 1. */
  position: number;
  rightPosition: number;
}

/** The student's order of the paragraphs with the place each belongs in; null when there is nothing to mark. */
export function orderedParagraphs(item: PracticeReviewItem): OrderedParagraph[] | null {
  const key = keyOf(item);
  if (item.taskCode !== "RE_ORDER_PARAGRAPHS" || key.length === 0) return null;
  const order = stringArray(parsePayload(item.savedPayload).order);
  if (order.length !== key.length || order.some((label) => !key.includes(label))) return null;
  return order.map((label, index) => ({
    text: item.options.find((option) => String(option.orderIndex) === label)?.text ?? label,
    position: index + 1,
    rightPosition: key.indexOf(label) + 1,
  }));
}

export interface DictationWord { text: string; state: "same" | "extra" | "missing" }

/** The scorer's reading of a word: lower case, without the punctuation around it. */
const spoken = (word: string): string => word.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
const wordsIn = (text: string): string[] => text.split(/\s+/).filter((word) => spoken(word) !== "");

/** The dictated sentence against what the student wrote, matched in order as the scorer does; null when there is no key. */
export function dictationWords(item: PracticeReviewItem): DictationWord[] | null {
  const [sentence] = keyOf(item);
  if (item.taskCode !== "WRITE_FROM_DICTATION" || !sentence) return null;
  const saved = parsePayload(item.savedPayload).text;
  const written = wordsIn(typeof saved === "string" ? saved : "");
  const expected = wordsIn(sentence);
  // common[i][j]: how many words the rest of both texts, from i and j on, share in order.
  const common = Array.from({ length: written.length + 1 }, () => new Array<number>(expected.length + 1).fill(0));
  for (let i = written.length - 1; i >= 0; i -= 1) {
    for (let j = expected.length - 1; j >= 0; j -= 1) {
      common[i][j] = spoken(written[i]) === spoken(expected[j]) ? common[i + 1][j + 1] + 1
        : Math.max(common[i + 1][j], common[i][j + 1]);
    }
  }
  const words: DictationWord[] = [];
  let i = 0;
  let j = 0;
  while (i < written.length || j < expected.length) {
    if (i < written.length && j < expected.length && spoken(written[i]) === spoken(expected[j])) {
      words.push({ text: expected[j], state: "same" });
      i += 1;
      j += 1;
    } else if (j >= expected.length || (i < written.length && common[i + 1][j] >= common[i][j + 1])) {
      words.push({ text: written[i], state: "extra" });
      i += 1;
    } else {
      words.push({ text: expected[j], state: "missing" });
      j += 1;
    }
  }
  return words;
}
