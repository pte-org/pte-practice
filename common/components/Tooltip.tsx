"use client";

import { useId, useState, type ReactElement, type ReactNode } from "react";
import { createPortal } from "react-dom";
import "./tooltip.css";

interface TooltipProps {
  /** The explanation shown while the pointer or the keyboard focus is on the element. */
  text: string;
  children: ReactNode;
  className?: string;
  as?: "span" | "strong";
  /** Off inside a link or button, which already takes the focus. */
  focusable?: boolean;
}

interface Position {
  left: number;
  top: number;
  below: boolean;
}

/** Room needed above the element; with less, the bubble opens below it. */
const MIN_SPACE_ABOVE = 96;
/** Half of the bubble's widest size plus a margin, so it never leaves the screen sideways. */
const EDGE_SPACE = 138;
const GAP = 8;

/**
 * An element explained by a small bubble. The bubble is drawn on the page body, so a card that clips its content does
 * not cut it off.
 */
export const Tooltip = ({ text, children, className, as: Element = "span", focusable = true }: TooltipProps): ReactElement => {
  const id = useId();
  const [position, setPosition] = useState<Position | null>(null);
  const show = (target: HTMLElement) => {
    const rect = target.getBoundingClientRect();
    const below = rect.top < MIN_SPACE_ABOVE;
    const center = rect.left + rect.width / 2;
    setPosition({
      left: Math.max(EDGE_SPACE, Math.min(center, window.innerWidth - EDGE_SPACE)),
      top: below ? rect.bottom + GAP : rect.top - GAP,
      below,
    });
  };
  const hide = () => setPosition(null);

  return (
    <Element className={`tooltip-target ${className ?? ""}`.trim()} tabIndex={focusable ? 0 : undefined}
      aria-describedby={position ? id : undefined}
      onMouseEnter={(event) => show(event.currentTarget)} onMouseLeave={hide}
      onFocus={(event) => show(event.currentTarget)} onBlur={hide}
      onKeyDown={(event) => { if (event.key === "Escape") hide(); }}>
      {children}
      {position ? createPortal(
        <span id={id} role="tooltip" className={`tooltip-bubble${position.below ? " tooltip-bubble-below" : ""}`}
          style={{ left: position.left, top: position.top }}>{text}</span>,
        document.body,
      ) : null}
    </Element>
  );
};
