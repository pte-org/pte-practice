import type { ReactElement } from "react";
import { ICON_PATHS, type IconName } from "./icon-paths";
import "./duo-icon.css";

export type IconTone = "blue" | "green" | "violet" | "orange";

interface DuoIconProps {
  name: IconName;
  tone: IconTone;
  size?: number;
}

/** Glyphs that are one filled shape: they get an outline around a tinted fill. */
const SOLID_GLYPHS: ReadonlySet<IconName> = new Set<IconName>(["readAloud", "describeImage", "reTellLecture"]);
/** Glyphs made only of bars or dots: there is nothing inside them to tint. */
const PLAIN_GLYPHS: ReadonlySet<IconName> = new Set<IconName>(["repeatSentence", "dictation", "dragDrop", "reorderParagraphs"]);

/** The app's own glyph in a vivid colour with a tint of it inside, on a soft tile (8px wider on each side than size); decorative, so always beside its label. */
export const DuoIcon = ({ name, tone, size = 24 }: DuoIconProps): ReactElement => {
  const path = ICON_PATHS[name];
  const solid = SOLID_GLYPHS.has(name);
  return (
    <svg className="duo-icon" data-icon-tone={tone} width={size} height={size} viewBox="-1 -1 26 26" aria-hidden="true">
      {solid || PLAIN_GLYPHS.has(name) ? null : (
        // Filling each contour on its own also fills the holes, which gives the area inside the outline.
        <g className="duo-icon-tint">{path.split(/(?=M)/).map((contour, index) => <path key={index} d={contour} />)}</g>
      )}
      <path className={solid ? "duo-icon-solid" : undefined} d={path} />
    </svg>
  );
};
