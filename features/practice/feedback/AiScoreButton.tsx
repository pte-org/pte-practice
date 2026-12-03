import type { ReactElement } from "react";
import "./ai-score-button.css";

interface AiScoreButtonProps {
  label: string;
  disabled?: boolean;
  onClick: () => void;
}

/** Starts something the AI does (scoring, answering a question): a tinted pill with a gradient outline, so it stands apart from the app's ordinary buttons. */
export const AiScoreButton = ({ label, disabled = false, onClick }: AiScoreButtonProps): ReactElement => (
  <button className="ai-score-button" type="button" disabled={disabled} onClick={onClick}>
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M15 6c.9 5.200 2.800 7.100 8 8-5.200.9-7.100 2.800-8 8-.9-5.200-2.800-7.100-8-8 5.200-.9 7.100-2.800 8-8z" />
      <path d="M5.500 1.500c.5 2.900 1.600 4 4.500 4.500-2.900.5-4 1.600-4.500 4.500C5 7.600 3.900 6.500 1 6c2.900-.5 4-1.600 4.500-4.500z" />
    </svg>
    {label}
  </button>
);
