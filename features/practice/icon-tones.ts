import type { IconTone } from "@/common/components";

/** Colour of an unknown skill, which the API contract allows. */
const DEFAULT_TONE: IconTone = "blue";

/** One colour per skill; its task types share it and differ by glyph. */
const SECTION_TONES: Readonly<Record<string, IconTone>> = {
  SPEAKING: "blue",
  WRITING: "green",
  READING: "violet",
  LISTENING: "orange",
};

export const toneForSection = (section: string): IconTone => SECTION_TONES[section.toUpperCase()] ?? DEFAULT_TONE;
