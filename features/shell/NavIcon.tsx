import type { ReactElement } from "react";

/**
 * New (neither practice nor @pte/ui has these): the rail's thin outline icons, drawn on a 24px grid with a 1.8 stroke:
 * a house, an open book, a document, a bar chart, and a gear.
 */
export type NavIconName = "home" | "practice" | "studyPack" | "progress" | "settings";

const STROKE = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;

function Glyph({ name }: { name: NavIconName }): ReactElement {
  switch (name) {
    case "home":
      return <path {...STROKE} d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />;
    case "studyPack":
      return <path {...STROKE} d="M4 5h6a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H4zM20 5h-6a3 3 0 0 0-3 3M20 5v13h-7" />;
    case "practice":
      return (
        <>
          <rect {...STROKE} x="5" y="3" width="14" height="18" rx="2" />
          <path {...STROKE} d="M9 8h6M9 12h6M9 16h3" />
        </>
      );
    case "progress":
      return <path {...STROKE} d="M4 20V10M10 20V4M16 20v-7M22 20H2" />;
    case "settings":
      return (
        <>
          <circle {...STROKE} cx="12" cy="12" r="3" />
          <path {...STROKE} d="M19 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.4-2.3 1a7 7 0 0 0-2-1.2L14.3 3h-4l-.4 2.7a7 7 0 0 0-2 1.2l-2.3-1-2 3.4 2 1.5a7 7 0 0 0 0 2.4l-2 1.5 2 3.4 2.3-1a7 7 0 0 0 2 1.2l.4 2.7h4l.4-2.7a7 7 0 0 0 2-1.2l2.3 1 2-3.4-2-1.5c.1-.4.1-.8.1-1.2z" />
        </>
      );
    default:
      return <></>;
  }
}

export function NavIcon({ name, size = 24 }: { name: NavIconName; size?: number }): ReactElement {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <Glyph name={name} />
    </svg>
  );
}
