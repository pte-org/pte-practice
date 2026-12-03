import type { ReactElement } from "react";
import "./scoring-orb.css";

/** Swirling ring of light shown while the AI scores. Decorative: the text beside it says what is happening. */
export const ScoringOrb = ({ small = false }: { small?: boolean }): ReactElement => (
  <span className={`scoring-orb${small ? " scoring-orb-small" : ""}`} aria-hidden="true">
    <span className="scoring-orb-glow" />
    <span className="scoring-orb-sparks" />
    <span className="scoring-orb-swirl" />
    <span className="scoring-orb-swirl scoring-orb-swirl-mid" />
    <span className="scoring-orb-swirl scoring-orb-swirl-in" />
  </span>
);
