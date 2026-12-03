import type { ReactElement, ReactNode } from "react";

/** Line illustrations for the two ways to sit a mock test. They draw in the current text colour. */
const Art = ({ children }: { children: ReactNode }): ReactElement => (
  <svg viewBox="0 0 160 120" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
    strokeLinejoin="round" aria-hidden="true" focusable="false">
    <rect x="8" y="8" width="144" height="104" rx="10" fill="currentColor" stroke="none" opacity="0.07" />
    {children}
  </svg>
);

const Stopwatch = (): ReactElement => (
  <>
    <circle cx="80" cy="67" r="33" fill="var(--surface)" />
    <path d="M72 22h16M80 22v12M109 40l6-6M80 67V48M80 67l13 8" />
    <circle cx="80" cy="67" r="3" fill="currentColor" />
    <path d="M80 38v3M80 93v3M51 67h3M106 67h3" strokeWidth="2" />
  </>
);

/** A stopwatch: the clock runs, like the real exam. */
export const TimedArt = (): ReactElement => <Art><Stopwatch /></Art>;

const SLASH = "M46 33l68 68";

/** The same stopwatch struck through: no clock. The mask leaves a gap on both sides of the slash. */
export const UntimedArt = (): ReactElement => (
  <Art>
    <mask id="mode-art-slash" maskUnits="userSpaceOnUse" x="0" y="0" width="160" height="120">
      <rect width="160" height="120" fill="#fff" stroke="none" />
      <path d={SLASH} stroke="#000" strokeWidth="10" />
    </mask>
    <g mask="url(#mode-art-slash)"><Stopwatch /></g>
    <path d={SLASH} strokeWidth="3.5" />
  </Art>
);
